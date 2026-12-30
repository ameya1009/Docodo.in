import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const {
  mockRazorpaySubscriptionsCreate,
  mockPrismaBusinessFindFirst,
  mockPrismaBusinessFindUnique,
  mockPrismaBusinessCreate,
  mockPrismaConversationUpsert,
  mockPrismaConversationUpdate,
  mockPrismaChatMessageCreate,
  mockPrismaChatMessageFindMany,
  mockPrismaWhatsAppLogCreate,
  mockPrismaCustomerFindFirst,
  mockPrismaLeadEntityFindFirst,
  mockPrismaLeadEntityFindUnique,
  mockPrismaLeadEntityCreate,
  mockPrismaLeadEntityUpdate,
  mockPrismaSocialIdentityFindFirst,
  mockPrismaSocialIdentityCreate,
  mockPrismaSocialIdentityUpdate,
  mockPrismaOpportunityRecordFindFirst,
  mockPrismaOpportunityRecordCreate,
  mockPrismaOptOutLogFindFirst,
  mockPrismaOutreachSequenceCreate,
  mockPrismaClinicContractCreate,
  mockPrismaClinicContractFindFirst,
  mockPrismaClinicContractFindUnique,
  mockPrismaClinicContractUpdate,
  mockPrismaClinicContractUpdateMany,
  mockPrismaWorkingHoursCreate,
  mockPrismaServiceCreate,
  mockPrismaWebhookEventUpdate,
  mockPrismaUserFindUnique,
  mockPrismaUserCreate,
  mockAuth,
  mockIsFounderAuthenticated,
  mockGenerateAIResponse,
  mockDispatchWhatsAppMessage,
  mockProvisionStarter,
  mockProvisionGrowth,
} = vi.hoisted(() => ({
  mockRazorpaySubscriptionsCreate: vi.fn(),
  mockPrismaBusinessFindFirst: vi.fn(),
  mockPrismaBusinessFindUnique: vi.fn(),
  mockPrismaBusinessCreate: vi.fn(),
  mockPrismaConversationUpsert: vi.fn(),
  mockPrismaConversationUpdate: vi.fn(),
  mockPrismaChatMessageCreate: vi.fn(),
  mockPrismaChatMessageFindMany: vi.fn(),
  mockPrismaWhatsAppLogCreate: vi.fn(),
  mockPrismaCustomerFindFirst: vi.fn(),
  mockPrismaLeadEntityFindFirst: vi.fn(),
  mockPrismaLeadEntityFindUnique: vi.fn(),
  mockPrismaLeadEntityCreate: vi.fn(),
  mockPrismaLeadEntityUpdate: vi.fn(),
  mockPrismaSocialIdentityFindFirst: vi.fn(),
  mockPrismaSocialIdentityCreate: vi.fn(),
  mockPrismaSocialIdentityUpdate: vi.fn(),
  mockPrismaOpportunityRecordFindFirst: vi.fn(),
  mockPrismaOpportunityRecordCreate: vi.fn(),
  mockPrismaOptOutLogFindFirst: vi.fn(),
  mockPrismaOutreachSequenceCreate: vi.fn(),
  mockPrismaClinicContractCreate: vi.fn(),
  mockPrismaClinicContractFindFirst: vi.fn(),
  mockPrismaClinicContractFindUnique: vi.fn(),
  mockPrismaClinicContractUpdate: vi.fn(),
  mockPrismaClinicContractUpdateMany: vi.fn(),
  mockPrismaWorkingHoursCreate: vi.fn(),
  mockPrismaServiceCreate: vi.fn(),
  mockPrismaWebhookEventUpdate: vi.fn(),
  mockPrismaUserFindUnique: vi.fn(),
  mockPrismaUserCreate: vi.fn(),
  mockAuth: vi.fn(() => Promise.resolve(null)),
  mockIsFounderAuthenticated: vi.fn(() => Promise.resolve(true)),
  mockGenerateAIResponse: vi.fn(() =>
    Promise.resolve({ text: "Demo AI reply", providerUsed: "mock" })
  ),
  mockDispatchWhatsAppMessage: vi.fn(() => Promise.resolve({ success: true })),
  mockProvisionStarter: vi.fn(() => Promise.resolve()),
  mockProvisionGrowth: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    subscriptions: {
      create: mockRazorpaySubscriptionsCreate,
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/founder-auth", () => ({
  isFounderAuthenticated: mockIsFounderAuthenticated,
}));

vi.mock("@/lib/services/provisioning-service", () => ({
  provisionStarter: mockProvisionStarter,
  provisionGrowth: mockProvisionGrowth,
  provisionConcierge: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/events/event-bus", () => ({
  eventBus: {
    publish: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: {
      findFirst: mockPrismaBusinessFindFirst,
      findUnique: mockPrismaBusinessFindUnique,
      create: mockPrismaBusinessCreate,
    },
    conversation: {
      upsert: mockPrismaConversationUpsert,
      update: mockPrismaConversationUpdate,
    },
    chatMessage: {
      create: mockPrismaChatMessageCreate,
      findMany: mockPrismaChatMessageFindMany,
    },
    whatsAppLog: {
      create: mockPrismaWhatsAppLogCreate,
    },
    customer: {
      findFirst: mockPrismaCustomerFindFirst,
    },
    leadEntity: {
      findFirst: mockPrismaLeadEntityFindFirst,
      findUnique: mockPrismaLeadEntityFindUnique,
      create: mockPrismaLeadEntityCreate,
      update: mockPrismaLeadEntityUpdate,
    },
    socialIdentity: {
      findFirst: mockPrismaSocialIdentityFindFirst,
      create: mockPrismaSocialIdentityCreate,
      update: mockPrismaSocialIdentityUpdate,
    },
    opportunityRecord: {
      findFirst: mockPrismaOpportunityRecordFindFirst,
      create: mockPrismaOpportunityRecordCreate,
    },
    optOutLog: {
      findFirst: mockPrismaOptOutLogFindFirst,
    },
    outreachSequence: {
      create: mockPrismaOutreachSequenceCreate,
    },
    clinicContract: {
      create: mockPrismaClinicContractCreate,
      findFirst: mockPrismaClinicContractFindFirst,
      findUnique: mockPrismaClinicContractFindUnique,
      update: mockPrismaClinicContractUpdate,
      updateMany: mockPrismaClinicContractUpdateMany,
    },
    workingHours: {
      create: mockPrismaWorkingHoursCreate,
    },
    service: {
      create: mockPrismaServiceCreate,
    },
    webhookEvent: {
      update: mockPrismaWebhookEventUpdate,
    },
    user: {
      findUnique: mockPrismaUserFindUnique,
      create: mockPrismaUserCreate,
    },
  },
}));

vi.mock("@/lib/engines/ai-engine", () => ({
  generateAIResponse: mockGenerateAIResponse,
}));

vi.mock("@/lib/api-client", () => ({
  DocodoBackendAPI: {
    dispatchWhatsAppMessage: mockDispatchWhatsAppMessage,
  },
}));

vi.mock("@/lib/notifications", () => ({
  sendAdminNotification: vi.fn(() => Promise.resolve({ success: true })),
}));

import {
  detectHumanTakeoverIntent,
  formatTelegramAlertMessage,
  sendTelegramAlert,
} from "../lib/telegram";
import {
  generateContractHtml,
  generateClinicQrStandeeSvg,
  resolveMonthlyFee,
} from "../lib/contracts/contract-generator";
import { POST as createSubscriptionPost } from "../app/api/create-subscription/route";
import { POST as whatsappWebhookPost } from "../app/api/webhooks/whatsapp/route";
import { POST as leadsImportPost } from "../app/api/founder/leads/import/route";
import { POST as sendOutreachPost } from "../app/api/founder/send-outreach/route";
import { POST as createContractPost } from "../app/api/founder/contracts/route";
import { POST as acceptContractPost } from "../app/api/contracts/accept/route";
import { WebhookQueueManager } from "../lib/queue/webhook-queue";

describe("Docodo Doctor Automation Pipeline Suite", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
  });

  describe("1. Telegram Takeover Alerts & Intent Detection", () => {
    it("detects human takeover phrases accurately and ignores normal enquiries", () => {
      expect(detectHumanTakeoverIntent("I want to talk to human please")).toBe(true);
      expect(detectHumanTakeoverIntent("Can you call me tomorrow?")).toBe(true);
      expect(detectHumanTakeoverIntent("Can we schedule a demo for our clinic?")).toBe(true);
      expect(detectHumanTakeoverIntent("Need custom pricing for 3 branches")).toBe(true);
      expect(detectHumanTakeoverIntent("Can I speak with founder?")).toBe(true);
      expect(detectHumanTakeoverIntent("What are your OPD timings?")).toBe(false);
      expect(detectHumanTakeoverIntent("Is the doctor available today?")).toBe(false);
      expect(detectHumanTakeoverIntent("Does reception open at 9am?")).toBe(false);
    });

    it("skips sending Telegram alert gracefully when env vars are unset", async () => {
      delete process.env.TELEGRAM_BOT_TOKEN;
      delete process.env.TELEGRAM_CHAT_ID;

      const res = await sendTelegramAlert({
        eventType: "FOUNDER_TAKEOVER",
        clinicName: "Kothrud Smile Care",
        phone: "+919822011223",
        detectedProblem: "Please call me",
      });

      expect(res.success).toBe(false);
      expect(res.skipped).toBe(true);
    });

    it("dispatches formatted Telegram message when bot token & chat ID are configured", async () => {
      process.env.TELEGRAM_BOT_TOKEN = "123456:TEST_TOKEN";
      process.env.TELEGRAM_CHAT_ID = "999888777";

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ok: true, result: { message_id: 42 } }),
      });
      global.fetch = fetchMock as any;

      const text = formatTelegramAlertMessage({
        eventType: "FOUNDER_TAKEOVER",
        clinicName: "Aundh Skin Studio",
        phone: "+919765433445",
        detectedProblem: "Schedule a demo",
        recentMessages: [{ sender: "CUSTOMER", text: "Can we schedule a demo?" }],
      });

      expect(text).toContain("Aundh Skin Studio");
      expect(text).toContain("Schedule a demo");

      const res = await sendTelegramAlert({
        eventType: "FOUNDER_TAKEOVER",
        clinicName: "Aundh Skin Studio",
        phone: "+919765433445",
        detectedProblem: "Schedule a demo",
      });

      expect(res.success).toBe(true);
      expect(res.messageId).toBe(42);
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.telegram.org/bot123456:TEST_TOKEN/sendMessage",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  describe("2. Contract Generator & QR Standee", () => {
    it("resolves monthly plans accurately", () => {
      expect(resolveMonthlyFee("starter")).toEqual({
        planId: "starter",
        monthlyFeeInr: 1499,
        planLabel: "Starter Plan (₹1,499/month)",
      });
      expect(resolveMonthlyFee("growth")).toEqual({
        planId: "growth",
        monthlyFeeInr: 3499,
        planLabel: "Growth Plan (₹3,499/month)",
      });
    });

    it("renders split Setup + Maintenance contract HTML with Clinic vs Docodo responsibilities", () => {
      const html = generateContractHtml({
        clinicName: "Kothrud <Dental> & Care",
        doctorName: "Dr. Rohan Kulkarni",
        doctorEmail: "rohan@kothrud.in",
        doctorPhone: "+919822011223",
        detectedProblems: "Missed calls & no online booking",
        setupFeeInr: 4999,
        monthlyPlanId: "growth",
        monthlyFeeInr: 2499,
        acceptanceToken: "tok_abc123456789",
      });

      expect(html).toContain("What the Clinic Provides");
      expect(html).toContain("What Docodo.in Provides");
      expect(html).toContain("4,999");
      expect(html).toContain("2,499");
      expect(html).toContain("/contracts/accept/tok_abc123456789");
      // XSS escaping check
      expect(html).not.toContain("<Dental>");
      expect(html).toContain("&lt;Dental&gt;");
    });

    it("generates a printable SVG QR standee", () => {
      const svg = generateClinicQrStandeeSvg("https://docodo.in/book/kothrud-dental", "Kothrud Dental");
      expect(svg).toContain("<svg");
      expect(svg).toContain("https://docodo.in/book/kothrud-dental");
      expect(svg).toContain("Kothrud Dental");
    });
  });

  describe("3. Split Monthly Maintenance Subscription API", () => {
    it("creates a Razorpay recurring subscription for starter/growth monthly maintenance", async () => {
      mockAuth.mockResolvedValueOnce({ user: { id: "user_1", email: "dr@aundh.in", name: "Dr. Aundh" } } as any);
      mockPrismaClinicContractFindUnique.mockResolvedValueOnce({
        id: "contract_1",
        doctorEmail: "dr@aundh.in",
        status: "ACCEPTED",
      });
      mockRazorpaySubscriptionsCreate.mockResolvedValueOnce({
        id: "sub_test_999",
        status: "created",
        short_url: "https://rzp.io/i/sub_test_999",
      });

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: "growth",
          contractId: "contract_1",
          acceptanceToken: "tok_123",
          businessName: "Aundh Skin Studio",
          customerEmail: "dr@aundh.in",
          customerPhone: "+919765433445",
        }),
      });

      const res = await createSubscriptionPost(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.subscription_id).toBe("sub_test_999");
      expect(data.monthly_fee_inr).toBe(3499);
      expect(mockRazorpaySubscriptionsCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          total_count: 120,
          notes: expect.objectContaining({
            billingStage: "MONTHLY_MAINTENANCE",
            contractId: "contract_1",
          }),
        })
      );
    });

    it("rejects invalid planId with 400", async () => {
      mockAuth.mockResolvedValueOnce({ user: { id: "user_1", email: "dr@aundh.in", name: "Dr. Aundh" } } as any);
      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: "pilot" }),
      });

      const res = await createSubscriptionPost(req);
      expect(res.status).toBe(400);
    });
  });

  describe("4. WhatsApp Webhook Takeover Detection", () => {
    it("pauses bot and triggers Telegram alert when message requests founder takeover", async () => {
      process.env.TELEGRAM_BOT_TOKEN = "123:ABC";
      process.env.TELEGRAM_CHAT_ID = "456";
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ok: true, result: { message_id: 7 } }),
      });
      global.fetch = fetchMock as any;

      mockPrismaBusinessFindFirst.mockResolvedValueOnce({
        id: "biz_1",
        name: "Kothrud Smile Care",
        industry: "Dental",
        address: "Pune",
        city: "Pune",
        slug: "kothrud-smile",
        services: [],
        workingHours: [],
        knowledgeBases: [],
      });
      mockPrismaConversationUpsert.mockResolvedValueOnce({
        id: "conv_1",
        isBotPaused: false,
      });
      mockPrismaChatMessageCreate.mockResolvedValue({});
      mockPrismaWhatsAppLogCreate.mockResolvedValue({});
      mockPrismaCustomerFindFirst.mockResolvedValueOnce(null);
      mockPrismaConversationUpdate.mockResolvedValueOnce({ id: "conv_1", isBotPaused: true });
      mockPrismaChatMessageFindMany.mockResolvedValue([
        { sender: "CUSTOMER", text: "Can I speak with founder about custom pricing?" },
      ]);

      const webhookPayload = {
        entry: [
          {
            changes: [
              {
                value: {
                  metadata: { display_phone_number: "919284310604" },
                  messages: [
                    {
                      id: "wamid_123",
                      from: "919822011223",
                      text: { body: "Can I speak with founder about custom pricing?" },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const req = new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(webhookPayload),
      });

      const res = await whatsappWebhookPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("HUMAN_TAKEOVER_REQUESTED");
      expect(mockPrismaConversationUpdate).toHaveBeenCalledWith({
        where: { id: "conv_1" },
        data: { isBotPaused: true },
      });
      expect(mockGenerateAIResponse).not.toHaveBeenCalled();
      expect(mockDispatchWhatsAppMessage).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.telegram.org/bot123:ABC/sendMessage",
        expect.anything()
      );
    });

    it("does not trigger AI reply when bot is already paused even if message contains takeover phrase", async () => {
      mockPrismaBusinessFindFirst.mockResolvedValueOnce({
        id: "biz_1",
        name: "Kothrud Smile Care",
        industry: "Dental",
        address: "Pune",
        city: "Pune",
        slug: "kothrud-smile",
        services: [],
        workingHours: [],
        knowledgeBases: [],
      });
      mockPrismaConversationUpsert.mockResolvedValueOnce({
        id: "conv_1",
        isBotPaused: true,
      });
      mockPrismaChatMessageCreate.mockResolvedValue({});
      mockPrismaWhatsAppLogCreate.mockResolvedValue({});
      mockPrismaCustomerFindFirst.mockResolvedValueOnce(null);

      const req = new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    metadata: { display_phone_number: "919284310604" },
                    messages: [
                      {
                        id: "wamid_124",
                        from: "919822011223",
                        text: { body: "Please call me ASAP" },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        }),
      });

      const res = await whatsappWebhookPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("BOT_PAUSED_STAFF_TAKEOVER");
      expect(mockGenerateAIResponse).not.toHaveBeenCalled();
    });
  });

  describe("5. Founder Leads Import & Safe Outreach", () => {
    it("upserts existing lead without duplicating SocialIdentity or OpportunityRecord", async () => {
      mockIsFounderAuthenticated.mockResolvedValueOnce(true);
      mockPrismaLeadEntityFindFirst.mockResolvedValueOnce({
        id: "lead_1",
        normalizedDomain: "kothrudsmile.in",
        normalizedPhone: "9822011223",
        address: "Pune",
      });
      mockPrismaLeadEntityUpdate.mockResolvedValueOnce({ id: "lead_1" });
      mockPrismaSocialIdentityFindFirst.mockResolvedValue({ id: "soc_1" });
      mockPrismaOpportunityRecordFindFirst.mockResolvedValueOnce({ id: "opp_1" });

      const req = new NextRequest("http://localhost:3000/api/founder/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leads: [
            {
              clinic_name: "Kothrud Smile",
              phone: "+91 98220 11223",
              city: "Pune",
              detected_problem: "Missed calls",
              is_docodo_solvable: true,
              social_links: { instagram: "https://instagram.com/kothrudsmile" },
            },
          ],
        }),
      });

      const res = await leadsImportPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.updated).toBe(1);
      expect(mockPrismaSocialIdentityCreate).not.toHaveBeenCalled();
      expect(mockPrismaOpportunityRecordCreate).not.toHaveBeenCalled();
    });

    it("blocks outreach when recipient is in OptOutLog (DPDP compliance)", async () => {
      mockIsFounderAuthenticated.mockResolvedValueOnce(true);
      mockPrismaLeadEntityFindUnique.mockResolvedValueOnce({ crmStage: "outreach_ready" });
      mockPrismaOptOutLogFindFirst.mockResolvedValueOnce({ id: "opt_1" });
      mockPrismaOutreachSequenceCreate.mockResolvedValueOnce({ id: "seq_1" });

      const req = new NextRequest("http://localhost:3000/api/founder/send-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadEntityId: "lead_1",
          clinicName: "Kothrud Smile",
          recipientPhone: "+91 98220 11223",
          recipientEmail: "dr@kothrudsmile.in",
          channel: "all",
        }),
      });

      const res = await sendOutreachPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.optedOut).toBe(true);
      expect(data.status).toBe("OPT_OUT");
    });

    it("generates wa.me link and logs LinkedIn DM draft safely", async () => {
      mockIsFounderAuthenticated.mockResolvedValueOnce(true);
      mockPrismaLeadEntityFindUnique.mockResolvedValueOnce({ crmStage: "outreach_ready" });
      mockPrismaOptOutLogFindFirst.mockResolvedValueOnce(null);
      mockPrismaOutreachSequenceCreate.mockResolvedValue({});

      const req = new NextRequest("http://localhost:3000/api/founder/send-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadEntityId: "lead_1",
          clinicName: "Aundh Skin Studio",
          recipientPhone: "9765433445",
          socialHandle: "https://linkedin.com/in/drsneha",
          channel: "all",
        }),
      });

      const res = await sendOutreachPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.whatsapp.waMeLink).toContain("https://wa.me/919765433445?text=");
      expect(mockPrismaOutreachSequenceCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ channel: "linkedin", status: "APPROVAL_REQUIRED" }),
        })
      );
    });
  });

  describe("6. Clinic Contracts & Webhook Auto-Provisioning", () => {
    it("creates a ClinicContract and returns acceptanceUrl", async () => {
      mockIsFounderAuthenticated.mockResolvedValueOnce(true);
      mockPrismaClinicContractCreate.mockResolvedValueOnce({
        id: "contract_99",
        clinicName: "Baner Ortho",
        status: "DRAFT",
      });

      const req = new NextRequest("http://localhost:3000/api/founder/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName: "Baner Ortho",
          doctorName: "Dr. Vikram Joshi",
          doctorEmail: "vikram@banerortho.in",
          doctorPhone: "+919890155667",
          monthlyPlanId: "growth",
          sendEmail: false,
        }),
      });

      const res = await createContractPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.acceptanceUrl).toContain("/contracts/accept/");
    });

    it("accepts a contract and returns split Setup + Maintenance checkout payloads", async () => {
      process.env.TELEGRAM_BOT_TOKEN = "123:ABC";
      process.env.TELEGRAM_CHAT_ID = "456";
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ok: true, result: { message_id: 9 } }),
      }) as any;

      mockPrismaClinicContractFindUnique.mockResolvedValueOnce({
        id: "contract_99",
        clinicName: "Baner Ortho",
        doctorName: "Dr. Vikram Joshi",
        doctorEmail: "vikram@banerortho.in",
        doctorPhone: "+919890155667",
        setupFeeInr: 4999,
        monthlyPlanId: "growth",
        monthlyFeeInr: 2499,
        acceptanceToken: "tok_baner_12345",
        status: "SENT",
      });
      mockPrismaClinicContractUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockPrismaClinicContractFindUnique.mockResolvedValueOnce({
        id: "contract_99",
        clinicName: "Baner Ortho",
        doctorName: "Dr. Vikram Joshi",
        doctorEmail: "vikram@banerortho.in",
        doctorPhone: "+919890155667",
        setupFeeInr: 4999,
        monthlyPlanId: "growth",
        monthlyFeeInr: 2499,
        acceptanceToken: "tok_baner_12345",
        status: "ACCEPTED",
      });

      const req = new NextRequest("http://localhost:3000/api/contracts/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: "tok_baner_12345" }),
      });

      const res = await acceptContractPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.splitBilling.setupOrderPayload.amount).toBe(499900);
      expect(data.splitBilling.maintenanceSubscriptionPayload.planId).toBe("growth");
    });

    it("auto-provisions clinic on subscription.activated even when businessId is not yet set", async () => {
      process.env.TELEGRAM_BOT_TOKEN = "123:ABC";
      process.env.TELEGRAM_CHAT_ID = "456";
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ ok: true, result: { message_id: 11 } }),
      });
      global.fetch = fetchMock as any;

      mockPrismaClinicContractFindUnique.mockResolvedValueOnce({ businessId: null });
      mockPrismaClinicContractFindFirst.mockResolvedValueOnce({
        id: "contract_99",
        doctorEmail: "vikram@banerortho.in",
        businessId: null,
      });
      mockPrismaUserFindUnique.mockResolvedValueOnce(null);
      mockPrismaUserCreate.mockResolvedValueOnce({ id: "user_1" });
      mockPrismaBusinessFindFirst.mockResolvedValueOnce(null);
      mockPrismaBusinessCreate.mockResolvedValueOnce({ id: "biz_new_1" });
      mockPrismaBusinessFindUnique.mockResolvedValueOnce({
        id: "biz_new_1",
        name: "Baner Ortho",
        slug: "baner-ortho",
        phone: "+919890155667",
        email: "vikram@banerortho.in",
        workingHours: [],
        services: [],
      });
      mockPrismaWorkingHoursCreate.mockResolvedValue({});
      mockPrismaServiceCreate.mockResolvedValue({});
      mockPrismaClinicContractUpdateMany.mockResolvedValue({ count: 1 });
      mockPrismaWebhookEventUpdate.mockResolvedValue({});

      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_sub_1",
        eventType: "subscription.activated",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            subscription: {
              entity: {
                id: "sub_live_1",
                notes: {
                  planId: "growth",
                  contractId: "contract_99",
                  businessName: "Baner Ortho",
                  customerEmail: "vikram@banerortho.in",
                  customerPhone: "+919890155667",
                },
              },
            },
          },
        },
      });

      expect(mockProvisionGrowth).toHaveBeenCalledWith(
        "biz_new_1",
        expect.objectContaining({ orderId: "sub_live_1", source: "RAZORPAY" })
      );
      expect(mockPrismaClinicContractUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            businessId: "biz_new_1",
            status: "PROVISIONED",
            subscriptionId: "sub_live_1",
          }),
        })
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.telegram.org/bot123:ABC/sendMessage",
        expect.anything()
      );
    });
  });
});
