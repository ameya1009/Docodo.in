/**
 * Zero-cost Telegram Bot API Alert Helper for Docodo Founder Takeover & Lifecycle Events.
 * Uses `https://api.telegram.org/bot<TOKEN>/sendMessage` with no paid third-party dependencies.
 */

export type TelegramAlertEventType =
  | "FOUNDER_TAKEOVER"
  | "CONTRACT_ACCEPTED"
  | "PAYMENT_AND_DELIVERY"
  | "CONCIERGE_ORDER_CREATED"
  | "PAYMENT_CAPTURED"
  | "PAYMENT_FAILED"
  | "CHECKOUT_STARTED"
  | "DEMO_LEAD_CAPTURED"
  | "SYSTEM_ALERT";

export interface TelegramAlertParams {
  eventType: TelegramAlertEventType;
  clinicName: string;
  phone?: string | null;
  email?: string | null;
  detectedProblem?: string | null;
  recentMessages?: Array<{ sender: string; text: string }>;
  dashboardUrl?: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
}

export interface TelegramAlertResult {
  success: boolean;
  skipped?: boolean;
  reason?: string;
  messageId?: number;
}

const TAKEOVER_PHRASES = [
  "talk to human",
  "talk to a human",
  "talk to someone",
  "speak with founder",
  "speak to founder",
  "speak to a human",
  "talk to founder",
  "talk to doctor",
  "speak to doctor",
  "talk to staff",
  "talk to reception",
  "call me",
  "schedule a demo",
  "book a demo",
  "custom pricing",
  "baat karni hai",
  "connect me to",
  "real person",
  "human agent",
];

/**
 * Detects whether an inbound WhatsApp/chat message requests human/founder takeover.
 */
export function detectHumanTakeoverIntent(message: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return TAKEOVER_PHRASES.some((phrase) => lower.includes(phrase));
}

export function formatTelegramAlertMessage(params: TelegramAlertParams): string {
  const dashboardUrl =
    params.dashboardUrl ||
    `${process.env.NEXTAUTH_URL || "https://docodo.in"}/founder`;

  const headerMap: Record<TelegramAlertEventType, string> = {
    FOUNDER_TAKEOVER: "🚨 *FOUNDER TAKEOVER REQUESTED*",
    CONTRACT_ACCEPTED: "📝 *CLINIC CONTRACT ACCEPTED*",
    PAYMENT_AND_DELIVERY: "💳 *PAYMENT RECEIVED & CLINIC PROVISIONED*",
    CONCIERGE_ORDER_CREATED: "✨ *DONE-FOR-YOU CONCIERGE ORDER CREATED*",
    PAYMENT_CAPTURED: "💰 *PAYMENT CAPTURED*",
    PAYMENT_FAILED: "❌ *PAYMENT FAILED / SUBSCRIPTION PAST DUE*",
    CHECKOUT_STARTED: "🛒 *HIGH-INTENT CHECKOUT STARTED*",
    DEMO_LEAD_CAPTURED: "📞 *NEW CLINIC DEMO LEAD CAPTURED*",
    SYSTEM_ALERT: "ℹ️ *DOCODO SYSTEM ALERT*",
  };

  const lines: string[] = [
    headerMap[params.eventType],
    "",
    `*Clinic:* ${params.clinicName}`,
  ];

  if (params.phone) lines.push(`*Phone:* ${params.phone}`);
  if (params.email) lines.push(`*Email:* ${params.email}`);
  if (params.detectedProblem) {
    lines.push(`*Trigger / Problem:* ${params.detectedProblem}`);
  }

  if (params.metadata) {
    for (const [key, val] of Object.entries(params.metadata)) {
      if (val !== undefined && val !== null && val !== "") {
        lines.push(`*${key}:* ${val}`);
      }
    }
  }

  if (params.recentMessages && params.recentMessages.length > 0) {
    lines.push("", "*Last Messages:*");
    for (const msg of params.recentMessages.slice(-5)) {
      lines.push(`• [${msg.sender}]: ${msg.text.slice(0, 180)}`);
    }
  }

  lines.push("", `👉 Open Founder Dashboard: ${dashboardUrl}`);
  return lines.join("\n");
}

export async function sendTelegramAlert(
  params: TelegramAlertParams
): Promise<TelegramAlertResult> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    console.log(
      `[Telegram Alert] Skipped (${params.eventType}) for ${params.clinicName} — TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured.`
    );
    return {
      success: false,
      skipped: true,
      reason: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured",
    };
  }

  const text = formatTelegramAlertMessage(params);
  const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.warn(`[Telegram Alert] API returned ${res.status}: ${errBody}`);
      return { success: false, reason: `HTTP ${res.status}` };
    }

    const data = (await res.json()) as { ok?: boolean; result?: { message_id?: number } };
    return {
      success: Boolean(data.ok),
      messageId: data.result?.message_id,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown Telegram error";
    console.warn("[Telegram Alert] Network failure:", msg);
    return { success: false, reason: msg };
  }
}
