export const SAAS_SAC_CODE = "998314" as const;

export interface SaasReceiptData {
  invoiceNumber: string;
  planName: string;
  billingPeriod: string;
  amountInr: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  sacCode: string;
  customerName?: string;
  customerEmail?: string;
  businessName?: string;
  issuedAt?: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createSaasReceiptData(
  input: Omit<SaasReceiptData, "sacCode" | "invoiceNumber"> & {
    sacCode?: string;
    invoiceNumber?: string;
  }
): SaasReceiptData {
  const now = new Date();
  const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);

  return {
    invoiceNumber: input.invoiceNumber || `DOC-RCPT-${yyyymm}-${randomSuffix}`,
    planName: input.planName,
    billingPeriod: input.billingPeriod,
    amountInr: Number.isFinite(input.amountInr) ? input.amountInr : 0,
    razorpayOrderId: input.razorpayOrderId,
    razorpayPaymentId: input.razorpayPaymentId,
    sacCode: input.sacCode || SAAS_SAC_CODE,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    businessName: input.businessName,
    issuedAt:
      input.issuedAt ||
      now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
  };
}

export function renderSaasReceiptHtml(receipt: SaasReceiptData): string {
  const gstin = process.env.DOCODO_GSTIN?.trim();
  const isGstRegistered = Boolean(gstin);

  const gross = Number.isFinite(receipt.amountInr) ? Math.max(0, receipt.amountInr) : 0;
  const taxable = isGstRegistered ? Math.round((gross / 1.18) * 100) / 100 : gross;
  const totalTax = isGstRegistered ? Number((gross - taxable).toFixed(2)) : 0;
  const cgst = isGstRegistered ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const sgst = isGstRegistered ? Number((totalTax - cgst).toFixed(2)) : 0;
  const docTitle = isGstRegistered ? "Tax Receipt" : "Bill of Supply (Non-GST)";

  const invoiceNumber = escapeHtml(receipt.invoiceNumber);
  const planName = escapeHtml(receipt.planName);
  const billingPeriod = escapeHtml(receipt.billingPeriod);
  const orderId = escapeHtml(receipt.razorpayOrderId);
  const paymentId = escapeHtml(receipt.razorpayPaymentId);
  const sacCode = escapeHtml(receipt.sacCode || SAAS_SAC_CODE);
  const customerName = escapeHtml(receipt.customerName || "Doctor / Practice Owner");
  const customerEmail = escapeHtml(receipt.customerEmail || "");
  const businessName = escapeHtml(receipt.businessName || "Clinic Practice");
  const issuedAt = escapeHtml(
    receipt.issuedAt ||
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Docodo B2B SaaS ${docTitle} ${invoiceNumber}</title>
</head>
<body style="margin:0;padding:24px;background-color:#09090b;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background-color:#111114;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid #27272a;background-color:#18181b;">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td>
              <div style="font-size:20px;font-weight:900;letter-spacing:-0.4px;color:#ffffff;">DOCODO</div>
              <div style="font-size:12px;color:#a1a1aa;margin-top:4px;">Docodo Technologies &middot; B2B SaaS ${docTitle}</div>
            </td>
            <td align="right" style="vertical-align:top;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#052e16;color:#4ade80;border:1px solid #166534;font-size:11px;font-weight:700;font-family:monospace;">PAID</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <table width="100%" cellspacing="0" cellpadding="0" style="background-color:#09090b;border:1px solid #27272a;border-radius:12px;padding:14px;margin-bottom:20px;">
          <tr>
            <td width="50%" style="padding:6px 8px;vertical-align:top;">
              <div style="font-size:10px;text-transform:uppercase;color:#71717a;font-family:monospace;">Invoice Number</div>
              <div style="font-size:13px;font-weight:700;color:#ffffff;font-family:monospace;margin-top:2px;">${invoiceNumber}</div>
            </td>
            <td width="50%" style="padding:6px 8px;vertical-align:top;">
              <div style="font-size:10px;text-transform:uppercase;color:#71717a;font-family:monospace;">Issued Date</div>
              <div style="font-size:13px;font-weight:700;color:#ffffff;margin-top:2px;">${issuedAt}</div>
            </td>
          </tr>
          <tr>
            <td width="50%" style="padding:6px 8px;vertical-align:top;">
              <div style="font-size:10px;text-transform:uppercase;color:#71717a;font-family:monospace;">Billed To</div>
              <div style="font-size:13px;font-weight:700;color:#ffffff;margin-top:2px;">${businessName}</div>
              <div style="font-size:11px;color:#a1a1aa;">${customerName}${customerEmail ? ` &middot; ${customerEmail}` : ""}</div>
            </td>
            <td width="50%" style="padding:6px 8px;vertical-align:top;">
              <div style="font-size:10px;text-transform:uppercase;color:#71717a;font-family:monospace;">Razorpay Reference</div>
              <div style="font-size:11px;color:#d4d4d8;font-family:monospace;margin-top:2px;">Order: ${orderId}</div>
              <div style="font-size:11px;color:#a1a1aa;font-family:monospace;">Payment: ${paymentId}</div>
            </td>
          </tr>
        </table>

        <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #27272a;border-radius:12px;overflow:hidden;">
          <thead>
            <tr style="background-color:#18181b;border-bottom:1px solid #27272a;">
              <th align="left" style="padding:10px 12px;font-size:10px;text-transform:uppercase;color:#a1a1aa;font-family:monospace;">Plan &amp; Billing Period</th>
              <th align="center" style="padding:10px 12px;font-size:10px;text-transform:uppercase;color:#a1a1aa;font-family:monospace;">SAC</th>
              <th align="right" style="padding:10px 12px;font-size:10px;text-transform:uppercase;color:#a1a1aa;font-family:monospace;">Amount (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom:1px solid #27272a;">
              <td style="padding:12px;font-size:13px;color:#ffffff;">
                <strong>${planName}</strong>
                <div style="font-size:11px;color:#a1a1aa;margin-top:2px;">Billing Period: ${billingPeriod}</div>
              </td>
              <td align="center" style="padding:12px;font-size:12px;font-family:monospace;color:#d4d4d8;">${sacCode}</td>
              <td align="right" style="padding:12px;font-size:12px;font-family:monospace;color:#ffffff;">&#8377;${taxable.toFixed(2)}</td>
            </tr>
            ${
              isGstRegistered
                ? `<tr>
              <td colspan="2" align="right" style="padding:6px 12px;font-size:11px;color:#a1a1aa;">CGST (9%):</td>
              <td align="right" style="padding:6px 12px;font-size:11px;font-family:monospace;color:#a1a1aa;">&#8377;${cgst.toFixed(2)}</td>
            </tr>
            <tr style="border-bottom:1px solid #27272a;">
              <td colspan="2" align="right" style="padding:4px 12px 8px;font-size:11px;color:#a1a1aa;">SGST (9%):</td>
              <td align="right" style="padding:4px 12px 8px;font-size:11px;font-family:monospace;color:#a1a1aa;">&#8377;${sgst.toFixed(2)}</td>
            </tr>`
                : `<tr style="border-bottom:1px solid #27272a;">
              <td colspan="2" align="right" style="padding:6px 12px 8px;font-size:11px;color:#a1a1aa;">GST (Non-GST Bill of Supply):</td>
              <td align="right" style="padding:6px 12px 8px;font-size:11px;font-family:monospace;color:#a1a1aa;">&#8377;0.00</td>
            </tr>`
            }
            <tr style="background-color:#18181b;">
              <td colspan="2" align="right" style="padding:12px;font-size:12px;font-weight:700;color:#ffffff;">${isGstRegistered ? "Total Paid (Inclusive of 18% GST):" : "Total Paid (Non-GST Bill of Supply):"}</td>
              <td align="right" style="padding:12px;font-size:15px;font-weight:900;font-family:monospace;color:#c8f135;">&#8377;${gross.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background-color:#09090b;border-top:1px solid #27272a;font-size:10px;color:#71717a;line-height:1.5;">
        SAC ${sacCode} (Information Technology Software Services) &middot; ${isGstRegistered ? `GSTIN: ${escapeHtml(gstin!)}` : "Non-GST Registered — Sole Proprietorship · Issued under non-GST composition / below-threshold supply"} &middot; DPDP Act 2023 Compliant.
      </td>
    </tr>
  </table>
</body>
</html>`;
}
