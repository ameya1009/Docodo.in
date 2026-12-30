import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { generateAIResponse } from "@/lib/engines/ai-engine";
import { DocodoBackendAPI } from "@/lib/api-client";
import { sendAdminNotification } from "@/lib/notifications";
import { detectHumanTakeoverIntent, sendTelegramAlert } from "@/lib/telegram";
import { hasFeature } from "@/lib/services/entitlement-service";
import { FEATURE_KEYS } from "@/lib/plans-config";

export const dynamic = "force-dynamic";

/**
 * Meta WhatsApp Cloud API Two-Way Inbound Webhook Receiver & AI Auto-Responder
 * Handles webhook verification handshake and processes inbound customer messages/replies
 * with zero-cost multilingual AI fallback, live conversation threads, and human handoff.
 */

function maskPhone(phone?: string | null): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 4) return "***";
  return `***${digits.slice(-4)}`;
}

// 1. GET: Webhook verification handshake with Meta Cloud Graph API
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (!verifyToken) {
    console.error("[WhatsApp Webhook] WHATSAPP_VERIFY_TOKEN environment variable is not configured.");
    return NextResponse.json(
      { error: "WHATSAPP_VERIFY_TOKEN is not configured on server" },
      { status: 500 }
    );
  }

  const expectedBuf = Buffer.from(verifyToken, "utf-8");
  const receivedBuf = Buffer.from(token || "", "utf-8");
  const tokenMatches =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (mode === "subscribe" && tokenMatches) {
    console.log("[WhatsApp Webhook] Handshake verified successfully");
    return new Response(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Verification token mismatch" }, { status: 403 });
}

// 2. POST: Inbound customer message processing & AI response pipeline
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    if (appSecret) {
      const signatureHeader = request.headers.get("x-hub-signature-256") || "";
      const expectedHex = crypto
        .createHmac("sha256", appSecret)
        .update(rawBody)
        .digest("hex");
      const expectedSig = `sha256=${expectedHex}`;

      const expectedBuf = Buffer.from(expectedSig, "utf-8");
      const receivedBuf = Buffer.from(signatureHeader, "utf-8");

      const isValid =
        expectedBuf.length === receivedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, receivedBuf);

      if (!isValid) {
        console.error("[WhatsApp Webhook] Invalid X-Hub-Signature-256 header.");
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
      }
    } else if (process.env.NODE_ENV === "production") {
      console.error("[WhatsApp Webhook] WHATSAPP_APP_SECRET is not configured in production.");
      return NextResponse.json({ error: "WHATSAPP_APP_SECRET is not configured on server" }, { status: 500 });
    }

    const body = JSON.parse(rawBody);

    const entry = body.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    if (!message) {
      // Status update (delivered, read, etc.)
      return NextResponse.json({ status: "ACK" }, { status: 200 });
    }

    const fromPhone = String(message.from || ""); // Sender's WhatsApp phone number
    const fromDigits = fromPhone.replace(/\D/g, "");
    const messageBody = String(message.text?.body || message.button?.text || "");
    const messageId = message.id;
    const receiverPhone = value?.metadata?.display_phone_number?.replace(/[^0-9]/g, "") || "";

    if (!messageBody.trim()) {
      return NextResponse.json({ status: "ACK" }, { status: 200 });
    }

    console.log(`[WhatsApp Webhook] Inbound message from ${maskPhone(fromPhone)} to ${maskPhone(receiverPhone)} (length=${messageBody.length})`);

    // Match business by receiver phone first for multi-tenant isolation
    let business = null;
    if (receiverPhone.length >= 10) {
      business = await prisma.business.findFirst({
        where: {
          OR: [
            { whatsapp: { contains: receiverPhone.slice(-10) } },
            { phone: { contains: receiverPhone.slice(-10) } },
          ],
        },
        include: {
          services: { where: { isActive: true } },
          workingHours: true,
          knowledgeBases: { where: { isActive: true } },
        },
      });
    }

    if (!business) {
      console.warn(`[WhatsApp Webhook] No registered business matched for receiver phone: ${maskPhone(receiverPhone || fromPhone)}`);
      return NextResponse.json({ status: "UNMATCHED_BUSINESS" }, { status: 200 });
    }

    // Idempotency guard: skip duplicate Meta webhook retries
    if (messageId && typeof prisma.whatsAppLog?.findFirst === "function") {
      const existingLog = await prisma.whatsAppLog.findFirst({
        where: { businessId: business.id, externalId: messageId },
        select: { id: true },
      }).catch(() => null);
      if (existingLog) {
        return NextResponse.json({ status: "DUPLICATE_IGNORED" }, { status: 200 });
      }
    }

    // 1. Upsert Conversation Thread
    const conversation = await prisma.conversation.upsert({
      where: {
        businessId_customerPhone: {
          businessId: business.id,
          customerPhone: fromPhone,
        },
      },
      update: {
        lastMessageAt: new Date(),
        unreadCount: { increment: 1 },
      },
      create: {
        businessId: business.id,
        customerPhone: fromPhone,
        lastMessageAt: new Date(),
        unreadCount: 1,
      },
    });

    // 2. Save Customer's Incoming Message
    await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        sender: "CUSTOMER",
        text: messageBody,
        externalId: messageId,
        status: "DELIVERED",
      },
    });

    // 3. Log interaction in WhatsAppLog
    await prisma.whatsAppLog.create({
      data: {
        businessId: business.id,
        recipient: fromPhone,
        messageType: "INBOUND_REPLY",
        content: messageBody,
        status: "READ",
        externalId: messageId,
      },
    });

    // 3.5. DPDP Act 2023 Compliance: Handle Opt-Out keywords (STOP, UNSUBSCRIBE, OPT OUT)
    const normalizedBody = messageBody.trim().toUpperCase();
    const isOptOutRequest =
      normalizedBody === "STOP" ||
      normalizedBody === "UNSUBSCRIBE" ||
      normalizedBody === "OPT OUT" ||
      normalizedBody === "OPT-OUT" ||
      normalizedBody === "OPTOUT";

    if (isOptOutRequest) {
      console.log(`[WhatsApp Webhook] Opt-out requested by ${maskPhone(fromPhone)} for business ${business.id}`);

      // Mark customer as opted out (require >=10 digits to prevent cross-tenant match)
      if (fromDigits.length >= 10) {
        await prisma.customer.updateMany({
          where: {
            businessId: business.id,
            phone: { contains: fromDigits.slice(-10) },
          },
          data: {
            optedOut: true,
            optOutAt: new Date(),
          },
        });
      }

      // Record in OptOutLog audit trail
      await prisma.optOutLog.create({
        data: {
          businessId: business.id,
          customerPhone: fromPhone,
          channel: "WHATSAPP",
          reason: messageBody.trim(),
        },
      });

      // Also pause bot in conversation so no further automated messages are dispatched
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { isBotPaused: true },
      });

      const optOutConfirmation = `You have been successfully unsubscribed from automated appointment notifications from ${business.name} in compliance with the DPDP Act 2023. You will receive no further automated messages. Reply 'START' if you ever wish to opt back in.`;

      // Record confirmation message in chat thread
      await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          sender: "BOT",
          text: optOutConfirmation,
          status: "SENT",
        },
      });

      // Dispatch single final confirmation via WhatsApp
      await DocodoBackendAPI.dispatchWhatsAppMessage({
        businessId: business.id,
        recipientPhone: fromPhone,
        messageType: "BROADCAST",
        customMessage: optOutConfirmation,
      }).catch((err) => {
        console.warn("[WhatsApp Webhook] Opt-out confirmation dispatch notice:", err);
      });

      return NextResponse.json({ status: "OPTED_OUT_SUCCESS" }, { status: 200 });
    }

    // Check if customer is currently opted-out; if so, halt future automated messages
    const customer =
      fromDigits.length >= 10
        ? await prisma.customer.findFirst({
            where: {
              businessId: business.id,
              phone: { contains: fromDigits.slice(-10) },
            },
          })
        : null;

    if (customer?.optedOut && normalizedBody !== "START") {
      console.log(`[WhatsApp Webhook] Customer ${maskPhone(fromPhone)} is opted-out. Halting automated messages.`);
      return NextResponse.json({ status: "HALTED_CUSTOMER_OPTED_OUT" }, { status: 200 });
    } else if (customer?.optedOut && normalizedBody === "START") {
      // Re-subscribe if requested
      if (fromDigits.length >= 10) {
        await prisma.customer.updateMany({
          where: {
            businessId: business.id,
            phone: { contains: fromDigits.slice(-10) },
          },
          data: {
            optedOut: false,
            optOutAt: null,
          },
        });
      }
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { isBotPaused: false },
      });
    }

    // 4. Human Handoff Check: Has staff paused the bot or did user ask for takeover?
    if (conversation.isBotPaused) {
      console.log(`[WhatsApp Webhook] Bot paused for conversation ${conversation.id}. Awaiting staff reply.`);
      return NextResponse.json({ status: "BOT_PAUSED_STAFF_TAKEOVER" }, { status: 200 });
    }

    const isHumanRequest = detectHumanTakeoverIntent(messageBody);

    if (isHumanRequest) {
      // Pause bot for human takeover and halt AI auto-reply
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { isBotPaused: true },
      });

      const recentHistory = await prisma.chatMessage.findMany({
        where: { conversationId: conversation.id },
        orderBy: { timestamp: "desc" },
        take: 5,
      });

      sendTelegramAlert({
        eventType: "FOUNDER_TAKEOVER",
        clinicName: business.name,
        phone: fromPhone,
        detectedProblem: messageBody,
        recentMessages: recentHistory
          .slice()
          .reverse()
          .map((m) => ({ sender: m.sender, text: m.text })),
      }).catch(() => {});

      sendAdminNotification("ENQUIRY", {
        channel: "WHATSAPP_HANDOFF",
        customerPhone: fromPhone,
        businessName: business.name,
        message: messageBody,
        timestamp: new Date().toISOString(),
      }).catch(() => {});

      return NextResponse.json({ status: "HUMAN_TAKEOVER_REQUESTED" }, { status: 200 });
    }

    // 5. Tier Entitlement Gate: Only invoke AI Assistant on Growth / Concierge plans
    const hasAiAssistant = await hasFeature(business.id, FEATURE_KEYS.AI_ASSISTANT);
    if (!hasAiAssistant) {
      const bookingUrl = `https://docodo.in/book/${business.slug}`;
      const fallbackReply = `Thank you for messaging *${business.name}*! Book your appointment online anytime here: ${bookingUrl}. Our clinic team will also reply to you shortly.`;

      await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          sender: "BOT",
          text: fallbackReply,
          status: "SENT",
        },
      });

      await DocodoBackendAPI.dispatchWhatsAppMessage({
        businessId: business.id,
        recipientPhone: fromPhone,
        messageType: "BROADCAST",
        customMessage: fallbackReply,
      }).catch((err) => {
        console.warn("[WhatsApp Webhook] Fallback CTA dispatch notice:", err);
      });

      return NextResponse.json({ status: "AI_ASSISTANT_NOT_ENABLED" }, { status: 200 });
    }

    // 6. Generate Multilingual AI Reply
    const chatHistory = await prisma.chatMessage.findMany({
      where: { conversationId: conversation.id },
      orderBy: { timestamp: "desc" },
      take: 4,
    });

    const formattedHistory = chatHistory
      .reverse()
      .map((m) => ({
        role: (m.sender === "CUSTOMER" ? "user" : "assistant") as "user" | "assistant",
        content: m.text,
      }));

    const aiResult = await generateAIResponse(
      messageBody,
      {
        businessName: business.name,
        industry: business.industry,
        address: business.address,
        city: business.city,
        services: business.services.map((s) => ({
          name: s.name,
          price: s.price,
          duration: s.duration,
          description: s.description,
        })),
        workingHours: business.workingHours.map((h) => ({
          day: h.day,
          openTime: h.openTime,
          closeTime: h.closeTime,
          isOpen: h.isOpen,
        })),
        knowledgeBase: business.knowledgeBases.map((k) => ({
          question: k.question,
          answer: k.answer,
          category: k.category,
        })),
        bookingSlug: business.slug,
      },
      formattedHistory
    );

    // 6. Save Bot Reply to Thread
    await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        sender: "BOT",
        text: aiResult.text,
        status: "SENT",
      },
    });

    // 7. Dispatch Outbound Message to Customer
    await DocodoBackendAPI.dispatchWhatsAppMessage({
      businessId: business.id,
      recipientPhone: fromPhone,
      messageType: "BROADCAST",
      customMessage: aiResult.text,
    }).catch((err) => {
      console.warn("[WhatsApp Webhook] Outbound message dispatch notice:", err);
    });

    return NextResponse.json({ status: "AI_REPLY_SENT", provider: aiResult.providerUsed }, { status: 200 });
  } catch (error: unknown) {
    console.error("[WhatsApp Webhook Error]", error);
    return NextResponse.json({ status: "ERROR", error: "Internal server error" }, { status: 200 });
  }
}
