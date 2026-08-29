import { formatMoney } from "../game/engine";
import type { GameState } from "../game/types";

export const interpretCompany = (state: GameState): string => {
  const priorities: string[] = [];
  if (state.profile.learningOrientation >= 62) priorities.push("learning");
  if (state.profile.entrepreneurialDrive >= 62) priorities.push("building");
  if (state.profile.stabilityPreference >= 62) priorities.push("stability");
  if (state.profile.autonomyPreference >= 62) priorities.push("autonomy");
  if (priorities.length === 0) priorities.push("a still-forming path");
  return `Age ${state.time.age} in ${state.context.location}, ${state.context.jobLabel}. The pattern so far emphasizes ${priorities.slice(0, 2).join(" and ")}. Net worth ${formatMoney(state.life.netWorth)}; wellbeing ${state.life.wellbeing}/100.`;
};

export const directorReason = (state: GameState): string => {
  if (state.life.debt > 20_000 || state.life.cash < 1_000) return "Thin finances make a money or housing circumstance more plausible than a lottery outcome.";
  if (state.context.hasStartup || state.context.hasSideProject || state.context.hasBusiness) return "An entrepreneurial thread is active, so traction, setbacks, or recruiting follow from that history.";
  if (state.profile.learningOrientation >= 62 && state.life.skills >= 40) return "Skill investment has made stronger roles eligible.";
  if (state.context.careerTrack === "corporate") return "A corporate path makes promotions, hours, and competing offers the coherent next world.";
  return "The Director is watching existing threads and will intervene only when a believable development follows from this year.";
};
