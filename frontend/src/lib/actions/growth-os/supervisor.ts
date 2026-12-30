"use server";

import { auth } from "@/lib/auth";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { growthSupervisorAgent, SupervisorObjectiveInput } from "../../growth-os/agents/GrowthSupervisorAgent";

export async function runSupervisorMissionAction(input: SupervisorObjectiveInput) {
  try {
    const [session, isFounder] = await Promise.all([
      auth().catch(() => null),
      isFounderAuthenticated().catch(() => false),
    ]);
    const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
    if (!isFounder && !isAdmin) {
      return { success: false, error: "Unauthorized: founder or admin authentication required to run supervisor missions." };
    }
    const plan = await growthSupervisorAgent.executeMission(input);
    return { success: true, plan };
  } catch (error: unknown) {
    console.error("[Growth OS Supervisor] Mission error:", error);
    return { success: false, error: "Supervisor mission execution failed" };
  }
}
