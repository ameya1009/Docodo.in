import React from "react";
import Link from "next/link";
import { ArrowLeft, FileText, CheckCircle, AlertTriangle, Stethoscope } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Docodo SaaS Platform",
  description: "Terms of Service and Clinic SaaS Agreement for using Docodo appointment scheduling and clinic CRM.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-void)] text-[var(--text-primary)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-28">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--lime)] transition-colors mb-8"
        >
          <ArrowLeft size={14} /> Back to Docodo Home
        </Link>

        <div className="space-y-4 pb-8 border-b border-[var(--border-subtle)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--lime-ghost)] text-[var(--lime)] text-xs font-mono font-bold">
            <FileText size={13} /> Clinic SaaS Agreement &amp; Master Terms
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-white">Terms of Service</h1>
          <p className="text-sm text-[var(--text-secondary)]">Effective date: December 2026</p>
        </div>

        <div className="space-y-8 pt-8 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle size={18} className="text-[var(--lime)]" /> 1. Acceptance of Terms
            </h2>
            <p>
              By registering an account, creating a clinic profile, or utilizing the booking links provided by Docodo Technologies (&quot;Docodo&quot;), you agree to be bound by these Terms of Service. If you are registering on behalf of an outpatient clinic, medical practice, doctor&apos;s office, or healthcare entity, you represent that you possess legal authority to bind that entity.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle size={18} className="text-[var(--lime)]" /> 2. SaaS Service Scope &amp; B2B Subscriptions
            </h2>
            <p>
              Docodo grants clinics and healthcare practices a non-exclusive, revocable license to access our cloud-based appointment booking engine, digital clinic storefront, patient CRM, and automated WhatsApp/reminder workflows. Docodo B2B SaaS subscription tiers and setup fees are billed monthly or annually via Razorpay as specified during onboarding.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle size={18} className="text-[var(--lime)]" /> 3. Direct Clinic Settlement &amp; Payment Scope (RBI PA Mandate)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
              <li>Clinics are solely responsible for fulfilling booked consultations and medical services at their physical or tele-consultation premises.</li>
              <li><strong>Direct Patient-to-Clinic Settlement (0% Commission):</strong> Patient consultation fees settle directly with the clinic via <strong>Pay at Clinic</strong> or <strong>Direct Clinic UPI</strong> (using the clinic&apos;s own UPI ID/QR). Docodo does not pool, escrow, or charge commission on patient consultation fees.</li>
              <li><strong>B2B SaaS Billing Only:</strong> Razorpay is used exclusively for Docodo B2B SaaS subscription plans and setup fees paid by clinics to Docodo Technologies.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Stethoscope size={18} className="text-[var(--lime)]" /> 4. Clinical &amp; Medical Liability Disclaimer (NMC / Telemedicine)
            </h2>
            <p>
              Docodo provides appointment scheduling, clinic CRM, and patient communication software only. Docodo is not a healthcare provider, hospital, or telemedicine platform, and <strong>never provides medical advice, clinical diagnosis, treatment, or prescriptions</strong>. All clinical judgment, patient care, prescription compliance, and adherence to National Medical Commission (NMC) and Telemedicine Practice Guidelines remain the sole responsibility of the registered medical practitioner and clinic.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">5. Limitation of Liability &amp; Dispute Jurisdiction</h2>
            <p>
              To the maximum extent permitted by Indian Law, Docodo Technologies shall not be liable for indirect, punitive, or consequential damages resulting from clinic-patient service disputes or clinical outcomes. All legal matters are subject to the exclusive jurisdiction of the courts in Pune, Maharashtra, India.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
