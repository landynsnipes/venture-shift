import { choiceBeat } from "../game/yearNarrative";
import type { PlayerAction } from "../game/types";

export const directorPromptFor = (
  fromAge: number,
  toAge: number,
  choices: PlayerAction[],
  cycleId?: string,
): string => {
  const choiceLine = choices.length
    ? choices.map((choice) => choiceBeat[choice].title.toLowerCase()).join(", ")
    : "no hard turn";
  const cycleLine = cycleId
    ? `The current cycleId is ${cycleId}.`
    : "Call get_pending_director_cycle and use the cycleId it returns.";
  return [
    `A chapter just resolved in LIFE//SHIFT: ages ${fromAge} → ${toAge}. Player choices this chapter: ${choiceLine}.`,
    `You are the AI Director, not the player. ${cycleLine}`,
    "Read the life, history, decision profile, open threads, finances, career, world, available opportunities, and Director Budget.",
    "Then make at most one justified world intervention with that cycleId, or complete_director_cycle with outcome observe_only.",
    "Do not rewrite cash, income, or scores. Do not play the participant.",
  ].join(" ");
};
