"use server";

import { outreachAgent, OutreachMode } from "../../growth-os/agents/OutreachAgent";
import { CanonicalLead } from "../../growth-os/agents/types";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function createOutreachDraftAction(
  lead: CanonicalLead,
  channel: "whatsapp" | "email" | "instagram_dm" = "whatsapp",
  mode: OutreachMode = "APPROVAL_REQUIRED"
) {
  try {
    await requireFounderOrAdmin();
    const draft = outreachAgent.generatePersonalizedDraft(lead, channel, mode);
    return { success: true, draft };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Outreach] Create draft error:", error);
    return { success: false, error: "Failed to create draft" };
  }
}

export async function approveOutreachDraftAction(draftId: string) {
  try {
    await requireFounderOrAdmin();
    const draft = outreachAgent.approveDraft(draftId);
    if (!draft) return { success: false, error: "Draft not found or already processed" };
    return { success: true, draft };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Outreach] Approve draft error:", error);
    return { success: false, error: "Approval failed" };
  }
}

export async function dispatchOutreachAction(draftId: string) {
  try {
    await requireFounderOrAdmin();
    const result = await outreachAgent.dispatchOutreach(draftId);
    return result;
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, status: "FAILED" as const, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Outreach] Dispatch error:", error);
    return { success: false, status: "FAILED" as const, error: "Outreach dispatch failed" };
  }
}

export async function getOutreachDraftsAction() {
  try {
    await requireFounderOrAdmin();
    const drafts = outreachAgent.getDrafts();
    return { success: true, drafts };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, drafts: [], error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Outreach] Fetch drafts error:", error);
    return { success: false, drafts: [], error: "Failed to fetch drafts" };
  }
}
