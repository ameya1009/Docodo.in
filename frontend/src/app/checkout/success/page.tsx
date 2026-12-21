import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { Footer } from "@/components/sections/13-Footer";
import { buildPageMetadata } from "@/lib/metadata";
import { resolvePlan } from "@/lib/plans-config";
import {
  CheckCircle2,
  ArrowRight,
  LayoutDashboard,
  Rocket,
  QrCode,
  ShieldCheck,
  ReceiptText,
} from "lucide-react";

export const metadata: Metadata = buildPageMetadata(
  "Payment Confirmed — Workspace Activated",
  "Your Docodo Clinical OS subscription is active. Complete clinic onboarding, print your counter QR standee, and open your doctor dashboard.",
  "/checkout/success"
);

interface CheckoutSuccessPageProps {
  searchParams: Promise<{
    plan?: string;
    orderId?: string;
    paymentId?: string;
    invoice?: string;
    activation?: string;
  }>;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const plan = resolvePlan(params.plan || "starter");

  return (
    <main className="min-h-screen bg-[var(--bg-void)] text-white pt-24">
      <Nav />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--lime)]/40 p-8 sm:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-[var(--lime)]/15 border border-[var(--lime)]/40 text-[var(--lime)] flex items-center justify-center mx-auto">
            <CheckCircle2 size={36} />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--lime)] bg-[var(--lime-ghost)] px-3 py-1 rounded-full border border-[var(--lime)]/30">
              Payment Verified &amp; Plan Active
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-black text-white">
              Welcome to Docodo {plan.name}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-xl mx-auto">
              Your clinic workspace has been provisioned. An itemized B2B SaaS tax receipt (SAC 998314) and your onboarding kit have been dispatched to your registered email.
            </p>
            {params.activation === "sent" && (
              <div className="max-w-lg mx-auto mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                Check your inbox for your secure <strong>Set Password &amp; Activate Account</strong> link before opening the dashboard.
              </div>
            )}
          </div>

          {(params.orderId || params.paymentId || params.invoice) && (
            <div className="max-w-md mx-auto rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 text-left text-xs space-y-2">
              {params.invoice && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Receipt / Invoice</span>
                  <span className="font-mono text-white font-semibold">{params.invoice}</span>
                </div>
              )}
              {params.orderId && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Razorpay Order ID</span>
                  <span className="font-mono text-white">{params.orderId}</span>
                </div>
              )}
              {params.paymentId && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Razorpay Payment ID</span>
                  <span className="font-mono text-white">{params.paymentId}</span>
                </div>
              )}
            </div>
          )}

          {/* Unlocked Features */}
          <div className="text-left rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <ReceiptText size={16} className="text-[var(--lime)]" />
                Unlocked Features ({plan.displayPrice} {plan.displayPeriod})
              </h2>
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={14} /> 0% Booking Commission
              </span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Next Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Link
              href="/onboarding"
              className="p-4 rounded-2xl bg-[var(--lime)] text-black font-bold text-xs flex flex-col items-center justify-center gap-2 hover:brightness-110 transition-all"
            >
              <Rocket size={20} />
              <span>1. Complete Clinic Onboarding</span>
              <span className="inline-flex items-center gap-1 text-[11px] opacity-80">
                Start Setup <ArrowRight size={12} />
              </span>
            </Link>

            <Link
              href="/tools/qr-standee"
              className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--lime)]/50 text-white font-bold text-xs flex flex-col items-center justify-center gap-2 transition-all"
            >
              <QrCode size={20} className="text-[var(--lime)]" />
              <span>2. Print Reception QR Standee</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                Open QR Tool <ArrowRight size={12} />
              </span>
            </Link>

            <Link
              href="/dashboard"
              className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--lime)]/50 text-white font-bold text-xs flex flex-col items-center justify-center gap-2 transition-all"
            >
              <LayoutDashboard size={20} className="text-emerald-400" />
              <span>3. Open Doctor Dashboard</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                Go to Workspace <ArrowRight size={12} />
              </span>
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
