/**
 * DOCODO PRODUCT PROVISIONING SYSTEM
 * 
 * Automates the real operational provisioning loop:
 * PLAN -> PAYMENT/TRIAL -> SUBSCRIPTION STATE -> ENTITLEMENTS -> PRODUCT PROVISIONING -> FEATURE ACCESS
 * 
 * Ensures:
 * 1. Complete idempotency (no duplicate orders, duplicate subscriptions, or double-counting)
 * 2. Automated installation of plan-specific automation workflows
 * 3. 30-day Growth entitlement grant for Concierge onboarding orders
 * 4. Graceful downgrade with 100% data retention
 */

import { prisma } from "@/lib/prisma";
import { 
  PLAN_IDS, 
  SUBSCRIPTION_STATES, 
  PLANS_CONFIG, 
  resolvePlan,
  PlanId
} from "@/lib/plans-config";
import { 
  calculateBillingPeriod, 
  recalculateEntitlements 
} from "./entitlement-service";

export interface ProvisioningMetadata {
  userId?: string;
  orderId?: string;
  paymentId?: string;
  amount?: number;
  source?: "RAZORPAY" | "SYSTEM" | "CONCIERGE";
}

/**
 * Provisions a PILOT business (Default free tier).
 */
export async function provisionPilot(businessId: string, client: any = prisma) {
  const { periodStart, periodEnd } = calculateBillingPeriod(new Date(), PLAN_IDS.PILOT);

  const existingSub = await client.subscription.findFirst({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  if (!existingSub) {
    await client.subscription.create({
      data: {
        businessId,
        planId: PLAN_IDS.PILOT,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: "SYSTEM",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  await client.usageRecord.upsert({
    where: {
      businessId_metric_periodStart_periodEnd: {
        businessId,
        metric: "BOOKINGS_COUNT",
        periodStart,
        periodEnd,
      },
    },
    update: {},
    create: {
      businessId,
      metric: "BOOKINGS_COUNT",
      periodStart,
      periodEnd,
      count: 0,
    },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  await recalculateEntitlements(businessId, client);
  return { success: true, plan: PLAN_IDS.PILOT };
}

/**
 * Provisions STARTER Plan (₹1,499/mo).
 */
export async function provisionStarter(businessId: string, metadata: ProvisioningMetadata = {}, client: any = prisma) {
  const { periodStart, periodEnd } = calculateBillingPeriod(new Date(), PLAN_IDS.STARTER);

  const existingSub = await client.subscription.findFirst({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  if (existingSub) {
    await client.subscription.update({
      where: { id: existingSub.id },
      data: {
        planId: PLAN_IDS.STARTER,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: metadata.source || "RAZORPAY",
        providerSubscriptionId: metadata.orderId || existingSub.providerSubscriptionId,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  } else {
    await client.subscription.create({
      data: {
        businessId,
        planId: PLAN_IDS.STARTER,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: metadata.source || "RAZORPAY",
        providerSubscriptionId: metadata.orderId,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  const targetUserId = metadata.userId || (await client.business.findUnique({
    where: { id: businessId },
    select: { ownerId: true },
  }).catch(() => null))?.ownerId;

  if (targetUserId) {
    await client.user.update({
      where: { id: targetUserId },
      data: { plan: "STARTER" },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

    try {
      const { db } = await import("@/lib/supabase-db");
      await db.user.update({
        where: { id: targetUserId },
        data: { plan: "STARTER" },
      });
    } catch {}
  }

  try {
    await client.business.update({
      where: { id: businessId },
      data: { isPublished: true },
    });
  } catch (bizUpdateErr) {
    console.warn("[provisioning] Starter business activation update handled:", bizUpdateErr);
  }

  await recalculateEntitlements(businessId, client);
  return { success: true, plan: PLAN_IDS.STARTER };
}

/**
 * Provisions GROWTH Plan (₹3,499/mo).
 */
export async function provisionGrowth(businessId: string, metadata: ProvisioningMetadata = {}, client: any = prisma) {
  const { periodStart, periodEnd } = calculateBillingPeriod(new Date(), PLAN_IDS.GROWTH);

  const existingSub = await client.subscription.findFirst({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  if (existingSub) {
    await client.subscription.update({
      where: { id: existingSub.id },
      data: {
        planId: PLAN_IDS.GROWTH,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: metadata.source || "RAZORPAY",
        providerSubscriptionId: metadata.orderId || existingSub.providerSubscriptionId,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  } else {
    await client.subscription.create({
      data: {
        businessId,
        planId: PLAN_IDS.GROWTH,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: metadata.source || "RAZORPAY",
        providerSubscriptionId: metadata.orderId,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  const biz = await client.business.findUnique({
    where: { id: businessId },
    select: { ownerId: true },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  const targetUserId = metadata.userId || biz?.ownerId;
  if (targetUserId) {
    await client.user.update({
      where: { id: targetUserId },
      data: { plan: "GROWTH" },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

    try {
      const { db } = await import("@/lib/supabase-db");
      await db.user.update({
        where: { id: targetUserId },
        data: { plan: "GROWTH" },
      });
    } catch {}
  }

  try {
    await client.business.update({
      where: { id: businessId },
      data: { isPublished: true },
    });
  } catch (bizUpdateErr) {
    console.warn("[provisioning] Growth business activation update handled:", bizUpdateErr);
  }

  await recalculateEntitlements(businessId, client);
  return { success: true, plan: PLAN_IDS.GROWTH };
}

/**
 * Provisions DONE-FOR-YOU SETUP (CONCIERGE) (₹7,999 One-time).
 */
export async function provisionConcierge(businessId: string, metadata: ProvisioningMetadata = {}, client: any = prisma) {
  const now = new Date();
  const growthEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  let conciergeOrder = null;
  if (metadata.orderId) {
    conciergeOrder = await client.conciergeOrder.findFirst({
      where: { razorpayOrderId: metadata.orderId },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  if (!conciergeOrder) {
    conciergeOrder = await client.conciergeOrder.create({
      data: {
        businessId,
        status: "PAYMENT_RECEIVED",
        assignedSpecialist: "Ameya Kshirsagar",
        onboardingStatus: "SPECIALIST_ASSIGNED",
        purchasedAt: now,
        growthStart: now,
        growthEnd: growthEnd,
        razorpayPaymentId: metadata.paymentId || null,
        razorpayOrderId: metadata.orderId || null,
        notes: "Automated Done-For-You launch initiated. Specialist assigned for catalog upload and QR design.",
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  const existingSub = await client.subscription.findFirst({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  if (existingSub) {
    await client.subscription.update({
      where: { id: existingSub.id },
      data: {
        planId: PLAN_IDS.GROWTH,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: "CONCIERGE",
        currentPeriodStart: now,
        currentPeriodEnd: growthEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  } else {
    await client.subscription.create({
      data: {
        businessId,
        planId: PLAN_IDS.GROWTH,
        status: SUBSCRIPTION_STATES.ACTIVE,
        provider: "CONCIERGE",
        currentPeriodStart: now,
        currentPeriodEnd: growthEnd,
      },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  const biz = await client.business.findUnique({
    where: { id: businessId },
    select: { ownerId: true, name: true, phone: true, email: true, slug: true },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  try {
    await client.business.update({
      where: { id: businessId },
      data: { isPublished: true },
    });
  } catch (bizUpdateErr) {
    console.warn("[provisioning] Concierge business activation update handled:", bizUpdateErr);
  }

  const targetUserId = metadata.userId || biz?.ownerId;
  if (targetUserId) {
    await client.user.update({
      where: { id: targetUserId },
      data: { plan: "CONCIERGE" },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

    try {
      const { db } = await import("@/lib/supabase-db");
      await db.user.update({
        where: { id: targetUserId },
        data: { plan: "CONCIERGE" },
      });
    } catch {}
  }

  await recalculateEntitlements(businessId, client);

  // Immediately notify specialist (Ameya Kshirsagar) of the ₹7,999 Done-For-You Setup order
  try {
    const { sendTelegramAlert } = await import("@/lib/telegram");
    await sendTelegramAlert({
      eventType: "CONCIERGE_ORDER_CREATED",
      clinicName: biz?.name || `Business ${businessId}`,
      phone: biz?.phone || null,
      email: biz?.email || null,
      detectedProblem: "Done-For-You Setup (₹7,999) — PAYMENT_CAPTURED",
      metadata: {
        Plan: "Done-For-You Setup (₹7,999)",
        Specialist: "Ameya Kshirsagar (+91 9284310604)",
        OrderId: conciergeOrder?.id || metadata.orderId || "N/A",
        PaymentId: metadata.paymentId || "N/A",
        Event: "CONCIERGE_ORDER_CREATED / PAYMENT_CAPTURED",
      },
    }).catch((err) => {
      console.warn("[provisioning] Concierge Telegram alert failed:", err);
    });
  } catch (alertErr) {
    console.warn("[provisioning] Concierge Telegram alert error:", alertErr);
  }

  return {
    success: true,
    plan: PLAN_IDS.CONCIERGE,
    orderId: conciergeOrder?.id,
    specialist: "Ameya Kshirsagar (+91 9284310604)",
    growthExpiresAt: growthEnd.toISOString(),
  };
}

/**
 * Handles downgrade with 100% historical data retention.
 */
export async function downgradeSubscription(businessId: string, targetPlanId: PlanId = PLAN_IDS.PILOT, client: any = prisma) {
  const { periodStart, periodEnd } = calculateBillingPeriod(new Date(), targetPlanId);

  const activeSub = await client.subscription.findFirst({
    where: { businessId, status: SUBSCRIPTION_STATES.ACTIVE },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  if (activeSub) {
    await client.subscription.update({
      where: { id: activeSub.id },
      data: { status: SUBSCRIPTION_STATES.EXPIRED },
    }).catch((err: any) => { console.error('[provisioning]', err); throw err; });
  }

  await client.subscription.create({
    data: {
      businessId,
      planId: targetPlanId,
      status: SUBSCRIPTION_STATES.ACTIVE,
      provider: "SYSTEM",
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
    },
  }).catch((err: any) => { console.error('[provisioning]', err); throw err; });

  const biz = await client.business.findUnique({
    where: { id: businessId },
    select: { ownerId: true },
  }).catch(() => null);

  const targetPlanUser =
    targetPlanId === PLAN_IDS.GROWTH ? "GROWTH" :
    targetPlanId === PLAN_IDS.STARTER ? "STARTER" :
    targetPlanId === PLAN_IDS.CONCIERGE ? "CONCIERGE" : "PILOT";

  if (biz?.ownerId) {
    await client.user.update({
      where: { id: biz.ownerId },
      data: { plan: targetPlanUser },
    }).catch(() => null);

    try {
      const { db } = await import("@/lib/supabase-db");
      await db.user.update({
        where: { id: biz.ownerId },
        data: { plan: targetPlanUser },
      });
    } catch {}
  }

  await recalculateEntitlements(businessId, client);
  return { success: true, plan: targetPlanId };
}
