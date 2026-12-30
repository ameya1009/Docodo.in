"use client";

import React, { useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ArrowRight, Sparkles, Shield, Zap, Loader2, CheckCircle2, Stethoscope, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PRICING_PLANS } from "@/lib/constants";
import { loadRazorpayScript } from "@/lib/razorpay";

export const PricingSection = ({ headingTag = "h2" }: { headingTag?: "h1" | "h2" } = {}) => {
  const HeadingTag = headingTag;
  const router = useRouter();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [paidPlan, setPaidPlan] = useState<string | null>(null);

  const handlePlanCheckout = async (plan: any) => {
    setLoadingPlan(plan.id);
    // If pilot/free plan, go directly to signup
    if (plan.id === "pilot" || plan.price === "₹0") {
      router.push("/auth/signup");
      return;
    }

    // Route directly to authenticated checkout with selected plan
    router.push(plan.ctaHref || `/checkout?plan=${plan.id}`);
  };

  return (
    <section id="pricing" className="py-24 lg:py-32 bg-transparent border-y border-[var(--border-subtle)] relative overflow-hidden">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* Success Modal */}
      <AnimatePresence>
        {paidPlan && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-layer-3 border-emerald-500/50 p-8 rounded-3xl max-w-md w-full text-center space-y-6 relative overflow-hidden"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <CheckCircle2 size={36} />
              </div>
              <div>
                <h3 className="text-heading font-black text-white font-display">
                  {paidPlan} Activated! 🎉
                </h3>
                <p className="text-meta text-[var(--text-secondary)] mt-2 font-mono">
                  Verified via Razorpay — your clinic workspace is ready.
                </p>
              </div>

              {/* Progressive Provisioning Checklist */}
              <div className="p-4 glass-layer-1 rounded-2xl text-left space-y-4">
                <p className="text-meta font-bold uppercase tracking-wider text-emerald-400 font-mono">
                  Activating Your Clinic Tools
                </p>
                <div className="space-y-2 text-meta">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>Isolated DPDP 2023 patient database initialized</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>Morning &amp; evening OPD calendar + printable QR standee active</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>Automated 24h WhatsApp reminders &amp; zero-missed-call triage ready</span>
                  </div>
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full font-bold bg-white text-black hover:bg-zinc-100 shadow-[0_0_20px_rgba(255,255,255,0.2)] min-h-[48px] rounded-2xl"
                onClick={() => {
                  setPaidPlan(null);
                  router.push("/onboarding");
                }}
              >
                Continue to 15-Min Onboarding <ArrowRight size={16} className="ml-1" />
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="container relative z-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-meta font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/25 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Stethoscope size={14} className="text-emerald-400" /> Transparent Clinical Pricing
          </div>
          <HeadingTag className={`${headingTag === "h1" ? "text-display" : "text-heading"} font-display font-black text-white mb-4`}>
            Predictable Practice Pricing. 0% Aggregator Cuts.
          </HeadingTag>
          <p className="text-body text-[var(--text-secondary)] max-w-2xl mx-auto">
            Start free on our Pilot tier. Upgrade when you need automated 24h WhatsApp reminders, a printable reception QR standee, multi-doctor OPD scheduling, and 100% direct UPI settlements with 0% aggregator commission.
          </p>
          <div className="mt-4">
            <Link
              href="/book/demo-clinic"
              className="inline-flex items-center gap-2 text-meta font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
            >
              Experience a live patient booking page (/book/demo-clinic) <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {PRICING_PLANS.map((plan) => {
            const isConcierge = plan.id === "setup-service";
            return (
              <div
                key={plan.id}
                className={`min-w-0 p-6 sm:p-8 rounded-3xl flex flex-col justify-between relative transition-all duration-300 hover:-translate-y-1 ${
                  plan.popular
                    ? "glass-layer-3 border-2 border-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.15)] ring-1 ring-emerald-400/40"
                    : isConcierge
                    ? "glass-layer-2 border border-amber-500/40 hover:border-amber-400/70 shadow-[0_4px_25px_rgba(245,158,11,0.08)]"
                    : "glass-layer-2 hover:border-emerald-500/40 hover:shadow-2xl"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-emerald-400 text-black text-meta font-black uppercase tracking-wider rounded-full shadow-lg flex items-center gap-2 whitespace-nowrap">
                    <Sparkles size={11} className="text-black" /> Recommended
                  </div>
                )}
                {isConcierge && !plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-400 text-black text-meta font-black uppercase tracking-wider rounded-full shadow-lg flex items-center gap-2 whitespace-nowrap">
                    <Sparkles size={11} className="text-black" /> Concierge Setup
                  </div>
                )}

                <div>
                  <div className="mb-6">
                    <span className="text-meta font-mono font-bold uppercase px-4 py-1 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {plan.badge}
                    </span>
                    <h3 className="font-bold text-heading text-white font-display mt-4">
                      {plan.name}
                    </h3>
                    <p className="text-meta text-[var(--text-secondary)] mt-2 min-h-[40px] font-normal">
                      {plan.description}
                    </p>
                  </div>

                  <div className="my-6 pb-6 border-b border-[var(--border-subtle)]">
                    <div className="flex items-baseline gap-2">
                      <span className="text-heading font-black text-white font-display">
                        {plan.price}
                      </span>
                      <span className="text-meta text-[var(--text-muted)] font-mono">
                        /{plan.period}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 mb-8">
                    {plan.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2 text-meta text-[var(--text-secondary)]">
                        <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Button
                    variant={plan.popular ? "primary" : "secondary"}
                    size="lg"
                    className={`w-full font-bold shadow-md min-h-[48px] text-body rounded-2xl ${
                      plan.popular
                        ? "bg-emerald-400 text-black hover:bg-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                        : isConcierge && !plan.popular
                        ? "border-amber-400/60 text-amber-300 hover:bg-amber-400/10"
                        : "border-white/15 text-white hover:bg-white/[0.06]"
                    }`}
                    onClick={() => handlePlanCheckout(plan)}
                    disabled={loadingPlan === plan.id}
                  >
                    {loadingPlan === plan.id ? (
                      <><Loader2 size={14} className="animate-spin mr-1.5" /> Opening Checkout...</>
                    ) : (
                      <>{plan.cta} <ArrowRight size={14} className="ml-1" /></>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Enhanced Clinical Trust & Security Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[var(--border-subtle)] text-meta">
          <div className="p-6 rounded-3xl glass-layer-1 flex items-start gap-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Shield size={20} />
            </div>
            <div>
              <p className="font-bold text-body text-white font-display mb-2">DPDP Act 2023 Aligned</p>
              <p className="text-meta text-[var(--text-secondary)]">Certified high-security cloud regions, row-level tenant isolation &amp; complete clinical data privacy.</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl glass-layer-1 flex items-start gap-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Zap size={20} />
            </div>
            <div>
              <p className="font-bold text-body text-white font-display mb-2">0% Aggregator Commission</p>
              <p className="text-meta text-[var(--text-secondary)]">100% direct UPI settlement straight into your clinic bank account with zero platform cuts.</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl glass-layer-1 flex items-start gap-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Lock size={20} />
            </div>
            <div>
              <p className="font-bold text-body text-white font-display mb-2">Direct Clinic UPI Settlement</p>
              <p className="text-meta text-[var(--text-secondary)]">Patients pay your clinic directly via UPI or Pay at Venue. Razorpay is used only for Docodo B2B SaaS billing.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
