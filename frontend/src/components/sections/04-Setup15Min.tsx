"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, ArrowRight, Zap, Clock, Rocket, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SETUP_STEPS } from "@/lib/constants";

export const Setup15Min = () => {
  return (
    <section id="how-it-works" className="py-28 lg:py-36 bg-[var(--bg-void)] relative overflow-hidden">
      {/* Glow accent */}
      <div className="absolute top-1/2 left-0 w-[500px] h-[500px] bg-emerald-500/[0.04] blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[450px] h-[450px] bg-white/[0.02] blur-[140px] rounded-full pointer-events-none" />

      <div className="container relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Zap size={14} className="text-emerald-400" /> Ultra-Fast 15-Minute Deployment
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            The 15-Minute Sovereign Clinic Setup
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            Zero complex IT installations, no expensive agency retainers, and no waiting weeks. Launch your modern digital practice in 5 simple steps today.
          </p>
        </div>

        {/* 5 Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-20">
          {SETUP_STEPS.map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              className="p-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-emerald-500/40 rounded-3xl flex flex-col justify-between relative group transition-all shadow-lg hover:shadow-2xl hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="font-mono text-3xl font-black text-emerald-400 group-hover:drop-shadow-[0_0_12px_rgba(16,185,129,0.5)] transition-all">
                    {s.step}
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                    {s.time}
                  </span>
                </div>
                <h3 className="font-bold text-base text-white mb-2.5 font-display leading-snug group-hover:text-emerald-300 transition-colors">
                  {s.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-normal">
                  {s.desc}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
                <Check size={14} className="shrink-0" /> Verified 15-min outcome
              </div>
            </motion.div>
          ))}
        </div>

        {/* Action Callout */}
        <div className="max-w-4xl mx-auto p-8 sm:p-12 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/30 rounded-3xl text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/[0.05] blur-[100px] pointer-events-none" />
          
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center mx-auto mb-6">
            <Stethoscope size={28} />
          </div>

          <h3 className="text-2xl sm:text-3xl font-black text-white font-display mb-3 tracking-tight">
            Ready to accept verified patient bookings online today?
          </h3>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] mb-8 max-w-xl mx-auto leading-relaxed">
            Create your doctor profile, configure your consultation fees and timings, and receive your live booking link in under 15 minutes.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link href="/auth/signup" className="w-full sm:w-auto">
              <Button 
                variant="primary" 
                size="lg" 
                className="w-full sm:w-auto px-8 py-4 bg-white text-black font-bold text-base rounded-2xl hover:bg-zinc-100 shadow-[0_0_25px_rgba(255,255,255,0.25)] transition-all"
              >
                Launch Doctor Workspace <ArrowRight size={18} className="ml-2" />
              </Button>
            </Link>
            <Link href="/book/demo-clinic" className="w-full sm:w-auto">
              <Button 
                variant="secondary" 
                size="lg"
                className="w-full sm:w-auto px-8 py-4 text-base font-medium rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-white transition-all backdrop-blur-md"
              >
                Open Live Sample Clinic
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
