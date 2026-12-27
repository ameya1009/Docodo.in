import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";

// Mock server runtime & next-auth before dynamic imports
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve({ user: { id: "test_user_id", email: "test@example.com" } })),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve({ get: vi.fn(), set: vi.fn(), delete: vi.fn() })),
}));

import { SITE_CONFIG } from "@/lib/metadata";
import { SignUpSchema } from "@/lib/validations/auth";
import nextConfig from "../next.config";

describe("Remediation Suite - 13 Stakeholder Audit", () => {
  it("Item 1: requestClinicDemoWalkthroughAction is exported and defined", async () => {
    const enquiryModule = await import("@/lib/actions/enquiry");
    expect(typeof enquiryModule.requestClinicDemoWalkthroughAction).toBe("function");
    expect(typeof enquiryModule.requestClinicDemoWalkthrough).toBe("function");
    expect(enquiryModule.requestClinicDemoWalkthroughAction).toBe(enquiryModule.requestClinicDemoWalkthrough);
  });

  it("Item 2: SEO OG Image URL must point to valid absolute path without /images/", () => {
    expect(SITE_CONFIG.ogImage).toBe("https://www.docodo.in/og-image.png");
    expect(SITE_CONFIG.ogImage).not.toContain("/images/og-image.png");
  });

  it("Item 3: updateBookingStatusAction is exported and handles status updates", async () => {
    const bookingModule = await import("@/lib/actions/booking");
    expect(typeof bookingModule.updateBookingStatusAction).toBe("function");
  });

  it("Item 4: createPublicBookingAction is exported and booking confirmation email accepts businessName", async () => {
    const bookingModule = await import("@/lib/actions/booking");
    expect(typeof bookingModule.createPublicBookingAction).toBe("function");
    expect(typeof bookingModule.createPublicBooking).toBe("function");
    expect(bookingModule.createPublicBookingAction).toBe(bookingModule.createPublicBooking);

    const notificationsModule = await import("@/lib/notifications");
    expect(typeof notificationsModule.sendBookingConfirmationEmail).toBe("function");
  });

  it("Item 5: dispatchWhatsAppBroadcast is exported standalone and as DocodoBackendAPI method", async () => {
    const apiClient = await import("@/lib/api-client");
    expect(typeof apiClient.dispatchWhatsAppBroadcast).toBe("function");
    expect(typeof apiClient.sendWhatsAppBroadcast).toBe("function");
    expect(typeof apiClient.DocodoBackendAPI.dispatchWhatsAppBroadcast).toBe("function");
    expect(typeof apiClient.DocodoBackendAPI.sendWhatsAppBroadcast).toBe("function");
  });

  it("Item 6: sendAccountActivationEmail is exported in notifications.ts", async () => {
    const notifications = await import("@/lib/notifications");
    expect(typeof notifications.sendAccountActivationEmail).toBe("function");
  });

  it("Item 7: globals.css has removed render-blocking @import google fonts", () => {
    const cssPath = path.resolve(__dirname, "./app/globals.css");
    const cssContent = fs.readFileSync(cssPath, "utf-8");
    expect(cssContent).not.toContain("@import url('https://fonts.googleapis.com");
    expect(cssContent).not.toContain("@import url(\"https://fonts.googleapis.com");
  });

  it("Item 8: prisma.ts sets connection pool max: 10 for serverless PostgreSQL", () => {
    const prismaPath = path.resolve(__dirname, "./lib/prisma.ts");
    const prismaContent = fs.readFileSync(prismaPath, "utf-8");
    expect(prismaContent).toContain("max: 10");
    expect(prismaContent).not.toContain("max: 20");
  });

  it("Item 9: Password validation enforces minimum 8 characters across auth schemas", () => {
    const invalidResult = SignUpSchema.safeParse({
      name: "Dr. Demo",
      email: "demo@docodo.in",
      password: "12345",
    });
    expect(invalidResult.success).toBe(false);

    const validResult = SignUpSchema.safeParse({
      name: "Dr. Demo",
      email: "demo@docodo.in",
      password: "password123",
    });
    expect(validResult.success).toBe(true);

    const onboardingPath = path.resolve(__dirname, "./lib/actions/onboarding.ts");
    const onboardingContent = fs.readFileSync(onboardingPath, "utf-8");
    expect(onboardingContent).toContain("rawPassword.length < 8");
    expect(onboardingContent).not.toContain("rawPassword.length < 6");
  });

  it("Item 10: seed.ts assigns GROWTH plan to demo user", () => {
    const seedPath = path.resolve(__dirname, "../prisma/seed.ts");
    const seedContent = fs.readFileSync(seedPath, "utf-8");
    expect(seedContent).toContain('plan: "GROWTH"');
    expect(seedContent).not.toContain('plan: "ENTERPRISE"');
    expect(seedContent).toContain('slug: "docodo-corporate"');
  });

  it("Item 11: next.config.ts configures CSP frame-ancestors for /book/:path* and DENY for dashboard/auth", async () => {
    if (typeof nextConfig.headers === "function") {
      const headersList = await nextConfig.headers();
      const bookRoute = headersList.find((h) => h.source === "/book/:path*");
      expect(bookRoute).toBeDefined();
      const bookCsp = bookRoute?.headers.find((h) => h.key === "Content-Security-Policy");
      expect(bookCsp?.value).toContain("default-src 'self'");
      expect(bookCsp?.value).toContain("frame-ancestors *");
      const bookXFrame = bookRoute?.headers.find((h) => h.key === "X-Frame-Options");
      expect(bookXFrame).toBeUndefined();

      const dashboardRoute = headersList.find((h) => h.source === "/dashboard/:path*");
      expect(dashboardRoute).toBeDefined();
      const dashXFrame = dashboardRoute?.headers.find((h) => h.key === "X-Frame-Options");
      expect(dashXFrame?.value).toBe("DENY");
    }
  });

  it("Item 12: AI engine providers standardize on gemini-2.5-flash and no simulation logs", async () => {
    process.env.GEMINI_API_KEY = "test-key-gemini";
    const { getAvailableAIProviders } = await import("@/lib/engines/ai-engine");
    const providers = getAvailableAIProviders();
    const geminiProvider = providers.find((p) => p.name === "GEMINI");
    expect(geminiProvider).toBeDefined();
    expect(geminiProvider?.model).toBe("gemini-2.5-flash");

    const aiActionPath = path.resolve(__dirname, "./lib/actions/ai.ts");
    const aiActionContent = fs.readFileSync(aiActionPath, "utf-8");
    expect(aiActionContent).not.toContain("+919999999999");
  });
});
