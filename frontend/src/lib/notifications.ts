import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export const ADMIN_ALERT_CONFIG = {
  email: "ameyakshirsagar@docodo.in",
  whatsapp: "+919284310604",
};

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeHttpUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function maskEmail(email?: string | null): string {
  if (!email) return "anonymous";
  const atIndex = email.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export interface BookingConfirmationEmailParams {
  toEmail: string;
  customerName: string;
  businessName: string;
  serviceName: string;
  date: string;
  startTime: string;
  price: number;
  paymentMethod?: string;
  isReminder?: boolean;
}

export async function sendBookingConfirmationEmail(params: BookingConfirmationEmailParams) {
  if (!resend || !params.toEmail) {
    console.log(`[Notification Engine] Email notification skipped (RESEND_API_KEY not configured or no email provided) for ${maskEmail(params.toEmail)}`);
    return { success: false, reason: "No API key or recipient email" };
  }

  const safeCustomerName = escapeHtml(params.customerName);
  const safeBusinessName = escapeHtml(params.businessName);
  const safeServiceName = escapeHtml(params.serviceName);
  const safeDate = escapeHtml(params.date);
  const safeStartTime = escapeHtml(params.startTime);
  const safePrice = escapeHtml(params.price);
  const safePaymentMethod = escapeHtml(params.paymentMethod || "UPI");
  const isReminder = Boolean(params.isReminder);

  const subject = isReminder
    ? `Appointment Reminder: ${params.serviceName} at ${params.businessName}`
    : `Appointment Confirmed: ${params.serviceName} at ${params.businessName}`;
  const heading = isReminder ? "Upcoming Appointment Reminder" : "Your Booking is Confirmed!";
  const intro = isReminder
    ? `This is a friendly reminder about your upcoming appointment at <strong>${safeBusinessName}</strong>.`
    : `Your appointment at <strong>${safeBusinessName}</strong> has been successfully booked.`;

  try {
    const { data, error } = await resend.emails.send({
      from: "Docodo Bookings <notifications@docodo.in>",
      to: [params.toEmail],
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0f172a; margin-bottom: 8px;">${heading}</h2>
          <p style="color: #475569; font-size: 15px;">Hi ${safeCustomerName},</p>
          <p style="color: #475569; font-size: 15px;">${intro}</p>
          
          <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 6px 0; color: #334155;"><strong>Service:</strong> ${safeServiceName}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Date:</strong> ${safeDate}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Time:</strong> ${safeStartTime}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Amount:</strong> ₹${safePrice}</p>
            ${isReminder ? "" : `<p style="margin: 6px 0; color: #334155;"><strong>Payment Method:</strong> ${safePaymentMethod}</p>`}
          </div>
          
          <p style="color: #64748b; font-size: 13px;">If you need to reschedule or cancel, please contact the business directly.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px;">Powered by Docodo — Automated Growth &amp; Booking Platform for Indian SMBs.</p>
        </div>
      `,
    });

    if (error) {
      console.warn("[Notification Engine] Resend email send error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err: any) {
    console.warn("[Notification Engine] Failed to dispatch confirmation email:", err);
    return { success: false, error: err.message };
  }
}

export async function sendAdminNotification(type: "BOOKING" | "PAYMENT" | "ENQUIRY" | "SYSTEM_ERROR", payload: Record<string, any>) {
  console.log(`[Admin Alert] Event: ${type} (keys: ${Object.keys(payload || {}).join(",")})`);

  if (!resend) {
    return { success: true, logged: true };
  }

  const safeType = escapeHtml(type);
  const safePayload = escapeHtml(JSON.stringify(payload, null, 2));

  try {
    await resend.emails.send({
      from: "Docodo System Alerts <alerts@docodo.in>",
      to: [ADMIN_ALERT_CONFIG.email],
      subject: `🚨 [Docodo Alert] New ${type} Event`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3>Docodo Platform Event: ${safeType}</h3>
          <pre style="background: #f1f5f9; padding: 12px; border-radius: 6px; font-size: 12px;">${safePayload}</pre>
          <p style="font-size: 11px; color: #64748b;">Instant alert dispatched to Docodo Admin.</p>
        </div>
      `,
    });
    return { success: true };
  } catch (err) {
    console.warn("[Admin Notification] Email delivery error:", err);
    return { success: false };
  }
}

export interface AccountActivationEmailParams {
  toEmail: string;
  name?: string;
  activationUrl: string;
  planName?: string;
}

export async function sendAccountActivationEmail(params: AccountActivationEmailParams) {
  if (!resend || !params.toEmail) {
    console.log(`[Notification Engine] Account activation email skipped (RESEND_API_KEY unconfigured or no recipient) for ${maskEmail(params.toEmail)}`);
    return { success: false, reason: "No API key or recipient email" };
  }

  const validUrl = sanitizeHttpUrl(params.activationUrl);
  if (!validUrl) {
    console.warn(`[Notification Engine] Account activation email blocked: invalid URL scheme for ${maskEmail(params.toEmail)}`);
    return { success: false, reason: "Invalid activation URL scheme" };
  }

  const safeUrl = escapeHtml(validUrl);
  const safeName = escapeHtml(params.name || "Business Owner");

  try {
    const { data, error } = await resend.emails.send({
      from: "Docodo Welcome <welcome@docodo.in>",
      to: [params.toEmail],
      subject: `Activate Your Docodo Workspace (${params.planName || "Account"})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0f172a; margin-bottom: 8px;">Welcome to Docodo! 🎉</h2>
          <p style="color: #475569; font-size: 15px;">Hi ${safeName},</p>
          <p style="color: #475569; font-size: 15px;">Your payment has been successfully confirmed. Before you access your dashboard, please set your account password by clicking the link below:</p>
          
          <div style="text-align: center; margin: 28px 0;">
            <a href="${safeUrl}" style="background-color: #000000; color: #ffffff; padding: 14px 28px; border-radius: 8px; font-weight: bold; font-size: 14px; text-decoration: none; display: inline-block;">
              Set Password &amp; Open Workspace →
            </a>
          </div>
          
          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">Or copy and paste this link into your browser:<br/><a href="${safeUrl}" style="color: #2563eb; word-break: break-all;">${safeUrl}</a></p>
          <p style="color: #64748b; font-size: 12px;">This activation link is valid for 7 days.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px;">Docodo Technologies · Zero-Commission Local Commerce OS</p>
        </div>
      `,
    });

    if (error) {
      console.warn("[Notification Engine] Resend activation email send error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err: any) {
    console.warn("[Notification Engine] Failed to dispatch activation email:", err);
    return { success: false, error: err.message };
  }
}
