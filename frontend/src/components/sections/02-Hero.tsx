"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, CheckCircle2, ShieldCheck, Zap, Stethoscope, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { HERO_CONTENT } from "@/lib/constants";
import { MockupVideoShowcase } from "./MockupVideoShowcase";

export const Hero = () => {
  return (
    <section className="relative min-h-[90vh] flex flex-col justify-center pt-24 pb-28 sm:pt-28 lg:pt-28 lg:pb-24 overflow-hidden bg-[var(--bg-void)]">
      {/* Dynamic Ambient Clinical Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-emerald-500/[0.05] blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-white/[0.03] blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[300px] bg-emerald-500/[0.04] blur-[150px] rounded-full pointer-events-none" />

      {/* Subtle Grid Background Pattern */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_35%,#000_70%,transparent_100%)] pointer-events-none"
      />

      <div className="container relative z-10">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          
          {/* Official Preferred Source & Clinician Cohort Badge */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col sm:flex-row items-center gap-2.5 mb-5"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 backdrop-blur-xl border border-emerald-400/40 text-[11px] font-mono font-bold text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.12)]">
              <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
              <span>Official Preferred Source • www.docodo.in</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)]/90 backdrop-blur-xl border border-white/10 text-xs font-semibold">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#10B981] animate-pulse" />
              <span className="text-zinc-200 font-semibold tracking-wide">{HERO_CONTENT.pilotBadge}</span>
            </div>
          </motion.div>

          {/* Primary Headline */}
          <motion.h1
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display font-black text-3xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.06] mb-4"
          >
            {HERO_CONTENT.headline.line1}{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-100 to-emerald-200 drop-shadow-[0_0_30px_rgba(255,255,255,0.35)]">
              {HERO_CONTENT.headline.line2}
            </span>
          </motion.h1>

          {/* Supporting Subheadline */}
          <motion.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-sm sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed mb-6 font-normal"
          >
            {HERO_CONTENT.subheadline}
          </motion.p>

          {/* Action CTAs */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto mb-4 px-2 sm:px-0"
          >
            <Link href="/auth/signup" className="w-full sm:w-auto">
              <Button 
                variant="primary" 
                size="lg" 
                className="w-full sm:w-auto px-5 sm:px-8 py-3.5 shadow-[0_0_30px_rgba(255,255,255,0.25)] text-sm sm:text-base font-bold bg-white text-black hover:bg-zinc-100 hover:shadow-[0_0_40px_rgba(255,255,255,0.4)] transition-all rounded-2xl whitespace-normal sm:whitespace-nowrap"
              >
                {HERO_CONTENT.primaryCTA} <ArrowRight size={18} className="ml-2" />
              </Button>
            </Link>
            <Link href="/demo" className="w-full sm:w-auto">
              <Button 
                variant="secondary" 
                size="lg" 
                className="w-full sm:w-auto px-8 py-4 text-base font-medium rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-white transition-all backdrop-blur-md"
              >
                <Play size={16} className="mr-2 text-emerald-400 fill-emerald-400" /> {HERO_CONTENT.secondaryCTA}
              </Button>
            </Link>
          </motion.div>

          {/* 1-Click Live Sample Clinic Link */}
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="mb-6"
          >
            <Link
              href="/book/demo-clinic"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-4 decoration-emerald-500/40 hover:decoration-emerald-300 transition-colors"
            >
              <Sparkles size={14} className="text-emerald-400" />
              Try live patient booking flow in 1 click (Sample Clinic) <ArrowRight size={14} />
            </Link>
          </motion.div>

          {/* Clinical Value Micro-Points */}
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="flex flex-wrap justify-center items-center gap-5 sm:gap-7 text-xs text-[var(--text-muted)] font-medium mb-16"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-400" /> Zero Missed OPD Calls (24x7 WhatsApp)
            </span>
            <span className="flex items-center gap-2">
              <Zap size={15} className="text-emerald-400" /> Automated 24h Patient Reminders
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-400" /> DPDP 2023 Patient Data Ownership
            </span>
            <span className="flex items-center gap-2">
              <Stethoscope size={15} className="text-emerald-400" /> 100% Direct UPI • 0% Commission
            </span>
          </motion.div>
        </div>

        {/* Live Clinic SaaS Mockup & Interactive Simulator Walkthrough */}
        <MockupVideoShowcase />

        {/* Trust Ticker Bar */}
        <div className="mt-16 pt-8 border-t border-[var(--border-subtle)] overflow-hidden">
          <p className="text-[11px] font-mono uppercase tracking-widest text-center text-[var(--text-muted)] mb-5">
            Verified Indian Clinic Platform • DPDP 2023, Direct UPI &amp; Printable Reception QR Standee
          </p>
          <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4">
            {HERO_CONTENT.trustTicker.map((item, idx) => (
              <span
                key={idx}
                className="px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] font-medium flex items-center gap-2 shadow-sm"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
