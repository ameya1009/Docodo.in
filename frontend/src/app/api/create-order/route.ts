import { NextRequest, NextResponse } from "next/server";
import { razorpay } from "@/lib/razorpay";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PLANS_CONFIG, PLAN_IDS, resolvePlan } from "@/lib/plans-config";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { sendTelegramAlert } from "@/lib/telegram";

export const dynamic = "force-dynamic";

/**
 * Docodo SaaS Subscription Order Creation Route
 * 
 * In compliance with RBI Payment Aggregator (PA) Guidelines and direct merchant settlement rules:
 * Platform Razorpay orders are RESTRICTED STRICTLY to Docodo platform SaaS subscriptions (/checkout).
 * Customer appointment booking payments CANNOT be routed through Docodo's central account
 * and must be settled directly with merchants (Pay at Venue / Direct Merchant UPI).
 */
export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = await checkRateLimitAsync(`create_order_${ip}`, { maxTokens: 15, intervalMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many order requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetInMs / 1000)) } }
      );
    }

    const keyId =
      process.env.RAZORPAY_KEY_ID ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      (process.env.NODE_ENV !== "production" ? "rzp_test_docodo" : "");

    if (!keyId) {
      return NextResponse.json(
        { error: "RAZORPAY_KEY_ID environment variable is not configured." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { currency = "INR", bookingId, amount, receipt } = body;
    const rawNotes = body?.notes && typeof body.notes === "object" ? body.notes : {};

    // 1. REJECT APPOINTMENT BOOKINGS: RBI PA & Direct Settlement Compliance
    if (bookingId || rawNotes?.bookingId || body.orderType === "booking") {
      return NextResponse.json(
        {
          error:
            "Platform Razorpay account cannot collect customer appointment payments directly under RBI Payment Aggregator Guidelines. Merchant appointments must be settled directly with the business via Pay at Venue or Merchant UPI.",
          compliance: "RBI_PA_DIRECT_SETTLEMENT_MANDATE",
        },
        { status: 400 }
      );
    }

    // 2. REQUIRE VALID SAAS PLAN FOR CENTRAL PLATFORM CHECKOUT
    const planId = rawNotes?.planId || body.planId;
    if (!planId) {
      return NextResponse.json(
        {
          error:
            "Invalid order request: This checkout endpoint is strictly restricted to Docodo SaaS subscriptions. Customer appointments cannot be processed through the platform account.",
        },
        { status: 400 }
      );
    }

    const resolvedPlan = resolvePlan(String(planId));
    const cleanPlanId = String(planId).toLowerCase().trim();
    const isExplicitPaidPlan =
      cleanPlanId.includes("starter") ||
      cleanPlanId.includes("growth") ||
      cleanPlanId.includes("pro") ||
      cleanPlanId.includes("enterprise") ||
      cleanPlanId.includes("setup") ||
      cleanPlanId.includes("concierge");

    if (!isExplicitPaidPlan || resolvedPlan.id === PLAN_IDS.PILOT || resolvedPlan.price <= 0) {
      return NextResponse.json(
        {
          error: "Invalid or free plan selected. Only paid SaaS plans can be ordered via Razorpay.",
        },
        { status: 400 }
      );
    }

    const session = await auth();
    // Never trust arbitrary client-supplied body.userId; only use authenticated session user ID
    const userId = session?.user?.id || "";

    // Verify ownership when caller explicitly provides a businessId
    const requestedBusinessId = typeof body.businessId === "string" ? body.businessId.trim() : "";
    let verifiedBusinessId = "";
    if (requestedBusinessId) {
      if (!userId) {
        return NextResponse.json(
          { error: "Authentication required to associate order with a business." },
          { status: 401 }
        );
      }
      const business = await prisma.business.findUnique({
        where: { id: requestedBusinessId },
        select: { id: true, ownerId: true },
      });
      if (!business || business.ownerId !== userId) {
        return NextResponse.json(
          { error: "Forbidden: you do not own this business." },
          { status: 403 }
        );
      }
      verifiedBusinessId = business.id;
    }

    // Server-side authoritative price lookup (never trust client-supplied amount)
    let authoritativePriceInr = PLANS_CONFIG[resolvedPlan.id].price;
    const contractId = rawNotes?.contractId || body.contractId;
    let verifiedContractId = "";
    if (contractId) {
      const contract = await prisma.clinicContract.findUnique({
        where: { id: String(contractId) },
        select: {
          id: true,
          setupFeeInr: true,
          status: true,
          doctorEmail: true,
          acceptanceToken: true,
        },
      }).catch(() => null);

      if (!contract) {
        return NextResponse.json(
          { error: "Invalid contractId specified for setup order." },
          { status: 400 }
        );
      }
      if (contract.status === "PAID" || contract.status === "PROVISIONED") {
        return NextResponse.json(
          { error: "This contract has already been paid or provisioned." },
          { status: 409 }
        );
      }
      const callerEmail = String(rawNotes?.customerEmail || body.customerEmail || session?.user?.email || "")
        .trim()
        .toLowerCase();
      const callerToken = String(rawNotes?.acceptanceToken || body.acceptanceToken || "").trim();
      const emailMatches =
        Boolean(callerEmail) &&
        Boolean(contract.doctorEmail) &&
        contract.doctorEmail.trim().toLowerCase() === callerEmail;
      const tokenMatches =
        Boolean(callerToken) &&
        Boolean(contract.acceptanceToken) &&
        contract.acceptanceToken === callerToken;

      if (!emailMatches && !tokenMatches) {
        return NextResponse.json(
          { error: "Customer email or acceptance token must match the contract record." },
          { status: 403 }
        );
      }
      verifiedContractId = contract.id;
      if (resolvedPlan.id === PLAN_IDS.CONCIERGE && contract.setupFeeInr > 0) {
        authoritativePriceInr = contract.setupFeeInr;
      }
    }

    const expectedAmountInPaise = Math.round(authoritativePriceInr * 100);
    if (amount !== undefined && amount !== null) {
      const clientAmountInPaise = Number(amount);
      if (!clientAmountInPaise || isNaN(clientAmountInPaise) || clientAmountInPaise < 100) {
        return NextResponse.json(
          { error: "Invalid amount. Minimum amount is 100 paise (₹1.00)." },
          { status: 400 }
        );
      }
      if (Math.round(clientAmountInPaise) !== expectedAmountInPaise) {
        return NextResponse.json(
          {
            error: `Amount mismatch: expected ${expectedAmountInPaise} paise for plan ${resolvedPlan.id}.`,
          },
          { status: 400 }
        );
      }
    }

    // Explicitly allowlist safe metadata keys — never spread raw client notes or accept
    // unverified businessId / contractId / acceptanceToken from client notes.
    const notes: Record<string, string> = {
      planId: resolvedPlan.id,
      planName: String(rawNotes.planName || body.planName || resolvedPlan.name).slice(0, 100),
      customerEmail: String(rawNotes.customerEmail || body.customerEmail || session?.user?.email || "").slice(0, 150),
      customerPhone: String(rawNotes.customerPhone || body.customerPhone || "").slice(0, 30),
      customerName: String(rawNotes.customerName || body.customerName || session?.user?.name || "").slice(0, 120),
      businessName: String(rawNotes.businessName || body.businessName || "").slice(0, 150),
      userId: userId || "",
      ...(rawNotes.billingStage === "SETUP_FEE" ? { billingStage: "SETUP_FEE" } : {}),
      ...(verifiedBusinessId ? { businessId: verifiedBusinessId } : {}),
      ...(verifiedContractId ? { contractId: verifiedContractId } : {}),
    };

    const orderOptions = {
      amount: expectedAmountInPaise,
      currency: String(currency || "INR").toUpperCase(),
      receipt: (receipt || `rcpt_plan_${Date.now()}`).slice(0, 40),
      notes: notes,
    };

    const order = await razorpay.orders.create(orderOptions);

    void sendTelegramAlert({
      eventType: "CHECKOUT_STARTED",
      clinicName: notes.businessName || notes.customerName || "Docodo Clinic Lead",
      phone: notes.customerPhone || null,
      email: notes.customerEmail || null,
      metadata: {
        planId: resolvedPlan.id,
        planName: notes.planName,
        amountInr: authoritativePriceInr,
        orderId: order.id,
      },
    }).catch((err) => {
      console.warn("[Telegram Alert] CHECKOUT_STARTED failed:", err);
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
      receipt: order.receipt,
      notes: order.notes,
      plan_id: planId,
      customer_name: notes.customerName,
      customer_email: notes.customerEmail,
      customer_phone: notes.customerPhone,
    });
  } catch (error: any) {
    console.error("[Razorpay API] Order creation failed:", error);
    const status = error?.statusCode && error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 500;
    return NextResponse.json(
      {
        error: "Failed to create Razorpay subscription order",
      },
      { status }
    );
  }
}
