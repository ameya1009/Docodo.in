"use client";

import React from "react";
import { Nav } from "@/components/sections/01-Nav";
import { CaseStudies as CaseStudiesSection } from "@/components/sections/09-CaseStudies";
import { Footer } from "@/components/sections/13-Footer";

export default function CaseStudiesPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen pt-20">
      <Nav />
      <CaseStudiesSection />
      <Footer />
    </main>
  );
}

