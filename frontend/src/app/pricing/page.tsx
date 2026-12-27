import React from "react";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { PricingSection } from "@/components/sections/09-PricingSection";
import { FAQSection } from "@/components/sections/11-FAQSection";
import { CustomerProof } from "@/components/sections/10-CustomerProof";
import { Footer } from "@/components/sections/13-Footer";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Clinic Software Pricing: Pilot ₹0, Starter ₹1,499",
  "Simple, transparent practice pricing with 0% commission. Join our Clinician Pilot Program for ₹0, or choose Starter at ₹1,499/mo or Growth at ₹3,499/mo.",
  "/pricing"
);

export default function PricingPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen">
      <Nav />
      <div className="pt-20">
        <PricingSection headingTag="h1" />
      </div>
      <CustomerProof />
      <FAQSection />
      <Footer />
    </main>
  );
}
