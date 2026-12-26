import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

vi.mock("next-auth", () => ({
  default: () => ({
    auth: (handler: unknown) => handler,
  }),
}));

import nextConfig from "../../next.config";
import middleware from "../middleware";
import { SITE_CONFIG, defaultMetadata, buildPageMetadata, jsonLd } from "../lib/metadata";
import { metadata as homeMetadata } from "../app/page";
import { metadata as featuresMetadata } from "../app/features/page";
import { metadata as automationsMetadata } from "../app/automations/page";
import { metadata as pricingMetadata } from "../app/pricing/page";

function extractTitleString(title: unknown): string {
  if (typeof title === "string") return title;
  if (title && typeof title === "object") {
    const obj = title as { absolute?: string; default?: string };
    return obj.absolute ?? obj.default ?? "";
  }
  return "";
}

describe("SEO, Security Headers & Nonce CSP Verification", () => {
  describe("1. Homepage & Default Metadata", () => {
    it("homepage title is 30-60 chars, description is 120-160 chars, and canonical is https://www.docodo.in/", () => {
      const title = extractTitleString(homeMetadata.title);
      expect(title.length).toBeGreaterThanOrEqual(30);
      expect(title.length).toBeLessThanOrEqual(60);

      const description = homeMetadata.description ?? "";
      expect(description.length).toBeGreaterThanOrEqual(120);
      expect(description.length).toBeLessThanOrEqual(160);

      expect(homeMetadata.alternates?.canonical).toBe("https://www.docodo.in/");
    });

    it("SITE_CONFIG and jsonLd use canonical https://www.docodo.in", () => {
      expect(SITE_CONFIG.url).toBe("https://www.docodo.in");
      expect(SITE_CONFIG.ogImage).toBe("https://www.docodo.in/og-image.png");

      const org = jsonLd["@graph"].find((n) => n["@type"] === "Organization") as
        | { url?: string; logo?: string }
        | undefined;
      expect(org?.url).toBe("https://www.docodo.in");
      expect(org?.logo).toBe("https://www.docodo.in/images/logo.png");
    });

    it("og-image.png exists at both /og-image.png and /images/og-image.png", () => {
      const publicDir = path.resolve(process.cwd(), "public");
      expect(fs.existsSync(path.join(publicDir, "og-image.png"))).toBe(true);
      expect(fs.existsSync(path.join(publicDir, "images", "og-image.png"))).toBe(true);
    });
  });

  describe("2. Inner Page Canonicals & buildPageMetadata", () => {
    it("defaultMetadata has NO hardcoded alternates.canonical", () => {
      expect(defaultMetadata.alternates?.canonical).toBeUndefined();
      const titleObj = defaultMetadata.title as { default?: string; template?: string };
      expect(titleObj.default).toBe("Docodo | Clinic Booking & WhatsApp CRM for Doctors");
      expect(titleObj.template).toBe("%s | Docodo");
    });

    it("buildPageMetadata produces self-referencing canonicals and complete OpenGraph", () => {
      const built = buildPageMetadata(
        "Clinic Booking & WhatsApp Automation Features",
        "Explore Docodo's clinical practice features.",
        "/features"
      );

      expect(built.alternates?.canonical).toBe("https://www.docodo.in/features");
      expect(built.openGraph).toMatchObject({
        type: "website",
        url: "https://www.docodo.in/features",
        title: "Clinic Booking & WhatsApp Automation Features",
        description: "Explore Docodo's clinical practice features.",
      });
      expect(built.openGraph?.images).toBeDefined();
    });

    it("features, automations, and pricing pages have self-referencing canonicals and <= 60 char titles", () => {
      const cases = [
        { meta: featuresMetadata, expectedUrl: "https://www.docodo.in/features" },
        { meta: automationsMetadata, expectedUrl: "https://www.docodo.in/automations" },
        { meta: pricingMetadata, expectedUrl: "https://www.docodo.in/pricing" },
      ];

      for (const { meta, expectedUrl } of cases) {
        const title = extractTitleString(meta.title);
        expect(title.length).toBeGreaterThanOrEqual(30);
        expect(title.length).toBeLessThanOrEqual(60);
        expect(meta.alternates?.canonical).toBe(expectedUrl);
        expect((meta.openGraph as { url?: string } | undefined)?.url).toBe(expectedUrl);
      }
    });
  });

  describe("3. next.config.ts Permissions-Policy", () => {
    it("includes Permissions-Policy in header rules", async () => {
      const headerRules = await nextConfig.headers?.();
      expect(Array.isArray(headerRules)).toBe(true);

      const nonBookRule = headerRules?.find((r) => r.source === "/((?!book(?:/|$)).*)");
      const bookRule = headerRules?.find((r) => r.source === "/book/:path*");

      const nonBookPerm = nonBookRule?.headers.find((h) => h.key === "Permissions-Policy");
      const bookPerm = bookRule?.headers.find((h) => h.key === "Permissions-Policy");

      expect(nonBookPerm?.value).toContain("camera=()");
      expect(nonBookPerm?.value).toContain("payment=(self \"https://checkout.razorpay.com\")");
      expect(bookPerm?.value).toContain("camera=()");
    });
  });

  describe("4. middleware.ts Nonce CSP Report-Only", () => {
    it("sets Content-Security-Policy-Report-Only with per-request nonce and no unsafe-inline in script-src", async () => {
      const req1 = new NextRequest("https://www.docodo.in/features");
      const req2 = new NextRequest("https://www.docodo.in/features");

      const res1 = await middleware(req1);
      const res2 = await middleware(req2);

      const csp1 = res1.headers.get("Content-Security-Policy-Report-Only") ?? "";
      const csp2 = res2.headers.get("Content-Security-Policy-Report-Only") ?? "";
      const nonce1 = res1.headers.get("x-nonce") ?? "";
      const nonce2 = res2.headers.get("x-nonce") ?? "";

      expect(nonce1.length).toBeGreaterThan(10);
      expect(nonce2.length).toBeGreaterThan(10);
      expect(nonce1).not.toBe(nonce2);

      expect(csp1).toContain(`'nonce-${nonce1}'`);
      expect(csp1).toContain("'strict-dynamic'");
      expect(csp1).toContain("frame-ancestors 'none'");

      const scriptSrcMatch = csp1.match(/script-src[^;]*/);
      expect(scriptSrcMatch).not.toBeNull();
      expect(scriptSrcMatch?.[0]).not.toContain("'unsafe-inline'");
      expect(scriptSrcMatch?.[0]).not.toContain("'unsafe-eval'");
      expect(csp2).toContain(`'nonce-${nonce2}'`);
    });

    it("permits frame-ancestors * on /book/ routes", async () => {
      const req = new NextRequest("https://www.docodo.in/book/demo-clinic");
      const res = await middleware(req);
      const csp = res.headers.get("Content-Security-Policy-Report-Only") ?? "";

      expect(csp).toContain("frame-ancestors *");
      expect(csp).not.toContain("frame-ancestors 'none'");
    });

    it("sets nonce CSP Report-Only and x-nonce on auth-protected /dashboard routes", async () => {
      const req = new NextRequest("https://www.docodo.in/dashboard/bookings");
      const res = await middleware(req);
      const csp = res.headers.get("Content-Security-Policy-Report-Only") ?? "";
      const nonce = res.headers.get("x-nonce") ?? "";

      expect(nonce.length).toBeGreaterThan(10);
      expect(csp).toContain(`'nonce-${nonce}'`);
      expect(csp).toContain("frame-ancestors 'none'");
    });
  });
});
