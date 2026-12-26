import React from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Lock, Eye, FileText } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Docodo SaaS Platform",
  description: "Privacy policy and data protection standards for Docodo SaaS booking and CRM platform in compliance with DPDP Act 2023.",
};

export default function PrivacyPolicyPage() {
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
            <Shield size={13} /> Digital Personal Data Protection (DPDP) Act 2023 Compliant
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-white">Privacy Policy</h1>
          <p className="text-sm text-[var(--text-secondary)]">Last updated: December 2026</p>
        </div>

        <div className="space-y-8 pt-8 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Eye size={18} className="text-[var(--lime)]" /> 1. Information We Collect
            </h2>
            <p>
              Docodo Technologies (&quot;Docodo&quot;, &quot;we&quot;, &quot;our&quot;) provides an automated B2B SaaS booking, CRM, and growth platform for Indian clinics and doctors. We collect:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
              <li><strong>Clinic Account Information:</strong> Doctor/clinic name, phone number, email address, clinic location, GSTIN (if applicable), and account credentials.</li>
              <li><strong>Patient Booking Data:</strong> Patient name, phone number, appointment schedule, selected consultation type, and optional visit notes collected strictly on behalf of the clinic.</li>
              <li><strong>B2B SaaS Payment Telemetry:</strong> Subscription transaction identifiers and timestamps processed securely through Razorpay exclusively for Docodo B2B SaaS plans &amp; setup fees. Patient consultation fees settle directly with the clinic (Pay at Clinic or Direct Clinic UPI, 0% Docodo commission). We do not store raw card numbers or CVVs.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Lock size={18} className="text-[var(--lime)]" /> 2. How We Use &amp; Protect Your Data
            </h2>
            <p>We use the collected information solely to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
              <li>Facilitate real-time appointment reservations and prevent double-booking collisions.</li>
              <li>Dispatch automated transactional WhatsApp and email confirmations for confirmed slots.</li>
              <li>Enable clinics to manage their patient directory and view appointment analytics.</li>
              <li>Process Docodo B2B SaaS subscription billing in compliance with Indian financial regulations.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText size={18} className="text-[var(--lime)]" /> 3. Data Storage, Retention &amp; Consent Withdrawal
            </h2>
            <p>
              All personal data is encrypted in transit using TLS 1.3 and at rest with AES-256 encryption. Databases reside in certified high-security cloud regions. We do not sell, rent, or trade clinic or patient data to third-party advertisers.
            </p>
            <p>
              Booking and clinic records are retained only for as long as necessary to provide scheduling services or comply with applicable Indian statutory obligations. Patients and clinics may withdraw consent or request correction/erasure of personal data at any time by emailing{" "}
              <a href="mailto:privacy@docodo.in" className="text-[var(--lime)] underline">privacy@docodo.in</a>{" "}
              with their registered phone number and clinic name.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">4. Your Rights &amp; DPDP Grievance Officer</h2>
            <p>
              Under the Indian Digital Personal Data Protection (DPDP) Act 2023, you have the right to access, rectify, withdraw consent for, or request deletion of your personal data. For grievances, contact our Grievance Officer (acknowledged within 48 hours and resolved within 7 business days):
            </p>
            <div className="p-4 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-xl font-mono text-xs text-white space-y-1">
              <p>Grievance Officer: Data Protection &amp; Privacy Desk, Docodo Technologies</p>
              <p>Email: <a href="mailto:privacy@docodo.in" className="text-[var(--lime)] underline">privacy@docodo.in</a></p>
              <p>Address: Docodo Technologies, Pune, Maharashtra, India 411045</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
