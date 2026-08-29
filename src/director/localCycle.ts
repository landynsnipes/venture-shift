import { localDirectorAdapter } from "../webmcp/registerTools";
import { useGameStore } from "../store/gameStore";
import { interpretCompany, directorReason } from "./interpretation";

let lastTurn = 0;
let lastGame = "";

export const runLocalDirectorCycle = async (): Promise<void> => {
  const current = useGameStore.getState();
  if (current.metadata.gameId !== lastGame) {
    lastTurn = 0;
    lastGame = current.metadata.gameId;
  }
  const cycle = current.director.currentCycle;
  if (current.time.turn === lastTurn || current.status !== "active" || current.pendingEvents.some((event) => event.status === "pending")) return;
  if (!cycle || (cycle.status !== "pending" && cycle.status !== "evaluating")) return;
  lastTurn = current.time.turn;
  useGameStore.getState().updateInterpretation(interpretCompany(current));
  const pending = await localDirectorAdapter.invoke("get_pending_director_cycle", {}) as { pending?: boolean; cycle?: { id: string } };
  const cycleId = pending.cycle?.id ?? cycle.id;
  const rationale = directorReason(current);
  try {
    if ((current.context.hasStartup || current.context.hasSideProject) && current.director.budget >= 9) {
      await localDirectorAdapter.invoke("create_business_opportunity", { cycleId, opportunityKind: current.life.skills >= 40 ? "traction" : "mentor", quality: current.life.network >= 40 ? "strong" : "modest", rationale });
    } else if (current.life.skills >= 40 && current.director.budget >= 10) {
      await localDirectorAdapter.invoke("create_job_opportunity", { cycleId, opportunityType: current.profile.autonomyPreference >= 60 ? "startup" : "corporate", quality: current.life.skills >= 55 ? "strong" : "modest", rationale });
    } else if ((current.life.debt > 15_000 || current.life.cash < 800) && current.director.budget >= 8) {
      await localDirectorAdapter.invoke("create_financial_event", { cycleId, eventKind: "expense", severity: "moderate", rationale });
    } else if (current.time.age >= 40 && current.context.ownsHome && current.director.budget >= 11) {
      await localDirectorAdapter.invoke("create_housing_event", { cycleId, eventKind: "repair", rationale });
    } else {
      await localDirectorAdapter.invoke("complete_director_cycle", { cycleId, outcome: "observe_only", summary: "No external development is warranted this chapter." });
    }
  } catch {
    // A local fallback is intentionally quiet when its bounded budget is exhausted.
  }
};
