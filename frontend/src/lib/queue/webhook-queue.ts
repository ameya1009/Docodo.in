import { prisma } from "@/lib/prisma";
import { eventBus } from "@/lib/events/event-bus";
import { 
  provisionStarter, 
  provisionGrowth, 
  provisionConcierge 
} from "@/lib/services/provisioning-service";
import { SUBSCRIPTION_STATES } from "@/lib/plans-config";
import { sendTelegramAlert } from "@/lib/telegram";
import { generateClinicQrStandeeSvg } from "@/lib/contracts/contract-generator";
import { createSaasReceiptData, renderSaasReceiptHtml } from "@/lib/billing/saas-receipt";
import { Resend } from "resend";

export interface QueueJobPayload {
  eventId: string;
  eventType: string;
  payload: any;
  rawBody: string;
  attempts: number;
}

export class WebhookQueueManager {
  /**
   * Enqueues the verified webhook event into durable storage and triggers async worker.
   */
  public static async enqueue(
    eventId: string, 
    eventType: string, 
    rawBody: string, 
    payload: any
  ): Promise<{ status: "QUEUED" | "DUPLICATE"; eventId: string }> {
    // 1. Atomic Idempotency Check & Ingestion Gate
    const existing = await prisma.webhookEvent.findUnique({
      where: { eventId },
    });

    if (
      existing &&
      (existing.status === "PROCESSED" ||
        existing.status === "PENDING" ||
        existing.status === "PROCESSING")
    ) {
      return { status: "DUPLICATE", eventId };
    }

    // 2. Persist atomically with PENDING status — never overwrite PENDING/PROCESSING/PROCESSED
    if (existing) {
      const claimed = await prisma.webhookEvent.updateMany({
        where: {
          eventId,
          status: { notIn: ["PROCESSED", "PENDING", "PROCESSING"] },
        },
        data: { status: "PENDING" },
      });
      if (claimed.count === 0) {
        return { status: "DUPLICATE", eventId };
      }
    } else {
      try {
        await prisma.webhookEvent.create({
          data: {
            eventId,
            eventType,
            payload: rawBody.slice(0, 8000),
            status: "PENDING",
          },
        });
      } catch (err: unknown) {
        if ((err as { code?: string })?.code === "P2002") {
          return { status: "DUPLICATE", eventId };
        }
        throw err;
      }
    }

    // 3. Trigger Asynchronous Processing Worker (Non-blocking)
    if (process.env.QSTASH_URL && process.env.QSTASH_TOKEN) {
      try {
        await this.publishToQStash(eventId, eventType, payload, rawBody);
      } catch (err) {
        console.error(`[WebhookQueue:CRITICAL] QStash + fallback worker failed for ${eventId}:`, err);
      }
    } else {
      // Serverless edge background execution
      try {
        await this.processWorkerJob({
          eventId,
          eventType,
          payload,
          rawBody,
          attempts: 1,
        });
      } catch (err) {
        console.error(`[WebhookQueue:CRITICAL] DLQ event ${eventId}:`, err);
      }
      /*
        this.processWorkerJob({
          eventId,
          eventType,
          payload,
          rawBody,
          attempts: 1,
        }).catch((err) => {
          console.error(`[WebhookQueue:CRITICAL] DLQ event ${eventId}:`, err);
        });
      */
    }

    return { status: "QUEUED", eventId };
  }

  /**
   * Dispatches event payload to Upstash QStash for multi-region durable queueing
   */
  private static async publishToQStash(
    eventId: string,
    eventType: string,
    payload: any,
    rawBody: string = ""
  ) {
    try {
      const rawUrl = process.env.NEXTAUTH_URL || "https://docodo.in";
      const webhookBase = (!rawUrl || rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1")) ? "https://docodo.in" : rawUrl;
      const qstashEndpoint = `${process.env.QSTASH_URL}/v2/publish/${encodeURIComponent(
        `${webhookBase}/api/queue/process-webhook`
      )}`;

      const res = await fetch(qstashEndpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.QSTASH_TOKEN}`,
          "Content-Type": "application/json",
          "Upstash-Deduplication-Id": eventId,
          "Upstash-Retries": "3",
        },
        body: JSON.stringify({ eventId, eventType, payload }),
      });

      if (!res.ok) {
        throw new Error(`QStash publish failed with status ${res.status}`);
      }
    } catch (error) {
      console.warn("[QStash] Queue dispatch fallback to internal worker:", error);
      await this.processWorkerJob({
        eventId,
        eventType,
        payload,
        rawBody: rawBody || JSON.stringify(payload ?? {}),
        attempts: 1,
      });
    }
  }

  /**
   * Deterministic Idempotent Background Worker
   */
  public static async processWorkerJob(job: QueueJobPayload): Promise<void> {
    const { eventId, eventType, payload } = job;

    try {
      if (eventType === "order.paid" || eventType === "payment.captured") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderEntity = payload.payload?.order?.entity;
        const orderId = paymentEntity?.order_id || orderEntity?.id;
        const paymentId = paymentEntity?.id;
        const amount = (paymentEntity?.amount ?? 0) / 100;
        const notes = orderEntity?.notes || paymentEntity?.notes || {};

        // A. Appointment Booking Reconciliation
        if (orderId) {
          const booking = await prisma.booking.findFirst({
            where: { razorpayOrderId: orderId },
            include: { business: true },
          });

          if (booking && booking.paymentStatus !== "PAID") {
            await prisma.booking.update({
              where: { id: booking.id },
              data: {
                status: "CONFIRMED",
                paymentStatus: "PAID",
                razorpayPaymentId: paymentId || booking.razorpayPaymentId,
                paidAmount: amount > 0 ? amount : booking.price,
              },
            });

            await eventBus.publish({
              eventType: "PAYMENT_SUCCESS",
              businessId: booking.businessId,
              entityId: booking.id,
              idempotencyKey: `pay_${eventId}`,
              payload: { bookingId: booking.id, amount },
            });
          }
        }

        // B. SaaS Subscription & Concierge Provisioning
        const planIdentifier = notes.planId || notes.planName;
        const businessId = notes.businessId;
        let userId = notes.userId;

        if (planIdentifier) {
          const planStr = String(planIdentifier).toLowerCase();
          const isConcierge = planStr.includes("setup") || planStr.includes("concierge");
          const isGrowth = planStr.includes("growth") || planStr.includes("pro");
          const normalizedPlan = isConcierge ? "CONCIERGE" : isGrowth ? "GROWTH" : "STARTER";

          // Auto-resolve or create user by email when userId and businessId are empty in notes
          const customerEmail = notes.customerEmail || notes.email || paymentEntity?.email || orderEntity?.notes?.customerEmail;
          if (!userId && customerEmail) {
            let existingUser = await prisma.user.findUnique({ where: { email: customerEmail } }).catch(() => null);
            if (!existingUser) {
              existingUser = await prisma.user.create({
                data: {
                  email: customerEmail,
                  name: notes.customerName || notes.name || paymentEntity?.notes?.customerName || "Business Owner",
                  role: "OWNER",
                  plan: normalizedPlan,
                },
              }).catch(() => null);

              try {
                const { db } = await import("@/lib/supabase-db");
                await db.user.create({
                  data: {
                    id: existingUser?.id,
                    email: customerEmail,
                    name: notes.customerName || notes.name || paymentEntity?.notes?.customerName || "Business Owner",
                    role: "OWNER",
                    plan: normalizedPlan,
                  },
                }).catch(() => null);
              } catch {}
            } else {
              await prisma.user.update({
                where: { id: existingUser.id },
                data: { plan: normalizedPlan },
              }).catch(() => null);

              try {
                const { db } = await import("@/lib/supabase-db");
                await db.user.update({
                  where: { id: existingUser.id },
                  data: { plan: normalizedPlan },
                }).catch(() => null);
              } catch {}
            }
            if (existingUser) {
              userId = existingUser.id;
            }
          }

          let resolvedBusinessId = businessId;
          if (!resolvedBusinessId && userId) {
            const biz = await prisma.business.findFirst({
              where: { ownerId: userId },
              select: { id: true },
            });
            if (biz) {
              resolvedBusinessId = biz.id;
            } else {
              const newBiz = await prisma.business.create({
                data: {
                  name: notes.businessName || `${notes.customerName || "My"}'s Business`,
                  slug: `biz-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
                  industry: "General Service",
                  ownerId: userId,
                  phone: notes.customerPhone || paymentEntity?.contact || null,
                  email: customerEmail || null,
                  onboardingStep: 1,
                  onboardingComplete: false,
                },
              }).catch((e) => {
                console.warn("[WebhookQueue] Auto-provision business container failed:", e);
                return null;
              });
              if (newBiz) {
                resolvedBusinessId = newBiz.id;
              }
            }
          }

          if (resolvedBusinessId) {
            if (isConcierge) {
              await provisionConcierge(resolvedBusinessId, { userId, orderId, paymentId, amount, source: "RAZORPAY" });
            } else if (isGrowth) {
              await provisionGrowth(resolvedBusinessId, { userId, orderId, paymentId, amount, source: "RAZORPAY" });
            } else {
              await provisionStarter(resolvedBusinessId, { userId, orderId, paymentId, amount, source: "RAZORPAY" });
            }

            await this.deliverClinicOnboardingKit({
              businessId: resolvedBusinessId,
              contractId: notes.contractId,
              acceptanceToken: notes.acceptanceToken,
              setupOrderId: orderId,
              setupPaymentId: paymentId,
              amountInr: amount > 0 ? amount : isConcierge ? 7999 : isGrowth ? 3499 : 1499,
              planName: isConcierge ? "Done-For-You Setup" : isGrowth ? "Growth" : "Starter",
              billingPeriod: isConcierge ? "One-time setup + 30 days Growth" : "Monthly",
              customerEmail,
              customerName: notes.customerName || notes.name,
            });
          }
        }
      } else if (eventType === "subscription.activated") {
        const subEntity = payload.payload?.subscription?.entity;
        const subId = subEntity?.id;
        const notes = subEntity?.notes || {};
        const planStr = String(notes.planId || notes.planName || "starter").toLowerCase();
        const isGrowth = planStr.includes("growth") || planStr.includes("pro");

        let resolvedBusinessId = notes.businessId as string | undefined;
        let resolvedUserId = notes.userId as string | undefined;
        const customerEmail = notes.customerEmail || notes.email;

        if (!resolvedBusinessId && notes.contractId) {
          const contract = await prisma.clinicContract.findUnique({
            where: { id: notes.contractId },
            select: { businessId: true, doctorEmail: true, clinicName: true, doctorName: true, doctorPhone: true },
          }).catch(() => null);
          const payEmail = (customerEmail || "").trim().toLowerCase();
          const contractEmail = (contract?.doctorEmail || "").trim().toLowerCase();
          if (contract?.businessId && (!payEmail || !contractEmail || payEmail === contractEmail)) {
            resolvedBusinessId = contract.businessId;
          }
        }

        if (!resolvedBusinessId && !resolvedUserId && customerEmail) {
          let existingUser = await prisma.user.findUnique({ where: { email: customerEmail } }).catch(() => null);
          if (!existingUser) {
            existingUser = await prisma.user.create({
              data: {
                email: customerEmail,
                name: notes.customerName || "Business Owner",
                role: "OWNER",
                plan: isGrowth ? "GROWTH" : "STARTER",
              },
            }).catch(() => null);
          }
          if (existingUser) resolvedUserId = existingUser.id;
        }

        if (!resolvedBusinessId && resolvedUserId) {
          const biz = await prisma.business.findFirst({
            where: { ownerId: resolvedUserId },
            select: { id: true },
          }).catch(() => null);
          if (biz) {
            resolvedBusinessId = biz.id;
          } else {
            const newBiz = await prisma.business.create({
              data: {
                name: notes.businessName || `${notes.customerName || "My"}'s Clinic`,
                slug: `biz-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
                industry: "Healthcare & Clinics",
                ownerId: resolvedUserId,
                phone: notes.customerPhone || null,
                email: customerEmail || null,
                onboardingStep: 1,
                onboardingComplete: false,
              },
            }).catch(() => null);
            if (newBiz) resolvedBusinessId = newBiz.id;
          }
        }

        if (resolvedBusinessId) {
          if (isGrowth) {
            await provisionGrowth(resolvedBusinessId, { userId: resolvedUserId, orderId: subId, source: "RAZORPAY" });
          } else {
            await provisionStarter(resolvedBusinessId, { userId: resolvedUserId, orderId: subId, source: "RAZORPAY" });
          }

          await this.deliverClinicOnboardingKit({
            businessId: resolvedBusinessId,
            contractId: notes.contractId,
            acceptanceToken: notes.acceptanceToken,
            subscriptionId: subId,
            amountInr: isGrowth ? 3499 : 1499,
            planName: isGrowth ? "Growth" : "Starter",
            billingPeriod: "Monthly",
            customerEmail,
            customerName: notes.customerName || notes.name,
          });
        }
      } else if (eventType === "subscription.cancelled") {
        const subId = payload.payload?.subscription?.entity?.id;
        if (subId) {
          await prisma.subscription.updateMany({
            where: { providerSubscriptionId: subId },
            data: { status: SUBSCRIPTION_STATES.CANCELLED, cancelledAt: new Date() },
          });
        }
      } else if (eventType === "payment.failed") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderId = paymentEntity?.order_id;
        const subId = paymentEntity?.subscription_id || payload.payload?.subscription?.entity?.id;
        const paymentId = paymentEntity?.id;
        const notes = paymentEntity?.notes || payload.payload?.order?.entity?.notes || {};
        const providerId = subId || orderId;

        let updatedCount = 0;
        if (providerId) {
          const res = await prisma.subscription.updateMany({
            where: { providerSubscriptionId: providerId },
            data: { status: SUBSCRIPTION_STATES.PAYMENT_FAILED },
          });
          updatedCount = res?.count ?? 0;
        }
        if (updatedCount === 0 && notes.businessId) {
          await prisma.subscription.updateMany({
            where: { businessId: String(notes.businessId) },
            data: { status: SUBSCRIPTION_STATES.PAYMENT_FAILED },
          });
        }

        await sendTelegramAlert({
          eventType: "PAYMENT_FAILED",
          clinicName: notes.businessName || notes.customerName || "Unknown Clinic",
          phone: notes.customerPhone || paymentEntity?.contact || null,
          email: notes.customerEmail || paymentEntity?.email || null,
          detectedProblem:
            paymentEntity?.error_description ||
            "Razorpay payment.failed webhook received — subscription marked PAYMENT_FAILED",
          metadata: {
            OrderId: orderId,
            PaymentId: paymentId,
            SubscriptionId: subId,
            ErrorCode: paymentEntity?.error_code,
          },
        }).catch(() => null);
      } else if (eventType === "subscription.halted") {
        const subEntity = payload.payload?.subscription?.entity;
        const subId = subEntity?.id;
        const notes = subEntity?.notes || {};

        let haltedUpdatedCount = 0;
        if (subId) {
          const res = await prisma.subscription.updateMany({
            where: { providerSubscriptionId: subId },
            data: { status: SUBSCRIPTION_STATES.PAST_DUE },
          });
          haltedUpdatedCount = res?.count ?? 0;
        }
        if (haltedUpdatedCount === 0 && notes.businessId) {
          await prisma.subscription.updateMany({
            where: { businessId: String(notes.businessId) },
            data: { status: SUBSCRIPTION_STATES.PAST_DUE },
          });
        }

        await sendTelegramAlert({
          eventType: "PAYMENT_FAILED",
          clinicName: notes.businessName || notes.customerName || "Unknown Clinic",
          phone: notes.customerPhone || null,
          email: notes.customerEmail || notes.email || null,
          detectedProblem: "Razorpay subscription.halted — renewal failed; marked PAST_DUE",
          metadata: {
            SubscriptionId: subId,
            PlanId: notes.planId,
          },
        }).catch(() => null);
      }

      // Mark Event PROCESSED
      await prisma.webhookEvent.update({
        where: { eventId },
        data: { status: "PROCESSED" },
      });
    } catch (err: any) {
      console.error(`[WebhookWorker] Failed processing event ${eventId}:`, err);
      await prisma.webhookEvent.update({
        where: { eventId },
        data: { status: "FAILED" },
      });
      throw err;
    }
  }

  /**
   * Auto-provisions default clinic WorkingHours & Service if missing, updates ClinicContract,
   * generates /book/[slug] + QR standee kit, emails onboarding kit, and alerts founder on Telegram.
   */
  private static async deliverClinicOnboardingKit(params: {
    businessId: string;
    contractId?: string;
    acceptanceToken?: string;
    setupOrderId?: string;
    setupPaymentId?: string;
    subscriptionId?: string;
    amountInr?: number;
    planName?: string;
    billingPeriod?: string;
    customerEmail?: string;
    customerName?: string;
  }) {
    try {
      const biz = await prisma.business.findUnique({
        where: { id: params.businessId },
        include: { workingHours: true, services: true },
      }).catch(() => null);

      if (!biz) return;

      // 1. Seed default WorkingHours (MON-SUN using canonical 3-letter keys) if none exist
      if (!biz.workingHours || biz.workingHours.length === 0) {
        const defaultDays = [
          { day: "MON", isOpen: true },
          { day: "TUE", isOpen: true },
          { day: "WED", isOpen: true },
          { day: "THU", isOpen: true },
          { day: "FRI", isOpen: true },
          { day: "SAT", isOpen: true },
          { day: "SUN", isOpen: false },
        ];
        for (const item of defaultDays) {
          await prisma.workingHours.create({
            data: {
              businessId: biz.id,
              day: item.day,
              openTime: "09:00",
              closeTime: "20:00",
              isOpen: item.isOpen,
            },
          }).catch(() => null);
        }
      }

      // 2. Seed default OPD Consultation service if none exist
      if (!biz.services || biz.services.length === 0) {
        await prisma.service.create({
          data: {
            businessId: biz.id,
            name: "OPD Consultation",
            description: "In-clinic doctor consultation",
            price: 500,
            duration: 20,
            isActive: true,
          },
        }).catch(() => null);
      }

      // 3. Update ClinicContract if linked (verify email & business ownership binding first)
      if (params.contractId || params.acceptanceToken) {
        const whereClause = params.contractId
          ? { id: params.contractId }
          : { acceptanceToken: params.acceptanceToken! };
        const contract = await prisma.clinicContract
          .findFirst({
            where: whereClause,
            select: { id: true, doctorEmail: true, businessId: true },
          })
          .catch(() => null);

        if (contract) {
          const payEmail = (params.customerEmail || "").trim().toLowerCase();
          const contractEmail = (contract.doctorEmail || "").trim().toLowerCase();
          const emailMatches = !payEmail || !contractEmail || payEmail === contractEmail;
          const businessMatches = !contract.businessId || contract.businessId === biz.id;

          if (emailMatches && businessMatches) {
            await prisma.clinicContract.updateMany({
              where: {
                id: contract.id,
                OR: [{ businessId: null }, { businessId: biz.id }],
              },
              data: {
                businessId: biz.id,
                status: "PROVISIONED",
                ...(params.setupOrderId ? { setupOrderId: params.setupOrderId } : {}),
                ...(params.setupPaymentId ? { setupPaymentId: params.setupPaymentId } : {}),
                ...(params.subscriptionId ? { subscriptionId: params.subscriptionId } : {}),
              },
            }).catch(() => null);
          } else {
            console.warn(
              `[WebhookQueue] Refused to bind contract ${contract.id} to business ${biz.id} due to email/business mismatch.`
            );
          }
        }
      }

      const baseUrl = process.env.NEXTAUTH_URL || "https://docodo.in";
      const bookingUrl = `${baseUrl}/book/${biz.slug}`;
      const qrSvg = generateClinicQrStandeeSvg(bookingUrl, biz.name);

      const safeBizName = biz.name
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

      // 4. Email onboarding kit + QR standee + itemized B2B SaaS receipt
      const recipientEmail = params.customerEmail || biz.email;
      const receiptData = createSaasReceiptData({
        planName: params.planName || "Docodo Clinical OS",
        billingPeriod: params.billingPeriod || "Monthly",
        amountInr: params.amountInr ?? 1499,
        razorpayOrderId: params.setupOrderId || params.subscriptionId || `order_${biz.id}`,
        razorpayPaymentId: params.setupPaymentId || params.subscriptionId || `pay_${biz.id}`,
        customerName: params.customerName || "Doctor / Practice Owner",
        customerEmail: recipientEmail || undefined,
        businessName: biz.name,
      });
      const receiptHtml = renderSaasReceiptHtml(receiptData);

      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey && recipientEmail) {
        const resend = new Resend(resendKey);
        await resend.emails.send({
          from: process.env.OUTREACH_FROM_EMAIL || "Docodo Onboarding <welcome@docodo.in>",
          to: [recipientEmail],
          subject: `Your Clinic is Live on Docodo! Receipt #${receiptData.invoiceNumber} & QR Kit (${biz.name})`,
          html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
            <h2>Welcome to Docodo, ${safeBizName}!</h2>
            <p>Your clinic booking page is live:</p>
            <p><a href="${bookingUrl}">${bookingUrl}</a></p>
            <p>Attached below is your printable counter QR standee (0% booking commission, direct UPI) and your itemized B2B SaaS tax receipt.</p>
            <div>${qrSvg}</div>
            <div style="margin-top:24px;">${receiptHtml}</div>
          </div>`,
        }).catch(() => null);
      }

      // 5. Instant Telegram Founder Delivery Confirmation
      await sendTelegramAlert({
        eventType: "PAYMENT_AND_DELIVERY",
        clinicName: biz.name,
        phone: biz.phone,
        email: recipientEmail,
        detectedProblem: `Booking page live at ${bookingUrl}`,
        metadata: {
          AmountPaid: params.amountInr ? `₹${params.amountInr}` : "Subscription Activated",
          BookingURL: bookingUrl,
        },
      }).catch(() => null);
    } catch (err) {
      console.warn("[WebhookQueue] Clinic onboarding kit delivery notice:", err);
    }
  }
}
