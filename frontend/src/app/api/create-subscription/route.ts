import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { razorpay } from "@/lib/razorpay";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolvePlan } from "@/lib/plans-config";
import { checkRateLimitAsync } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const CreateSubscriptionSchema = z.object({
  planId: z.enum(["starter", "growth"]),
  razorpayPlanId: z.string().optional(),
  contractId: z.string().optional(),
  acceptanceToken: z.string().optional(),
  businessId: z.string().optional(),
  businessName: z.string().optional().default(""),
  customerEmail: z.string().email("Invalid customer email address").optional().or(z.literal("")),
  customerPhone: z.string().optional().default(""),
  customerName: z.string().optional().default(""),
  totalCount: z.number().int().min(1).max(120).optional().default(120),
});

/**
 * Creates a Razorpay Recurring Subscription for monthly clinic maintenance
 * (Starter ₹1,499/mo or Growth ₹3,499/mo), separate from the one-time ₹7,999 Setup Fee.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rateCheck = await checkRateLimitAsync(`create_sub:${session.user.id}:${ip}`, {
      maxTokens: 15,
      intervalMs: 15 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many subscription requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = CreateSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.businessId) {
      const business = await prisma.business.findUnique({
        where: { id: data.businessId },
        select: { ownerId: true },
      });
      if (!business || business.ownerId !== session.user.id) {
        return NextResponse.json(
          { error: "Forbidden: you do not own this business" },
          { status: 403 }
        );
      }
    }

    const plan = resolvePlan(data.planId);
    const keyId =
      process.env.RAZORPAY_KEY_ID ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      (process.env.NODE_ENV !== "production" ? "rzp_test_docodo" : "");

    if (!keyId) {
      return NextResponse.json(
        { error: "RAZORPAY_KEY_ID is not configured on the server" },
        { status: 500 }
      );
    }

    const expectedRazorpayPlanId =
      data.planId === "growth"
        ? process.env.RAZORPAY_GROWTH_PLAN_ID ||
          (process.env.NODE_ENV !== "production" ? "plan_docodo_growth_3499" : "")
        : process.env.RAZORPAY_STARTER_PLAN_ID ||
          (process.env.NODE_ENV !== "production" ? "plan_docodo_starter_1499" : "");

    if (!expectedRazorpayPlanId) {
      return NextResponse.json(
        { error: "Razorpay subscription plan ID is not configured on the server" },
        { status: 500 }
      );
    }

    if (data.razorpayPlanId && data.razorpayPlanId !== expectedRazorpayPlanId) {
      return NextResponse.json(
        { error: "Invalid razorpayPlanId override" },
        { status: 400 }
      );
    }

    let verifiedAcceptanceToken = "";
    if (data.contractId) {
      const contract = await prisma.clinicContract.findUnique({
        where: { id: data.contractId },
        select: { id: true, doctorEmail: true, status: true, acceptanceToken: true },
      });
      if (!contract) {
        return NextResponse.json(
          { error: "Invalid contractId specified for subscription" },
          { status: 400 }
        );
      }
      const callerEmail = (data.customerEmail || session.user.email || "").trim().toLowerCase();
      if (!callerEmail || !contract.doctorEmail || contract.doctorEmail.trim().toLowerCase() !== callerEmail) {
        return NextResponse.json(
          { error: "Customer email does not match contract record" },
          { status: 403 }
        );
      }
      verifiedAcceptanceToken = contract.acceptanceToken || "";
    }

    const razorpayPlanId = expectedRazorpayPlanId;

    const notes: Record<string, string> = {
      planId: plan.id,
      planName: plan.name,
      billingStage: "MONTHLY_MAINTENANCE",
      contractId: data.contractId || "",
      acceptanceToken: verifiedAcceptanceToken,
      businessId: data.businessId || "",
      businessName: data.businessName || "",
      customerEmail: data.customerEmail || session?.user?.email || "",
      customerPhone: data.customerPhone || "",
      customerName: data.customerName || session?.user?.name || "",
      userId: session?.user?.id || "",
    };

    const subscription = await razorpay.subscriptions.create({
      plan_id: razorpayPlanId,
      total_count: data.totalCount,
      customer_notify: 1,
      notes,
    });

    return NextResponse.json({
      subscription_id: subscription.id,
      plan_id: plan.id,
      razorpay_plan_id: razorpayPlanId,
      monthly_fee_inr: plan.price,
      status: subscription.status,
      short_url: subscription.short_url || null,
      key_id: keyId,
      notes,
    });
  } catch (error: unknown) {
    console.error("[Razorpay Subscription API] Creation failed:", error);
    const err = error as { statusCode?: number; message?: string; description?: string };
    return NextResponse.json(
      {
        error: "Failed to create Razorpay maintenance subscription",
      },
      { status: err.statusCode && err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500 }
    );
  }
}
