import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

const {
  mockCreatePublicBooking,
  mockAuth,
  mockRequireFeature,
  mockGetBusinessSubscription,
  mockBusinessFindFirst,
  mockBusinessFindMany,
  mockCustomerFindMany,
} = vi.hoisted(() => ({
  mockCreatePublicBooking: vi.fn().mockResolvedValue({
    id: "booking-123",
    status: "CONFIRMED",
    tokenNumber: "DOC-001",
  }),
  mockAuth: vi.fn().mockResolvedValue({
    user: { id: "user-doc-1" },
  }),
  mockRequireFeature: vi.fn().mockResolvedValue(true),
  mockGetBusinessSubscription: vi.fn().mockResolvedValue({
    status: "ACTIVE",
    currentPeriodEnd: new Date("2099-01-01T00:00:00.000Z"),
  }),
  mockBusinessFindFirst: vi.fn().mockResolvedValue({
    id: "biz-clinic-1",
    name: "SmileCare Dental Clinic",
    slug: "smilecare-dental",
    industry: "Dental Clinics & Dentists",
    city: "Pune",
    address: "Kothrud, Pune",
    services: [{ name: "Dental Checkup", price: 500, duration: 30, description: "OPD checkup" }],
  }),
  mockBusinessFindMany: vi.fn().mockResolvedValue([
    {
      id: "biz-clinic-1",
      name: "SmileCare Dental Clinic",
      slug: "smilecare-dental",
    },
  ]),
  mockCustomerFindMany: vi.fn().mockResolvedValue([
    {
      id: "cust-ist",
      name: "Aarav Kulkarni",
      phone: "9876543210",
      email: null,
      notes: "dob: 12-22",
      tags: "vip",
      optedOut: false,
    },
    {
      id: "cust-utc",
      name: "Meera Joshi",
      phone: "9876543211",
      email: null,
      notes: "dob: 12-21",
      tags: "vip",
      optedOut: false,
    },
  ]),
}));

vi.mock("@/lib/actions/booking", () => ({
  createPublicBooking: mockCreatePublicBooking,
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/services/entitlement-service", () => ({
  requireFeature: mockRequireFeature,
  getBusinessSubscription: mockGetBusinessSubscription,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: {
      findFirst: mockBusinessFindFirst,
      findMany: mockBusinessFindMany,
    },
    customer: {
      findMany: mockCustomerFindMany,
    },
    whatsAppLog: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: "wa-log-1" }),
    },
  },
}));

vi.mock("@/lib/engines/ai-engine", () => ({
  generateAIResponse: vi.fn().mockResolvedValue({
    text: "Book your Dental Checkup at SmileCare Dental Clinic in Pune via https://www.docodo.in/book/smilecare-dental",
    providerUsed: "GROQ",
  }),
}));

import { createAgentToken } from "../lib/ai-agents/registry";
import { POST as v1BookingsPost } from "../app/api/v1/bookings/route";
import { GET as cronGreetingsGet } from "../app/api/cron/greetings/route";
import { POST as marketingGeneratePost } from "../app/api/marketing/generate/route";
import {
  generateContractHtml,
  resolvePublicBaseUrl,
} from "../lib/contracts/contract-generator";
import robots from "../app/robots";
import { sanitizeQrTargetUrl } from "../lib/tools/qr-standee";

describe("Conference Makeover Fixes", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_SECRET = "test-conference-secret-key-32-chars!!";
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...originalEnv };
  });

  it("1. POST /api/v1/bookings rejects verified AI agent missing 'book:appointments' scope with 403", async () => {
    const readOnlyToken = createAgentToken({
      agentId: "agy-readonly-1",
      agentName: "ReadOnlyBot",
      modelProvider: "openai",
      operatorEmail: "ops@example.com",
      scopes: ["read:storefront"],
    });

    const req = new NextRequest("https://www.docodo.in/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${readOnlyToken}`,
        "x-forwarded-for": "203.0.113.10",
      },
      body: JSON.stringify({
        businessId: "biz-clinic-1",
        serviceId: "svc-1",
        customerName: "Rohan",
        customerPhone: "9876543210",
        date: "2026-12-25",
        startTime: "10:00",
      }),
    });

    const res = await v1BookingsPost(req);
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.requiredScope).toBe("book:appointments");
    expect(mockCreatePublicBooking).not.toHaveBeenCalled();
  });

  it("2. POST /api/v1/bookings allows verified AI agent with 'book:appointments' scope", async () => {
    const bookToken = createAgentToken({
      agentId: "agy-book-1",
      agentName: "BookingBot",
      modelProvider: "anthropic",
      operatorEmail: "ops@example.com",
      scopes: ["read:storefront", "book:appointments"],
    });

    const req = new NextRequest("https://www.docodo.in/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${bookToken}`,
        "x-forwarded-for": "203.0.113.11",
      },
      body: JSON.stringify({
        businessId: "biz-clinic-1",
        serviceId: "svc-1",
        customerName: "Rohan",
        customerPhone: "9876543210",
        date: "2026-12-25",
        startTime: "10:00",
      }),
    });

    const res = await v1BookingsPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockCreatePublicBooking).toHaveBeenCalledTimes(1);
  });

  it("3. GET /api/cron/greetings resolves birthday date in IST (+5.5h) rather than UTC", async () => {
    // 2026-12-21T20:00:00.000Z is 2026-12-22 01:30:00 IST
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-21T20:00:00.000Z"));
    process.env.CRON_SECRET = "cron-secret-123";

    const req = new NextRequest("https://www.docodo.in/api/cron/greetings", {
      method: "GET",
      headers: {
        authorization: "Bearer cron-secret-123",
      },
    });

    const res = await cronGreetingsGet(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.details).toHaveLength(1);
    expect(json.details[0].birthdaysDetected).toBe(1);
    expect(json.details[0].birthdayMessages[0].customerName).toBe("Aarav Kulkarni");
  });

  it("4. contract-generator.ts never emits localhost or 127.0.0.1 in production acceptance URLs", () => {
    process.env.NEXTAUTH_URL = "http://localhost:3000";
    expect(resolvePublicBaseUrl()).toBe("https://www.docodo.in");
    expect(resolvePublicBaseUrl("http://127.0.0.1:3000/")).toBe("https://www.docodo.in");

    const html = generateContractHtml({
      clinicName: "Apex Dental",
      doctorName: "Dr. Patil",
      doctorEmail: "dr.patil@example.com",
      doctorPhone: "9876543210",
      acceptanceToken: "tok_abc123",
    });

    expect(html).not.toContain("localhost");
    expect(html).not.toContain("127.0.0.1");
    expect(html).toContain("https://www.docodo.in/contracts/accept/tok_abc123");
  });

  it("5. robots.ts disallows /founder/ and /contracts/ for all user agents", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    expect(rules.length).toBeGreaterThanOrEqual(2);
    for (const rule of rules) {
      expect(rule.disallow).toContain("/founder/");
      expect(rule.disallow).toContain("/contracts/");
    }
  });

  it("6. POST /api/marketing/generate wires through generateAIResponse instead of hardcoded 1-line stub", async () => {
    const req = new NextRequest("https://www.docodo.in/api/marketing/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ platform: "INSTAGRAM", topic: "Root Canal Care" }),
    });

    const res = await marketingGeneratePost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.provider).toBe("GROQ");
    expect(json.content).toContain("SmileCare Dental Clinic");
    expect(json.content).not.toContain("Exclusive special for");
  });

  it("7. QR sanitizer preserves upi://pay URIs and supabase-db.ts has no hardcoded fallback credentials", () => {
    const upi = "upi://pay?pa=clinic@upi&pn=Apex%20Clinic&am=500&cu=INR";
    expect(sanitizeQrTargetUrl(upi)).toBe(upi);

    const supabaseDbPath = path.resolve(process.cwd(), "src", "lib", "supabase-db.ts");
    const supabaseDbSource = fs.readFileSync(supabaseDbPath, "utf8");
    expect(supabaseDbSource).not.toContain("undxnktmncfunryhjmlm.supabase.co");
    expect(supabaseDbSource).not.toContain("sb_publishable_");
  });
});
