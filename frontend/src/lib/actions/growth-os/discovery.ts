"use server";

import { omnichannelDiscoveryAgent } from "../../growth-os/agents/OmnichannelDiscoveryAgent";
import { entityResolutionAgent } from "../../growth-os/agents/EntityResolutionAgent";
import { DiscoveryQuery, PlatformSource } from "../../growth-os/adapters/types";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function runDiscoveryAction(
  query: DiscoveryQuery,
  enabledSources?: PlatformSource[]
) {
  try {
    await requireFounderOrAdmin();
    const { records, progress } = await omnichannelDiscoveryAgent.executeDiscovery(query, enabledSources);
    const resolvedLeads = entityResolutionAgent.resolveEntities(records);

    return {
      success: true,
      rawCount: records.length,
      resolvedCount: resolvedLeads.length,
      leads: resolvedLeads,
      progress,
    };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return {
        success: false,
        error: "Unauthorized: founder or admin authentication required.",
        leads: [],
        progress: [],
      };
    }
    console.error("[Growth OS Discovery] Error:", error);
    return {
      success: false,
      error: "Discovery action failed",
      leads: [],
      progress: [],
    };
  }
}
