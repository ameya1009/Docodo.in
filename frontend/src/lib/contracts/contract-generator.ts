import { PLANS_CONFIG, PLAN_IDS } from "@/lib/plans-config";
/**
 * Clinic Service Agreement & QR Standee Generator for Docodo.in
 *
 * Clearly separates:
 *  1. What the Clinic Provides (NMC registration, timings, service menu, direct UPI/cash settlement, DPDP consent)
 *  2. What Docodo Provides (Branded /book/[slug] page, WhatsApp AI receptionist & reminders, DPDP hosting, SLA)
 *  3. Separate Commercials: One-time Setup Fee (₹7,999) + Recurring Monthly Maintenance (₹1,499/mo or ₹3,499/mo)
 */

export interface ClinicContractInput {
  clinicName: string;
  doctorName: string;
  doctorEmail: string;
  doctorPhone: string;
  clinicAddress?: string | null;
  city?: string | null;
  detectedProblems?: string | null;
  setupFeeInr?: number;
  monthlyPlanId?: "starter" | "growth" | string;
  monthlyFeeInr?: number;
  acceptanceToken: string;
  clinicProvides?: string[];
  docodoProvides?: string[];
}

export const DEFAULT_CLINIC_PROVIDES = [
  "Valid NMC / state medical council & clinic registration details",
  "Doctor OPD consultation timings, break hours, and holiday calendar",
  "Approved service menu, consultation fees, and treatment durations",
  "Direct clinic UPI ID / bank settlement details for 0% commission patient payments",
  "DPDP Act 2023 Data Fiduciary authorization for patient appointment notifications",
];

export const DEFAULT_DOCODO_PROVIDES = [
  "Branded clinic booking storefront at docodo.in/book/[clinic-slug] + printable QR counter standee",
  "24x7 AI WhatsApp Receptionist & automated appointment confirmations / 24h pre-visit reminders",
  "DPDP Act 2023 compliant cloud hosting with automated STOP/opt-out enforcement",
  "Dedicated onboarding specialist setup, staff training walkthrough, and priority WhatsApp support SLA",
  "Explicit exclusion of clinical/medical liability — Docodo provides scheduling & communication software only",
];

export function resolveMonthlyFee(planId?: string): { planId: "starter" | "growth"; monthlyFeeInr: number; planLabel: string } {
  const clean = (planId || "starter").toLowerCase();
  if (clean.includes("growth") || clean.includes("3499") || clean.includes("2499")) {
    const fee = PLANS_CONFIG[PLAN_IDS.GROWTH].price;
    return { planId: "growth", monthlyFeeInr: fee, planLabel: `Growth Plan (₹${fee.toLocaleString("en-IN")}/month)` };
  }
  const fee = PLANS_CONFIG[PLAN_IDS.STARTER].price;
  return { planId: "starter", monthlyFeeInr: fee, planLabel: `Starter Plan (₹${fee.toLocaleString("en-IN")}/month)` };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolvePublicBaseUrl(rawUrl = process.env.NEXTAUTH_URL): string {
  const trimmed = (rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "https://www.docodo.in";
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") {
      return "https://www.docodo.in";
    }
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Invalid URL falls back to canonical production domain
  }
  return "https://www.docodo.in";
}

export function generateContractHtml(input: ClinicContractInput): string {
  const setupFee = input.setupFeeInr ?? PLANS_CONFIG[PLAN_IDS.CONCIERGE].price;
  const resolved = resolveMonthlyFee(input.monthlyPlanId);
  const monthlyFee = input.monthlyFeeInr ?? resolved.monthlyFeeInr;
  const clinicItems = input.clinicProvides?.length ? input.clinicProvides : DEFAULT_CLINIC_PROVIDES;
  const docodoItems = input.docodoProvides?.length ? input.docodoProvides : DEFAULT_DOCODO_PROVIDES;
  const baseUrl = resolvePublicBaseUrl();
  const acceptUrl = `${baseUrl}/contracts/accept/${input.acceptanceToken}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Docodo Service Agreement — ${escapeHtml(input.clinicName)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; max-width: 780px; margin: 32px auto; padding: 24px; line-height: 1.55; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .badge { background: #0f766e; color: #ffffff; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0; }
    .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 16px; background: #f8fafc; }
    .card h3 { margin-top: 0; font-size: 15px; color: #0f172a; }
    ul { padding-left: 18px; margin: 8px 0; }
    li { margin-bottom: 6px; font-size: 14px; }
    .commercials { border: 2px solid #0f766e; border-radius: 10px; padding: 18px; background: #f0fdfa; margin: 24px 0; }
    .cta { display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600; margin-top: 12px; }
    .footer { margin-top: 32px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 style="margin:0;font-size:22px;">Docodo.in Clinic Automation Agreement</h1>
      <p style="margin:4px 0 0;color:#475569;font-size:13px;">Prepared for ${escapeHtml(input.clinicName)} (${escapeHtml(input.doctorName)})</p>
    </div>
    <span class="badge">Agreement Ref: ${escapeHtml(input.acceptanceToken.slice(0, 10).toUpperCase())}</span>
  </div>

  <p style="font-size:14px;">
    <strong>Clinic Details:</strong> ${escapeHtml(input.clinicName)} · ${escapeHtml(input.doctorPhone)} · ${escapeHtml(input.doctorEmail)}
    ${input.clinicAddress ? `<br/><strong>Address:</strong> ${escapeHtml(input.clinicAddress)}${input.city ? `, ${escapeHtml(input.city)}` : ""}` : ""}
    ${input.detectedProblems ? `<br/><strong>Agreed Automation Scope:</strong> ${escapeHtml(input.detectedProblems)}` : ""}
  </p>

  <div class="grid">
    <div class="card">
      <h3>1. What the Clinic Provides</h3>
      <ul>
        ${clinicItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n        ")}
      </ul>
    </div>
    <div class="card">
      <h3>2. What Docodo.in Provides</h3>
      <ul>
        ${docodoItems.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n        ")}
      </ul>
    </div>
  </div>

  <div class="commercials">
    <h3 style="margin-top:0;">3. Split Commercial Terms (Setup &amp; Maintenance)</h3>
    <p style="margin:6px 0;font-size:14px;">
      <strong>A. One-Time Setup &amp; Onboarding Fee:</strong> ₹${setupFee.toLocaleString("en-IN")} (includes custom /book page, service catalog upload, WhatsApp AI configuration, QR standee kit, and 30 days of Growth features).
    </p>
    <p style="margin:6px 0;font-size:14px;">
      <strong>B. Recurring Monthly Maintenance:</strong> ₹${monthlyFee.toLocaleString("en-IN")}/month (${escapeHtml(resolved.planLabel)} — billed separately via Razorpay UPI AutoPay / card mandate for ongoing hosting, AI reception, reminders, and support).
    </p>
    <p style="margin:6px 0 0;font-size:13px;color:#334155;">
      <strong>Zero Commission Guarantee:</strong> Docodo charges 0% commission on patient consultation fees; patients settle directly to your clinic via UPI or Pay at Clinic.
    </p>
  </div>

  <p style="font-size:14px;">
    Review and accept this agreement online to proceed to your split Setup + Maintenance checkout:
    <br/>
    <a class="cta" href="${escapeHtml(acceptUrl)}">Review &amp; Accept Agreement →</a>
  </p>

  <div class="footer">
    Docodo Technologies · DPDP Act 2023 Compliant · Support: ameyakshirsagar@docodo.in (+91 9284310604)
  </div>
</body>
</html>`;
}

/**
 * Generates a lightweight, dependency-free SVG QR standee badge containing the clinic's booking URL.
 */
export function generateClinicQrStandeeSvg(bookingUrl: string, clinicName: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="520" viewBox="0 0 420 520">
  <rect width="420" height="520" rx="24" fill="#0f172a"/>
  <rect x="24" y="24" width="372" height="472" rx="18" fill="#ffffff"/>
  <text x="210" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#0f172a">${escapeHtml(clinicName)}</text>
  <text x="210" y="98" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#0f766e">SCAN OR VISIT TO BOOK APPOINTMENT</text>
  <rect x="95" y="128" width="230" height="230" rx="14" fill="#f1f5f9" stroke="#0f172a" stroke-width="3"/>
  <text x="210" y="236" text-anchor="middle" font-family="monospace" font-size="13" fill="#0f172a">DOCODO QR STANDEE</text>
  <text x="210" y="260" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">0% Commission · Direct UPI</text>
  <text x="210" y="395" text-anchor="middle" font-family="monospace" font-size="12" fill="#0f172a">${escapeHtml(bookingUrl)}</text>
  <text x="210" y="455" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#64748b">Powered by Docodo.in</text>
</svg>`;
}
