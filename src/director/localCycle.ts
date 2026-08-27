import { localDirectorAdapter } from "../webmcp/registerTools";
import { useGameStore } from "../store/gameStore";
import { interpretCompany, directorReason } from "./interpretation";

let lastTurn = 0;

export const runLocalDirectorCycle = async (): Promise<void> => {
  const current = useGameStore.getState();
  if (current.time.turn === lastTurn || current.status !== "active" || current.pendingEvents.some((event) => event.status === "pending")) return;
  lastTurn = current.time.turn;
  useGameStore.getState().updateInterpretation(interpretCompany(current));
  const runway = current.company.monthlyExpenses - current.company.monthlyRevenue > 0
    ? current.company.cash / (current.company.monthlyExpenses - current.company.monthlyRevenue)
    : Infinity;
  try {
    if (runway < 10 && current.behavior.productFocus > 55 && current.director.budget >= 15) {
      await localDirectorAdapter.invoke("create_competitor_move", { competitorId: "atlas-ai", moveType: "talent_poaching", targetEntityId: "maya-chen", rationale: directorReason(current) });
    } else if (current.company.productQuality >= 60 && current.director.budget >= 7) {
      await localDirectorAdapter.invoke("introduce_customer_opportunity", { segment: "security-heavy enterprise", strategicValue: "high", requirementsProfile: "security review and audit logs", rationale: directorReason(current) });
    } else if (current.time.turn >= 4 && current.director.budget >= 18) {
      await localDirectorAdapter.invoke("create_investor_offer", { investorId: "apex-ventures", offerProfile: "balanced", rationale: directorReason(current) });
    }
  } catch {
    // A local fallback is intentionally quiet when its bounded budget is exhausted.
  }
};
