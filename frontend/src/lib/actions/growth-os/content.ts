"use server";

import { contentEngine, DocodoPillar } from "../../growth-os/agents/ContentEngine";
import { requireFounderOrAdmin, isUnauthorizedError } from "./auth-guard";

export async function generate30DaySuiteAction(industry: string = "Salon & Spa") {
  try {
    await requireFounderOrAdmin();
    const plans = contentEngine.generate30DayOmnichannelSuite(industry);
    return { success: true, plans };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Content] Generate suite error:", error);
    return { success: false, error: "Content generation failed" };
  }
}

export async function adaptIdeaAction(idea: string, pillar: DocodoPillar) {
  try {
    await requireFounderOrAdmin();
    const plan = contentEngine.adaptSingleIdea(idea, pillar);
    return { success: true, plan };
  } catch (error: unknown) {
    if (isUnauthorizedError(error)) {
      return { success: false, error: "Unauthorized: founder or admin authentication required." };
    }
    console.error("[Growth OS Content] Adapt idea error:", error);
    return { success: false, error: "Idea adaptation failed" };
  }
}
