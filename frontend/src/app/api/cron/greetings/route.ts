import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getHinduCalendarStatus, formatPatientBirthdayMessage } from "@/lib/engines/hindu-calendar-greetings";
import { getBusinessSubscription } from "@/lib/services/entitlement-service";
import { SUBSCRIPTION_STATES } from "@/lib/plans-config";

export const dynamic = "force-dynamic";

const BUSINESS_BATCH_SIZE = 20;
const CUSTOMER_BATCH_SIZE = 50;
const MAX_BUSINESS_BATCHES = 500;
const MAX_CUSTOMER_BATCHES = 200;

function isValidCronAuth(authHeader: string | null, cronSecret: string | undefined): boolean {
  if (!cronSecret || !authHeader) return false;
  const expected = Buffer.from(`Bearer ${cronSecret}`, "utf-8");
  const received = Buffer.from(authHeader, "utf-8");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // Enforce strict timing-safe header verification: reject unauthenticated calls even if CRON_SECRET is unset
    if (!isValidCronAuth(authHeader, cronSecret)) {
      return NextResponse.json({ error: "Unauthorized cron execution. Valid Bearer CRON_SECRET is required." }, { status: 401 });
    }

    const businessSlug = req.nextUrl.searchParams.get("slug");
    const now = new Date();
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffsetMs);
    const istStartOfDayUtc = new Date(
      Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) - istOffsetMs
    );

    const results = [];
    let skippedEntitlement = 0;
    let skippedDuplicate = 0;

    // Paginate target businesses in safe, bounded batches instead of silently truncating at 20
    let bizSkip = 0;
    for (let bizBatch = 0; bizBatch < MAX_BUSINESS_BATCHES; bizBatch++) {
      const businesses = await prisma.business.findMany({
        where: businessSlug ? { slug: businessSlug } : { isPublished: true },
        select: {
          id: true,
          name: true,
          slug: true,
        },
        orderBy: { id: "asc" },
        skip: bizSkip,
        take: BUSINESS_BATCH_SIZE,
      });

      if (businesses.length === 0) break;

      for (const biz of businesses) {
        // Gate businesses by active paid or non-expired trial entitlement
        let sub = null;
        try {
          sub = await getBusinessSubscription(biz.id);
        } catch {
          sub = null;
        }
        const isEntitled = Boolean(
          sub &&
            (sub.status === SUBSCRIPTION_STATES.ACTIVE || sub.status === SUBSCRIPTION_STATES.TRIAL) &&
            (!sub.currentPeriodEnd || new Date(sub.currentPeriodEnd) >= now)
        );
        if (!isEntitled) {
          skippedEntitlement++;
          continue;
        }

        const status = getHinduCalendarStatus(now, biz.name);

        // Check for customers with birthday today (IST Asia/Kolkata, +5.5h)
        const nowMonth = String(istNow.getUTCMonth() + 1).padStart(2, "0");
        const nowDate = String(istNow.getUTCDate()).padStart(2, "0");
        const patterns = [
          `${nowMonth}-${nowDate}`,
          `${nowDate}-${nowMonth}`,
          `${nowMonth}/${nowDate}`,
          `${nowDate}/${nowMonth}`,
        ];

        const birthdayMessages = [];
        let custSkip = 0;

        for (let custBatch = 0; custBatch < MAX_CUSTOMER_BATCHES; custBatch++) {
          const customers = await prisma.customer.findMany({
            where: { businessId: biz.id, optedOut: false },
            select: { id: true, name: true, phone: true, email: true, notes: true, tags: true, optedOut: true },
            orderBy: { id: "asc" },
            skip: custSkip,
            take: CUSTOMER_BATCH_SIZE,
          });

          if (customers.length === 0) break;

          const birthdayCustomers = customers.filter((c) => {
            if ((c as any).optedOut) return false;
            const text = `${c.notes || ""} ${c.tags || ""}`.toLowerCase();
            return patterns.some((p) => {
              const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const anchoredRegex = new RegExp(`(?:dob|birthday|bday|birth|janm)\\s*[:\\-]?\\s*(?:\\d{4}[-/])?${escaped}(?:[-/]\\d{2,4})?\\b`, "i");
              return anchoredRegex.test(text);
            });
          });

          for (const c of birthdayCustomers) {
            const recipientKey = c.phone || c.email || c.id;

            // Duplicate same-day greeting guard via WhatsAppLog
            let alreadySentToday: { id: string } | null = null;
            try {
              if (typeof prisma.whatsAppLog?.findFirst === "function") {
                alreadySentToday = await prisma.whatsAppLog.findFirst({
                  where: {
                    businessId: biz.id,
                    recipient: recipientKey,
                    messageType: "GREETING",
                    timestamp: { gte: istStartOfDayUtc },
                  },
                  select: { id: true },
                });
              }
            } catch {
              alreadySentToday = null;
            }

            if (alreadySentToday) {
              skippedDuplicate++;
              continue;
            }

            const msg = formatPatientBirthdayMessage({
              patientName: c.name,
              clinicName: biz.name,
              appointmentLink: `https://docodo.in/book/${biz.slug}`,
            });

            // If email is available, dispatch via Resend
            let dispatched = false;
            if (c.email && process.env.RESEND_API_KEY) {
              try {
                const { Resend } = await import("resend");
                const resendClient = new Resend(process.env.RESEND_API_KEY);
                const emailRes = await resendClient.emails.send({
                  from: "Docodo Care Team <greetings@docodo.in>",
                  to: [c.email],
                  subject: `Happy Birthday from ${biz.name}! 🎂🎉`,
                  text: msg,
                });
                if (!(emailRes as any)?.error) {
                  dispatched = true;
                }
              } catch (e) {
                console.warn("[Birthday Dispatch] Email warning:", e);
              }
            }

            // Record greeting dispatch to prevent duplicate same-day sends (SENT only when dispatched)
            try {
              if (typeof prisma.whatsAppLog?.create === "function") {
                await prisma.whatsAppLog.create({
                  data: {
                    businessId: biz.id,
                    recipient: recipientKey,
                    messageType: "GREETING",
                    content: msg,
                    status: dispatched ? "SENT" : "QUEUED",
                  },
                });
              }
            } catch {
              // Non-fatal logging fallback
            }

            birthdayMessages.push({
              customerId: c.id,
              customerName: c.name,
              phone: c.phone,
              email: c.email,
              message: msg,
            });
          }

          if (customers.length < CUSTOMER_BATCH_SIZE) break;
          custSkip += CUSTOMER_BATCH_SIZE;
        }

        results.push({
          businessId: biz.id,
          businessName: biz.name,
          festivalToday: status.festivalToday ? status.festivalToday.name : null,
          festivalGreeting: status.festivalGreetingText,
          upcomingFestivalsCount: status.upcomingFestivals.length,
          birthdaysDetected: birthdayMessages.length,
          birthdayMessages,
        });
      }

      if (businesses.length < BUSINESS_BATCH_SIZE) break;
      bizSkip += BUSINESS_BATCH_SIZE;
    }

    return NextResponse.json({
      success: true,
      executionDate: now.toISOString(),
      processedBusinesses: results.length,
      skippedEntitlement,
      skippedDuplicate,
      details: results,
    });
  } catch (err: any) {
    console.error("[Cron Greetings Engine Error]:", err);
    return NextResponse.json({ error: "Failed to execute greetings cron" }, { status: 500 });
  }
}
