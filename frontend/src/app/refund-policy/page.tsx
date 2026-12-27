import React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Clock, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Cancellation & Refund Policy | Docodo",
  description: "Official cancellation, reschedule, and refund policy for appointment bookings on Docodo.",
};

export default function RefundPolicyPage() {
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
            <RefreshCw size={13} /> Direct Clinic Settlement &amp; SaaS Refund Policy
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-white">Cancellation &amp; Refund Policy</h1>
          <p className="text-sm text-[var(--text-secondary)]">Last updated: December 2026</p>
        </div>

        <div className="space-y-8 pt-8 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock size={18} className="text-[var(--lime)]" /> 1. Patient Consultation Cancellations &amp; Direct Settlement
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
              <li><strong>Direct Patient-to-Clinic Settlement (0% Commission):</strong> Patient consultation fees are paid directly to the clinic via <strong>Pay at Clinic</strong> or <strong>Direct Clinic UPI</strong>. Docodo Technologies does not collect, hold, or process patient consultation payments.</li>
              <li><strong>Rescheduling &amp; Clinic Refunds:</strong> Patients may request to cancel or reschedule prior to their slot directly with the clinic. Any refund of a consultation fee paid directly to a clinic via UPI or at the desk is governed and issued solely by that clinic.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <RefreshCw size={18} className="text-[var(--lime)]" /> 2. Docodo B2B SaaS Billing Scope (Razorpay)
            </h2>
            <p>
              Razorpay is used exclusively for Docodo B2B SaaS subscription plans and setup fees paid by clinics and doctors to Docodo Technologies. When a B2B SaaS refund is approved:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-muted)]">
              <li><strong>UPI &amp; Netbanking Refunds:</strong> Credited back to the clinic&apos;s original bank account within <strong>2 to 4 business days</strong>.</li>
              <li><strong>Debit / Credit Card Refunds:</strong> Reflected on the card statement within <strong>5 to 7 business days</strong> as per banking network standards.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertCircle size={18} className="text-[var(--lime)]" /> 3. B2B SaaS Subscription Refunds (for Clinics &amp; Doctors)
            </h2>
            <p>
              Clinics subscribing to Docodo Starter or Growth Practice OS plans are entitled to a <strong>14-day money-back guarantee</strong> if they are unsatisfied with the onboarding or booking software performance. To claim a B2B SaaS refund, email <a href="mailto:billing@docodo.in" className="text-[var(--lime)] underline">billing@docodo.in</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
