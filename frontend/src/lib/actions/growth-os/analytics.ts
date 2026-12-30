"use server";

import { adapterRegistry } from "../../growth-os/adapters/AdapterRegistry";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function getOmnichannelAnalyticsAction() {
  try {
    await requireFounderOrAdmin();
    const platforms = adapterRegistry.listSupportedPlatforms();
    const metrics: Record<string, any> = {};

    for (const p of platforms) {
      const adapter = adapterRegistry.getAdapter(p.platform);
      if (adapter && adapter.getAnalytics) {
        metrics[p.platform] = await adapter.getAnalytics();
      }
    }

    return { success: true, metrics };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Analytics] Error:", error);
    return { success: false, error: "Failed to fetch analytics" };
  }
}
