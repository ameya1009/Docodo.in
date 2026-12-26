"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Nav } from "@/components/sections/01-Nav";
import { Hero } from "@/components/sections/02-Hero";
import { useScrollReveal } from "@/hooks";

const PainPoints = dynamic(() =>
  import("@/components/sections/03-Pain").then((mod) => mod.PainPoints)
);
const Setup15Min = dynamic(() =>
  import("@/components/sections/04-Setup15Min").then((mod) => mod.Setup15Min)
);
const LiveInteractiveDemo = dynamic(() =>
  import("@/components/sections/05-LiveInteractiveDemo").then(
    (mod) => mod.LiveInteractiveDemo
  )
);
const FeatureMatrix = dynamic(() =>
  import("@/components/sections/06-FeatureMatrix").then(
    (mod) => mod.FeatureMatrix
  )
);
const BeforeAfter = dynamic(() =>
  import("@/components/sections/07-BeforeAfter").then((mod) => mod.BeforeAfter)
);
const BuiltForLocals = dynamic(() =>
  import("@/components/sections/08-BuiltForLocals").then(
    (mod) => mod.BuiltForLocals
  )
);
const PricingSection = dynamic(() =>
  import("@/components/sections/09-PricingSection").then(
    (mod) => mod.PricingSection
  )
);
const CustomerProof = dynamic(() =>
  import("@/components/sections/10-CustomerProof").then(
    (mod) => mod.CustomerProof
  )
);
const FAQSection = dynamic(() =>
  import("@/components/sections/11-FAQSection").then((mod) => mod.FAQSection)
);
const TrustSecurity = dynamic(() =>
  import("@/components/sections/12-TrustSecurity").then(
    (mod) => mod.TrustSecurity
  )
);
const Footer = dynamic(() =>
  import("@/components/sections/13-Footer").then((mod) => mod.Footer)
);
const FloatingWhatsApp = dynamic(
  () =>
    import("@/components/ui/FloatingWhatsApp").then(
      (mod) => mod.FloatingWhatsApp
    ),
  { ssr: false }
);

export function HomePageClient() {
  // Initialize GSAP Scroll Reveals
  useScrollReveal();

  return (
    <main className="relative bg-[var(--bg-void)] overflow-x-hidden">
      {/* 1. Header Navigation */}
      <Nav />

      {/* 2. Hero Section */}
      <Hero />

      {/* 3. Problem Section */}
      <PainPoints />

      {/* 4. The 15-Minute Setup Promise */}
      <Setup15Min />

      {/* 5. Live Product Demonstration Workflow */}
      <LiveInteractiveDemo />

      {/* 6. Comprehensive Product Features (A-I) */}
      <FeatureMatrix />

      {/* 7. Before vs After Comparison */}
      <BeforeAfter />

      {/* 8. Built for Local Businesses Verticals */}
      <BuiltForLocals />

      {/* 9. Simple Transparent Pricing */}
      <PricingSection />

      {/* 10. Honest Social Proof & Pilot Program */}
      <CustomerProof />

      {/* 11. Frequently Asked Questions */}
      <FAQSection />

      {/* 12. Trust & Security Guarantees */}
      <TrustSecurity />

      {/* 13. Comprehensive Footer */}
      <Footer />

      {/* Floating Sticky WhatsApp Quick Chat */}
      <FloatingWhatsApp />
    </main>
  );
}
