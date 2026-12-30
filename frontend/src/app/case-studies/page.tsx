import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { Nav } from "@/components/sections/01-Nav";
import { CaseStudies as CaseStudiesSection } from "@/components/sections/09-CaseStudies";
import { Footer } from "@/components/sections/13-Footer";

export const metadata: Metadata = buildPageMetadata(
  "Clinical Case Studies & Pilot Results",
  "See how Indian outpatient clinics and doctors in Pune and Mumbai use Docodo for 0% commission direct bookings, automated WhatsApp tokens, and automated reminders.",
  "/case-studies"
);

export default function CaseStudiesPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen pt-20">
      <Nav />
      <CaseStudiesSection />
      <Footer />
    </main>
  );
}

