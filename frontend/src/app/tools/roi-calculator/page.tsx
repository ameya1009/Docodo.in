import React from "react";
import type { Metadata } from "next";
import { Nav } from "@/components/sections/01-Nav";
import { Footer } from "@/components/sections/13-Footer";
import { Badge } from "@/components/ui/FeedbackElements";
import { SectionHeading } from "@/components/ui/SectionElements";
import { buildPageMetadata } from "@/lib/metadata";
import RoiCalculatorClient from "./RoiCalculatorClient";

export const metadata: Metadata = buildPageMetadata(
  "Clinic Missed-Call & No-Show Revenue Leak Calculator",
  "Calculate how much monthly OPD revenue your clinic loses to unanswered calls and patient no-shows, and see your ROI with Docodo automated WhatsApp booking.",
  "/tools/roi-calculator"
);

export default function RoiCalculatorPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-void)] text-white pt-24">
      <Nav />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div>
          <Badge variant="lime" className="mb-4">Free Clinic ROI Calculator</Badge>
          <SectionHeading
            as="h1"
            headline="How much revenue is your clinic losing to missed calls & no-shows?"
            sub="Enter your daily OPD volume and consultation fee to quantify your monthly revenue leak and see how quickly Docodo pays for itself."
            align="left"
          />
        </div>

        <RoiCalculatorClient />
      </div>
      <Footer />
    </main>
  );
}
