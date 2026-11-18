import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export const ADMIN_ALERT_CONFIG = {
  email: "ameyakshirsagar@docodo.in",
  whatsapp: "+919284310604",
};

export interface BookingConfirmationEmailParams {
  toEmail: string;
  customerName: string;
  businessName: string;
  serviceName: string;
  date: string;
  startTime: string;
  price: number;
  paymentMethod?: string;
}

export async function sendBookingConfirmationEmail(params: BookingConfirmationEmailParams) {
  if (!resend || !params.toEmail) {
    console.log(`[Notification Engine] Email notification skipped (RESEND_API_KEY not configured or no email provided) for ${params.toEmail || "anonymous"}`);
    return { success: false, reason: "No API key or recipient email" };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: "Docodo Bookings <notifications@docodo.in>",
      to: [params.toEmail],
      subject: `Appointment Confirmed: ${params.serviceName} at ${params.businessName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0f172a; margin-bottom: 8px;">Your Booking is Confirmed!</h2>
          <p style="color: #475569; font-size: 15px;">Hi ${params.customerName},</p>
          <p style="color: #475569; font-size: 15px;">Your appointment at <strong>${params.businessName}</strong> has been successfully booked.</p>
          
          <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 6px 0; color: #334155;"><strong>Service:</strong> ${params.serviceName}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Date:</strong> ${params.date}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Time:</strong> ${params.startTime}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Amount:</strong> ₹${params.price}</p>
            <p style="margin: 6px 0; color: #334155;"><strong>Payment Method:</strong> ${params.paymentMethod || "UPI"}</p>
          </div>
          
          <p style="color: #64748b; font-size: 13px;">If you need to reschedule or cancel, please contact the business directly.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px;">Powered by Docodo — Automated Growth & Booking Platform for Indian SMBs.</p>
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
  console.log(`[Admin Alert Dispatched to ${ADMIN_ALERT_CONFIG.email} & ${ADMIN_ALERT_CONFIG.whatsapp}] Event: ${type}`, payload);

  if (!resend) {
    return { success: true, logged: true };
  }

  try {
    await resend.emails.send({
      from: "Docodo System Alerts <alerts@docodo.in>",
      to: [ADMIN_ALERT_CONFIG.email],
      subject: `🚨 [Docodo Alert] New ${type} Event`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h3>Docodo Platform Event: ${type}</h3>
          <pre style="background: #f1f5f9; padding: 12px; border-radius: 6px; font-size: 12px;">${JSON.stringify(payload, null, 2)}</pre>
          <p style="font-size: 11px; color: #64748b;">Instant alert dispatched to Ameya Kshirsagar (${ADMIN_ALERT_CONFIG.whatsapp}).</p>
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
    console.log(`[Notification Engine] Account activation email skipped (RESEND_API_KEY unconfigured or no recipient) for ${params.toEmail || "anonymous"}`);
    return { success: false, reason: "No API key or recipient email" };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: "Docodo Welcome <welcome@docodo.in>",
      to: [params.toEmail],
      subject: `Activate Your Docodo Workspace (${params.planName || "Account"})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0f172a; margin-bottom: 8px;">Welcome to Docodo! 🎉</h2>
          <p style="color: #475569; font-size: 15px;">Hi ${params.name || "Business Owner"},</p>
          <p style="color: #475569; font-size: 15px;">Your payment has been successfully confirmed. Before you access your dashboard, please set your account password by clicking the link below:</p>
          
          <div style="text-align: center; margin: 28px 0;">
            <a href="${params.activationUrl}" style="background-color: #000000; color: #ffffff; padding: 14px 28px; border-radius: 8px; font-weight: bold; font-size: 14px; text-decoration: none; display: inline-block;">
              Set Password &amp; Open Workspace →
            </a>
          </div>
          
          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">Or copy and paste this link into your browser:<br/><a href="${params.activationUrl}" style="color: #2563eb; word-break: break-all;">${params.activationUrl}</a></p>
          <p style="color: #64748b; font-size: 12px;">This activation link is valid for 7 days.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px;">Docodo Technologies Private Limited · Zero-Commission Local Commerce OS</p>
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
