"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  Globe, 
  ListOrdered, 
  CalendarCheck, 
  Users, 
  GitBranch, 
  MessageSquare, 
  Clock, 
  CreditCard, 
  BarChart3, 
  Check, 
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Stethoscope
} from "lucide-react";
import { FEATURES } from "@/lib/constants";

export const FeatureMatrix = () => {
  const iconMap: Record<string, any> = {
    "booking-page": Globe,
    "service-catalogue": ListOrdered,
    "booking-management": CalendarCheck,
    "crm-database": Users,
    "enquiry-pipeline": GitBranch,
    "whatsapp-engine": MessageSquare,
    "followup-automation": Clock,
    "payments-cod": CreditCard,
    "growth-analytics": BarChart3,
  };

  return (
    <section id="features" className="py-28 lg:py-36 bg-[var(--bg-void)] relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-emerald-500/[0.03] blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-white/[0.02] blur-[150px] rounded-full pointer-events-none" />

      <div className="container relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Stethoscope size={14} className="text-emerald-400" /> Sovereign Medical Practice Architecture
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            Everything You Need to Run Your Medical Practice
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            Built ground-up for Indian doctors, dental surgeons, dermatologists, pediatricians, and multi-specialty polyclinics.
          </p>
        </div>

        {/* 9 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {FEATURES.map((f, idx) => {
            const Icon = iconMap[f.id] || Globe;
            return (
              <motion.div
                key={f.id}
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
                    <span className="text-[10px] font-mono font-bold uppercase px-3 py-1 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {f.badge}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono text-emerald-400 uppercase font-bold tracking-wider block mb-2">
                    {f.category}
                  </span>
                  <h3 className="font-bold text-xl text-white mb-3 font-display tracking-tight group-hover:text-emerald-300 transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6 font-normal">
                    {f.desc}
                  </p>

                  {f.urlExample && (
                    <div className="p-3 bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] mb-6 flex items-center justify-between">
                      <span className="truncate text-emerald-300">{f.urlExample}</span>
                      <ExternalLink size={14} className="text-emerald-400 shrink-0 ml-2" />
                    </div>
                  )}

                  {f.pipeline && (
                    <div className="flex items-center gap-1.5 p-3 bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] mb-6 overflow-x-auto">
                      {f.pipeline.map((p, pIdx) => (
                        <React.Fragment key={p}>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                            p === "COMPLETED_VISIT" || p === "CONFIRMED_SLOT" 
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" 
                              : "text-[var(--text-muted)] bg-white/[0.03]"
                          }`}>
                            {p}
                          </span>
                          {pIdx < f.pipeline.length - 1 && <span className="text-[10px] text-[var(--text-muted)]">→</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-6 border-t border-[var(--border-subtle)] space-y-2.5">
                  {f.highlights.map((h, hIdx) => (
                    <div key={hIdx} className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                      <Check size={14} className="text-emerald-400 shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
