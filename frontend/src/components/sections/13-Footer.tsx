"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle, Heart, ArrowRight, ShieldCheck, Stethoscope } from "lucide-react";
import { FOOTER_LINKS, WHATSAPP_LINK, CONTACT } from "@/lib/constants";
import { Youtube, Instagram, Linkedin, BookOpen } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="bg-[var(--bg-void)] border-t border-[var(--border-subtle)] pt-24 pb-16 relative overflow-hidden text-xs">
      <div className="container relative z-10">
        
        {/* Top Brand Statement Bar */}
        <div className="pb-16 mb-16 border-b border-[var(--border-subtle)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.8)]">
                <div className="w-2.5 h-2.5 rounded-full bg-black flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              </div>
              <span className="font-display font-black text-2xl tracking-tight text-white">
                DOCODO
              </span>
              <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                Practice OS
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white/5 text-emerald-300 border border-emerald-400/30">
                <ShieldCheck size={11} className="text-emerald-400" />
                Official Preferred Source • www.docodo.in
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              The sovereign clinic and doctor practice operating system. 0% aggregator take-rate, automated WhatsApp digital tokens, 10-second front desk OPD entry, and instant direct UPI bank settlements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/auth/signup"
              className="px-6 py-3 rounded-2xl bg-white text-black font-bold text-xs hover:bg-zinc-100 shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all flex items-center gap-2"
            >
              <span>Launch Practice</span>
              <ArrowRight size={14} />
            </Link>
            <Link 
              href={WHATSAPP_LINK("Hi Docodo team! I'm a doctor and I want to set up my practice.")}
              className="px-5 py-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 font-bold text-xs transition-all flex items-center gap-2"
            >
              <MessageCircle size={15} />
              <span>WhatsApp Support</span>
            </Link>
          </div>
        </div>

        {/* Main 5-Column Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-16">
          {/* Col 1: Product */}
          <div>
            <h4 className="font-bold text-sm text-white font-display uppercase tracking-wider mb-5">
              Product
            </h4>
            <ul className="space-y-3">
              {FOOTER_LINKS.product.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--text-secondary)] hover:text-emerald-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Solutions */}
          <div>
            <h4 className="font-bold text-sm text-white font-display uppercase tracking-wider mb-5">
              Specialties
            </h4>
            <ul className="space-y-3">
              {FOOTER_LINKS.solutions.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--text-secondary)] hover:text-emerald-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Company */}
          <div>
            <h4 className="font-bold text-sm text-white font-display uppercase tracking-wider mb-5">
              Company
            </h4>
            <ul className="space-y-3">
              {FOOTER_LINKS.company.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--text-secondary)] hover:text-emerald-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Legal & Security */}
          <div>
            <h4 className="font-bold text-sm text-white font-display uppercase tracking-wider mb-5">
              Legal &amp; Trust
            </h4>
            <ul className="space-y-3">
              {FOOTER_LINKS.legal.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--text-secondary)] hover:text-emerald-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 5: Account & Launch */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-bold text-sm text-white font-display uppercase tracking-wider mb-5">
              Practice Account
            </h4>
            <ul className="space-y-3 mb-6">
              {FOOTER_LINKS.account.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[var(--text-secondary)] hover:text-emerald-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-6 text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-sm text-white">DOCODO.IN</span>
            <span>• Engineered with precision for healthcare practices in India.</span>
          </div>

          {/* Social Links */}
          <div className="flex items-center gap-5 text-[var(--text-secondary)]">
            <a
              href={CONTACT.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-red-500 transition-colors flex items-center gap-1.5 text-xs"
              title="Official YouTube Channel"
            >
              <Youtube size={16} />
              <span className="hidden md:inline">YouTube</span>
            </a>
            <a
              href={CONTACT.youtubeSecondary}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-red-400 transition-colors flex items-center gap-1.5 text-xs"
              title="Secondary YouTube Channel"
            >
              <Youtube size={16} />
              <span className="hidden md:inline">Channel 2</span>
            </a>
            <a
              href={CONTACT.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-pink-400 transition-colors flex items-center gap-1.5 text-xs"
              title="Official Instagram"
            >
              <Instagram size={16} />
              <span className="hidden md:inline">Instagram</span>
            </a>
            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sky-400 transition-colors flex items-center gap-1.5 text-xs"
              title="LinkedIn"
            >
              <Linkedin size={16} />
              <span className="hidden md:inline">LinkedIn</span>
            </a>
            <a
              href={CONTACT.medium}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors flex items-center gap-1.5 text-xs"
              title="Engineering Blog"
            >
              <BookOpen size={16} />
              <span className="hidden md:inline">Blog</span>
            </a>
          </div>

          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            © {new Date().getFullYear()} Docodo Technologies Pvt Ltd. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
