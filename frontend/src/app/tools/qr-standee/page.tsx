import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { Nav } from "@/components/sections/01-Nav";
import { Footer } from "@/components/sections/13-Footer";
import { SectionHeading } from "@/components/ui/SectionElements";
import { Badge } from "@/components/ui/FeedbackElements";
import { QrStandeeClient } from "./QrStandeeClient";

export const metadata: Metadata = buildPageMetadata(
  "Free Clinic Reception QR Standee Generator",
  "Create a printable OPD booking QR standee & WhatsApp booking link for your clinic in 30 seconds.",
  "/tools/qr-standee"
);

export default function QrStandeePage() {
  return (
    <main className="pt-20 bg-[var(--bg-void)] min-h-screen text-white print:pt-0 print:bg-white">
      <div className="print:hidden">
        <Nav />
      </div>
      <div className="py-16 md:py-24 print:py-4">
        <div className="container">
          <div className="print:hidden">
            <Badge variant="lime" className="mb-6">Free Clinic Growth Tool</Badge>
            <SectionHeading
              as="h1"
              headline="Free Clinic Reception QR Standee & WhatsApp Link Generator"
              sub="Turn walk-in patients and reception visitors into instant WhatsApp & online OPD bookings in 30 seconds. Print for your front desk at zero cost."
              align="left"
              className="mb-12"
            />
          </div>
          <QrStandeeClient />
        </div>
      </div>
      <div className="print:hidden">
        <Footer />
      </div>
    </main>
  );
}
