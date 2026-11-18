"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle, MessageSquare } from "lucide-react";
import { FAQ_LIST, WHATSAPP_LINK } from "@/lib/constants";
import Link from "next/link";

export const FAQSection = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-28 lg:py-36 bg-[var(--bg-void)] border-t border-[var(--border-subtle)] relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-emerald-500/[0.03] blur-[160px] pointer-events-none" />

      <div className="container relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <HelpCircle size={14} className="text-emerald-400" /> Transparent Answers
          </div>
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tight mb-5 leading-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
            Everything doctors, practice managers, and clinic owners need to know about setting up and running on Docodo.
          </p>
        </div>

        {/* Accordion List */}
        <div className="max-w-4xl mx-auto space-y-4 mb-16">
          {FAQ_LIST.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className={`bg-[var(--bg-surface)] border rounded-3xl overflow-hidden transition-all shadow-md ${
                  isOpen ? "border-emerald-500/40 shadow-[0_0_25px_rgba(16,185,129,0.06)]" : "border-[var(--border-subtle)] hover:border-white/20"
                }`}
              >
                <button
                  onClick={() => toggle(idx)}
                  className="w-full p-6 sm:p-7 text-left flex items-center justify-between gap-6 hover:text-emerald-300 transition-colors"
                >
                  <span className="font-bold text-base sm:text-lg text-white font-display">
                    {faq.q}
                  </span>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180 bg-emerald-500/20 text-emerald-400" : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  }`}>
                    <ChevronDown size={18} />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-7 pt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] font-normal">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Support Prompt */}
        <div className="text-center">
          <p className="text-sm text-[var(--text-muted)] mb-3">
            Have a custom clinical workflow question?
          </p>
          <Link
            href={WHATSAPP_LINK("Hi! I have a question about setting up Docodo for my clinic.")}
            className="inline-flex items-center gap-2 text-xs font-mono font-bold text-emerald-400 hover:text-white transition-colors"
          >
            <MessageSquare size={14} /> Ask Doctor Support on WhatsApp →
          </Link>
        </div>
      </div>
    </section>
  );
};
