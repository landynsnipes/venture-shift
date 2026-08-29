import type { GameState, PlayerAction, StoryThread } from "./types";
import { HOME_CITY } from "./types";

const asCash = (value: number): string => {
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${Math.round(value)}`;
};

export type Trajectory = "OPEN" | "ACCELERATING" | "STABLE" | "PRESSURED" | "HIGH-RISK" | "EXPANDING";

export interface YearChange {
  label: string;
  from: string;
  to: string;
  delta: string;
}

export interface YearResolution {
  fromAge: number;
  toAge: number;
  choices: PlayerAction[];
  beats: Array<{ title: string; line: string }>;
  changes: YearChange[];
  unfolded: string;
}

export const choiceBeat: Record<PlayerAction, { title: string; line: string }> = {
  take_corporate: { title: "Corporate path", line: "You landed your first salaried position." },
  join_startup: { title: "Startup path", line: "You traded a safer job for ownership and uncertainty." },
  keep_job: { title: "Stayed put", line: "You kept the same work and let the year stay quieter." },
  invest_skills: { title: "Invested in skills", line: "Your ability grew, opening later opportunities." },
  build_side_project: { title: "Side project", line: "You built something after hours. Skills rose; rest did not." },
  save_aggressively: { title: "Saved aggressively", line: "Your cash cushion grew, but you gave up some freedom this year." },
  move_city: { title: "Moved cities", line: "New rooms and new people, with a stretch of instability." },
  prioritize_life: { title: "Life outside work", line: "Energy came back. The climb slowed." },
  start_business: { title: "Own business", line: "The work became yours, including the risk." },
  buy_home: { title: "Bought a home", line: "The ground felt more solid, and harder to leave." },
  take_promotion: { title: "Promotion", line: "More pay, more hours, less spare capacity." },
};

const choiceLine: Record<PlayerAction, string> = {
  take_corporate: "You took the corporate path. Pay and structure rose; free time shrank.",
  join_startup: "You joined a startup. The work felt more yours, and less certain.",
  keep_job: "You stayed put. The year was quieter, and the path stayed open.",
  invest_skills: "You spent money and evenings on skills that will matter later.",
  build_side_project: "You built something on the side. Skills and people grew; rest did not.",
  save_aggressively: "You lived cheaper than you had to. A first real cushion started to form.",
  move_city: "You moved. New rooms, new people, and a stretch of instability.",
  prioritize_life: "You protected life outside work. Energy came back; the climb slowed.",
  start_business: "You made the work your own. Income got less predictable overnight.",
  buy_home: "You bought a home. The ground felt more solid, and harder to leave.",
  take_promotion: "You took the promotion. More pay, more hours, less spare capacity.",
};

export const choiceBeatFor = (action: PlayerAction, priorSkills: number, priorSaves: number): { title: string; line: string } => {
  if (action === "invest_skills" && priorSkills > 0) {
    return { title: "Deepened your skills", line: "You specialized, and better roles came into range." };
  }
  if (action === "save_aggressively" && priorSaves > 0) {
    return { title: "Kept saving", line: "The habit held, but each extra dollar was harder to keep." };
  }
  return choiceBeat[action];
};

export const beatFromChoices = (choices: PlayerAction[]): string => {
  if (choices.includes("move_city")) return "Move";
  if (choices.includes("invest_skills") || choices.includes("build_side_project")) return "Skills";
  if (choices.includes("take_corporate") || choices.includes("join_startup") || choices.includes("keep_job") || choices.includes("take_promotion") || choices.includes("start_business")) return "Work";
  if (choices.includes("save_aggressively") || choices.includes("buy_home")) return "Money";
  if (choices.includes("prioritize_life")) return "Life";
  return choices.length ? "Chose" : "Lived";
};

const signedDelta = (from: number, to: number, money: boolean): string => {
  const amount = to - from;
  if (amount === 0) return "0";
  const sign = amount > 0 ? "+" : "−";
  const abs = Math.abs(amount);
  if (money) return abs >= 1_000 ? `${sign}${Math.round(abs / 1_000)}K` : `${sign}${Math.round(abs)}`;
  return `${sign}${abs}`;
};

export const yearChanges = (before: GameState, after: GameState): YearChange[] => [
  { label: "Cash", from: asCash(before.life.cash), to: asCash(after.life.cash), delta: signedDelta(before.life.cash, after.life.cash, true) },
  { label: "Income", from: asCash(before.life.annualIncome), to: asCash(after.life.annualIncome), delta: signedDelta(before.life.annualIncome, after.life.annualIncome, true) },
  { label: "Freedom", from: String(before.life.freedom), to: String(after.life.freedom), delta: signedDelta(before.life.freedom, after.life.freedom, false) },
  { label: "Stability", from: String(before.life.stability), to: String(after.life.stability), delta: signedDelta(before.life.stability, after.life.stability, false) },
];

export const trajectoryFor = (state: GameState): Trajectory => {
  const { life, context } = state;
  if (life.debt > 40_000 || (context.hasStartup && life.stability < 38) || (context.hasBusiness && life.cash < 2_000)) return "HIGH-RISK";
  if (life.cash < 1_200 || life.wellbeing < 38) return "PRESSURED";
  if (life.career >= 45 && life.annualIncome >= 42_000 && life.stability >= 50) return "ACCELERATING";
  if (life.network >= 40 && (life.skills >= 40 || context.location !== HOME_CITY)) return "EXPANDING";
  if (life.stability >= 58 && life.wellbeing >= 55 && life.freedom <= 70) return "STABLE";
  return "OPEN";
};

export const situationLines = (state: GameState): string[] => {
  const lines: string[] = [];
  const { life, context, time } = state;
  if (time.age >= 50) lines.push("The later years are about what you already built, and what still has time.");
  else if (time.age >= 40) lines.push("This chapter is long enough that a path change is a real cost.");
  else if (time.age >= 28) lines.push("The first decade is behind you. The next one will stick.");
  if (context.careerTrack === "entry_service" && time.age <= 20) lines.push("Your career is beginning to take shape.");
  else if (context.careerTrack === "corporate") lines.push("Work is getting more structured, and more consuming.");
  else if (context.careerTrack === "startup") lines.push("You're betting on a smaller company, and on yourself.");
  else if (context.careerTrack === "business") lines.push("The work is yours now, including the risk.");
  if (life.debt === 0 && life.cash < 8_000) lines.push("Money is tight, but you're debt-free.");
  else if (life.debt > 0) lines.push("Debt is part of the picture now.");
  else if (life.cash >= 20_000) lines.push("You have a cushion. That changes what you can try next.");
  if (life.freedom >= 68) lines.push("You still have plenty of freedom to change direction.");
  else if (life.wellbeing < 48) lines.push("Energy is thinner than it used to be.");
  else if (life.freedom < 50) lines.push("Your calendar is filling up. Course-corrections will cost more.");
  return lines.slice(0, 3);
};

export const attentionBlurb = (thread: StoryThread): string => {
  if (thread.id === "financial-independence") return thread.importance >= 55 ? "Cash is thin" : "A cushion is forming";
  if (thread.id === "skill-opportunity") return thread.importance >= 50 ? "Early investment matters" : "Skills are compounding";
  if (thread.id === "career-momentum") return thread.importance >= 55 ? "A path is taking shape" : "No path chosen";
  if (thread.id === "entrepreneurial-path") return "Something of your own is forming";
  if (thread.id === "geographic-mobility") return "Where you live is in play";
  if (thread.id === "burnout-risk") return thread.importance >= 50 ? "Burnout is close" : "Energy is protected";
  if (thread.id === "housing-stability") return "Home is holding you in place";
  return thread.summary.split(".")[0] ?? thread.summary;
};

export const buildYearUnfolded = (before: GameState, after: GameState, choices: PlayerAction[]): string => {
  if (choices.length === 0) {
    return `The chapter passed without a hard turn. You stayed in ${after.context.location}, and life mostly followed the last chapter's shape.`;
  }
  const parts = choices.map((choice) => choiceLine[choice]);
  const money = `By the end of the chapter you had ${asCash(after.life.cash)} cash and earned ${asCash(after.life.annualIncome)}.`;
  const place = after.context.location !== before.context.location
    ? `Home is now ${after.context.location}.`
    : `You were still in ${after.context.location}, working as ${after.context.jobLabel.toLowerCase()}.`;
  return `${parts.join(" ")} ${place} ${money}`;
};

export const worldHeldSteady = (state: GameState): string => {
  if (state.world.laborMarket === "weak" || state.world.economy === "weak") {
    return `A slowdown settled over ${state.context.location}. Hiring cooled, and people got more careful with money.`;
  }
  if (state.world.laborMarket === "strong" || state.world.startupMarket === "strong") {
    return `${state.context.location} felt busy. Opportunity was in the air, if you had the skills and the nerve.`;
  }
  return `The world around you held steady. No single shock arrived. Your next chapter is still yours to shape.`;
};

export const descriptorTagline = (descriptor: string, state: GameState): string => {
  if (descriptor.includes("Builder") || descriptor.includes("Entrepreneur")) {
    return "You traded early stability for skills, ownership, and optionality.";
  }
  if (descriptor.includes("Stabilizer")) return "You chose security, savings, and a slower climb.";
  if (descriptor.includes("Specialist")) return "You invested in skill until the world had to make room.";
  if (descriptor.includes("Operator")) return "You climbed inside a system and let structure do some of the work.";
  if (state.profile.autonomyPreference >= 60) return "You kept your options open, even when it cost comfort.";
  return "Same beginning. These choices made this life.";
};

export const publicDescriptor = (descriptor: string): string => {
  if (descriptor === "The Builder") return "Independent Builder";
  if (descriptor === "The Entrepreneur") return "Independent Builder";
  if (descriptor === "The Stabilizer") return "The Stabilizer";
  if (descriptor === "The Specialist") return "The Specialist";
  if (descriptor === "The Operator") return "The Operator";
  if (descriptor === "The Explorer") return "The Explorer";
  return descriptor.replace(/^The /, "");
};
