import type { DecisionSlot, GameState, PlayerAction } from "./types";

export const actionSlot: Record<PlayerAction, DecisionSlot> = {
  take_corporate: "career",
  join_startup: "career",
  keep_job: "career",
  take_promotion: "career",
  start_business: "career",
  invest_skills: "growth",
  build_side_project: "growth",
  save_aggressively: "lifestyle",
  move_city: "lifestyle",
  prioritize_life: "lifestyle",
  buy_home: "lifestyle",
};

export const DECISION_SECTIONS: Array<{ slot: DecisionSlot; title: string; hint: string }> = [
  { slot: "career", title: "Work", hint: "One job path this chapter" },
  { slot: "growth", title: "Growth", hint: "One way to get better" },
  { slot: "lifestyle", title: "Life", hint: "One choice outside the job" },
];

export const actionsInSlot = (actions: PlayerAction[], slot: DecisionSlot): PlayerAction[] =>
  actions.filter((action) => actionSlot[action] === slot);

export const captureYearStart = (state: GameState): GameState => {
  const snap = structuredClone(state) as GameState;
  delete snap.yearBaseline;
  snap.yearActions = [];
  return snap;
};
