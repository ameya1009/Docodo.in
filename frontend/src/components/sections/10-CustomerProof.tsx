"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, Users, Sparkles, ArrowRight, Heart, Stethoscope, MessageSquare, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SOCIAL_PROOF, WHATSAPP_LINK } from "@/lib/constants";

export const CustomerProof = () => {
  return (
    <section className="py-28 lg:py-36 bg-[var(--bg-void)] relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-emerald-500/[0.04] blur-[160px] pointer-events-none" />

      <div className="container relative z-10">
        <div className="max-w-5xl mx-auto p-10 sm:p-14 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/30 rounded-3xl relative shadow-2xl text-center">
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-xs font-bold mb-6 font-mono shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Sparkles size={14} /> {SOCIAL_PROOF.badge}
          </div>

          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-6 leading-tight max-w-3xl mx-auto">
            {SOCIAL_PROOF.headline}
          </h2>

          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed mb-10 font-normal">
            {SOCIAL_PROOF.disclaimer}
          </p>

          {/* Pilot Perks Grid */}
          <div className="grid sm:grid-cols-3 gap-6 mb-12 text-left">
            {SOCIAL_PROOF.pilotBenefits.map((benefit, idx) => (
              <div 
                key={idx} 
                className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-emerald-500/30 transition-all space-y-3 group shadow-md"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs font-mono">
                  0{idx + 1}
                </div>
                <p className="text-sm font-bold text-white leading-snug group-hover:text-emerald-300 transition-colors">
                  {benefit}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link href="/auth/signup" className="w-full sm:w-auto">
              <Button 
                variant="primary" 
                size="lg" 
                className="w-full sm:w-auto px-8 py-4 bg-white text-black hover:bg-zinc-100 font-bold shadow-[0_0_25px_rgba(255,255,255,0.25)] rounded-2xl"
              >
                Apply for Clinician Pilot Cohort <ArrowRight size={16} className="ml-2" />
              </Button>
            </Link>
            <Link 
              href={WHATSAPP_LINK("Hi! I'm a doctor in Pune/Mumbai and I'd like to apply for the Docodo clinician pilot program.")} 
              className="w-full sm:w-auto"
            >
              <Button 
                variant="secondary" 
                size="lg"
                className="w-full sm:w-auto px-8 py-4 text-base font-medium rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-white transition-all backdrop-blur-md"
              >
                <MessageSquare size={16} className="mr-2 text-emerald-400" /> Chat with Founder
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
