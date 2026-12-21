"use server";

import { omnichannelDiscoveryAgent } from "../../growth-os/agents/OmnichannelDiscoveryAgent";
import { entityResolutionAgent } from "../../growth-os/agents/EntityResolutionAgent";
import { DiscoveryQuery, PlatformSource } from "../../growth-os/adapters/types";
import { requireFounderOrAdmin } from "./auth-guard";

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
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || "Discovery action failed",
      leads: [],
      progress: [],
    };
  }
}
