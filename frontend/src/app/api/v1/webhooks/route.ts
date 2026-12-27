import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eventBus, DocodoEventType } from "@/lib/events/event-bus";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("x-docodo-signature");
    const bodyText = await req.text();

    // Verify HMAC signature — fail closed if neither secret is configured.
    const webhookSecret = process.env.DOCODO_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "Webhook secret is not configured" },
        { status: 500 }
      );
    }

    if (!signature) {
      return NextResponse.json({ error: "Missing x-docodo-signature header" }, { status: 401 });
    }
    const expectedSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(bodyText)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSig, "utf-8");
    const receivedBuf = Buffer.from(signature, "utf-8");

    if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
      return NextResponse.json({ error: "Invalid webhook HMAC signature" }, { status: 401 });
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(bodyText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const { eventType, businessId, entityId, data, idempotencyKey } = payload as {
      eventType?: string;
      businessId?: string;
      entityId?: string;
      data?: Record<string, unknown>;
      idempotencyKey?: string;
    };

    if (!eventType || !businessId || !entityId) {
      return NextResponse.json(
        { error: "Missing required fields: eventType, businessId, and entityId are mandatory" },
        { status: 400 }
      );
    }

    // Publish event into Docodo serverless Event Bus
    const executionResults = await eventBus.publish({
      eventType: eventType as DocodoEventType,
      businessId,
      entityId,
      payload: data || {},
      idempotencyKey: idempotencyKey || `wh_${Date.now()}_${entityId}`,
    });

    return NextResponse.json({
      received: true,
      eventType,
      handlersExecuted: executionResults.length,
      results: executionResults,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[API v1 Webhooks Error]", err);
    return NextResponse.json(
      { error: "Failed to process incoming webhook" },
      { status: 500 }
    );
  }
}
