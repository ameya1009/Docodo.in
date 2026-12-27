import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

// Hoisted mocks for verify-payment tests
const mockSendTelegramAlert = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
const mockSendAccountActivationEmail = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
const mockSendWelcomeWithInvoiceEmail = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
const mockSendAdminNotification = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
const mockProvisionConcierge = vi.hoisted(() => vi.fn());
const mockProvisionGrowth = vi.hoisted(() => vi.fn());
const mockProvisionStarter = vi.hoisted(() => vi.fn());
const mockFetchOrder = vi.hoisted(() => vi.fn());
const mockAuth = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const mockRevalidatePath = vi.hoisted(() => vi.fn());

const mockPrisma = vi.hoisted(() => ({
  booking: {
    findUnique: vi.fn().mockResolvedValue(null),
    findFirst: vi.fn().mockResolvedValue(null),
    update: vi.fn(),
  },
  conciergeOrder: {
    findFirst: vi.fn().mockResolvedValue(null),
  },
  subscription: {
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
    update: vi.fn(),
  },
  clinicContract: {
    findUnique: vi.fn().mockResolvedValue(null),
  },
  user: {
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
  },
  business: {
    findFirst: vi.fn().mockResolvedValue(null),
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
  },
  verificationToken: {
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    create: vi.fn().mockResolvedValue({}),
  },
  customer: {
    update: vi.fn(),
  },
}));

vi.mock("@/lib/supabase-db", () => ({
  db: {
    user: { create: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}) },
    booking: { findUnique: vi.fn().mockResolvedValue(null), update: vi.fn().mockResolvedValue({}) },
    customer: { upsert: vi.fn().mockResolvedValue({}) },
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/telegram", () => ({ sendTelegramAlert: mockSendTelegramAlert }));
vi.mock("@/lib/notifications", () => ({
  sendAccountActivationEmail: mockSendAccountActivationEmail,
  sendWelcomeWithInvoiceEmail: mockSendWelcomeWithInvoiceEmail,
  sendAdminNotification: mockSendAdminNotification,
  sendBookingConfirmationEmail: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/services/invoice-email-service", () => ({
  sendWelcomeWithInvoiceEmail: mockSendWelcomeWithInvoiceEmail,
}));
vi.mock("@/lib/services/provisioning-service", () => ({
  provisionConcierge: mockProvisionConcierge,
  provisionGrowth: mockProvisionGrowth,
  provisionStarter: mockProvisionStarter,
}));
vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: {
      fetch: mockFetchOrder,
    },
  },
}));

import { POST as verifyPaymentPost } from "@/app/api/verify-payment/route";
import { safeJsonLdStringify } from "@/lib/json-ld";
import nextConfig from "../../next.config";
import {
  createAgentToken,
  verifyAgentAccessToken,
  AGENT_TOKEN_TTL_SECONDS,
  DEFAULT_AGENT_SCOPES,
} from "@/lib/ai-agents/registry";
import { getBusinessSubscription } from "@/lib/services/entitlement-service";
import { defaultMetadata, jsonLd } from "@/lib/metadata";
import { CARE_PLANS } from "@/lib/constants";

function makeSignedRequest(body: Record<string, unknown>, secret = "test_rzp_secret") {
  const orderId = String(body.order_id || body.razorpay_order_id);
  const paymentId = String(body.razorpay_payment_id);
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  return new NextRequest("https://www.docodo.in/api/verify-payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 200) + 1}`,
    },
    body: JSON.stringify({ ...body, razorpay_signature: signature }),
  });
}

describe("Sprint 1 Integrity & Security Regression Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret";
    process.env.RAZORPAY_KEY_ID = "rzp_live_testkey123";
    mockAuth.mockResolvedValue(null);
    mockPrisma.booking.findUnique.mockResolvedValue(null);
    mockPrisma.booking.findFirst.mockResolvedValue(null);
    mockPrisma.conciergeOrder.findFirst.mockResolvedValue(null);
    mockPrisma.subscription.findFirst.mockResolvedValue(null);
    mockPrisma.clinicContract.findUnique.mockResolvedValue(null);
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({ id: "user_new_1", email: "doc@clinic.in" });
    mockPrisma.business.findFirst.mockResolvedValue({ id: "biz_1", ownerId: "user_new_1" });
    mockPrisma.verificationToken.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.verificationToken.create.mockResolvedValue({});
    mockProvisionConcierge.mockResolvedValue({ success: true });
    mockProvisionGrowth.mockResolvedValue({ success: true });
    mockProvisionStarter.mockResolvedValue({ success: true });
    mockFetchOrder.mockResolvedValue({
      amount: 799900,
      notes: { planId: "setup-service", customerEmail: "doc@clinic.in" },
    });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("DOC-101: verify-payment integrity", () => {
    it("returns 500 and sends Telegram alert when provisioning fails", async () => {
      mockProvisionConcierge.mockRejectedValueOnce(new Error("DB deadlock during provisioning"));

      const req = makeSignedRequest({
        order_id: "order_fail_1",
        razorpay_payment_id: "pay_fail_1",
        planId: "setup-service",
        email: "doc@clinic.in",
      });

      const res = await verifyPaymentPost(req);
      const data = await res.json();

      expect(res.status).toBe(500);
      expect(data.success).toBe(false);
      expect(mockSendTelegramAlert).toHaveBeenCalledTimes(1);
      expect(mockSendTelegramAlert.mock.calls[0][0].detectedProblem).toContain("DB deadlock");
    });

    it("honors custom contract.setupFeeInr instead of hardcoded 4999", async () => {
      mockPrisma.clinicContract.findUnique.mockResolvedValueOnce({
        id: "contract_custom_1",
        setupFeeInr: 2500,
      });
      mockFetchOrder.mockResolvedValueOnce({
        amount: 250000,
        notes: {
          planId: "setup-service",
          contractId: "contract_custom_1",
          customerEmail: "doc@clinic.in",
        },
      });

      const req = makeSignedRequest({
        order_id: "order_contract_1",
        razorpay_payment_id: "pay_contract_1",
        planId: "setup-service",
        contractId: "contract_custom_1",
        email: "doc@clinic.in",
      });

      const res = await verifyPaymentPost(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockProvisionConcierge).toHaveBeenCalledWith(
        "biz_1",
        expect.objectContaining({ amount: 2500 })
      );
    });

    it("ignores client body.contractId when fetched Razorpay order is not bound to that contract", async () => {
      mockPrisma.clinicContract.findUnique.mockResolvedValueOnce({
        id: "contract_attacker_discount",
        setupFeeInr: 1000,
      });
      mockFetchOrder.mockResolvedValueOnce({
        amount: 100000,
        notes: {
          planId: "setup-service",
          customerEmail: "doc@clinic.in",
          // No contractId bound on Razorpay order
        },
      });

      const req = makeSignedRequest({
        order_id: "order_spoof_1",
        razorpay_payment_id: "pay_spoof_1",
        planId: "setup-service",
        contractId: "contract_attacker_discount",
        email: "doc@clinic.in",
      });

      const res = await verifyPaymentPost(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.success).toBe(false);
      expect(mockPrisma.clinicContract.findUnique).not.toHaveBeenCalled();
      expect(mockProvisionConcierge).not.toHaveBeenCalled();
    });

    it("rejects guest checkout with 403 when body.email mismatches rzpOrder.notes.customerEmail", async () => {
      mockFetchOrder.mockResolvedValueOnce({
        amount: 799900,
        notes: {
          planId: "setup-service",
          customerEmail: "real-doctor@clinic.in",
        },
      });

      const req = makeSignedRequest({
        order_id: "order_hijack_1",
        razorpay_payment_id: "pay_hijack_1",
        planId: "setup-service",
        email: "attacker@evil.example",
      });

      const res = await verifyPaymentPost(req);
      const data = await res.json();

      expect(res.status).toBe(403);
      expect(data.success).toBe(false);
      expect(mockPrisma.verificationToken.deleteMany).not.toHaveBeenCalled();
      expect(mockProvisionConcierge).not.toHaveBeenCalled();
    });

    it("does not send duplicate sendAccountActivationEmail when welcome invoice email carries activationUrl", async () => {
      const req = makeSignedRequest({
        order_id: "order_dedup_1",
        razorpay_payment_id: "pay_dedup_1",
        planId: "setup-service",
        email: "doc@clinic.in",
      });

      const res = await verifyPaymentPost(req);
      expect(res.status).toBe(200);
      expect(mockSendAccountActivationEmail).not.toHaveBeenCalled();
      await vi.waitFor(() => {
        expect(mockSendWelcomeWithInvoiceEmail).toHaveBeenCalledWith(
          expect.objectContaining({
            clientEmail: "doc@clinic.in",
            activationUrl: expect.stringContaining("/auth/reset-password?token="),
          })
        );
      });
    });
  });

  describe("DOC-103: JSON-LD XSS escaping & CSP directives", () => {
    it("escapes < as \\u003c in safeJsonLdStringify to prevent script breakout", () => {
      const payload = { name: "Clinic </script><script>alert(1)</script>" };
      const serialized = safeJsonLdStringify(payload);
      expect(serialized).not.toContain("</script>");
      expect(serialized).toContain("\\u003c/script>");
      expect(JSON.parse(serialized)).toEqual(payload);
    });

    it("preserves full CSP directives on /book/:path* and tightens non-booking matcher", async () => {
      const headerRules = await nextConfig.headers?.();
      const bookRule = headerRules?.find((r) => r.source === "/book/:path*");
      const bookCsp = bookRule?.headers.find((h) => h.key === "Content-Security-Policy")?.value ?? "";

      expect(bookCsp).toContain("default-src 'self'");
      expect(bookCsp).toContain("object-src 'none'");
      expect(bookCsp).toContain("base-uri 'self'");
      expect(bookCsp).toContain("frame-ancestors *");

      const nonBookRule = headerRules?.find((r) => r.source === "/((?!book(?:/|$)).*)");
      expect(nonBookRule).toBeDefined();
    });
  });

  describe("DOC-105: DAAMP-2026 token isolation, short TTL & restricted scopes", () => {
    it("throws in production if AI_AGENT_SECRET is unset even when AUTH_SECRET is set", () => {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.AI_AGENT_SECRET;
      process.env.AUTH_SECRET = "should-not-be-used-for-agents";
      process.env.FOUNDER_SECRET = "should-not-be-used-either";
      process.env.NEXTAUTH_SECRET = "should-not-be-used-too";

      expect(() =>
        createAgentToken({
          agentId: "agy_test",
          modelProvider: "OpenAI",
          operatorEmail: "op@example.com",
          scopes: [],
        })
      ).toThrow(/AI_AGENT_SECRET/);
      vi.unstubAllEnvs();
    });

    it("issues tokens with 7-day TTL and read-only default scopes", () => {
      process.env.AI_AGENT_SECRET = "dedicated-agent-secret-32-chars-min";
      const token = createAgentToken({
        agentId: "agy_test_2",
        modelProvider: "Anthropic",
        operatorEmail: "op@example.com",
        scopes: [],
      });
      const verified = verifyAgentAccessToken(token);
      expect(verified.valid).toBe(true);
      expect(AGENT_TOKEN_TTL_SECONDS).toBe(7 * 24 * 60 * 60);
      expect(verified.payload!.exp - verified.payload!.iat).toBe(AGENT_TOKEN_TTL_SECONDS);
      expect(verified.payload!.scopes).toEqual([...DEFAULT_AGENT_SCOPES]);
      expect(verified.payload!.scopes).not.toContain("book:appointments");
    });
  });

  describe("DOC-107: Pilot trial expiry (no infinite rollover)", () => {
    it("marks Pilot subscription EXPIRED after 14 days from business.createdAt", async () => {
      const createdAt20DaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000);
      const expiredPeriodEnd = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
      const fakeClient = {
        subscription: {
          findFirst: vi.fn().mockResolvedValue({
            id: "sub_pilot_1",
            businessId: "biz_old",
            planId: "pilot",
            status: "ACTIVE",
            currentPeriodStart: createdAt20DaysAgo,
            currentPeriodEnd: expiredPeriodEnd,
          }),
          update: vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
            id: "sub_pilot_1",
            businessId: "biz_old",
            planId: "pilot",
            currentPeriodStart: createdAt20DaysAgo,
            currentPeriodEnd: expiredPeriodEnd,
            ...data,
          })),
        },
        business: {
          findUnique: vi.fn().mockResolvedValue({ createdAt: createdAt20DaysAgo }),
        },
      };

      const sub = await getBusinessSubscription("biz_old", fakeClient);
      expect(sub.status).toBe("EXPIRED");
      expect(fakeClient.subscription.update).toHaveBeenCalledWith({
        where: { id: "sub_pilot_1" },
        data: { status: "EXPIRED" },
      });
    });
  });

  describe("DOC-104: zero sync checkRateLimit calls in production files", () => {
    it("migrated production code uses checkRateLimitAsync everywhere outside rate-limit.ts", () => {
      const srcRoot = path.resolve(process.cwd(), "src");
      const offenders: string[] = [];

      function walk(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name === "tests") continue;
            walk(full);
          } else if (/\.(ts|tsx)$/.test(entry.name) && entry.name !== "rate-limit.ts") {
            const content = fs.readFileSync(full, "utf8");
            if (/\bcheckRateLimit\(/.test(content)) {
              offenders.push(path.relative(srcRoot, full));
            }
          }
        }
      }

      walk(srcRoot);
      expect(offenders).toEqual([]);
    });
  });

  describe("DOC-102: Single pricing truth & entity accuracy", () => {
    it("aligns metadata publisher, JSON-LD offers (0-7999, 4 plans), and removes aggregateRating", () => {
      expect(defaultMetadata.publisher).toBe("Docodo Technologies");
      const appNode = jsonLd["@graph"].find((n) => n["@type"] === "SoftwareApplication") as {
        offers?: { lowPrice?: string; highPrice?: string; offerCount?: string };
        aggregateRating?: unknown;
      };
      expect(appNode?.offers?.lowPrice).toBe("0");
      expect(appNode?.offers?.highPrice).toBe("7999");
      expect(appNode?.offers?.offerCount).toBe("4");
      expect(appNode?.aggregateRating).toBeUndefined();
    });

    it("aligns CARE_PLANS prices with official PLANS_CONFIG (0 / 1499 / 3499)", () => {
      expect(CARE_PLANS.map((p) => p.monthlyPrice)).toEqual([0, 1499, 3499]);
    });
  });
});
