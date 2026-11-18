"use client";

import React from "react";
import { motion } from "framer-motion";
import { 
  MessageSquareOff, 
  CalendarX, 
  HelpCircle, 
  Database, 
  BellOff, 
  Link2Off,
  ArrowRight,
  Clock,
  UserX,
  MessageSquare,
  Instagram,
  AlertTriangle,
  TrendingDown
} from "lucide-react";
import { PROBLEM_SECTION } from "@/lib/constants";

export const PainPoints = () => {
  const iconMap: Record<string, any> = {
    MessageSquareOff,
    CalendarX,
    HelpCircle,
    Database,
    BellOff,
    Link2Off,
    Instagram,
    MessageSquare,
    Clock,
    UserX,
  };

  return (
    <section className="py-28 lg:py-36 bg-[var(--bg-void)] border-y border-[var(--border-subtle)] relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-red-500/[0.03] blur-[160px] rounded-full pointer-events-none" />

      <div className="container relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-red-400 bg-red-500/10 px-4 py-1.5 rounded-full border border-red-500/25 mb-4 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
            <AlertTriangle size={14} className="text-red-400" /> The Cost of Inaction for Clinics
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            {PROBLEM_SECTION.headline}
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            {PROBLEM_SECTION.subheadline}
          </p>
        </div>

        {/* The Current Reality: 4-Step Lost Patient Funnel */}
        <div className="max-w-5xl mx-auto mb-20 p-8 sm:p-10 bg-[var(--bg-surface)] border border-red-500/25 rounded-3xl shadow-2xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-6 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-red-500/10 text-red-400">
                <TrendingDown size={20} />
              </span>
              <div>
                <h3 className="font-bold text-base text-white font-display">The Anatomy of a Lost Patient</h3>
                <p className="text-xs text-[var(--text-muted)] font-mono">The 4-stage breakdown where Indian clinics bleed ₹90,000+ monthly</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-red-500/10 text-red-300 border border-red-500/20">
              Avg Loss: ₹3,000 / Day
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 relative">
            {PROBLEM_SECTION.flow.map((step, idx) => {
              const Icon = iconMap[step.icon] || MessageSquare;
              return (
                <div 
                  key={idx} 
                  className="flex flex-col items-start p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-red-500/40 transition-all group relative"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    {Icon && <Icon className="w-5 h-5" />}
                  </div>
                  <div className="text-[11px] font-mono text-red-400/80 uppercase font-semibold mb-1">
                    Stage 0{idx + 1}
                  </div>
                  <h4 className="font-bold text-sm text-white mb-1.5 leading-snug">{step.title}</h4>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{step.desc}</p>

                  {idx < PROBLEM_SECTION.flow.length - 1 && (
                    <div className="hidden md:flex absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] items-center justify-center text-[var(--text-muted)] z-10">
                      <ArrowRight size={13} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 6 Clinical Pain Point Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {PROBLEM_SECTION.painPoints.map((item, idx) => {
            const Icon = iconMap[item.icon] || MessageSquareOff;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
                className="p-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-red-500/40 rounded-3xl flex flex-col justify-between transition-all group shadow-lg hover:shadow-2xl hover:-translate-y-1"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
                    {Icon && <Icon className="w-6 h-6" />}
                  </div>
                  <h3 className="font-bold text-lg text-white mb-3 font-display tracking-tight group-hover:text-red-300 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed font-normal">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono text-red-400/80">
                  <span>Eliminated by Docodo</span>
                  <span>→</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
