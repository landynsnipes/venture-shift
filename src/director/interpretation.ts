import { formatRunway } from "../game/engine";
import type { GameState } from "../game/types";

export const interpretCompany = (state: GameState): string => {
  const priorities: string[] = [];
  if (state.behavior.productFocus >= 65) priorities.push("engineering and product quality");
  if (state.behavior.growthAggression >= 65) priorities.push("growth and market capture");
  if (state.behavior.controlPreference >= 65) priorities.push("founder control");
  if (state.behavior.financialDiscipline >= 65) priorities.push("financial discipline");
  if (priorities.length === 0) priorities.push("a balanced operating model");
  const runway = formatRunway(state.company);
  const threat = state.competitors.reduce((max, competitor) => Math.max(max, competitor.threatLevel), 0);
  return `${state.company.name} is prioritizing ${priorities.slice(0, 2).join(" and ")}. Runway is ${runway}; product quality is ${state.company.productQuality}/100 and the strongest competitive threat is ${threat}/100.`;
};

export const directorReason = (state: GameState): string => {
  if (state.company.cash < 500_000) return "Runway pressure makes outside interest and talent competition more likely.";
  if (state.company.productQuality > 70) return "Product strength creates credible openings with larger customers and strategic buyers.";
  if (state.behavior.employeeLoyalty > 65) return "The CEO's retention pattern makes employee continuity a meaningful world thread.";
  return "The Director is watching existing threads and will intervene when a believable opportunity or consequence emerges.";
};
