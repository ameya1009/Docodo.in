"use client";

import React from "react";
import { Nav } from "@/components/sections/01-Nav";
import { WhatsAppDemo } from "@/components/sections/05-WhatsAppDemo";
import { Footer } from "@/components/sections/13-Footer";
import { SectionHeading } from "@/components/ui/SectionElements";
import { Badge } from "@/components/ui/FeedbackElements";

export default function WhatsAppNurturerPage() {
  return (
    <main className="pt-20">
      <Nav />
      <div className="py-24 bg-[var(--bg-void)]">
        <div className="container">
          <Badge variant="lime" className="mb-6">Clinical Tool: WhatsApp AI Assistant</Badge>
          <SectionHeading
            headline="Your clinic OPD closes at night. Your patient triage shouldn't."
            sub="Reply to prospective patient enquiries in 60 seconds, answer consultation timings and fees, and confirm slots 24/7 in English, Hindi, and Marathi."
            align="left"
            className="mb-12"
          />
        </div>
        <WhatsAppDemo />
      </div>
      <Footer />
    </main>
  );
}
