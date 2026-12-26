import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { WebhookQueueManager } from "@/lib/queue/webhook-queue";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function verifyQStashSignature(
  signature: string,
  rawBody: string,
  signingKey: string
): boolean {
  try {
    const parts = signature.split(".");
    if (parts.length !== 3) return false;
    const [headerB64, payloadB64, sigB64] = parts;

    const expectedSig = crypto
      .createHmac("sha256", signingKey)
      .update(`${headerB64}.${payloadB64}`)
      .digest("base64url");

    const expectedBuf = Buffer.from(expectedSig, "utf-8");
    const actualBuf = Buffer.from(sigB64, "utf-8");
    if (
      expectedBuf.length !== actualBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return false;
    }

    const claims = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    );
    if (claims.exp && Date.now() / 1000 > claims.exp) {
      return false;
    }
    if (claims.body) {
      const bodyHash = crypto
        .createHash("sha256")
        .update(rawBody)
        .digest("base64url");
      if (claims.body !== bodyHash) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
    const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;
    const upstashSignature = req.headers.get("upstash-signature");

    if (currentKey || nextKey) {
      if (!upstashSignature) {
        return NextResponse.json(
          { error: "Missing Upstash-Signature header" },
          { status: 401 }
        );
      }
      const validCurrent = currentKey
        ? verifyQStashSignature(upstashSignature, rawBody, currentKey)
        : false;
      const validNext = nextKey
        ? verifyQStashSignature(upstashSignature, rawBody, nextKey)
        : false;

      if (!validCurrent && !validNext) {
        return NextResponse.json(
          { error: "Invalid Upstash-Signature" },
          { status: 401 }
        );
      }
    } else if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "QStash signing keys not configured on server" },
        { status: 500 }
      );
    }

    const body = JSON.parse(rawBody);
    const { eventId, eventType, payload } = body;

    if (!eventId || !eventType || !payload) {
      return NextResponse.json(
        { error: "Missing required job fields: eventId, eventType, payload" },
        { status: 400 }
      );
    }

    await WebhookQueueManager.processWorkerJob({
      eventId: String(eventId),
      eventType: String(eventType),
      payload,
      rawBody,
      attempts: Number(req.headers.get("upstash-retried") || 0) + 1,
    });

    return NextResponse.json({ success: true, eventId }, { status: 200 });
  } catch (error: any) {
    console.error("[QStash Worker] Failed processing webhook job:", error);
    return NextResponse.json(
      { error: error?.message || "Webhook worker execution failed" },
      { status: 500 }
    );
  }
}
