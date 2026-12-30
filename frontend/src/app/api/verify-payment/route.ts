import { PLANS_CONFIG, PLAN_IDS } from "@/lib/plans-config";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import {
  provisionStarter,
  provisionGrowth,
  provisionConcierge,
} from "@/lib/services/provisioning-service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = await checkRateLimitAsync(`verify_payment_${ip}`, {
      maxTokens: 20,
      intervalMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many payment verification attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetInMs / 1000)) } }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET || (process.env.NODE_ENV !== "production" ? "docodo_sandbox_secret" : "");
    if (!keySecret) {
      return NextResponse.json(
        { error: "RAZORPAY_KEY_SECRET not configured on server" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const {
      order_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingId,
    } = body;

    const finalOrderId = order_id || razorpay_order_id;

    // Validate mandatory fields
    if (!finalOrderId || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        {
          error: "Missing required fields: order_id, razorpay_payment_id, and razorpay_signature are mandatory",
        },
        { status: 400 }
      );
    }

    // Step 3 Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${finalOrderId}|${razorpay_payment_id}`)
      .digest("hex");

    // Secure timing-safe signature comparison with length guard
    const expectedBuf = Buffer.from(expectedSignature, "utf-8");
    const receivedBuf = Buffer.from(razorpay_signature || "", "utf-8");

    const isAuthentic =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isAuthentic) {
      console.error("[Razorpay Verify] Signature mismatch detected! Possible tampered transaction.");
      return NextResponse.json(
        {
          success: false,
          error: "Payment verification failed! Invalid signature.",
        },
        { status: 400 }
      );
    }

    // Signature verified authentic! If bookingId or order_id is associated with a booking, update DB
    let bookingIdResult: string | undefined;
    let targetBooking: any = null;
    try {
      targetBooking = bookingId
        ? await prisma.booking.findUnique({ where: { id: bookingId }, include: { business: true, service: true } })
        : await prisma.booking.findFirst({ where: { razorpayOrderId: finalOrderId }, include: { business: true, service: true } });
    } catch {
      targetBooking = null;
    }

    if (!targetBooking) {
      try {
        const { db } = await import("@/lib/supabase-db");
        targetBooking = bookingId
          ? await db.booking.findUnique({ where: { id: bookingId } })
          : await (db.booking as any).findFirst?.({ where: { razorpayOrderId: finalOrderId } });
      } catch {
        targetBooking = null;
      }
    }

    if (targetBooking) {
      // Prevent order substitution / amount mismatch attacks
      if (targetBooking.razorpayOrderId && targetBooking.razorpayOrderId !== finalOrderId) {
        return NextResponse.json(
          { success: false, error: "Order mismatch: payment order does not match this booking." },
          { status: 400 }
        );
      }

      // Replay protection: if booking is already PAID, return idempotent success without re-incrementing LTV
      if (targetBooking.paymentStatus === "PAID") {
        return NextResponse.json({
          success: true,
          alreadyVerified: true,
          message: "Payment already verified",
          payment_id: targetBooking.razorpayPaymentId || razorpay_payment_id,
          order_id: finalOrderId,
          booking_id: targetBooking.id,
        });
      }

      let updatedBooking = targetBooking;
      try {
        updatedBooking = await prisma.booking.update({
          where: { id: targetBooking.id },
          data: {
            status: "CONFIRMED",
            paymentStatus: "PAID",
            razorpayPaymentId: razorpay_payment_id,
            paidAmount: targetBooking.price,
          },
          include: { business: true, service: true },
        });
      } catch (pErr) {
        console.warn("[Razorpay Verify] Prisma booking update fallback:", pErr);
      }

      // Sync booking update to Supabase DB
      try {
        const { db } = await import("@/lib/supabase-db");
        await db.booking.update({
          where: { id: targetBooking.id },
          data: {
            status: "CONFIRMED",
            paymentStatus: "PAID",
            razorpayPaymentId: razorpay_payment_id,
            paidAmount: targetBooking.price,
          },
        });
      } catch (sbErr) {
        console.warn("[Razorpay Verify] Supabase booking update fallback:", sbErr);
      }

      bookingIdResult = updatedBooking.id;

      // P0-6: Increment customer LTV only after payment is confirmed, not at booking creation.
      if (targetBooking.customerId && targetBooking.price > 0) {
        await prisma.customer.update({
          where: { id: targetBooking.customerId },
          data: { lifetimeValue: { increment: targetBooking.price } },
        }).catch((err) => console.warn("[CRM] LTV update after payment failed:", err));

        try {
          const { db } = await import("@/lib/supabase-db");
          await db.customer.upsert({
            where: {
              businessId_phone: {
                businessId: targetBooking.businessId,
                phone: targetBooking.customerPhone,
              },
            },
            update: { lifetimeValue: { increment: targetBooking.price } },
            create: {
              businessId: targetBooking.businessId,
              name: targetBooking.customerName,
              phone: targetBooking.customerPhone,
              email: targetBooking.customerEmail || null,
              lifetimeValue: targetBooking.price,
            },
          });
        } catch (sbCustErr) {
          console.warn("[Razorpay Verify] Supabase customer LTV sync failed:", sbCustErr);
        }
      }

      // Send transactional booking confirmation email if customerEmail exists
      if (updatedBooking.customerEmail) {
        try {
          const { sendBookingConfirmationEmail, sendAdminNotification } = await import("@/lib/notifications");
          await sendBookingConfirmationEmail({
            toEmail: updatedBooking.customerEmail!,
            customerName: updatedBooking.customerName,
            businessName: updatedBooking.business.name,
            serviceName: updatedBooking.service?.name || "Appointment",
            date: updatedBooking.date,
            startTime: updatedBooking.startTime,
            price: updatedBooking.price,
            paymentMethod: "Razorpay (Online)",
          }).catch((err) => console.warn("[Email Notification] Failed:", err));

          await sendAdminNotification("PAYMENT", {
            amount: updatedBooking.price,
            customerName: updatedBooking.customerName,
            business: updatedBooking.business.name,
            paymentId: razorpay_payment_id,
          }).catch((err) => console.warn("[Admin Notification] Failed:", err));
        } catch (notifyErr) {
          console.warn("[Razorpay Verify] Notification dispatch failed:", notifyErr);
        }
      }

      revalidatePath(`/book/${updatedBooking.business.slug}`);
      revalidatePath("/dashboard/bookings");
      revalidatePath("/dashboard/usage");
    }

    // Handle SaaS Subscription or Concierge plan purchase
    let updatedPlanResult: string | undefined;
    let activationUrl: string | undefined;
    const planIdentifier = body.planId || body.planName;
    if (planIdentifier) {
      try {
        const { auth } = await import("@/lib/auth");
        const session = await auth();
        // Never trust unauthenticated body.userId (prevents IDOR)
        let userId = session?.user?.id;
        let isNewlyCreatedGuestUser = false;
        const planStr = String(planIdentifier).toLowerCase();
        const isDoneForYou = planStr.includes("setup") || planStr.includes("concierge");
        const isGrowth = planStr.includes("growth") || planStr.includes("pro");
        const normalizedPlan = isDoneForYou ? "CONCIERGE" : isGrowth ? "GROWTH" : "STARTER";

        // Replay protection for ALL SaaS orders (Concierge, Growth, Starter)
        const existingConcierge = await (prisma as any).conciergeOrder
          ?.findFirst?.({ where: { razorpayPaymentId: razorpay_payment_id }, select: { id: true } })
          .catch(() => null);
        const existingSubscription = await (prisma as any).subscription
          ?.findFirst?.({ where: { providerSubscriptionId: finalOrderId }, select: { id: true, planId: true } })
          .catch(() => null);
        if (existingConcierge || existingSubscription) {
          return NextResponse.json({
            success: true,
            alreadyVerified: true,
            message: "Payment already verified",
            payment_id: razorpay_payment_id,
            order_id: finalOrderId,
          });
        }

        // Server-side authoritative price lookup: honor custom clinic contract setupFeeInr when applicable
        let expectedSetupFeeInr = PLANS_CONFIG[PLAN_IDS.CONCIERGE].price;
        let rzpOrder: { amount?: number; notes?: Record<string, unknown> } | null = null;
        const rawBodyContractId = body.contractId || body.notes?.contractId;
        const hasLiveRazorpayKey = Boolean(
          process.env.RAZORPAY_KEY_ID &&
          !process.env.RAZORPAY_KEY_ID.includes("placeholder") &&
          !process.env.RAZORPAY_KEY_ID.includes("dummy")
        );
        const { razorpay } = await import("@/lib/razorpay");
        const fetchOrder = (razorpay as { orders?: { fetch?: (id: string) => Promise<{ amount?: number; notes?: Record<string, unknown> }> } })?.orders?.fetch;
        if (typeof fetchOrder === "function" && (hasLiveRazorpayKey || process.env.NODE_ENV === "production")) {
          try {
            rzpOrder = await fetchOrder(finalOrderId);
          } catch {
            return NextResponse.json(
              { success: false, error: "Unable to verify Razorpay order amount." },
              { status: 400 }
            );
          }
        }

        // Authoritative contractId binding: when Razorpay order is fetched, never allow client body.contractId to lower the expected fee
        const orderContractId =
          typeof rzpOrder?.notes?.contractId === "string" && rzpOrder.notes.contractId.trim()
            ? rzpOrder.notes.contractId.trim()
            : undefined;
        const contractId = rzpOrder ? orderContractId : rawBodyContractId ? String(rawBodyContractId).trim() : undefined;
        if (isDoneForYou && contractId) {
          const contract = await prisma.clinicContract
            ?.findUnique?.({
              where: { id: String(contractId) },
              select: { id: true, setupFeeInr: true },
            })
            .catch(() => null);
          if (contract && contract.setupFeeInr > 0) {
            expectedSetupFeeInr = contract.setupFeeInr;
          }
        }

        // Server-side Razorpay Order amount & plan verification (prevents tier-escalation / amount-mismatch attacks)
        const expectedPlanPriceInr = isDoneForYou
          ? expectedSetupFeeInr
          : isGrowth
            ? PLANS_CONFIG[PLAN_IDS.GROWTH].price
            : PLANS_CONFIG[PLAN_IDS.STARTER].price;
        const expectedAmountInPaise = expectedPlanPriceInr * 100;
        if (typeof fetchOrder === "function" && (hasLiveRazorpayKey || process.env.NODE_ENV === "production")) {
          if (!rzpOrder || Number(rzpOrder.amount) < expectedAmountInPaise) {
            return NextResponse.json(
              { success: false, error: "Order amount mismatch: paid amount is less than selected plan price." },
              { status: 400 }
            );
          }
          const orderPlanId = typeof rzpOrder.notes?.planId === "string" ? rzpOrder.notes.planId.toLowerCase() : "";
          if (orderPlanId) {
            const orderIsDoneForYou = orderPlanId.includes("setup") || orderPlanId.includes("concierge");
            const orderIsGrowth = orderPlanId.includes("growth") || orderPlanId.includes("pro");
            const orderNormalizedPlan = orderIsDoneForYou ? "CONCIERGE" : orderIsGrowth ? "GROWTH" : "STARTER";
            if (orderNormalizedPlan !== normalizedPlan) {
              return NextResponse.json(
                { success: false, error: "Order plan mismatch: order was created for a different plan." },
                { status: 400 }
              );
            }
          }
        }

        // Guest checkout email binding: prevent hijacking another user's activation token or attaching a plan to an arbitrary email
        const orderCustomerEmail =
          typeof rzpOrder?.notes?.customerEmail === "string"
            ? rzpOrder.notes.customerEmail.trim().toLowerCase()
            : "";
        const providedEmailRaw = body.email || body.customerEmail || body.notes?.customerEmail || "";
        const providedEmail = typeof providedEmailRaw === "string" ? providedEmailRaw.trim().toLowerCase() : "";

        if (!session?.user?.id && orderCustomerEmail) {
          if (!providedEmail || providedEmail !== orderCustomerEmail) {
            return NextResponse.json(
              {
                success: false,
                error: "Forbidden: checkout email does not match the email bound to this Razorpay order.",
              },
              { status: 403 }
            );
          }
        }

        // Auto-resolve user by email if session is absent (Guest SaaS Checkout)
        const emailToMatch = providedEmail || orderCustomerEmail || session?.user?.email;

        let existingUserHasPassword = false;
        if (!userId && emailToMatch) {
          let existingUser = await prisma.user.findUnique({ where: { email: emailToMatch } }).catch(() => null);
          if (existingUser) {
            existingUserHasPassword = Boolean((existingUser as { password?: string | null }).password);
          } else {
            existingUser = await prisma.user.create({
              data: {
                email: emailToMatch,
                name: body.notes?.customerName || body.name || session?.user?.name || "Business Owner",
                role: "OWNER",
                plan: normalizedPlan,
              },
            }).catch(() => null);
            if (existingUser) {
              isNewlyCreatedGuestUser = true;
            }

            // Also create in Supabase DB for resilient fallback
            try {
              const { db } = await import("@/lib/supabase-db");
              await db.user.create({
                data: {
                  id: existingUser?.id,
                  email: emailToMatch,
                  name: body.notes?.customerName || body.name || session?.user?.name || "Business Owner",
                  role: "OWNER",
                  plan: normalizedPlan,
                },
              });
            } catch (sbErr) {
              console.warn("[Payment Verify] Supabase user sync handled:", sbErr);
            }
          }
          if (existingUser) {
            userId = existingUser.id;
          }
        }

        // Generate password activation token ONLY for newly created guest checkout users or passwordless accounts
        if (emailToMatch && (isNewlyCreatedGuestUser || (!session?.user?.id && !existingUserHasPassword))) {
          try {
            const resetToken = crypto.randomBytes(32).toString("hex");
            const expires = new Date(Date.now() + 7 * 24 * 3600 * 1000); // 7 days token validity

            await prisma.verificationToken.deleteMany({
              where: { identifier: emailToMatch },
            }).catch(() => null);

            await prisma.verificationToken.create({
              data: {
                identifier: emailToMatch,
                token: resetToken,
                expires,
              },
            });

            const rawUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://docodo.in";
            const appUrl = (!rawUrl || rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1")) ? "https://docodo.in" : rawUrl;
            activationUrl = `${appUrl}/auth/reset-password?token=${resetToken}&email=${encodeURIComponent(emailToMatch)}&welcome=true`;
            // Note: activationUrl is delivered inside sendWelcomeWithInvoiceEmail below (no duplicate activation email).
          } catch (tokErr) {
            console.warn("[Payment Verify] Activation token generation handled:", tokErr);
          }
        }

        // P0-2: Auto-resolve or create business entity for user (verify ownership if businessId provided)
        let resolvedBusinessId: string | undefined;
        if (body.businessId && userId) {
          const ownedBiz = await prisma.business.findFirst({
            where: { id: String(body.businessId), ownerId: userId },
            select: { id: true },
          });
          if (!ownedBiz) {
            return NextResponse.json(
              { success: false, error: "Forbidden: business does not belong to authenticated user." },
              { status: 403 }
            );
          }
          resolvedBusinessId = ownedBiz.id;
        }
        if (!resolvedBusinessId && userId) {
          const biz = await prisma.business.findFirst({
            where: { ownerId: userId },
            select: { id: true },
          });
          if (biz) {
            resolvedBusinessId = biz.id;
          } else {
            // Auto-provision initial business container so payment is never rejected
            const newBiz = await prisma.business.create({
              data: {
                name: body.notes?.businessName || body.businessName || (session?.user?.name ? `${session.user.name}'s Business` : "My Business"),
                slug: `biz-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
                industry: "General Service",
                ownerId: userId,
                phone: body.notes?.customerPhone || body.phone || null,
                email: emailToMatch || null,
                onboardingStep: 1,
                onboardingComplete: false,
              },
            });
            resolvedBusinessId = newBiz.id;
          }
        }

        if (!resolvedBusinessId) {
          return NextResponse.json(
            { success: false, error: "Business ID or user session is required to provision a SaaS plan." },
            { status: 400 }
          );
        }

        if (isDoneForYou) {
          await provisionConcierge(resolvedBusinessId, {
            userId,
            orderId: finalOrderId,
            paymentId: razorpay_payment_id,
            amount: expectedSetupFeeInr,
            source: "RAZORPAY",
          });
          updatedPlanResult = "CONCIERGE";
        } else if (isGrowth) {
          await provisionGrowth(resolvedBusinessId, {
            userId,
            orderId: finalOrderId,
            paymentId: razorpay_payment_id,
            amount: PLANS_CONFIG[PLAN_IDS.GROWTH].price,
            source: "RAZORPAY",
          });
          updatedPlanResult = "GROWTH";
        } else {
          await provisionStarter(resolvedBusinessId, {
            userId,
            orderId: finalOrderId,
            paymentId: razorpay_payment_id,
            amount: PLANS_CONFIG[PLAN_IDS.STARTER].price,
            source: "RAZORPAY",
          });
          updatedPlanResult = "STARTER";
        }

        if (userId && updatedPlanResult) {
          try {
            const { db } = await import("@/lib/supabase-db");
            await db.user.update({
              where: { id: userId },
              data: { plan: updatedPlanResult },
            });
          } catch {}
        }

        // Dispatch Welcome Email with Tax Invoice to Client
        if (emailToMatch) {
          const finalAmount = expectedPlanPriceInr;
          const displayPlan = isDoneForYou 
            ? "Concierge Practice Setup" 
            : isGrowth 
              ? "Growth Practice OS" 
              : "Starter Practice OS";

          try {
            const { sendWelcomeWithInvoiceEmail } = await import("@/lib/services/invoice-email-service");
            await sendWelcomeWithInvoiceEmail({
              clientName: body.name || session?.user?.name || "Doctor / Practice Owner",
              clientEmail: emailToMatch,
              clientPhone: body.phone || body.notes?.customerPhone,
              businessName: body.businessName || body.notes?.businessName || "My Clinic",
              planId: normalizedPlan,
              planName: displayPlan,
              amountPaid: finalAmount,
              paymentId: razorpay_payment_id,
              orderId: finalOrderId,
              activationUrl,
            });
          } catch (err) {
            console.warn("[Welcome Invoice Email] Dispatch failed:", err);
          }
        }

        try {
          const { sendAdminNotification } = await import("@/lib/notifications");
          await sendAdminNotification("PAYMENT", {
            type: isDoneForYou ? "DONE_FOR_YOU_SETUP_PURCHASE" : "SAAS_PLAN_PURCHASE",
            plan: isDoneForYou ? `DONE_FOR_YOU_ONBOARDING (₹${expectedSetupFeeInr})` : normalizedPlan,
            userId: userId || "guest",
            paymentId: razorpay_payment_id,
            orderId: finalOrderId,
          });
        } catch (adminErr) {
          console.warn("[Razorpay Verify] Admin notification failed:", adminErr);
        }

        revalidatePath("/dashboard");
        revalidatePath("/dashboard/usage");
        revalidatePath("/pricing");
      } catch (planErr) {
        console.error("[Payment Verify] SaaS plan provisioning failed:", planErr);
        try {
          const { sendTelegramAlert } = await import("@/lib/telegram");
          await sendTelegramAlert({
            eventType: "SYSTEM_ALERT",
            clinicName: body.businessName || body.notes?.businessName || "Unknown Clinic",
            email: body.email || body.customerEmail || body.notes?.customerEmail || null,
            detectedProblem: `Provisioning failed after verified Razorpay payment (${razorpay_payment_id} / ${finalOrderId}): ${planErr instanceof Error ? planErr.message : String(planErr)}`,
            metadata: {
              plan: String(planIdentifier),
              paymentId: razorpay_payment_id,
              orderId: finalOrderId,
            },
          });
        } catch {
          // Alert dispatch failure must not mask the 500 provisioning error
        }
        return NextResponse.json(
          {
            success: false,
            error: "Payment verified, but plan provisioning failed. Our team has been alerted and will complete activation shortly.",
            payment_id: razorpay_payment_id,
            order_id: finalOrderId,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully",
      payment_id: razorpay_payment_id,
      order_id: finalOrderId,
      booking_id: bookingIdResult,
      plan: updatedPlanResult,
      activation_email_sent: Boolean(activationUrl),
    });
  } catch (error: any) {
    console.error("[Razorpay Verify] Error processing verification:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error during verification" },
      { status: 500 }
    );
  }
}
