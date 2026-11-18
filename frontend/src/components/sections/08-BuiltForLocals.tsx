"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  Sparkles, 
  Stethoscope, 
  HeartHandshake, 
  ArrowRight,
  Check,
  Building2,
  Activity
} from "lucide-react";
import { VERTICALS } from "@/lib/constants";

export const BuiltForLocals = () => {
  const iconMap: Record<string, any> = {
    Sparkles,
    Stethoscope,
    HeartHandshake,
  };

  return (
    <section id="solutions" className="py-28 lg:py-36 bg-[var(--bg-void)] relative overflow-hidden">
      {/* Dynamic Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-emerald-500/[0.03] blur-[170px] pointer-events-none" />

      <div className="container relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Stethoscope size={14} className="text-emerald-400" /> Specialty-Tuned Workflows
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            Tailored for Doctors, Dentists &amp; Outpatient Clinics
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            Customized consultation workflows, OPD slot buffers, advance token policies, and sovereign private booking links for medical practices.
          </p>
        </div>

        {/* Vertical Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {VERTICALS.map((v, idx) => {
            const Icon = iconMap[v.icon] || Stethoscope;
            return (
              <motion.div
                key={v.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.05 }}
                className="p-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-emerald-500/40 rounded-3xl flex flex-col justify-between group transition-all shadow-lg hover:shadow-2xl hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center group-hover:scale-105 transition-transform shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                      {Icon && <Icon className="w-6 h-6" />}
                    </div>
                    {v.stat && (
                      <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        {v.stat}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-xl text-white mb-1.5 font-display tracking-tight group-hover:text-emerald-300 transition-colors">
                    {v.name}
                  </h3>
                  <p className="text-xs font-mono text-emerald-400/90 mb-3 font-medium">
                    {v.tagline}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-6 font-normal">
                    {v.desc}
                  </p>

                  <div className="space-y-2 mb-6">
                    {v.popularServices.map((srv, sIdx) => (
                      <div key={sIdx} className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <Check size={13} className="text-emerald-400 shrink-0" />
                        <span className="truncate">{srv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-[var(--border-subtle)]">
                  <Link
                    href={`/for/${v.slug}`}
                    className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-white group-hover:translate-x-1 transition-all"
                  >
                    <span>View {v.name} Solution</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
