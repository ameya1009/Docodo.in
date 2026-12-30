"use server";

import { leadGraphEngine } from "../../growth-os/agents/LeadGraphEngine";
import { CanonicalLead } from "../../growth-os/agents/types";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function getLeadGraphAction(lead: CanonicalLead) {
  try {
    await requireFounderOrAdmin();
    const graph = leadGraphEngine.buildLeadGraph(lead);
    return { success: true, graph };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Lead Graph] Error:", error);
    return { success: false, error: "Failed to generate lead graph" };
  }
}
