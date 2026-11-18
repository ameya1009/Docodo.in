"use client";

import React from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Server, Lock, CheckCircle2, FileCheck, Stethoscope } from "lucide-react";
import { TRUST_SECURITY } from "@/lib/constants";

export const TrustSecurity = () => {
  const iconMap: Record<string, any> = {
    ShieldCheck,
    Server,
    Lock,
    CheckCircle2,
  };

  return (
    <section className="py-28 lg:py-36 bg-[var(--bg-void)] border-t border-[var(--border-subtle)] relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-emerald-500/[0.03] blur-[160px] pointer-events-none" />

      <div className="container relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <ShieldCheck size={14} className="text-emerald-400" /> Enterprise-Grade Health IT
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            Your Medical Practice &amp; Patient Data Stays 100% Sovereign
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            We only claim security measures and data privacy protections that are actively implemented in our codebase and compliant with Indian statutory standards.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {TRUST_SECURITY.map((item, idx) => {
            const Icon = iconMap[item.icon] || ShieldCheck;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="p-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-emerald-500/40 flex flex-col justify-between transition-all group shadow-lg hover:shadow-2xl hover:-translate-y-1"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                    {Icon && <Icon className="w-6 h-6" />}
                  </div>
                  <h3 className="font-bold text-lg text-white mb-2.5 font-display tracking-tight group-hover:text-emerald-300 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed font-normal">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-8 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 font-bold">
                  <CheckCircle2 size={13} className="shrink-0" /> Verified Codebase Security
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
