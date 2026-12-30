import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const authMock = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

const isFounderAuthenticatedMock = vi.fn();
vi.mock("@/lib/founder-auth", () => ({
  isFounderAuthenticated: isFounderAuthenticatedMock,
}));

import { escapeHtml, sanitizeHttpUrl, maskEmail } from "@/lib/notifications";
import { hasValidRazorpayConfig } from "@/lib/razorpay";

const REPO_ROOT = path.resolve(__dirname, "../../..");

describe("Team Defect Sweep Regression Tests", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("P0: llms-full.txt legal entity, TTL, and canonical domain", () => {
    it("uses sole proprietorship entity name, 7-day token TTL, and www.docodo.in", () => {
      const content = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/public/llms-full.txt"),
        "utf-8"
      );
      expect(content).toContain("Data fiduciary: Docodo Technologies.");
      expect(content).not.toContain("Private " + "Limited");
      expect(content).toContain('"expiresIn": 604800');
      expect(content).not.toContain("31536000");
      expect(content).toContain("https://www.docodo.in/api/ai-agents/register");
      expect(content).toContain("https://www.docodo.in/book/:slug");
      expect(content).not.toMatch(/https:\/\/docodo\.in\b/);
    });
  });

  describe("P1: notifications.ts XSS escaping, URL scheme guard, and PII masking", () => {
    it("escapes HTML special characters in interpolated values", () => {
      expect(escapeHtml(`<script>alert("xss")</script>'&`)).toBe(
        "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;"
      );
    });

    it("permits only http/https activation URLs and blocks javascript:/data:", () => {
      expect(sanitizeHttpUrl("https://www.docodo.in/activate?t=abc")).toBe(
        "https://www.docodo.in/activate?t=abc"
      );
      expect(sanitizeHttpUrl("http://localhost:3000/activate")).toBe(
        "http://localhost:3000/activate"
      );
      expect(sanitizeHttpUrl("javascript:alert(1)")).toBe("");
      expect(sanitizeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe("");
      expect(sanitizeHttpUrl("not-a-url")).toBe("");
    });

    it("masks email addresses in logs", () => {
      expect(maskEmail("doctor.sharma@clinic.in")).toBe("do***@clinic.in");
      expect(maskEmail("a@b.in")).toBe("a***@b.in");
      expect(maskEmail(null)).toBe("anonymous");
      expect(maskEmail("invalid")).toBe("***");
    });
  });

  describe("P1: auth.ts never logs live resetUrl or token", () => {
    it("does not interpolate resetUrl into console logs", () => {
      const src = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/lib/actions/auth.ts"),
        "utf-8"
      );
      expect(src).not.toMatch(/console\.(log|warn|error)\([^)]*resetUrl/);
      expect(src).toContain("checkRateLimitAsync");
      expect(src).toContain("signup:");
      expect(src).toContain("pw_reset:");
    });
  });

  describe("P1: whatsapp webhook guards (blank body, short phone, idempotency)", () => {
    it("returns ACK for blank/whitespace messages without querying business or invoking AI", async () => {
      const { prisma } = await import("@/lib/prisma");
      const findFirstSpy = vi.spyOn(prisma.business, "findFirst");
      const { POST } = await import("@/app/api/webhooks/whatsapp/route");

      delete process.env.WHATSAPP_APP_SECRET;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      const req = new NextRequest("https://www.docodo.in/api/webhooks/whatsapp", {
        method: "POST",
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    metadata: { display_phone_number: "+919876543210" },
                    messages: [{ id: "wamid.blank1", from: "919111222333", text: { body: "   " } }],
                  },
                },
              ],
            },
          ],
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("ACK");
      expect(findFirstSpy).not.toHaveBeenCalled();
    });

    it("guards short receiverPhone (<10 digits) and returns UNMATCHED_BUSINESS", async () => {
      const { prisma } = await import("@/lib/prisma");
      const findFirstSpy = vi.spyOn(prisma.business, "findFirst");
      const { POST } = await import("@/app/api/webhooks/whatsapp/route");

      delete process.env.WHATSAPP_APP_SECRET;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      const req = new NextRequest("https://www.docodo.in/api/webhooks/whatsapp", {
        method: "POST",
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    metadata: { display_phone_number: "12345" },
                    messages: [{ id: "wamid.short1", from: "919111222333", text: { body: "Hello" } }],
                  },
                },
              ],
            },
          ],
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("UNMATCHED_BUSINESS");
      expect(findFirstSpy).not.toHaveBeenCalled();
    });

    it("skips duplicate Meta webhook messageId retries via idempotency check", async () => {
      const { prisma } = await import("@/lib/prisma");
      vi.spyOn(prisma.business, "findFirst").mockResolvedValueOnce({
        id: "biz_1",
        name: "Test Clinic",
        slug: "test-clinic",
        services: [],
        workingHours: [],
        knowledgeBases: [],
      } as never);
      vi.spyOn(prisma.whatsAppLog, "findFirst").mockResolvedValueOnce({
        id: "log_existing",
      } as never);
      const chatCreateSpy = vi.spyOn(prisma.chatMessage, "create");

      const { POST } = await import("@/app/api/webhooks/whatsapp/route");
      delete process.env.WHATSAPP_APP_SECRET;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      const req = new NextRequest("https://www.docodo.in/api/webhooks/whatsapp", {
        method: "POST",
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    metadata: { display_phone_number: "+919876543210" },
                    messages: [{ id: "wamid.dup1", from: "919111222333", text: { body: "Hi again" } }],
                  },
                },
              ],
            },
          ],
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("DUPLICATE_IGNORED");
      expect(chatCreateSpy).not.toHaveBeenCalled();
    });
  });

  describe("P1: create-subscription missing production plan IDs fail closed", () => {
    it("returns 500 in production when RAZORPAY_*_PLAN_ID is unset", async () => {
      authMock.mockResolvedValueOnce({
        user: { id: "user_1", email: "doc@clinic.in", name: "Dr. Test" },
      });

      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      process.env.RAZORPAY_KEY_ID = "rzp_live_12345";
      delete process.env.RAZORPAY_GROWTH_PLAN_ID;
      delete process.env.RAZORPAY_STARTER_PLAN_ID;

      const { POST } = await import("@/app/api/create-subscription/route");
      const req = new NextRequest("https://www.docodo.in/api/create-subscription", {
        method: "POST",
        body: JSON.stringify({
          planId: "growth",
          customerEmail: "doc@clinic.in",
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(500);
      expect(data.error).toMatch(/not configured/i);
    });

    it("rejects invalid customerEmail with 400", async () => {
      authMock.mockResolvedValueOnce({
        user: { id: "user_2", email: "doc@clinic.in", name: "Dr. Test" },
      });

      const { POST } = await import("@/app/api/create-subscription/route");
      const req = new NextRequest("https://www.docodo.in/api/create-subscription", {
        method: "POST",
        body: JSON.stringify({
          planId: "starter",
          customerEmail: "not-an-email",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("P1: create-order rejects already-PAID contractId", () => {
    it("returns 409 when contract status is PAID", async () => {
      const { prisma } = await import("@/lib/prisma");
      vi.spyOn(prisma.clinicContract, "findUnique").mockResolvedValueOnce({
        id: "ctr_paid",
        setupFeeInr: 7999,
        status: "PAID",
        doctorEmail: "doc@clinic.in",
      } as never);

      process.env.RAZORPAY_KEY_ID = "rzp_test_realkey";
      const { POST } = await import("@/app/api/create-order/route");
      const req = new NextRequest("https://www.docodo.in/api/create-order", {
        method: "POST",
        body: JSON.stringify({
          planId: "concierge",
          contractId: "ctr_paid",
          customerEmail: "doc@clinic.in",
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(409);
      expect(data.error).toMatch(/already been paid/i);
    });
  });

  describe("P2: cron/reminders disables ?test=true bypass in production", () => {
    it("uses timing-safe auth and restricts ?test=true & ?force2h=true to non-production", () => {
      const src = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/app/api/cron/reminders/route.ts"),
        "utf-8"
      );
      expect(src).toContain("crypto.timingSafeEqual");
      expect(src).toMatch(
        /isTestMode\s*=\s*process\.env\.NODE_ENV\s*!==\s*"production"/
      );
      expect(src).toMatch(
        /isForce2h\s*=\s*process\.env\.NODE_ENV\s*!==\s*"production"/
      );
      expect(src).toContain("isReminder: true");
      expect(src).not.toContain('paymentMethod: "Pre-appointment Reminder"');
    });
  });

  describe("P3: razorpay.ts rejects dummy credentials", () => {
    it("returns false from hasValidRazorpayConfig for dummy keys or secrets", () => {
      process.env.RAZORPAY_KEY_ID = "rzp_test_dummy_key";
      process.env.RAZORPAY_KEY_SECRET = "valid_secret_value";
      expect(hasValidRazorpayConfig()).toBe(false);

      process.env.RAZORPAY_KEY_ID = "rzp_test_real_key_123";
      process.env.RAZORPAY_KEY_SECRET = "my_dummy_secret";
      expect(hasValidRazorpayConfig()).toBe(false);

      process.env.RAZORPAY_KEY_ID = "rzp_test_real_key_123";
      process.env.RAZORPAY_KEY_SECRET = "real_secret_456";
      expect(hasValidRazorpayConfig()).toBe(true);
    });
  });

  describe("P2: 12 Server Action files do not leak raw error.message to clients", () => {
    const serverActionFiles = [
      "frontend/src/lib/actions/agent-swarm.ts",
      "frontend/src/lib/actions/auth.ts",
      "frontend/src/lib/actions/discovery.ts",
      "frontend/src/lib/actions/growth-os/ads.ts",
      "frontend/src/lib/actions/growth-os/analytics.ts",
      "frontend/src/lib/actions/growth-os/content.ts",
      "frontend/src/lib/actions/growth-os/discovery.ts",
      "frontend/src/lib/actions/growth-os/dispatch-campaign.ts",
      "frontend/src/lib/actions/growth-os/lead-graph.ts",
      "frontend/src/lib/actions/growth-os/outreach.ts",
      "frontend/src/lib/actions/growth-os/supervisor.ts",
      "frontend/src/lib/actions/partner.ts",
    ];

    it.each(serverActionFiles)("%s has no raw error.message leak in return/throw", (relPath) => {
      const content = fs.readFileSync(path.join(REPO_ROOT, relPath), "utf-8");
      expect(content).not.toMatch(/(return|throw|push)\s*[({].*\b(err|error)\??\.message\b/);
    });
  });

  describe("P1: founder/leads deduplicates upserts and removes hardcoded 3499 fallback", () => {
    it("GET returns expectedMonthly: 0 when metadata.expectedMonthly is absent", async () => {
      isFounderAuthenticatedMock.mockResolvedValueOnce(true);
      const { prisma } = await import("@/lib/prisma");
      vi.spyOn(prisma.leadEntity, "findMany").mockResolvedValueOnce([
        {
          id: "lead_1",
          canonicalName: "Care Clinic",
          normalizedPhone: "9876543210",
          city: "Pune",
          industry: "Healthcare",
          crmStage: "discovered",
          notes: null,
          metadata: {},
          createdAt: new Date("2026-12-30T00:00:00Z"),
        },
      ] as never);

      const { GET } = await import("@/app/api/founder/leads/route");
      const res = await GET();
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.leads).toHaveLength(1);
      expect(data.leads[0].expectedMonthly).toBe(0);
    });

    it("POST updates existing LeadEntity instead of creating duplicates when body.leads repeats existing entries", async () => {
      isFounderAuthenticatedMock.mockResolvedValueOnce(true);
      const { prisma } = await import("@/lib/prisma");
      const businessFindFirstSpy = vi.spyOn(prisma.business, "findFirst");
      const findFirstSpy = vi
        .spyOn(prisma.leadEntity, "findFirst")
        .mockResolvedValueOnce({
          id: "existing_1",
          canonicalName: "Existing Clinic",
          normalizedPhone: "9876543210",
          city: "Pune",
          industry: "Dental & Medical Clinics",
          notes: "prior note",
          metadata: { sourceNote: "keep-me", expectedMonthly: 1499 },
        } as never)
        .mockResolvedValueOnce(null);
      const updateSpy = vi.spyOn(prisma.leadEntity, "update").mockResolvedValueOnce({ id: "existing_1" } as never);
      const createSpy = vi.spyOn(prisma.leadEntity, "create").mockResolvedValueOnce({ id: "new_2" } as never);

      const { POST } = await import("@/app/api/founder/leads/route");
      const req = new NextRequest("https://www.docodo.in/api/founder/leads", {
        method: "POST",
        body: JSON.stringify({
          lead: { businessName: "Brand New Clinic", phone: "+919111222333", city: "Mumbai", expectedMonthly: 3499 },
          leads: [
            { businessName: "Existing Clinic", phone: "+919876543210", city: "Pune", stage: "CONTACTED", expectedMonthly: 3499 },
            { businessName: "Brand New Clinic", phone: "+919111222333", city: "Mumbai", expectedMonthly: 3499 },
          ],
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data).toEqual({ success: true, created: 1, updated: 1 });
      expect(businessFindFirstSpy).not.toHaveBeenCalled();
      expect(findFirstSpy).toHaveBeenCalledTimes(2);
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(updateSpy.mock.calls[0][0].data.metadata).toMatchObject({
        sourceNote: "keep-me",
        expectedMonthly: 3499,
      });
      expect(createSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("P1: create-subscription rejects mismatched contract email", () => {
    it("returns 403 when customerEmail does not match contract.doctorEmail", async () => {
      authMock.mockResolvedValueOnce({
        user: { id: "user_3", email: "attacker@clinic.in", name: "Other" },
      });
      const { prisma } = await import("@/lib/prisma");
      vi.spyOn(prisma.clinicContract, "findUnique").mockResolvedValueOnce({
        id: "ctr_owner",
        doctorEmail: "real.doctor@clinic.in",
        status: "ACCEPTED",
      } as never);

      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
      process.env.RAZORPAY_KEY_ID = "rzp_test_12345";

      const { POST } = await import("@/app/api/create-subscription/route");
      const req = new NextRequest("https://www.docodo.in/api/create-subscription", {
        method: "POST",
        body: JSON.stringify({
          planId: "starter",
          contractId: "ctr_owner",
          customerEmail: "attacker@clinic.in",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(403);
    });
  });
});
