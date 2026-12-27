import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { PLANS_CONFIG, PLAN_IDS, PRICING_PLANS } from "@/lib/plans-config";
import { CASE_STUDIES, CARE_PLANS } from "@/lib/constants";
import { jsonLd } from "@/lib/metadata";
import { generateInvoiceData, generateTaxInvoiceHtml } from "@/lib/services/invoice-email-service";
import { createSaasReceiptData, renderSaasReceiptHtml } from "@/lib/billing/saas-receipt";

const SRC_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(__dirname, "../../..");

function walkFiles(dir: string, exts = [".ts", ".tsx"]): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

describe("Sprint 2: Founder Decisions & Hardening", () => {
  describe("Decision 1: Sole Proprietorship (no Docodo Pvt Ltd / Private Limited claims)", () => {
    it("removes Private Limited / Pvt Ltd claims for Docodo across frontend/src", () => {
      const files = walkFiles(SRC_ROOT);
      const offenders: string[] = [];

      for (const file of files) {
        const rel = path.relative(SRC_ROOT, file).replace(/\\/g, "/");
        if (rel.includes("tests/sprint2_founder_decisions_and_hardening.test.ts")) continue;
        // Skip mock third-party lead company name in LinkedInAdapter
        const content = fs.readFileSync(file, "utf-8");
        const lines = content.split(/\r?\n/);
        lines.forEach((line, idx) => {
          if (/Private Limited|Pvt\.?\s*Ltd/i.test(line)) {
            if (rel.endsWith("LinkedInAdapter.ts") && line.includes("Glamour Group Wellness")) return;
            if (rel.endsWith("clinical_rebrand.test.ts") && line.includes(".not.toContain")) return;
            offenders.push(`${rel}:${idx + 1}: ${line.trim()}`);
          }
        });
      }

      expect(offenders).toEqual([]);
    });

    it("renders invoice and SaaS receipt as Docodo Technologies without Private Limited or PTC CIN", () => {
      const invoice = generateInvoiceData({
        clientName: "Dr. Meera Joshi",
        clientEmail: "meera@clinic.in",
        businessName: "Joshi Clinic",
        planId: "GROWTH",
        planName: "Growth",
        amountPaid: 3499,
        paymentId: "pay_s2_1",
        orderId: "order_s2_1",
      });
      const invoiceHtml = generateTaxInvoiceHtml(invoice);
      expect(invoiceHtml).toContain("Docodo Technologies");
      expect(invoiceHtml).not.toContain("Private Limited");
      expect(invoiceHtml).not.toContain("U72900PN2026PTC219800");

      const receipt = createSaasReceiptData({
        planName: "Starter",
        billingPeriod: "Monthly",
        amountInr: 1499,
        razorpayOrderId: "order_s2_2",
        razorpayPaymentId: "pay_s2_2",
        customerName: "Dr. Meera Joshi",
        businessName: "Joshi Clinic",
      });
      const receiptHtml = renderSaasReceiptHtml(receipt);
      expect(receiptHtml).toContain("Docodo Technologies");
      expect(receiptHtml).not.toContain("Private Limited");
    });
  });

  describe("Decision 2: Restored real case studies & removed unverified aggregateRating", () => {
    it("restores BIOgram Health Clinic and Dr. Patangankar Dental Clinic in CASE_STUDIES", () => {
      const names = CASE_STUDIES.map((c) => c.company);
      expect(names).toContain("BIOgram Health Clinic");
      expect(names).toContain("Dr. Patangankar Dental Clinic");
      for (const study of CASE_STUDIES) {
        expect((study as { rating?: unknown }).rating).toBeUndefined();
      }
    });

    it("keeps unverified aggregateRating removed from JSON-LD and demo widget name neutral", () => {
      const appNode = jsonLd["@graph"].find((n) => n["@type"] === "SoftwareApplication") as {
        aggregateRating?: unknown;
        offers?: { lowPrice?: string; highPrice?: string; offerCount?: string };
      };
      expect(appNode?.aggregateRating).toBeUndefined();
      expect(appNode?.offers?.lowPrice).toBe("0");
      expect(appNode?.offers?.highPrice).toBe("7999");

      const demoWidget = fs.readFileSync(
        path.join(SRC_ROOT, "components/sections/05-WhatsAppDemo.tsx"),
        "utf-8"
      );
      expect(demoWidget).toContain("Docodo Demo Dental Clinic");
    });
  });

  describe("Decision 3: Premium market-aligned pricing (0 / 1499 / 3499 / 7999)", () => {
    it("sets single source of truth pricing in PLANS_CONFIG, PRICING_PLANS, and CARE_PLANS", () => {
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].price).toBe(0);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].price).toBe(1499);
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].price).toBe(3499);
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].price).toBe(7999);

      expect(PRICING_PLANS.map((p) => p.price)).toEqual(["₹0", "₹1,499", "₹3,499", "₹7,999"]);
      expect(CARE_PLANS.map((p) => p.monthlyPrice)).toEqual([0, 1499, 3499]);
    });

    it("derives verify-payment expected amounts directly from PLANS_CONFIG without hardcoded old prices", () => {
      const verifyRoute = fs.readFileSync(
        path.join(SRC_ROOT, "app/api/verify-payment/route.ts"),
        "utf-8"
      );
      expect(verifyRoute).toContain("PLANS_CONFIG[PLAN_IDS.CONCIERGE].price");
      expect(verifyRoute).toContain("PLANS_CONFIG[PLAN_IDS.GROWTH].price");
      expect(verifyRoute).toContain("PLANS_CONFIG[PLAN_IDS.STARTER].price");
      expect(verifyRoute).not.toMatch(/\b(999|2499|4999)\b/);
    });
  });

  describe("DOC-201: Prisma TLS default verification", () => {
    it("defaults rejectUnauthorized to true unless explicitly opted out with 'false'", () => {
      const prismaSrc = fs.readFileSync(path.join(SRC_ROOT, "lib/prisma.ts"), "utf-8");
      expect(prismaSrc).toContain('process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false"');
      expect(prismaSrc).not.toContain("rejectUnauthorized: false");
    });
  });

  describe("DOC-202: CI audit step & sanitized API error responses", () => {
    it("includes npm audit --omit=dev --audit-level=high in CI workflow", () => {
      const ciYml = fs.readFileSync(path.join(REPO_ROOT, ".github/workflows/ci.yml"), "utf-8");
      expect(ciYml).toContain("npm audit --omit=dev --audit-level=high");
    });

    it("does not return raw error.message / err.message in 500 JSON responses", () => {
      const apiFiles = walkFiles(path.join(SRC_ROOT, "app/api"), [".ts"]);
      const offenders: string[] = [];

      for (const file of apiFiles) {
        const rel = path.relative(SRC_ROOT, file).replace(/\\/g, "/");
        const content = fs.readFileSync(file, "utf-8");
        const lines = content.split(/\r?\n/);
        lines.forEach((line, idx) => {
          const hasRawErrMessage =
            /\berror\s*:\s*(err|error)\??\.message\b/.test(line) ||
            /\b(emailNotice|emailError)\s*=\s*(err|error)\b.*\.message\b/.test(line);
          if (!hasRawErrMessage) return;
          const context = lines.slice(Math.max(0, idx - 4), idx + 1).join("\n");
          if (/EntitlementError/.test(context)) return;
          offenders.push(`${rel}:${idx + 1}: ${line.trim()}`);
        });
      }

      expect(offenders).toEqual([]);
    });

    it("bounds cron/greetings pagination loops and guards optional whatsAppLog calls", () => {
      const greetingsSrc = fs.readFileSync(
        path.join(SRC_ROOT, "app/api/cron/greetings/route.ts"),
        "utf-8"
      );
      expect(greetingsSrc).not.toContain("while (true)");
      expect(greetingsSrc).toContain("MAX_BUSINESS_BATCHES");
      expect(greetingsSrc).toContain("MAX_CUSTOMER_BATCHES");
      expect(greetingsSrc).toContain('typeof prisma.whatsAppLog?.findFirst === "function"');
      expect(greetingsSrc).toContain('typeof prisma.whatsAppLog?.create === "function"');
    });

    it("returns safe generic error message from v1/availability on DB failure", async () => {
      vi.resetModules();
      vi.doMock("@/lib/prisma", () => ({
        prisma: {
          business: {
            findFirst: vi.fn().mockRejectedValue(new Error("SENSITIVE_DB_PASSWORD_LEAK")),
            findUnique: vi.fn().mockRejectedValue(new Error("SENSITIVE_DB_PASSWORD_LEAK")),
          },
        },
      }));
      const { GET } = await import("@/app/api/v1/availability/route");
      const req = new NextRequest("https://docodo.in/api/v1/availability?slug=test-clinic&date=2026-12-28");
      const res = await GET(req);
      const body = await res.json();
      expect(res.status).toBe(500);
      expect(JSON.stringify(body)).not.toContain("SENSITIVE_DB_PASSWORD_LEAK");
      expect(body.error).toBe("Failed to calculate slot availability");
      vi.doUnmock("@/lib/prisma");
    });
  });

  describe("DOC-203 & DOC-205: auth emailVerified propagation & Oracle compose hardening", () => {
    it("propagates emailVerified in auth.ts jwt and session callbacks", () => {
      const authSrc = fs.readFileSync(path.join(SRC_ROOT, "lib/auth.ts"), "utf-8");
      expect(authSrc).toContain("token.emailVerified =");
      expect(authSrc).toContain("session.user.emailVerified = new Date(token.emailVerified)");
    });

    it("hardens Oracle docker-compose.yml with required password env var and localhost n8n bind", () => {
      const compose = fs.readFileSync(
        path.join(REPO_ROOT, "deploy/oracle-free-tier/docker-compose.yml"),
        "utf-8"
      );
      expect(compose).not.toContain("change_me_strong_password");
      expect(compose).toContain("127.0.0.1:5678:5678");
      expect(compose).toMatch(/\$\{N8N_(?:BASIC_AUTH_)?PASSWORD:\?/);
    });
  });
});
