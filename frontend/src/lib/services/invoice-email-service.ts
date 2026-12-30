/**
 * DOCODO ENTERPRISE INVOICE & TRANSACTIONAL EMAIL SERVICE
 * 
 * Generates GST-compliant Indian Tax Invoices and dispatches Welcome Emails
 * with embedded invoices upon plan activation or payment verification,
 * as well as automated, secure password reset instructions.
 */

import { Resend } from "resend";
import { escapeHtml, SAAS_SAC_CODE } from "@/lib/billing/saas-receipt";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export interface InvoiceDetails {
  invoiceNumber: string;
  invoiceDate: string;
  paymentId: string;
  orderId: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  businessName: string;
  planId: string;
  planName: string;
  amountPaid: number; // In INR (Non-GST Bill of Supply by default; GST-inclusive when DOCODO_GSTIN is set)
  currency?: string;
  paymentMethod?: string;
  activationUrl?: string;
}

let fallbackReceiptSeq = 1000;

function formatInvoiceNumber(seq: bigint | number, date: Date = new Date()): string {
  const yyyymm = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
  const numStr = String(seq).padStart(4, "0");
  return `DOC-INV-${yyyymm}-${numStr}`;
}

function nextFallbackSeq(): number {
  fallbackReceiptSeq += 1;
  return fallbackReceiptSeq;
}

/**
 * Fetches the next monotonic receipt number from Postgres sequence `docodo_receipt_seq`
 * (`DOC-INV-YYYYMM-XXXX`, zero-padded to at least 4 digits).
 * Falls back deterministically to an in-process monotonic counter if the DB sequence is unavailable.
 */
export async function nextSequentialInvoiceNumber(): Promise<string> {
  const now = new Date();
  try {
    const { prisma } = await import("@/lib/prisma");
    if (prisma && typeof (prisma as any).$queryRaw === "function") {
      const rows = await (prisma as any).$queryRaw<Array<{ seq: bigint | number | string }>>`
        SELECT nextval('docodo_receipt_seq')::bigint AS seq
      `;
      const rawSeq = Array.isArray(rows) && rows.length > 0 ? rows[0]?.seq : undefined;
      if (rawSeq !== undefined && rawSeq !== null) {
        const parsed = BigInt(rawSeq);
        if (parsed > BigInt(0)) {
          return formatInvoiceNumber(parsed, now);
        }
      }
    }
  } catch {
    // Resilient deterministic fallback when Postgres sequence is unavailable (e.g. offline/test)
  }
  return formatInvoiceNumber(nextFallbackSeq(), now);
}

export function generateInvoiceData(params: {
  invoiceNumber?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  businessName: string;
  planId: string;
  planName: string;
  amountPaid: number;
  paymentId: string;
  orderId: string;
  activationUrl?: string;
}): InvoiceDetails {
  const now = new Date();
  const timestamp = now.getTime();
  const dateStr = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const explicitInvoiceNumber = params.invoiceNumber?.trim();
  // Keep sync fallback strictly 4 digits (1001..9999) for backwards-compatible DOC-INV-YYYYMM-XXXX format.
  // Only advance the fallback counter when no explicit invoiceNumber is provided.
  const invoiceNumber =
    explicitInvoiceNumber ||
    formatInvoiceNumber(((nextFallbackSeq() - 1001) % 9000) + 1001, now);

  return {
    invoiceNumber,
    invoiceDate: dateStr,
    paymentId: params.paymentId || `pay_sim_${timestamp.toString(36)}`,
    orderId: params.orderId || `order_sim_${timestamp.toString(36)}`,
    clientName: params.clientName || "Doctor / Practice Owner",
    clientEmail: params.clientEmail,
    clientPhone: params.clientPhone || "",
    businessName: params.businessName || "My Clinic / Practice",
    planId: params.planId,
    planName: params.planName,
    amountPaid: params.amountPaid,
    currency: "INR",
    paymentMethod: "Razorpay (UPI / NetBanking / Cards)",
    activationUrl: params.activationUrl
      ? params.activationUrl.replace(/^https?:\/\/(localhost(:\d+)?|127\.0\.0\.1(:\d+)?)/, "https://www.docodo.in")
      : undefined,
  };
}

export function generateTaxInvoiceHtml(invoice: InvoiceDetails): string {
  const gstin = process.env.DOCODO_GSTIN?.trim();
  const isGstRegistered = Boolean(gstin);

  const gross = invoice.amountPaid;
  const taxable = isGstRegistered ? Math.round((gross / 1.18) * 100) / 100 : gross;
  const totalTax = isGstRegistered ? Number((gross - taxable).toFixed(2)) : 0;
  const cgst = isGstRegistered ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const sgst = isGstRegistered ? Number((totalTax - cgst).toFixed(2)) : 0;

  const docTitle = isGstRegistered ? "Tax Invoice" : "Bill of Supply (Non-GST)";
  const entityStatusLine = isGstRegistered
    ? `GSTIN: ${escapeHtml(gstin!)}`
    : "Non-GST Registered — Sole Proprietorship";
  const legalComplianceNote = isGstRegistered
    ? "This is a computer-generated tax invoice issued in compliance with the Central Goods and Services Tax Act, 2017. Digital Personal Data Protection Act (DPDP 2023) Compliant."
    : "Issued under non-GST composition / below-threshold supply. No GST has been charged on this document. Digital Personal Data Protection Act (DPDP 2023) Compliant.";

  const rawUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://www.docodo.in";
  const appUrl = (!rawUrl || rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1")) ? "https://www.docodo.in" : rawUrl;
  const dashboardUrl = `${appUrl}/dashboard`;
  const safeCtaUrl = escapeHtml(invoice.activationUrl || dashboardUrl);

  const safeInvoiceNumber = escapeHtml(invoice.invoiceNumber);
  const safePlanName = escapeHtml(invoice.planName);
  const safeClientName = escapeHtml(invoice.clientName);
  const safeInvoiceDate = escapeHtml(invoice.invoiceDate);
  const safeBusinessName = escapeHtml(invoice.businessName);
  const safeClientEmail = escapeHtml(invoice.clientEmail);
  const safePaymentId = escapeHtml(invoice.paymentId);
  const safePaymentMethod = escapeHtml(invoice.paymentMethod || "Razorpay UPI");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Docodo ${docTitle} ${safeInvoiceNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #050505; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #FFFFFF;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #050505; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 640px; background-color: #0A0A0A; border: 1px solid rgba(255,255,255,0.15); border-radius: 20px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.9);">
          
          <!-- Header Banner -->
          <tr>
            <td style="padding: 32px 32px 24px; border-bottom: 1px solid rgba(255,255,255,0.1); background: linear-gradient(180deg, #121212 0%, #0A0A0A 100%);">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <!-- Luminous Logo -->
                    <div style="display: inline-block;">
                      <span style="font-size: 24px; font-weight: 900; letter-spacing: -0.5px; color: #FFFFFF; text-shadow: 0 0 16px rgba(255,255,255,0.8);">DOCODO</span>
                      <span style="display: inline-block; font-size: 9px; font-family: monospace; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; background: rgba(255,255,255,0.12); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.3); padding: 2px 8px; border-radius: 12px; margin-left: 8px;">Clinical OS</span>
                    </div>
                    <p style="margin: 6px 0 0; font-size: 11px; color: #A1A1AA;">Docodo Technologies · ${docTitle}</p>
                  </td>
                  <td align="right" style="vertical-align: top;">
                    <span style="display: inline-block; background-color: rgba(34, 197, 94, 0.15); color: #4ADE80; border: 1px solid rgba(34, 197, 94, 0.3); font-size: 11px; font-weight: bold; font-family: monospace; padding: 4px 10px; border-radius: 8px;">
                      ● PAID &amp; RECONCILED
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Welcome Message -->
          <tr>
            <td style="padding: 24px 32px 16px;">
              <h1 style="margin: 0 0 8px; font-size: 20px; font-weight: 800; color: #FFFFFF;">
                Welcome to ${safePlanName}! 🎉
              </h1>
              <p style="margin: 0; font-size: 13px; color: #A1A1AA; line-height: 1.6;">
                Dear <strong>${safeClientName}</strong>, thank you for choosing Docodo. Your payment of <strong style="color: #FFFFFF;">₹${gross.toLocaleString("en-IN")}</strong> has been received and your practice workspace has been upgraded with full plan capabilities.
              </p>
            </td>
          </tr>

          <!-- Invoice Details Meta Grid -->
          <tr>
            <td style="padding: 0 32px 20px;">
              <table width="100%" cellspacing="0" cellpadding="0" style="background-color: #050505; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 16px;">
                <tr>
                  <td width="50%" style="vertical-align: top; padding: 6px 8px;">
                    <div style="font-size: 10px; font-family: monospace; text-transform: uppercase; color: #71717A;">Document Number</div>
                    <div style="font-size: 13px; font-weight: bold; color: #FFFFFF; font-family: monospace; margin-top: 2px;">${safeInvoiceNumber}</div>
                  </td>
                  <td width="50%" style="vertical-align: top; padding: 6px 8px;">
                    <div style="font-size: 10px; font-family: monospace; text-transform: uppercase; color: #71717A;">Date Issued</div>
                    <div style="font-size: 13px; font-weight: bold; color: #FFFFFF; margin-top: 2px;">${safeInvoiceDate}</div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="vertical-align: top; padding: 6px 8px;">
                    <div style="font-size: 10px; font-family: monospace; text-transform: uppercase; color: #71717A;">Billed To</div>
                    <div style="font-size: 12px; font-weight: bold; color: #FFFFFF; margin-top: 2px;">${safeBusinessName}</div>
                    <div style="font-size: 11px; color: #A1A1AA;">${safeClientEmail}</div>
                  </td>
                  <td width="50%" style="vertical-align: top; padding: 6px 8px;">
                    <div style="font-size: 10px; font-family: monospace; text-transform: uppercase; color: #71717A;">Payment Transaction</div>
                    <div style="font-size: 11px; font-family: monospace; color: #A1A1AA; margin-top: 2px;">ID: ${safePaymentId}</div>
                    <div style="font-size: 10px; font-family: monospace; color: #71717A;">Method: ${safePaymentMethod}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Line Items Table -->
          <tr>
            <td style="padding: 0 32px 24px;">
              <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse; width: 100%; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; overflow: hidden;">
                <thead>
                  <tr style="background-color: #121212; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <th align="left" style="padding: 10px 12px; font-size: 10px; font-family: monospace; text-transform: uppercase; color: #A1A1AA;">Description</th>
                    <th align="center" style="padding: 10px 12px; font-size: 10px; font-family: monospace; text-transform: uppercase; color: #A1A1AA;">SAC Code</th>
                    <th align="right" style="padding: 10px 12px; font-size: 10px; font-family: monospace; text-transform: uppercase; color: #A1A1AA;">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
                    <td style="padding: 12px; font-size: 12px; color: #FFFFFF;">
                      <strong>${safePlanName}</strong>
                      <div style="font-size: 11px; color: #71717A;">Docodo Clinical CRM, Automated WhatsApp Booking &amp; Practice Dashboard</div>
                    </td>
                    <td align="center" style="padding: 12px; font-size: 11px; font-family: monospace; color: #A1A1AA;">${SAAS_SAC_CODE}</td>
                    <td align="right" style="padding: 12px; font-size: 12px; font-family: monospace; color: #FFFFFF;">₹${taxable.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td colspan="2" align="right" style="padding: 8px 12px; font-size: 11px; color: #A1A1AA;">${isGstRegistered ? "Taxable Amount:" : "Subtotal:"}</td>
                    <td align="right" style="padding: 8px 12px; font-size: 11px; font-family: monospace; color: #A1A1AA;">₹${taxable.toFixed(2)}</td>
                  </tr>
                  ${
                    isGstRegistered
                      ? `<tr>
                    <td colspan="2" align="right" style="padding: 4px 12px; font-size: 11px; color: #A1A1AA;">CGST (9.0%):</td>
                    <td align="right" style="padding: 4px 12px; font-size: 11px; font-family: monospace; color: #A1A1AA;">₹${cgst.toFixed(2)}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <td colspan="2" align="right" style="padding: 4px 12px 10px; font-size: 11px; color: #A1A1AA;">SGST (9.0%):</td>
                    <td align="right" style="padding: 4px 12px 10px; font-size: 11px; font-family: monospace; color: #A1A1AA;">₹${sgst.toFixed(2)}</td>
                  </tr>`
                      : `<tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <td colspan="2" align="right" style="padding: 4px 12px 10px; font-size: 11px; color: #A1A1AA;">GST (Non-GST Bill of Supply):</td>
                    <td align="right" style="padding: 4px 12px 10px; font-size: 11px; font-family: monospace; color: #A1A1AA;">₹0.00</td>
                  </tr>`
                  }
                  <tr style="background-color: #121212;">
                    <td colspan="2" align="right" style="padding: 12px; font-size: 12px; font-weight: bold; color: #FFFFFF;">Total Paid (INR):</td>
                    <td align="right" style="padding: 12px; font-size: 15px; font-weight: 900; font-family: monospace; color: #FFFFFF;">₹${gross.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>

          <!-- Primary CTA Button -->
          <tr>
            <td align="center" style="padding: 8px 32px 32px;">
              <a href="${safeCtaUrl}" style="display: inline-block; background-color: #FFFFFF; color: #000000; font-weight: 900; font-size: 13px; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 0 25px rgba(255,255,255,0.8); text-transform: uppercase; letter-spacing: 0.5px;">
                ${invoice.activationUrl ? "Activate Account &amp; Set Password →" : "Open Doctor Workspace →"}
              </a>
              ${invoice.activationUrl ? `<p style="margin: 10px 0 0; font-size: 11px; color: #A1A1AA;">Click above to create your password and log into your clinical dashboard immediately.</p>` : ""}
              <p style="margin: 12px 0 0; font-size: 11px; color: #71717A;">
                Need help or have billing questions? WhatsApp us directly at +91-9284310604.
              </p>
            </td>
          </tr>

          <!-- Legal & Compliance Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #050505; border-top: 1px solid rgba(255,255,255,0.08); font-size: 10px; color: #52525B; line-height: 1.5;">
              <p style="margin: 0 0 4px;"><strong>Docodo Technologies</strong> · Sole Proprietorship · ${entityStatusLine}</p>
              <p style="margin: 0 0 4px;">Registered Office: FC Road, Deccan Gymkhana, Pune, Maharashtra 411004, India.</p>
              <p style="margin: 0;">${legalComplianceNote}</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

export async function sendWelcomeWithInvoiceEmail(params: {
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  businessName: string;
  planId: string;
  planName: string;
  amountPaid: number;
  paymentId: string;
  orderId: string;
  activationUrl?: string;
}) {
  const invoice = generateInvoiceData(params);
  const html = generateTaxInvoiceHtml(invoice);
  const isGstRegistered = Boolean(process.env.DOCODO_GSTIN?.trim());
  const docLabel = isGstRegistered ? "Tax Invoice" : "Bill of Supply";

  const maskedEmail = invoice.clientEmail
    ? (() => {
        const at = invoice.clientEmail.indexOf("@");
        if (at <= 0) return "***";
        return `${invoice.clientEmail.slice(0, Math.min(2, at))}***@${invoice.clientEmail.slice(at + 1)}`;
      })()
    : "anonymous";

  console.log(`[Invoice Email Service] Preparing ${docLabel} ${invoice.invoiceNumber} for ${maskedEmail} (${invoice.planName})`);

  if (!resend || !invoice.clientEmail) {
    console.log(`[Invoice Email Service] Dispatched in sandbox mode for ${maskedEmail} (${docLabel} #${invoice.invoiceNumber})`);
    return {
      success: true,
      sandbox: true,
      invoiceNumber: invoice.invoiceNumber,
    };
  }

  try {
    const fromEmail =
      process.env.RESEND_FROM_EMAIL ||
      process.env.OUTREACH_FROM_EMAIL ||
      "Docodo Billing <billing@docodo.in>";

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [invoice.clientEmail],
      subject: `Welcome to Docodo | ${docLabel} #${invoice.invoiceNumber} (${invoice.planName})`,
      html,
    });

    if (error) {
      console.warn("[Invoice Email Service] Resend dispatch warning:", error);
      return { success: false, error, invoiceNumber: invoice.invoiceNumber };
    }

    return { success: true, data, invoiceNumber: invoice.invoiceNumber };
  } catch (err: any) {
    console.warn("[Invoice Email Service] Delivery error:", err);
    return { success: false, error: err.message, invoiceNumber: invoice.invoiceNumber };
  }
}

export function generateForgotPasswordHtml(params: { resetUrl: string; email: string }): string {
  const safeResetUrl = escapeHtml(params.resetUrl);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Reset Your Docodo Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #050505; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #FFFFFF;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #050505; padding: 36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 540px; background-color: #0A0A0A; border: 1px solid rgba(255,255,255,0.15); border-radius: 20px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.9);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 32px 32px 20px; border-bottom: 1px solid rgba(255,255,255,0.08); text-align: center;">
              <span style="font-size: 24px; font-weight: 900; color: #FFFFFF; letter-spacing: -0.5px; text-shadow: 0 0 16px rgba(255,255,255,0.85);">DOCODO</span>
              <p style="margin: 6px 0 0; font-size: 11px; color: #A1A1AA; font-family: monospace; text-transform: uppercase; letter-spacing: 1px;">Clinical Practice Authentication</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 28px 32px;">
              <h1 style="margin: 0 0 12px; font-size: 18px; font-weight: 800; color: #FFFFFF;">Password Reset Request</h1>
              <p style="margin: 0 0 16px; font-size: 13px; color: #A1A1AA; line-height: 1.6;">
                We received a request to reset the password for your Docodo account associated with <strong style="color: #FFFFFF;">${escapeHtml(params.email)}</strong>.
              </p>
              <p style="margin: 0 0 24px; font-size: 13px; color: #A1A1AA; line-height: 1.6;">
                Click the secure link below to set a new password. For security reasons, this single-use link will expire in <strong>60 minutes</strong>.
              </p>

              <!-- Action Button -->
              <div style="text-align: center; margin: 28px 0;">
                <a href="${safeResetUrl}" style="display: inline-block; background-color: #FFFFFF; color: #000000; font-weight: 900; font-size: 13px; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 0 25px rgba(255,255,255,0.8); text-transform: uppercase; letter-spacing: 0.5px;">
                  Reset Password Now →
                </a>
              </div>

              <!-- Security notice -->
              <div style="background-color: #050505; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 12px 16px; margin-top: 24px;">
                <p style="margin: 0; font-size: 11px; color: #71717A; line-height: 1.5;">
                  🔒 <strong>Security Notice:</strong> If you did not initiate this request, no action is needed. Your password remains safe. Do not share this URL with anyone.
                </p>
              </div>

              <p style="margin: 20px 0 0; font-size: 10px; color: #52525B; word-break: break-all;">
                Direct URL: ${safeResetUrl}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 32px; background-color: #050505; border-top: 1px solid rgba(255,255,255,0.08); text-align: center; font-size: 10px; color: #52525B;">
              © ${new Date().getFullYear()} Docodo.in · Digital Personal Data Protection Act (DPDP 2023) Compliant.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
