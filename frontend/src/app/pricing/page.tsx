import React from "react";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { PricingSection } from "@/components/sections/09-PricingSection";
import { FAQSection } from "@/components/sections/11-FAQSection";
import { CustomerProof } from "@/components/sections/10-CustomerProof";
import { Footer } from "@/components/sections/13-Footer";
import { Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Clinic Software Pricing: Pilot ₹0, Starter ₹999",
  "Simple, transparent practice pricing with 0% commission. Join our Clinician Pilot Program for ₹0, or choose Starter at ₹999/mo or Growth at ₹2,499/mo.",
  "/pricing"
);

export default function PricingPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen">
      <Nav />
      <section className="pt-40 pb-16 text-center">
        <div className="container">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Stethoscope size={14} className="text-emerald-400" /> Transparent Pricing
          </div>
          <h1 className="text-4xl sm:text-6xl font-black text-white font-display tracking-tight mb-5 leading-tight">
            0% Commission. Predictable Practice Plans.
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
            Start for free on our Pilot tier. Upgrade only when your practice scales to multi-doctor scheduling, automated pre-visit WhatsApp reminders, and automated Google Review requests.
          </p>
        </div>
      </section>

      <PricingSection />
      <CustomerProof />
      <FAQSection />
      <Footer />
    </main>
  );
}
