import type { DirectorCycle, DirectorCycleError, DirectorState, GameState } from "./types";

export const CYCLE_HISTORY_CAP = 20;

export const openDirectorCycle = (state: GameState): DirectorCycle => ({
  id: `director-cycle-${state.time.turn}`,
  turn: state.time.turn,
  reason: "year_advanced",
  status: "pending",
  openedAt: new Date().toISOString(),
});

const archive = (director: DirectorState, cycle: DirectorCycle): DirectorState => ({
  ...director,
  currentCycle: cycle,
  cycleHistory: [cycle, ...director.cycleHistory.filter((entry) => entry.id !== cycle.id)].slice(0, CYCLE_HISTORY_CAP),
});

export const markCycleEvaluating = (director: DirectorState): DirectorState => {
  const cycle = director.currentCycle;
  if (!cycle || (cycle.status !== "pending" && cycle.status !== "evaluating")) return director;
  return { ...director, currentCycle: { ...cycle, status: "evaluating" } };
};

export const completeIntervenedCycle = (director: DirectorState, toolName: string, eventId: string, summary: string): DirectorState => {
  const cycle = director.currentCycle;
  if (!cycle) return director;
  const completed: DirectorCycle = {
    ...cycle,
    status: "complete",
    completedAt: new Date().toISOString(),
    interventionTool: toolName,
    interventionEventId: eventId,
    summary,
  };
  return archive(director, completed);
};

export const completeObservedCycle = (director: DirectorState, summary: string): DirectorState => {
  const cycle = director.currentCycle;
  if (!cycle) return director;
  const completed: DirectorCycle = {
    ...cycle,
    status: "complete",
    completedAt: new Date().toISOString(),
    summary,
  };
  return archive(director, completed);
};

export const cycleOutcome = (cycle?: DirectorCycle): "intervened" | "observe_only" | "open" | "idle" => {
  if (!cycle) return "idle";
  if (cycle.status === "pending" || cycle.status === "evaluating") return "open";
  if (cycle.interventionTool) return "intervened";
  return "observe_only";
};

export const validateCycleForMutation = (state: GameState, cycleId: string | undefined): DirectorCycleError | undefined => {
  if (!cycleId) {
    return { ok: false, code: "DIRECTOR_CYCLE_REQUIRED", message: "Mutations require the current Director Cycle id." };
  }
  const cycle = state.director.currentCycle;
  if (!cycle || cycle.id !== cycleId) {
    return { ok: false, code: "DIRECTOR_CYCLE_NOT_FOUND", message: "That Director Cycle is not the current pending evaluation." };
  }
  if (cycle.turn !== state.time.turn) {
    return { ok: false, code: "DIRECTOR_CYCLE_WRONG_TURN", message: "That Director Cycle does not belong to the current turn." };
  }
  if (cycle.status !== "pending" && cycle.status !== "evaluating") {
    return { ok: false, code: "DIRECTOR_CYCLE_ALREADY_RESOLVED", message: "This Director Cycle already produced an intervention." };
  }
  return undefined;
};

export const validateObserveOnly = (state: GameState, cycleId: string | undefined): DirectorCycleError | undefined => {
  if (!cycleId) {
    return { ok: false, code: "DIRECTOR_CYCLE_REQUIRED", message: "Observe-only completion requires the current Director Cycle id." };
  }
  const cycle = state.director.currentCycle;
  if (!cycle || cycle.id !== cycleId) {
    return { ok: false, code: "DIRECTOR_CYCLE_NOT_FOUND", message: "That Director Cycle is not the current pending evaluation." };
  }
  if (cycle.turn !== state.time.turn) {
    return { ok: false, code: "DIRECTOR_CYCLE_WRONG_TURN", message: "That Director Cycle does not belong to the current turn." };
  }
  if (cycle.status !== "pending" && cycle.status !== "evaluating") {
    return { ok: false, code: "DIRECTOR_CYCLE_ALREADY_RESOLVED", message: "This Director Cycle already produced an intervention." };
  }
  return undefined;
};
