import React from "react";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { Setup15Min } from "@/components/sections/04-Setup15Min";
import { LiveInteractiveDemo } from "@/components/sections/05-LiveInteractiveDemo";
import { Footer } from "@/components/sections/13-Footer";
import { ArrowRight, Zap, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How It Works | Docodo — Launch Your Sovereign Medical Practice in 15 Mins",
  description: "Learn how Docodo gives Indian doctors and clinics a sovereign booking storefront, automated WhatsApp digital tokens, and a patient CRM in under 15 minutes.",
};

export default function HowItWorksPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen">
      <Nav />
      <div className="pt-32 pb-16 text-center container">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
          <Zap size={14} className="text-emerald-400" /> Rapid 15-Minute Deployment
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-white font-display tracking-tight mb-5 leading-tight">
          How Docodo Powers Modern Clinics
        </h1>
        <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          From registration to accepting verified patient bookings with automated WhatsApp tokens in under 15 minutes. Zero technical complexity.
        </p>
      </div>

      <Setup15Min />
      <LiveInteractiveDemo />

      <section className="py-24 text-center container">
        <div className="max-w-4xl mx-auto p-10 sm:p-14 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/30 rounded-3xl shadow-2xl relative overflow-hidden">
          <h2 className="text-2xl sm:text-4xl font-black text-white font-display mb-4 tracking-tight">
            Start Your 15-Minute Doctor Onboarding Now
          </h2>
          <p className="text-base text-[var(--text-secondary)] mb-8 max-w-xl mx-auto leading-relaxed">
            Join our Clinician Cohort with ₹0 setup fees and experience queue-free OPD and 0% aggregator take-rate today.
          </p>
          <Link href="/auth/signup">
            <Button variant="primary" size="lg" className="px-8 py-4 bg-white text-black hover:bg-zinc-100 font-bold text-base rounded-2xl shadow-[0_0_25px_rgba(255,255,255,0.25)]">
              Launch Practice for Free <ArrowRight size={18} className="ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
