import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DocodoBackendAPI } from "@/lib/api-client";
import { sendBookingConfirmationEmail } from "@/lib/notifications";
import { hasFeature } from "@/lib/services/entitlement-service";
import { FEATURE_KEYS } from "@/lib/plans-config";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

function isValidCronAuth(authHeader: string | null, cronSecret: string | undefined): boolean {
  if (!cronSecret || !authHeader) return false;
  const expected = Buffer.from(`Bearer ${cronSecret}`, "utf-8");
  const received = Buffer.from(authHeader, "utf-8");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

/**
 * Daily Morning Pre-Appointment Reminder Digest Cron Worker
 * Triggered once daily via Vercel Hobby Cron (`0 2 * * *` UTC / 07:30 IST).
 * Scans for:
 * 1. Tomorrow's confirmed clinic visits (24-hour advance digest).
 * 2. Today's morning confirmed slots within the cron window (07:15–10:00 IST).
 * Enforces DPDP Act 2023 compliance by skipping any patient who has opted out.
 * Note: Continuous hourly 2-hour reminders require an hourly scheduler (not enabled on Hobby cron).
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  // Enforce strict timing-safe header verification: reject unauthenticated calls even if CRON_SECRET is unset
  if (!isValidCronAuth(authHeader, cronSecret)) {
    return NextResponse.json(
      { error: "Unauthorized cron trigger. Valid Bearer CRON_SECRET is required." },
      { status: 401 }
    );
  }

  try {
    // Calculate date strings in Asia/Kolkata timezone (IST is UTC+5:30)
    const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const todayStr = istNow.toISOString().slice(0, 10);
    const istTomorrow = new Date(istNow.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowStr = istTomorrow.toISOString().slice(0, 10);

    const currentHour = istNow.getUTCHours();
    const currentMin = istNow.getUTCMinutes();
    const currentMinutesFromMidnight = currentHour * 60 + currentMin;

    let dispatched24h = 0;
    let dispatched2h = 0;
    let skippedOptOut = 0;
    let skippedEntitlement = 0;
    let failedCount = 0;

    const BATCH_SIZE = 10;

    type ReminderBooking = Prisma.BookingGetPayload<{
      include: { business: true; service: true; customer: true };
    }>;

    // ─── 1. PROCESS 24-HOUR REMINDERS (FOR TOMORROW) ───────────────────────────
    const upcoming24hBookings: ReminderBooking[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const rows = await prisma.booking.findMany({
        where: {
          date: tomorrowStr,
          status: "CONFIRMED",
          reminderSent: false,
        },
        include: {
          business: true,
          service: true,
          customer: true,
        },
        orderBy: { id: "asc" },
        skip: page * PAGE_SIZE,
        take: PAGE_SIZE,
      });
      upcoming24hBookings.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }

    const process24hBooking = async (booking: typeof upcoming24hBookings[number]): Promise<void> => {
      // Gate pre-visit reminders by plan entitlement (Growth / Concierge only)
      const hasRemindersEntitlement = await hasFeature(
        booking.businessId,
        FEATURE_KEYS.PREVISIT_REMINDERS
      );
      if (!hasRemindersEntitlement) {
        skippedEntitlement++;
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSent: true },
        }).catch(() => {});
        return;
      }

      // Check if patient opted out
      if (booking.customer?.optedOut) {
        skippedOptOut++;
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSent: true },
        });
        return;
      }

      const bizName = booking.business.name;
      const serviceName = booking.service?.name || "Appointment";
      const timeStr = booking.startTime;
      const phone = booking.customerPhone;

      const waContent = `⏰ Reminder: You have an appointment for *${serviceName}* with *${bizName}* tomorrow at *${timeStr}*. Address: ${booking.business.address || booking.business.city || "Clinic premises"}. Reply 'RESCHEDULE' if you need changes.`;

      let waSucceeded = false;
      try {
        await DocodoBackendAPI.dispatchWhatsAppMessage({
          businessId: booking.businessId,
          recipientPhone: phone,
          messageType: "REMINDER_24HR",
          customMessage: waContent,
        });
        waSucceeded = true;
      } catch (waErr) {
        console.warn(`[Cron 24h] WhatsApp reminder warning for ${booking.id}:`, waErr);
      }

      let emailSucceeded = false;
      if (booking.customerEmail) {
        try {
          const emailRes = await sendBookingConfirmationEmail({
            toEmail: booking.customerEmail,
            customerName: booking.customerName,
            businessName: bizName,
            serviceName,
            date: booking.date,
            startTime: booking.startTime,
            price: booking.price,
            isReminder: true,
          });
          emailSucceeded = emailRes?.success !== false;
        } catch (emailErr) {
          console.warn(`[Cron 24h] Email reminder warning for ${booking.id}:`, emailErr);
        }
      }

      if (waSucceeded || emailSucceeded) {
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSent: true },
        });
        dispatched24h++;
      } else {
        failedCount++;
      }
    };

    for (let i = 0; i < upcoming24hBookings.length; i += BATCH_SIZE) {
      const batch = upcoming24hBookings.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(batch.map((b) => process24hBooking(b)));
      results.forEach((r, idx) => {
        if (r.status === "rejected") {
          failedCount++;
          console.error(`[Cron 24h] Error for booking ${batch[idx].id}:`, r.reason);
        }
      });
    }

    // ─── 2. PROCESS MORNING SAME-DAY REMINDER DIGEST (FOR TODAY'S CRON WINDOW) ──
    const todayConfirmedBookings: ReminderBooking[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const rows = await prisma.booking.findMany({
        where: {
          date: todayStr,
          status: "CONFIRMED",
          reminder2hSent: false,
        },
        include: {
          business: true,
          service: true,
          customer: true,
        },
        orderBy: { id: "asc" },
        skip: page * PAGE_SIZE,
        take: PAGE_SIZE,
      });
      todayConfirmedBookings.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }

    const isTestMode =
      process.env.NODE_ENV !== "production" &&
      (request.nextUrl.searchParams.get("test") === "true" || process.env.NODE_ENV === "test");
    const isForce2h =
      process.env.NODE_ENV !== "production" &&
      request.nextUrl.searchParams.get("force2h") === "true";

    // Filter same-day appointments in the daily morning cron window (07:15–10:00 IST)
    const eligible2hBookings = todayConfirmedBookings.filter((b) => {
      if (isForce2h || isTestMode) return true;
      if (!b.startTime) return false;
      const [h, m] = b.startTime.split(":").map(Number);
      if (isNaN(h) || isNaN(m)) return false;
      const bookingMinutes = h * 60 + m;
      const diffMinutes = bookingMinutes - currentMinutesFromMidnight;
      return diffMinutes <= 150 && diffMinutes >= -15;
    });

    const process2hBooking = async (booking: typeof eligible2hBookings[number]): Promise<void> => {
      // Gate pre-visit reminders by plan entitlement (Growth / Concierge only)
      const hasRemindersEntitlement = await hasFeature(
        booking.businessId,
        FEATURE_KEYS.PREVISIT_REMINDERS
      );
      if (!hasRemindersEntitlement) {
        skippedEntitlement++;
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminder2hSent: true },
        }).catch(() => {});
        return;
      }

      // Check if patient opted out
      if (booking.customer?.optedOut) {
        skippedOptOut++;
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminder2hSent: true },
        });
        return;
      }

      const bizName = booking.business.name;
      const serviceName = booking.service?.name || "Consultation";
      const timeStr = booking.startTime;
      const phone = booking.customerPhone;

      const waContent = `⏰ Morning Reminder: Your appointment for *${serviceName}* with *${bizName}* is today at *${timeStr}*. Address: ${booking.business.address || booking.business.city || "Clinic premises"}. Please arrive 5 minutes early.`;

      let waSucceeded = false;
      try {
        await DocodoBackendAPI.dispatchWhatsAppMessage({
          businessId: booking.businessId,
          recipientPhone: phone,
          messageType: "REMINDER_2HR",
          customMessage: waContent,
        });
        waSucceeded = true;
      } catch (waErr) {
        console.warn(`[Cron 2h] WhatsApp reminder warning for ${booking.id}:`, waErr);
      }

      if (waSucceeded) {
        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminder2hSent: true },
        });
        dispatched2h++;
      } else {
        failedCount++;
      }
    };

    for (let i = 0; i < eligible2hBookings.length; i += BATCH_SIZE) {
      const batch = eligible2hBookings.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(batch.map((b) => process2hBooking(b)));
      results.forEach((r, idx) => {
        if (r.status === "rejected") {
          failedCount++;
          console.error(`[Cron 2h] Error for booking ${batch[idx].id}:`, r.reason);
        }
      });
    }

    return NextResponse.json({
      success: true,
      schedule: "daily-morning-digest (0 2 * * * UTC / 07:30 IST)",
      todayDate: todayStr,
      targetDate24h: tomorrowStr,
      reminders24hSent: dispatched24h,
      reminders2hSent: dispatched2h,
      skippedOptOut,
      skippedEntitlement,
      failed: failedCount,
    });
  } catch (error: unknown) {
    console.error("[Cron Reminder Error]", error);
    return NextResponse.json(
      { success: false, error: "Failed to run reminder cron" },
      { status: 500 }
    );
  }
}
