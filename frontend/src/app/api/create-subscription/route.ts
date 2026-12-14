import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { razorpay } from "@/lib/razorpay";
import { auth } from "@/lib/auth";
import { resolvePlan } from "@/lib/plans-config";

export const dynamic = "force-dynamic";

const CreateSubscriptionSchema = z.object({
  planId: z.enum(["starter", "growth"]),
  razorpayPlanId: z.string().optional(),
  contractId: z.string().optional(),
  acceptanceToken: z.string().optional(),
  businessId: z.string().optional(),
  businessName: z.string().optional().default(""),
  customerEmail: z.string().optional().default(""),
  customerPhone: z.string().optional().default(""),
  customerName: z.string().optional().default(""),
  totalCount: z.number().int().min(1).max(120).optional().default(120),
});

/**
 * Creates a Razorpay Recurring Subscription for monthly clinic maintenance
 * (Starter ₹999/mo or Growth ₹2,499/mo), separate from the one-time ₹4,999 Setup Fee.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const plan = resolvePlan(data.planId);
    const session = await auth();
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_docodo";

    const razorpayPlanId =
      data.razorpayPlanId ||
      (data.planId === "growth"
        ? process.env.RAZORPAY_GROWTH_PLAN_ID || "plan_docodo_growth_2499"
        : process.env.RAZORPAY_STARTER_PLAN_ID || "plan_docodo_starter_999");

    const notes: Record<string, string> = {
      planId: plan.id,
      planName: plan.name,
      billingStage: "MONTHLY_MAINTENANCE",
      contractId: data.contractId || "",
      acceptanceToken: data.acceptanceToken || "",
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
        error: err.message || "Failed to create Razorpay maintenance subscription",
        description: err.description,
      },
      { status: err.statusCode || 500 }
    );
  }
}
