import React from "react";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { TrustSecurity } from "@/components/sections/12-TrustSecurity";
import { CustomerProof } from "@/components/sections/10-CustomerProof";
import { Footer } from "@/components/sections/13-Footer";
import { ArrowRight, Target, Sparkles, Heart, Stethoscope, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Docodo | The Sovereign Medical Practice Operating System",
  description: "Learn why we built Docodo to help Indian doctors and clinics liberate their practices from predatory aggregators, empty consultation chairs, and paper register chaos.",
};

export default function AboutPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen">
      <Nav />
      <div className="pt-32 pb-16 text-center container">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
          <Stethoscope size={14} className="text-emerald-400" /> Our Clinical Mission
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-white font-display tracking-tight mb-6 leading-tight max-w-4xl mx-auto">
          Returning Clinical Sovereignty to Indian Doctors
        </h1>
        <p className="text-base sm:text-xl text-[var(--text-secondary)] max-w-3xl mx-auto leading-relaxed">
          We built Docodo with one foundational conviction: doctors spent a decade mastering clinical medicine—not to be held hostage by 20–30% aggregator commissions or spend OPD hours untangling phone chaos.
        </p>
      </div>

      <section className="py-16 container">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8 mb-16">
          <div className="p-8 sm:p-10 bg-[var(--bg-surface)] border border-red-500/25 rounded-3xl space-y-5 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center">
              <Target size={24} />
            </div>
            <h3 className="font-bold text-2xl text-white font-display tracking-tight">
              The Predatory Aggregator Trap
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Every day across Pune, Mumbai, and India, third-party aggregators bid on clinic names, place sponsored advertisements for competing doctors directly on their profiles, and levy 20–30% cuts on a clinic&apos;s own loyal patients. At the same time, unconfirmed phone appointments leave 25–35% of consultation chairs empty.
            </p>
          </div>

          <div className="p-8 sm:p-10 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/40 rounded-3xl space-y-5 shadow-[0_0_40px_rgba(16,185,129,0.1)]">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 flex items-center justify-center font-bold">
              <ShieldCheck size={24} />
            </div>
            <h3 className="font-bold text-2xl text-white font-display tracking-tight">
              The Sovereign Docodo Solution
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Docodo gives doctors their sovereign digital practice storefront (docodo.in/book/dr-name) with 0% platform cuts, automated WhatsApp digital tokens, 10-second front desk OPD walk-in registration, direct instant UPI bank settlements, and complete DPDP Act 2023 compliance.
            </p>
          </div>
        </div>
      </section>

      <CustomerProof />
      <TrustSecurity />
      <Footer />
    </main>
  );
}
