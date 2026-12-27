import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

vi.mock("@/lib/actions/growth-os/auth-guard", () => ({
  requireFounderOrAdmin: vi.fn().mockResolvedValue({ id: "founder_1", role: "FOUNDER" }),
}));

import {
  generateInvoiceData,
  generateTaxInvoiceHtml,
  generateForgotPasswordHtml,
} from "@/lib/services/invoice-email-service";
import {
  createSaasReceiptData,
  renderSaasReceiptHtml,
  SAAS_SAC_CODE,
} from "@/lib/billing/saas-receipt";
import { getRazorpayClient, hasValidRazorpayConfig } from "@/lib/razorpay";
import { leadGeneratorEngine } from "@/lib/growth-os/agents/LeadGeneratorEngine";
import { productCatalogAgent } from "@/lib/growth-os/agents/ProductCatalogAgent";
import { PLANS_CONFIG, PLAN_IDS } from "@/lib/plans-config";
import { getRevenueMetricsAction } from "@/lib/actions/growth-os/revenue-os";

const FRONTEND_ROOT = path.resolve(__dirname, "../..");

describe("Sprint 3 — Non-GST Bill of Supply, Security, Pricing & Polish (DOC-301..DOC-307)", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("DOC-301: Non-GST Bill of Supply default + optional DOCODO_GSTIN with zero 1-paisa drift", () => {
    it("renders Non-GST Bill of Supply with SAC 998314, zero GSTIN, and zero 18% tax when DOCODO_GSTIN is unset", () => {
      delete process.env.DOCODO_GSTIN;
      delete process.env.NEXTAUTH_URL;
      delete process.env.NEXT_PUBLIC_APP_URL;
      const invoice = generateInvoiceData({
        clientName: "Dr. Meera Kulkarni",
        clientEmail: "meera@clinic.in",
        businessName: "Kulkarni Clinic",
        planId: "growth",
        planName: "Growth Plan",
        amountPaid: 3499,
        paymentId: "pay_nongst_1",
        orderId: "order_nongst_1",
      });

      const html = generateTaxInvoiceHtml(invoice);
      expect(html).toContain("Bill of Supply (Non-GST)");
      expect(html).toContain("Non-GST Registered — Sole Proprietorship");
      expect(html).toContain("Issued under non-GST composition / below-threshold supply");
      expect(html).toContain(SAAS_SAC_CODE);
      expect(html).toContain("₹0.00");
      expect(html).not.toContain("27AABCD1234E1Z5");
      expect(html).not.toContain("CGST (9.0%)");
      expect(html).not.toContain("SGST (9.0%)");
      expect(html).toContain("https://www.docodo.in/dashboard");

      const receipt = createSaasReceiptData({
        planName: "Growth",
        billingPeriod: "Monthly",
        amountInr: 3499,
        razorpayOrderId: "order_r_1",
        razorpayPaymentId: "pay_r_1",
      });
      const receiptHtml = renderSaasReceiptHtml(receipt);
      expect(receiptHtml).toContain("Bill of Supply (Non-GST)");
      expect(receiptHtml).toContain("998314");
      expect(receiptHtml).not.toContain("CGST (9%)");
      expect(receiptHtml).toContain("&#8377;0.00");
    });

    it("computes CGST + SGST === totalTax exactly (zero 1-paisa drift) when DOCODO_GSTIN is set", () => {
      process.env.DOCODO_GSTIN = "27AABCU9603R1ZM";
      // Pick gross amount where taxable = round(gross/1.18, 2) yields odd-paisa totalTax
      const invoice = generateInvoiceData({
        clientName: "Dr. Rohan Deshmukh",
        clientEmail: "rohan@clinic.in",
        businessName: "Deshmukh Clinic",
        planId: "starter",
        planName: "Starter Plan",
        amountPaid: 1499,
        paymentId: "pay_gst_1",
        orderId: "order_gst_1",
      });

      const html = generateTaxInvoiceHtml(invoice);
      expect(html).toContain("Tax Invoice");
      expect(html).toContain("27AABCU9603R1ZM");
      expect(html).toContain("998314");
      expect(html).toContain("CGST (9.0%)");
      expect(html).toContain("SGST (9.0%)");

      const cgstMatch = html.match(/CGST \(9\.0%\):<\/td>\s*<td[^>]*>₹([\d.]+)<\/td>/);
      const sgstMatch = html.match(/SGST \(9\.0%\):<\/td>\s*<td[^>]*>₹([\d.]+)<\/td>/);
      const taxableMatch = html.match(/Taxable Amount:<\/td>\s*<td[^>]*>₹([\d.]+)<\/td>/);
      expect(cgstMatch && sgstMatch && taxableMatch).toBeTruthy();

      const cgst = Number(cgstMatch![1]);
      const sgst = Number(sgstMatch![1]);
      const taxable = Number(taxableMatch![1]);
      const expectedTotalTax = Number((1499 - taxable).toFixed(2));
      expect(Number((cgst + sgst).toFixed(2))).toBe(expectedTotalTax);
    });

    it("awaits sendWelcomeWithInvoiceEmail inside verify-payment route", () => {
      const routeSrc = fs.readFileSync(
        path.join(FRONTEND_ROOT, "src/app/api/verify-payment/route.ts"),
        "utf8"
      );
      expect(routeSrc).toMatch(/await\s+sendWelcomeWithInvoiceEmail\s*\(/);
      expect(routeSrc).not.toMatch(/import\(["']@\/lib\/services\/invoice-email-service["']\)\.then\(/);
    });
  });

  describe("DOC-302: Email URL HTML escaping & Razorpay config guard", () => {
    it("escapes activationUrl and resetUrl to prevent HTML attribute injection", () => {
      const maliciousActivation = 'https://www.docodo.in/activate?x=" onclick="alert(1)';
      const invoice = generateInvoiceData({
        clientName: "Dr. Test",
        clientEmail: "test@clinic.in",
        businessName: "Test Clinic",
        planId: "starter",
        planName: "Starter",
        amountPaid: 1499,
        paymentId: "pay_x",
        orderId: "order_x",
        activationUrl: maliciousActivation,
      });
      const invoiceHtml = generateTaxInvoiceHtml(invoice);
      expect(invoiceHtml).not.toContain('onclick="alert(1)"');
      expect(invoiceHtml).toContain("&quot; onclick=&quot;alert(1)");

      const maliciousReset = 'https://www.docodo.in/auth/reset-password?t="><script>alert(1)</script>';
      const resetHtml = generateForgotPasswordHtml({
        resetUrl: maliciousReset,
        email: "test@clinic.in",
      });
      expect(resetHtml).not.toContain("<script>alert(1)</script>");
      expect(resetHtml).toContain("&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;");
    });

    it("detects placeholder, whitespace, and uppercase placeholder Razorpay credentials via hasValidRazorpayConfig()", () => {
      process.env.RAZORPAY_KEY_ID = "rzp_test_placeholder";
      process.env.RAZORPAY_KEY_SECRET = "placeholder_secret";
      expect(hasValidRazorpayConfig()).toBe(false);

      process.env.RAZORPAY_KEY_ID = "   ";
      process.env.RAZORPAY_KEY_SECRET = "   ";
      expect(hasValidRazorpayConfig()).toBe(false);

      process.env.RAZORPAY_KEY_ID = "rzp_test_PLACEHOLDER";
      process.env.RAZORPAY_KEY_SECRET = "PLACEHOLDER_secret";
      expect(hasValidRazorpayConfig()).toBe(false);

      process.env.RAZORPAY_KEY_ID = "rzp_live_1234567890";
      process.env.RAZORPAY_KEY_SECRET = "real_secret_value";
      expect(hasValidRazorpayConfig()).toBe(true);
    });

    it("throws cleanly at production runtime when Razorpay credentials are invalid, but allows build-phase fallback", () => {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.VITEST;
      delete process.env.NEXT_PHASE;
      process.env.RAZORPAY_KEY_ID = "rzp_test_PLACEHOLDER";
      process.env.RAZORPAY_KEY_SECRET = "   ";

      try {
        expect(() => getRazorpayClient()).toThrow(/Razorpay is not configured with valid production credentials/);

        process.env.NEXT_PHASE = "phase-production-build";
        expect(() => getRazorpayClient()).not.toThrow();
      } finally {
        vi.unstubAllEnvs();
      }
    });
  });

  describe("DOC-303: Pricing alignment in growth-os agents", () => {
    it("contains zero stale ₹999, ₹2,499, or %E2%82%B92499 pricing in LeadGeneratorEngine.ts", () => {
      const leads = leadGeneratorEngine.getAllLeads();
      const serialized = JSON.stringify(leads);
      expect(serialized).not.toContain("₹2,499");
      expect(serialized).not.toContain("%E2%82%B92499");
      expect(serialized).not.toContain("₹999");
      expect(serialized).toContain(PLANS_CONFIG[PLAN_IDS.GROWTH].displayPrice);
      expect(serialized).toContain(PLANS_CONFIG[PLAN_IDS.STARTER].displayPrice);
    });

    it("aligns ProductCatalogAgent module pricing with PLANS_CONFIG", () => {
      const products = productCatalogAgent.getAllProducts();
      const starterPrice = PLANS_CONFIG[PLAN_IDS.STARTER].price;
      const growthPrice = PLANS_CONFIG[PLAN_IDS.GROWTH].price;
      const setupPrice = PLANS_CONFIG[PLAN_IDS.CONCIERGE].price;

      for (const product of products) {
        expect([starterPrice, growthPrice]).toContain(product.pricing.monthlyINR);
        expect(product.pricing.setupFeeINR).toBe(setupPrice);
      }
    });
  });

  describe("DOC-304 & DOC-306: Live QA polish & Honest Revenue OS metrics", () => {
    it("uses SAC 998314 in BlueprintProgressDashboard.tsx and invoice-email-service.ts", () => {
      const dashboardSrc = fs.readFileSync(
        path.join(FRONTEND_ROOT, "src/components/blueprint/BlueprintProgressDashboard.tsx"),
        "utf8"
      );
      expect(dashboardSrc).toContain("SAC 998314");
      expect(dashboardSrc).not.toContain("SAC 998313");

      const invoiceSrc = fs.readFileSync(
        path.join(FRONTEND_ROOT, "src/lib/services/invoice-email-service.ts"),
        "utf8"
      );
      expect(invoiceSrc).not.toContain("998313");
      expect(invoiceSrc).not.toContain("27AABCD1234E1Z5");
    });

    it("removes 'Care Plan' label drift from case study constants and renders h1 on /pricing", () => {
      const constantsSrc = fs.readFileSync(
        path.join(FRONTEND_ROOT, "src/lib/constants.ts"),
        "utf8"
      );
      expect(constantsSrc).not.toContain("Growth Care Plan");
      expect(constantsSrc).not.toContain("Starter Care Plan");

      const pricingPageSrc = fs.readFileSync(
        path.join(FRONTEND_ROOT, "src/app/pricing/page.tsx"),
        "utf8"
      );
      expect(pricingPageSrc).toContain('headingTag="h1"');
    });

    it("explicitly flags simulated metrics in getRevenueMetricsAction()", async () => {
      const metrics = await getRevenueMetricsAction();
      expect(metrics.isSimulated).toBe(true);
      expect(metrics.dataSource).toBe("PREVIEW_SIMULATION");
    });
  });
});
