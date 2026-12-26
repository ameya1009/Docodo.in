import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

test.describe("Docodo Production Smoke E2E", () => {
  test("home page renders hero and core navigation", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("mobile 375x812 displays all 4 pricing cards", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });

    const pricingSection = page.locator("#pricing");
    await pricingSection.scrollIntoViewIfNeeded();
    await expect(pricingSection).toBeVisible();

    const planNames = [
      "Pilot / Community",
      "Starter",
      "Growth",
      "Done-For-You Setup",
    ];

    for (const name of planNames) {
      const cardHeading = pricingSection.getByText(name, { exact: false }).first();
      await cardHeading.scrollIntoViewIfNeeded();
      await expect(cardHeading).toBeVisible();
    }
  });

  test("/book/demo-clinic renders public clinic booking page", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/book/demo-clinic`, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
  });

  test("/tools/qr-standee renders QR standee generator", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/tools/qr-standee`, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("/tools/roi-calculator renders ROI calculator", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/tools/roi-calculator`, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
  });
});
