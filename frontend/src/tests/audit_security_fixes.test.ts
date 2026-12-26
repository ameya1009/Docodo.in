import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const {
  mockAuth,
  mockIsFounderAuthenticated,
  mockPrismaBusinessFindUnique,
  mockPrismaQueryRaw,
  mockRazorpaySubscriptionsCreate,
  mockEventBusPublish,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockIsFounderAuthenticated: vi.fn(),
  mockPrismaBusinessFindUnique: vi.fn(),
  mockPrismaQueryRaw: vi.fn(),
  mockRazorpaySubscriptionsCreate: vi.fn(),
  mockEventBusPublish: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/founder-auth", () => ({
  isFounderAuthenticated: mockIsFounderAuthenticated,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: {
      findUnique: mockPrismaBusinessFindUnique,
    },
    $queryRaw: mockPrismaQueryRaw,
  },
}));

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    subscriptions: {
      create: mockRazorpaySubscriptionsCreate,
    },
  },
}));

vi.mock("@/lib/events/event-bus", () => ({
  eventBus: {
    publish: mockEventBusPublish,
  },
}));

import {
  createAdCampaignAction,
  approveAndLaunchCampaignAction,
} from "@/lib/actions/growth-os/ads";
import { getOmnichannelAnalyticsAction } from "@/lib/actions/growth-os/analytics";
import {
  generate30DaySuiteAction,
  adaptIdeaAction,
} from "@/lib/actions/growth-os/content";
import { runDiscoveryAction } from "@/lib/actions/growth-os/discovery";
import {
  getPuneClinicsDraftsAction,
  dispatchPuneClinicsBatchAction,
} from "@/lib/actions/growth-os/dispatch-campaign";
import { getLeadGraphAction } from "@/lib/actions/growth-os/lead-graph";
import {
  createOutreachDraftAction,
  approveOutreachDraftAction,
  dispatchOutreachAction,
  getOutreachDraftsAction,
} from "@/lib/actions/growth-os/outreach";
import {
  getRevenueCatalogAction,
  runRevenueMissionAction,
  generateAuditAction,
  generateProposalAction,
  setAutonomyLevelAction,
  getRevenueMetricsAction,
} from "@/lib/actions/growth-os/revenue-os";

import { POST as webhooksPOST } from "@/app/api/v1/webhooks/route";
import { POST as createSubscriptionPOST } from "@/app/api/create-subscription/route";
import { GET as healthGET } from "@/app/api/v1/health/route";

describe("Audit Security Fixes Verification", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(null);
    mockIsFounderAuthenticated.mockResolvedValue(false);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("1. Growth OS Server Actions require Founder or Admin authentication", () => {
    const dummyLead = {
      id: "lead_1",
      canonicalName: "Test Clinic",
      city: "Pune",
      identities: [],
      opportunities: [],
    } as any;

    it("rejects unauthenticated callers across all 8 Growth OS action modules", async () => {
      // ads.ts
      const adCreate = await createAdCampaignAction("google_ads" as any, "LEADS" as any, "Dental");
      expect(adCreate.success).toBe(false);
      expect(adCreate.error).toMatch(/unauthorized/i);

      const adApprove = await approveAndLaunchCampaignAction("camp_1");
      expect(adApprove.success).toBe(false);
      expect(adApprove.error).toMatch(/unauthorized/i);

      // analytics.ts
      const analytics = await getOmnichannelAnalyticsAction();
      expect(analytics.success).toBe(false);
      expect(analytics.error).toMatch(/unauthorized/i);

      // content.ts
      const suite = await generate30DaySuiteAction("Dental");
      expect(suite.success).toBe(false);
      expect(suite.error).toMatch(/unauthorized/i);

      const idea = await adaptIdeaAction("Teeth whitening promo", "AUTHORITY" as any);
      expect(idea.success).toBe(false);
      expect(idea.error).toMatch(/unauthorized/i);

      // discovery.ts
      const discovery = await runDiscoveryAction({ query: "dental", city: "Pune" } as any);
      expect(discovery.success).toBe(false);
      expect(discovery.error).toMatch(/unauthorized/i);

      // dispatch-campaign.ts
      await expect(getPuneClinicsDraftsAction()).rejects.toThrow(/unauthorized/i);
      await expect(dispatchPuneClinicsBatchAction(5, [])).rejects.toThrow(/unauthorized/i);

      // lead-graph.ts
      const graph = await getLeadGraphAction(dummyLead);
      expect(graph.success).toBe(false);
      expect(graph.error).toMatch(/unauthorized/i);

      // outreach.ts
      const draft = await createOutreachDraftAction(dummyLead);
      expect(draft.success).toBe(false);
      expect(draft.error).toMatch(/unauthorized/i);

      const approveDraft = await approveOutreachDraftAction("draft_1");
      expect(approveDraft.success).toBe(false);
      expect(approveDraft.error).toMatch(/unauthorized/i);

      const dispatchOutreach = await dispatchOutreachAction("draft_1");
      expect(dispatchOutreach.success).toBe(false);
      expect(dispatchOutreach.error).toMatch(/unauthorized/i);

      const getDrafts = await getOutreachDraftsAction();
      expect(getDrafts.success).toBe(false);
      expect((getDrafts as any).error).toMatch(/unauthorized/i);

      // revenue-os.ts
      await expect(getRevenueCatalogAction()).rejects.toThrow(/unauthorized/i);
      await expect(runRevenueMissionAction("Get dental clinics")).rejects.toThrow(/unauthorized/i);
      await expect(generateAuditAction("lead_1", "Smile Care")).rejects.toThrow(/unauthorized/i);
      await expect(generateProposalAction("lead_1", "Smile Care", "starter")).rejects.toThrow(/unauthorized/i);
      await expect(setAutonomyLevelAction(1 as any)).rejects.toThrow(/unauthorized/i);
      await expect(getRevenueMetricsAction()).rejects.toThrow(/unauthorized/i);
    });

    it("rejects non-admin authenticated users", async () => {
      mockAuth.mockResolvedValue({ user: { id: "user_1", role: "USER" } });
      mockIsFounderAuthenticated.mockResolvedValue(false);

      const analytics = await getOmnichannelAnalyticsAction();
      expect(analytics.success).toBe(false);
      expect(analytics.error).toMatch(/unauthorized/i);
      await expect(getRevenueMetricsAction()).rejects.toThrow(/unauthorized/i);
    });

    it("allows verified founder or ADMIN user", async () => {
      mockIsFounderAuthenticated.mockResolvedValue(true);
      const metrics = await getRevenueMetricsAction();
      expect(metrics.mrrINR).toBeGreaterThan(0);

      mockIsFounderAuthenticated.mockResolvedValue(false);
      mockAuth.mockResolvedValue({ user: { id: "admin_1", role: "ADMIN" } });
      const catalog = await getRevenueCatalogAction();
      expect(Array.isArray(catalog)).toBe(true);
    });
  });

  describe("2. /api/v1/webhooks fails closed when webhook secrets are unset", () => {
    it("returns 500 and never publishes events when DOCODO_WEBHOOK_SECRET and RAZORPAY_WEBHOOK_SECRET are unset", async () => {
      delete process.env.DOCODO_WEBHOOK_SECRET;
      delete process.env.RAZORPAY_WEBHOOK_SECRET;

      const req = new NextRequest("http://localhost:3000/api/v1/webhooks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventType: "BOOKING_CREATED",
          businessId: "biz_1",
          entityId: "ent_1",
        }),
      });

      const res = await webhooksPOST(req);
      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json.error).toMatch(/not configured/i);
      expect(mockEventBusPublish).not.toHaveBeenCalled();
    });

    it("returns 401 when secret is configured but signature header is missing", async () => {
      process.env.DOCODO_WEBHOOK_SECRET = "test_secret_123";

      const req = new NextRequest("http://localhost:3000/api/v1/webhooks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventType: "BOOKING_CREATED",
          businessId: "biz_1",
          entityId: "ent_1",
        }),
      });

      const res = await webhooksPOST(req);
      expect(res.status).toBe(401);
      expect(mockEventBusPublish).not.toHaveBeenCalled();
    });
  });

  describe("3. /api/create-subscription enforces auth, business ownership, and plan ID allowlist", () => {
    it("returns 401 when caller is unauthenticated", async () => {
      mockAuth.mockResolvedValue(null);

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planId: "starter", businessId: "biz_1" }),
      });

      const res = await createSubscriptionPOST(req);
      expect(res.status).toBe(401);
      expect(mockRazorpaySubscriptionsCreate).not.toHaveBeenCalled();
    });

    it("returns 403 when authenticated user does not own the businessId", async () => {
      mockAuth.mockResolvedValue({ user: { id: "user_attacker", email: "a@example.com" } });
      mockPrismaBusinessFindUnique.mockResolvedValue({ ownerId: "user_real_owner" });

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planId: "starter", businessId: "biz_1" }),
      });

      const res = await createSubscriptionPOST(req);
      expect(res.status).toBe(403);
      expect(mockRazorpaySubscriptionsCreate).not.toHaveBeenCalled();
    });

    it("returns 400 when arbitrary unvalidated razorpayPlanId override is passed", async () => {
      mockAuth.mockResolvedValue({ user: { id: "user_owner", email: "o@example.com" } });
      mockPrismaBusinessFindUnique.mockResolvedValue({ ownerId: "user_owner" });

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planId: "growth",
          businessId: "biz_1",
          razorpayPlanId: "plan_cheap_1inr_override",
        }),
      });

      const res = await createSubscriptionPOST(req);
      expect(res.status).toBe(400);
      expect(mockRazorpaySubscriptionsCreate).not.toHaveBeenCalled();
    });

    it("succeeds for authenticated business owner with valid plan", async () => {
      mockAuth.mockResolvedValue({ user: { id: "user_owner", email: "o@example.com", name: "Dr. Owner" } });
      mockPrismaBusinessFindUnique.mockResolvedValue({ ownerId: "user_owner" });
      mockRazorpaySubscriptionsCreate.mockResolvedValue({
        id: "sub_123",
        status: "created",
        short_url: "https://rzp.io/i/sub_123",
      });

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planId: "starter", businessId: "biz_1" }),
      });

      const res = await createSubscriptionPOST(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.subscription_id).toBe("sub_123");
    });
  });

  describe("4. /api/v1/health returns HTTP 503 on DB failure without leaking err.message", () => {
    it("returns 503 and sanitized DEGRADED status when prisma.$queryRaw throws", async () => {
      const sensitiveErr = "FATAL: password authentication failed for user postgres at 10.0.1.42";
      mockPrismaQueryRaw.mockRejectedValueOnce(new Error(sensitiveErr));

      const res = await healthGET();
      expect(res.status).toBe(503);

      const bodyText = await res.text();
      expect(bodyText).not.toContain(sensitiveErr);
      expect(bodyText).not.toContain("10.0.1.42");

      const json = JSON.parse(bodyText);
      expect(json.status).toBe("DEGRADED");
      expect(json.services.database.status).toBe("DEGRADED");
    });

    it("returns 200 when database query succeeds", async () => {
      mockPrismaQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);

      const res = await healthGET();
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe("HEALTHY");
      expect(json.services.database.status).toBe("OK");
    });
  });
});
