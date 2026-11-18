import React from "react";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { FeatureMatrix } from "@/components/sections/06-FeatureMatrix";
import { BeforeAfter } from "@/components/sections/07-BeforeAfter";
import { TrustSecurity } from "@/components/sections/12-TrustSecurity";
import { Footer } from "@/components/sections/13-Footer";
import { ArrowRight, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Clinical Practice Features | Docodo — Sovereign Operating System for Doctors & Clinics",
  description: "Explore Docodo's 9 core clinical practice features: sovereign booking storefront, dynamic consultation catalogue, central OPD calendar, patient CRM, automated WhatsApp tokens, direct UPI settlements, and practice telemetry.",
};

export default function FeaturesPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen">
      <Nav />
      <div className="pt-32 pb-16 text-center container">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
          <Stethoscope size={14} className="text-emerald-400" /> Sovereign Feature Suite
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-white font-display tracking-tight mb-5 leading-tight">
          Engineered for Daily Clinical Excellence
        </h1>
        <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          Every tool Indian doctors and clinics need to eliminate empty consultation chairs, manage real-time OPD queues, and build lifelong patient loyalty.
        </p>
      </div>

      <FeatureMatrix />
      <BeforeAfter />
      <TrustSecurity />

      <section className="py-24 text-center container">
        <div className="max-w-4xl mx-auto p-10 sm:p-14 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/30 rounded-3xl shadow-2xl relative overflow-hidden">
          <h2 className="text-2xl sm:text-4xl font-black text-white font-display mb-4 tracking-tight">
            Deploy All 9 Practice Engines in Under 15 Minutes
          </h2>
          <p className="text-base text-[var(--text-secondary)] mb-8 max-w-xl mx-auto leading-relaxed">
            Get your sovereign booking portal, automated WhatsApp digital tokens, and doctor dashboard live today with ₹0 setup fees.
          </p>
          <Link href="/auth/signup">
            <Button variant="primary" size="lg" className="px-8 py-4 bg-white text-black hover:bg-zinc-100 font-bold text-base rounded-2xl shadow-[0_0_25px_rgba(255,255,255,0.25)]">
              Launch Doctor Workspace <ArrowRight size={18} className="ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
