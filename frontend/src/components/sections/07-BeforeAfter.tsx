"use client";

import React from "react";
import { motion } from "framer-motion";
import { X, Check, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";
import { BEFORE_AFTER } from "@/lib/constants";

export const BeforeAfter = () => {
  return (
    <section className="py-28 lg:py-36 bg-[var(--bg-void)] border-y border-[var(--border-subtle)] relative overflow-hidden">
      {/* Dynamic ambient backdrop */}
      <div className="absolute top-1/2 left-1/4 w-[500px] h-[500px] bg-red-500/[0.02] blur-[160px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-[500px] h-[500px] bg-emerald-500/[0.04] blur-[160px] pointer-events-none" />

      <div className="container relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            ⚖️ Transformation Matrix
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            Before vs After Docodo
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            How your clinic&apos;s daily operations transform the moment you launch your sovereign digital practice.
          </p>
        </div>

        {/* Comparison Columns Grid */}
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Left: BEFORE DOCODO */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="p-8 sm:p-10 bg-[var(--bg-surface)] border border-red-500/25 rounded-3xl space-y-8 relative shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-red-500/20 pb-6">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-red-500/10 text-red-400">
                  <AlertCircle size={20} />
                </span>
                <div>
                  <h3 className="font-display font-black text-xl text-red-400 tracking-tight">
                    THE AGGREGATOR TRAP
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono">Traditional clinic reality</p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
                20–30% Commissions
              </span>
            </div>

            <div className="space-y-4">
              {BEFORE_AFTER.before.map((item, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-red-500/30 transition-all"
                >
                  <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 shrink-0 mt-0.5">
                    <X size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white mb-1">{item.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] text-center text-xs text-red-400 font-mono font-medium">
              ⚠️ Result: 10+ hours wasted weekly &amp; ₹90,000+ lost to empty chairs
            </div>
          </motion.div>

          {/* Right: AFTER DOCODO */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="p-8 sm:p-10 bg-gradient-to-b from-[var(--bg-surface)] to-[var(--bg-elevated)] border border-emerald-500/40 rounded-3xl space-y-8 relative shadow-[0_0_50px_rgba(16,185,129,0.08)]"
          >
            <div className="flex items-center justify-between border-b border-emerald-500/20 pb-6">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h3 className="font-display font-black text-xl text-emerald-400 tracking-tight">
                    THE SOVEREIGN PRACTICE
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono">Docodo operating system</p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                0% Commission Forever
              </span>
            </div>

            <div className="space-y-4">
              {BEFORE_AFTER.after.map((item, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/20 hover:border-emerald-500/40 transition-all"
                >
                  <div className="p-1.5 rounded-lg bg-emerald-400 text-black shrink-0 mt-0.5 font-bold shadow-[0_0_10px_rgba(16,185,129,0.4)]">
                    <Check size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white mb-1">{item.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] text-center text-xs text-emerald-400 font-mono font-bold">
              ✓ Result: 100% direct patient retention, instant UPI bank deposits &amp; queue-free OPD
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
