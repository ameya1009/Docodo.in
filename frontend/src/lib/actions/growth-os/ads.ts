"use server";

import { adsAgent, ManagedCampaign } from "../../growth-os/agents/AdsAgent";
import { PlatformSource } from "../../growth-os/adapters/types";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function createAdCampaignAction(
  platform: PlatformSource,
  objective: ManagedCampaign["objective"],
  businessCategory: string,
  city: string = "Pune",
  dailyBudget?: number
) {
  try {
    await requireFounderOrAdmin();
    const campaign = adsAgent.createCampaignDraft(platform, objective, businessCategory, city, dailyBudget);
    return { success: true, campaign };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Ads] Create draft error:", error);
    return { success: false, error: "Failed to create ad campaign" };
  }
}

export async function approveAndLaunchCampaignAction(campaignId: string) {
  try {
    await requireFounderOrAdmin();
    const approved = adsAgent.approveCampaign(campaignId);
    if (!approved) return { success: false, error: "Campaign not found" };

    const launchResult = await adsAgent.launchCampaign(campaignId);
    return { success: launchResult.success, campaign: approved, result: launchResult };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Ads] Launch error:", error);
    return { success: false, error: "Campaign launch failed" };
  }
}
