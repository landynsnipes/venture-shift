import { openDirectorCycle } from "./directorCycle";
import { actionSlot, captureYearStart } from "./yearStart";
import { descriptorTagline, publicDescriptor } from "./yearNarrative";
import {
  clamp,
  ENDING_AGE,
  HOME_CITY,
  stageForAge,
  AWAY_CITY,
  type CareerTrack,
  type DecisionProfile,
  type GameEvent,
  type GameState,
  type HistoryCategory,
  type HistoryEntry,
  type LifeContext,
  type LifeReview,
  type LifeState,
  type PlayerAction,
  type StoryThread,
  type ThreadType,
  type WorldDimension,
  type WorldState,
} from "./types";

const lifestyleShare = (track: CareerTrack): number => {
  if (track === "entry_service") return 0.5;
  if (track === "corporate") return 0.76;
  if (track === "business") return 0.72;
  return 0.7;
};

const livingCost = (context: LifeContext, income: number): number => {
  const floor = context.ownsHome || context.housing === "owned" ? 16_000 : context.housing === "renting" ? 22_000 : 12_000;
  const base = Math.max(floor, Math.round(income * lifestyleShare(context.careerTrack)));
  return context.savingMode ? Math.round(base * 0.82) : base;
};

export const recalculateLife = (life: LifeState, context: LifeContext): LifeState => {
  const annualLivingCost = livingCost(context, life.annualIncome);
  const netWorth = life.cash + life.housingEquity - life.debt;
  return { ...life, annualLivingCost, netWorth };
};

export const historyEntry = (
  state: GameState,
  summary: string,
  category: HistoryCategory = "life",
  entityIds?: string[],
  importance = 50,
): HistoryEntry => ({
  id: `h-${state.time.turn}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  turn: state.time.turn,
  age: state.time.age,
  category,
  summary,
  entityIds,
  importance,
  createdAt: new Date().toISOString(),
});

const withProfile = (state: GameState, delta: Partial<DecisionProfile>): DecisionProfile => {
  const next = { ...state.profile };
  (Object.entries(delta) as Array<[keyof DecisionProfile, number | undefined]>).forEach(([key, value]) => {
    next[key] = clamp(next[key] + (value ?? 0));
  });
  return next;
};

const bumpThread = (threads: StoryThread[], id: string, importanceDelta: number, turn: number, summary?: string): StoryThread[] =>
  threads.map((thread) => thread.id !== id ? thread : ({
    ...thread,
    importance: clamp(thread.importance + importanceDelta),
    status: thread.importance + importanceDelta >= 70 ? "escalating" : "open",
    lastReferencedTurn: turn,
    summary: summary ?? thread.summary,
  }));

const jobLabel = (track: CareerTrack): string => ({
  entry_service: "Entry-level service work",
  corporate: "Corporate role",
  startup: "Startup role",
  business: "Own business",
}[track]);

export const jobOfferIncome = (life: LifeState, quality: string, opportunityType: string): number => {
  const floor = opportunityType === "corporate" ? 42_000 : opportunityType === "startup" ? 30_000 : opportunityType === "promotion" ? Math.round(life.annualIncome * 1.12) : 28_000;
  const skillFactor = 1 + life.skills * 0.003 + life.career * 0.002;
  const qualityBoost = quality === "exceptional" ? 1.28 : quality === "strong" ? 1.12 : 1;
  return Math.round(Math.max(floor, life.annualIncome * skillFactor) * qualityBoost);
};

export const financialEventAmount = (life: LifeState, severity: string, kind: string): number => {
  const base = kind === "windfall" ? Math.max(2_000, Math.round(life.annualIncome * 0.12)) : Math.max(1_500, Math.round(life.annualIncome * 0.08 + life.cash * 0.1));
  return severity === "major" ? Math.round(base * 1.8) : severity === "minor" ? Math.round(base * 0.55) : base;
};

const marketRank: Record<string, number> = { weak: 0, tight: 0, low: 0, neutral: 1, balanced: 1, strong: 2, hot: 2, high: 2 };
const marketValues = {
  economy: ["weak", "neutral", "strong"],
  laborMarket: ["weak", "neutral", "strong"],
  housingMarket: ["tight", "balanced", "hot"],
  startupMarket: ["weak", "neutral", "strong"],
  interestEnvironment: ["low", "balanced", "high"],
  technologyTrend: ["weak", "neutral", "strong"],
} as const;

export const nudgeWorld = (world: WorldState, dimension: WorldDimension, direction: "up" | "down"): WorldState => {
  const values = marketValues[dimension] as readonly string[];
  const current = marketRank[world[dimension]] ?? 1;
  const next = clamp(current + (direction === "up" ? 1 : -1), 0, values.length - 1);
  return { ...world, [dimension]: values[next] };
};

export const skillInvestEffect = (priorCount: number): { cash: number; skills: number; career: number } => ({
  cash: 1_500,
  skills: priorCount === 0 ? 10 : 6,
  career: priorCount === 0 ? 3 : 6,
});

export const saveBonusRate = (saveYearCount: number, cash: number, income: number): number => {
  let rate = saveYearCount <= 1 ? 0.08 : saveYearCount === 2 ? 0.05 : 0.03;
  if (income > 0 && cash > income * 0.35) rate *= 0.55;
  return rate;
};

export const availableActions = (state: GameState): PlayerAction[] => {
  const origin = state.yearBaseline ?? state;
  const actions: PlayerAction[] = [];
  if (origin.context.careerTrack !== "corporate") actions.push("take_corporate");
  if (origin.context.careerTrack !== "startup") actions.push("join_startup");
  actions.push("keep_job", "invest_skills", "build_side_project", "save_aggressively", "move_city", "prioritize_life");
  if (state.life.skills >= 45 && state.life.network >= 40 && state.life.cash >= 4_000) actions.push("start_business");
  if (state.life.annualIncome >= 48_000 && state.life.cash >= 15_000 && state.life.stability >= 50 && !state.context.ownsHome) actions.push("buy_home");
  const promotionReady = origin.context.promotionEligible || origin.life.career >= 55
    || (origin.context.careerTrack === "corporate" && origin.life.career >= 22 && origin.life.skills >= 28);
  if (promotionReady) actions.push("take_promotion");
  for (const action of state.yearActions) {
    if (!actions.includes(action)) actions.push(action);
  }
  return actions;
};

export const applyPlayerAction = (state: GameState, action: PlayerAction): GameState => {
  if (state.status !== "active") return state;
  if (!availableActions(state).includes(action)) return state;
  let next = structuredClone(state) as GameState;
  const add = (summary: string, category: HistoryCategory = "player", importance = 60) => {
    next.history = [historyEntry(next, summary, category), ...next.history].slice(0, 80);
    next.history[0].importance = importance;
  };

  switch (action) {
    case "take_corporate":
      next.context.careerTrack = "corporate";
      next.context.jobLabel = jobLabel("corporate");
      next.context.hasStartup = false;
      next.context.lastCareerAction = action;
      next.life.annualIncome = Math.max(42_000, next.life.annualIncome + 12_000);
      next.life.stability = clamp(next.life.stability + 10);
      next.life.freedom = clamp(next.life.freedom - 8);
      next.life.career = clamp(next.life.career + 8);
      next.profile = withProfile(next, { careerAmbition: 6, stabilityPreference: 7, autonomyPreference: -5, riskTolerance: -3 });
      next.threads = bumpThread(next.threads, "career-momentum", 10, next.time.turn, "A corporate path is increasing income and stability.");
      add("Chose the corporate path: higher income and stability, less freedom.");
      break;
    case "join_startup":
      next.context.careerTrack = "startup";
      next.context.jobLabel = jobLabel("startup");
      next.context.hasStartup = true;
      next.context.lastCareerAction = action;
      next.life.annualIncome = Math.max(28_000, Math.round(next.life.annualIncome * 0.85));
      next.life.stability = clamp(next.life.stability - 10);
      next.life.freedom = clamp(next.life.freedom + 8);
      next.life.career = clamp(next.life.career + 6);
      next.profile = withProfile(next, { riskTolerance: 7, autonomyPreference: 8, entrepreneurialDrive: 6, stabilityPreference: -6 });
      next.threads = bumpThread(next.threads, "career-momentum", 8, next.time.turn);
      if (!next.threads.some((thread) => thread.id === "entrepreneurial-path")) {
        next.threads.push({ id: "entrepreneurial-path", title: "Entrepreneurial Path", type: "entrepreneurial", status: "open", importance: 55, createdTurn: next.time.turn, lastReferencedTurn: next.time.turn, relatedEntityIds: [], summary: "Startup work opened a higher-variance path." });
      } else {
        next.threads = bumpThread(next.threads, "entrepreneurial-path", 12, next.time.turn, "Startup work is raising upside and variance.");
      }
      add("Joined a startup: less stability, more autonomy and upside.");
      break;
    case "keep_job":
      next.context.lastCareerAction = action;
      next.life.stability = clamp(next.life.stability + 4);
      next.life.freedom = clamp(next.life.freedom + 2);
      next.life.career = clamp(next.life.career + 1);
      next.profile = withProfile(next, { stabilityPreference: 4, careerAmbition: -2, riskTolerance: -2 });
      add("Stayed in the current job: preserved stability and flexibility.");
      break;
    case "invest_skills": {
      const prior = next.context.skillInvestCount ?? 0;
      const effect = skillInvestEffect(prior);
      if (next.life.cash < effect.cash) return state;
      next.life.cash -= effect.cash;
      next.life.skills = clamp(next.life.skills + effect.skills);
      next.life.career = clamp(next.life.career + effect.career);
      next.life.freedom = clamp(next.life.freedom - 3);
      next.context.skillInvestCount = prior + 1;
      next.context.education = next.context.education === "high_school" ? "skills_program" : next.context.education;
      next.profile = withProfile(next, { learningOrientation: prior === 0 ? 8 : 5, financialDiscipline: -2, careerAmbition: 3 });
      next.threads = bumpThread(next.threads, "skill-opportunity", 12, next.time.turn, prior === 0 ? "Skill investment is compounding." : "Specialization is opening better roles.");
      add(prior === 0 ? "Invested in skills: spent money and time to raise future opportunity." : "Deepened skills: specialized toward better roles.", "player", 70);
      break;
    }
    case "build_side_project":
      next.context.hasSideProject = true;
      next.life.skills = clamp(next.life.skills + 6);
      next.life.network = clamp(next.life.network + 6);
      next.life.freedom = clamp(next.life.freedom - 8);
      next.life.wellbeing = clamp(next.life.wellbeing - 4);
      next.life.career = clamp(next.life.career + 4);
      next.profile = withProfile(next, { entrepreneurialDrive: 7, learningOrientation: 5, autonomyPreference: 3 });
      if (!next.threads.some((thread) => thread.id === "entrepreneurial-path")) {
        next.threads.push({ id: "entrepreneurial-path", title: "Entrepreneurial Path", type: "entrepreneurial", status: "open", importance: 50, createdTurn: next.time.turn, lastReferencedTurn: next.time.turn, relatedEntityIds: [], summary: "A side project is opening entrepreneurial optionality." });
      } else {
        next.threads = bumpThread(next.threads, "entrepreneurial-path", 10, next.time.turn);
      }
      add("Built a side project: less free time, more skill, network, and optionality.");
      break;
    case "save_aggressively": {
      const prior = next.context.saveYearCount ?? 0;
      next.context.savingMode = true;
      next.context.saveYearCount = prior + 1;
      next.life.freedom = clamp(next.life.freedom - (prior === 0 ? 6 : 3));
      next.life.stability = clamp(next.life.stability + (prior === 0 ? 6 : 3));
      next.profile = withProfile(next, { financialDiscipline: prior === 0 ? 8 : 4, autonomyPreference: -2 });
      next.threads = bumpThread(next.threads, "financial-independence", prior === 0 ? 8 : 4, next.time.turn, prior === 0 ? "Aggressive saving is building a cushion." : "Saving still helps, but the easy gains are smaller.");
      add(prior === 0 ? "Chose to save aggressively: more resilience, less short-term lifestyle freedom." : "Kept saving aggressively: smaller gains, the habit is already in place.");
      break;
    }
    case "move_city":
      if (next.life.cash < 2_000) return state;
      next.life.cash -= 2_000;
      next.context.location = next.context.location === AWAY_CITY || next.context.location === "Ridgeport" ? HOME_CITY : AWAY_CITY;
      next.life.network = clamp(next.life.network + 8);
      next.life.stability = clamp(next.life.stability - 8);
      next.life.freedom = clamp(next.life.freedom + 4);
      next.life.career = clamp(next.life.career + 3);
      if (next.context.housing === "family_supported") next.context.housing = "renting";
      next.profile = withProfile(next, { mobility: 10, riskTolerance: 4, stabilityPreference: -5 });
      if (!next.threads.some((thread) => thread.id === "geographic-mobility")) {
        next.threads.push({ id: "geographic-mobility", title: "Geographic Mobility", type: "mobility", status: "open", importance: 60, createdTurn: next.time.turn, lastReferencedTurn: next.time.turn, relatedEntityIds: [], summary: "A move expanded the opportunity pool and disrupted stability." });
      } else {
        next.threads = bumpThread(next.threads, "geographic-mobility", 10, next.time.turn);
      }
      add(`Moved to ${next.context.location}: higher opportunity, temporarily lower stability.`, "player", 72);
      break;
    case "prioritize_life":
      next.life.wellbeing = clamp(next.life.wellbeing + 8);
      next.life.freedom = clamp(next.life.freedom + 6);
      next.life.career = clamp(next.life.career - 4);
      next.context.savingMode = false;
      next.profile = withProfile(next, { autonomyPreference: 4, careerAmbition: -4, financialDiscipline: -2 });
      if (!next.threads.some((thread) => thread.id === "burnout-risk")) {
        next.threads.push({ id: "burnout-risk", title: "Burnout Risk", type: "burnout", status: "open", importance: 35, createdTurn: next.time.turn, lastReferencedTurn: next.time.turn, relatedEntityIds: [], summary: "Protecting life outside work is lowering burnout pressure." });
      } else {
        next.threads = bumpThread(next.threads, "burnout-risk", -10, next.time.turn, "Life outside work is protecting wellbeing.");
      }
      add("Prioritized life outside work: better wellbeing, slower career acceleration.");
      break;
    case "start_business":
      if (next.life.cash < 4_000) return state;
      next.life.cash -= 4_000;
      next.context.hasBusiness = true;
      next.context.careerTrack = "business";
      next.context.jobLabel = jobLabel("business");
      next.life.annualIncome = Math.max(18_000, Math.round(next.life.annualIncome * 0.7));
      next.life.stability = clamp(next.life.stability - 12);
      next.life.freedom = clamp(next.life.freedom + 10);
      next.life.career = clamp(next.life.career + 8);
      next.profile = withProfile(next, { entrepreneurialDrive: 10, riskTolerance: 8, autonomyPreference: 8, stabilityPreference: -8 });
      next.threads = bumpThread(next.threads, "entrepreneurial-path", 14, next.time.turn, "A business is now the center of the path.");
      add("Started a business: cash down, income less predictable, more autonomy.", "player", 80);
      break;
    case "buy_home":
      if (next.life.cash < 15_000) return state;
      next.life.cash -= 15_000;
      next.life.housingEquity = 18_000;
      next.life.debt += 80_000;
      next.context.ownsHome = true;
      next.context.housing = "owned";
      next.life.stability = clamp(next.life.stability + 10);
      next.life.freedom = clamp(next.life.freedom - 10);
      next.profile = withProfile(next, { stabilityPreference: 8, mobility: -8, financialDiscipline: 3 });
      if (!next.threads.some((thread) => thread.id === "housing-stability")) {
        next.threads.push({ id: "housing-stability", title: "Housing Stability", type: "housing", status: "open", importance: 62, createdTurn: next.time.turn, lastReferencedTurn: next.time.turn, relatedEntityIds: [], summary: "A home increased stability and reduced mobility." });
      }
      add("Bought a home: cash down, debt up, more stability, less mobility.", "player", 78);
      break;
    case "take_promotion":
      next.life.annualIncome = Math.round(next.life.annualIncome * 1.18);
      next.life.career = clamp(next.life.career + 8);
      next.life.stability = clamp(next.life.stability + 4);
      next.life.freedom = clamp(next.life.freedom - 6);
      next.life.wellbeing = clamp(next.life.wellbeing - 3);
      next.context.promotionEligible = false;
      next.context.jobLabel = next.context.careerTrack === "corporate" ? "Senior corporate role" : next.context.jobLabel;
      next.profile = withProfile(next, { careerAmbition: 6, stabilityPreference: 3, autonomyPreference: -3 });
      next.threads = bumpThread(next.threads, "career-momentum", 10, next.time.turn);
      add("Took a promotion: more income and hours, less spare capacity.");
      break;
  }

  next.yearActions = [...next.yearActions, action];
  next.life = recalculateLife(next.life, next.context);
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const selectYearAction = (state: GameState, action: PlayerAction): GameState => {
  if (state.status !== "active" || state.pendingEvents.some((event) => event.status === "pending")) return state;
  const baseline = state.yearBaseline ?? captureYearStart({ ...state, yearActions: [] });
  const slot = actionSlot[action];
  const current = [...state.yearActions];
  let planned: PlayerAction[];
  if (current.includes(action)) {
    planned = current.filter((item) => item !== action);
  } else {
    const index = current.findIndex((item) => actionSlot[item] === slot);
    if (index >= 0) {
      planned = [...current];
      planned[index] = action;
    } else {
      planned = [...current, action];
    }
  }
  if (planned.length > 3) planned = planned.slice(0, 3);

  let next = captureYearStart(baseline);
  next.yearBaseline = captureYearStart(baseline);
  for (const item of planned) {
    const before = next.yearActions.length;
    const applied = applyPlayerAction(next, item);
    if (applied.yearActions.length === before) return state;
    next = applied;
  }
  next.yearBaseline = captureYearStart(baseline);
  return next;
};

export const advanceYear = (state: GameState): GameState => {
  if (state.status !== "active" || state.pendingEvents.some((event) => event.status === "pending")) return state;
  const stage = stageForAge(state.time.age);
  if (!stage || state.time.age >= ENDING_AGE) return state;
  const years = stage.to - stage.from;
  const next = structuredClone(state) as GameState;
  const investedSkills = next.history.some((entry) => entry.turn === next.time.turn && /skills|side project/i.test(entry.summary));

  for (let year = 0; year < years; year += 1) {
    next.life = recalculateLife(next.life, next.context);
    const earned = next.life.annualIncome;
    next.life.cash += earned - next.life.annualLivingCost;
    if (next.context.savingMode) next.life.cash += Math.round(earned * saveBonusRate(next.context.saveYearCount ?? 0, next.life.cash, earned));
    if (next.life.debt > 0) next.life.debt = Math.round(next.life.debt * 1.05);
    if (next.life.cash < 0) {
      next.life.debt += Math.abs(next.life.cash);
      next.life.cash = 0;
    }
    if (next.context.ownsHome) next.life.housingEquity = Math.round(next.life.housingEquity * 1.03);
    if (next.context.careerTrack === "corporate") next.life.annualIncome = Math.round(next.life.annualIncome * 1.025);
    else if (next.context.careerTrack === "startup") next.life.annualIncome = Math.round(next.life.annualIncome * 1.02);
    else if (next.context.careerTrack === "business") next.life.annualIncome = Math.round(next.life.annualIncome * 1.015);
    else next.life.annualIncome = Math.round(next.life.annualIncome * 1.01);
  }

  if (!investedSkills) next.life.skills = clamp(next.life.skills - Math.min(12, years));
  if (next.context.careerTrack === "corporate" || next.context.lastCareerAction === "take_corporate") {
    next.life.wellbeing = clamp(next.life.wellbeing - Math.min(8, Math.round(years / 2)));
  }
  if (next.life.career >= 55) next.context.promotionEligible = true;
  next.life = recalculateLife(next.life, next.context);
  next.time.turn += 1;
  next.time.age = stage.to;
  next.director.budget = Math.min(next.director.maxBudget, next.director.budget + 15);
  next.history = [historyEntry(next, `Ages ${stage.from}–${stage.to} resolved. Cash ${formatMoney(next.life.cash)}, net worth ${formatMoney(next.life.netWorth)}.`, "life", undefined, 40), ...next.history].slice(0, 80);
  next.yearActions = [];
  next.director.currentCycle = openDirectorCycle(next);
  next.yearBaseline = captureYearStart(next);
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const resolveEvent = (state: GameState, eventId: string, choiceId: string): GameState => {
  const event = state.pendingEvents.find((candidate) => candidate.id === eventId && candidate.status === "pending");
  if (!event) return state;
  const next = structuredClone(state) as GameState;
  const pending = next.pendingEvents.find((candidate) => candidate.id === eventId);
  if (pending) pending.status = "resolved";
  const accept = choiceId === "accept" || choiceId === "take" || choiceId === "pursue";
  const quality = String(event.metadata.quality ?? "modest");

  if (event.kind === "job_opportunity") {
    const type = String(event.metadata.opportunityType ?? "corporate");
    const offer = Number(event.metadata.amount ?? jobOfferIncome(next.life, quality, type));
    if (accept) {
      next.life.annualIncome = offer;
      if (type === "corporate") next.context.careerTrack = "corporate";
      if (type === "startup") { next.context.careerTrack = "startup"; next.context.hasStartup = true; }
      if (type === "promotion") next.context.promotionEligible = false;
      next.context.jobLabel = type === "relocation" ? `Role in ${next.context.location}` : jobLabel(next.context.careerTrack);
      next.life.career = clamp(next.life.career + (quality === "exceptional" ? 10 : 6));
      next.life.stability = clamp(next.life.stability + (type === "startup" ? -4 : 6));
    } else {
      next.life.freedom = clamp(next.life.freedom + 3);
    }
  }

  if (event.kind === "career_setback") {
    const setback = String(event.metadata.setbackType ?? "stalled");
    if (setback === "layoff") {
      next.life.annualIncome = Math.max(18_000, Math.round(next.life.annualIncome * 0.55));
      next.life.stability = clamp(next.life.stability - 12);
      next.life.wellbeing = clamp(next.life.wellbeing - 8);
      next.context.jobLabel = "Between roles / service work";
      next.context.careerTrack = "entry_service";
    } else if (setback === "hours_spike") {
      next.life.annualIncome = Math.round(next.life.annualIncome * 1.06);
      next.life.wellbeing = clamp(next.life.wellbeing - (accept ? 4 : 10));
      next.life.freedom = clamp(next.life.freedom - 6);
    } else {
      next.life.career = clamp(next.life.career - 6);
      next.life.stability = clamp(next.life.stability - 4);
    }
  }

  if (event.kind === "business_opportunity" && accept) {
    const kind = String(event.metadata.opportunityKind ?? "traction");
    next.life.network = clamp(next.life.network + 8);
    next.life.skills = clamp(next.life.skills + 4);
    if (kind === "customer" || kind === "traction") next.life.annualIncome = Math.round(next.life.annualIncome * 1.15 + 3_000);
    if (kind === "mentor") next.life.career = clamp(next.life.career + 5);
    next.context.hasSideProject = true;
  }

  if (event.kind === "financial_event") {
    const kind = String(event.metadata.eventKind ?? "expense");
    const amount = Number(event.metadata.amount ?? financialEventAmount(next.life, event.severity, kind));
    if (kind === "windfall") next.life.cash += amount;
    else if (kind === "rate_shift" && next.context.ownsHome) next.life.housingEquity += kind && accept ? 4_000 : -2_000;
    else {
      next.life.cash -= amount;
      if (next.life.cash < 0) { next.life.debt += Math.abs(next.life.cash); next.life.cash = 0; }
    }
  }

  if (event.kind === "network_opportunity" && accept) {
    next.life.network = clamp(next.life.network + 10);
    next.life.career = clamp(next.life.career + 3);
  }

  if (event.kind === "housing_event") {
    const kind = String(event.metadata.eventKind ?? "repair");
    if (kind === "repair") {
      const amount = Number(event.metadata.amount ?? 4_000);
      next.life.cash -= amount;
      if (next.life.cash < 0) { next.life.debt += Math.abs(next.life.cash); next.life.cash = 0; }
    }
    if (kind === "appreciation" && next.context.ownsHome) next.life.housingEquity += 8_000;
    if (kind === "relocation_pressure" && accept) {
      next.life.freedom = clamp(next.life.freedom + 4);
      next.life.stability = clamp(next.life.stability - 6);
    }
  }

  next.life = recalculateLife(next.life, next.context);
  next.history = [historyEntry(next, `${event.title}: ${choiceId.replaceAll("_", " ")}.`, "player", event.entityIds, 65), ...next.history].slice(0, 80);
  next.metadata.updatedAt = new Date().toISOString();
  if (next.yearActions.length === 0) next.yearBaseline = captureYearStart(next);
  return next;
};

const descriptorFor = (profile: DecisionProfile, life: LifeState): string => {
  if (profile.entrepreneurialDrive >= 65 && life.career >= 50) return "The Builder";
  if (profile.stabilityPreference >= 65 && profile.financialDiscipline >= 60) return "The Stabilizer";
  if (profile.mobility >= 65 && profile.autonomyPreference >= 60) return "The Explorer";
  if (profile.learningOrientation >= 65) return "The Specialist";
  if (profile.careerAmbition >= 65 && profile.stabilityPreference >= 55) return "The Operator";
  if (profile.entrepreneurialDrive >= 58) return "The Entrepreneur";
  return "The Explorer";
};

export const buildLifeReview = (state: GameState, outcome: LifeReview["outcome"]): LifeReview => {
  const playerHistory = state.history.filter((entry) => entry.category === "player");
  const definingDecisions = playerHistory
    .sort((a, b) => b.importance - a.importance || b.turn - a.turn)
    .slice(0, 8)
    .map((entry) => ({
      historyId: entry.id, turn: entry.turn, age: entry.age, summary: entry.summary, category: entry.category, importance: entry.importance,
    }));
  const majorLifeEvents = state.history.filter((entry) => entry.category === "director").slice(0, 8);
  const causes = [];
  if (state.profile.autonomyPreference >= 62) causes.push({ trigger: "High autonomy preference", consequence: "The Director leaned toward startup, relocation, and business circumstances.", evidence: `Autonomy ${state.profile.autonomyPreference}/100` });
  if (state.profile.financialDiscipline >= 62) causes.push({ trigger: "Financial discipline", consequence: "The world presented savings, housing, and income-stability forks more often.", evidence: `Discipline ${state.profile.financialDiscipline}/100` });
  if (state.profile.entrepreneurialDrive >= 62) causes.push({ trigger: "Entrepreneurial drive", consequence: "Side projects and businesses attracted traction, mentors, and volatility.", evidence: `Drive ${state.profile.entrepreneurialDrive}/100` });
  if (state.profile.learningOrientation >= 62) causes.push({ trigger: "Learning orientation", consequence: "Skill investment expanded later job and business eligibility.", evidence: `Learning ${state.profile.learningOrientation}/100` });
  if (causes.length === 0) causes.push({ trigger: "Balanced early choices", consequence: "The Director continued existing money, career, and skill threads without a single dominant path.", evidence: "No decision-profile dimension exceeded the adaptation threshold." });
  const summary = `You leaned ${state.profile.autonomyPreference >= 60 ? "toward autonomy" : "toward stability"} and ${state.profile.learningOrientation >= 60 ? "kept investing in skill" : "played the hand in front of you"}. Those tradeoffs showed up in money, time, and risk. The world answered that pattern instead of following a script.`;
  return {
    gameId: state.metadata.gameId,
    finalState: {
      age: state.time.age,
      cash: state.life.cash,
      debt: state.life.debt,
      netWorth: state.life.netWorth,
      annualIncome: state.life.annualIncome,
      career: state.life.career,
      skills: state.life.skills,
      freedom: state.life.freedom,
      stability: state.life.stability,
      wellbeing: state.life.wellbeing,
    },
    decisionProfile: state.profile,
    definingDecisions,
    majorLifeEvents,
    worldAdaptation: { summary, causes },
    descriptor: publicDescriptor(descriptorFor(state.profile, state.life)),
    tagline: descriptorTagline(descriptorFor(state.profile, state.life), state),
    outcome,
  };
};

export const completeLife = (state: GameState): GameState => {
  if (state.status !== "active") return state;
  const next = structuredClone(state) as GameState;
  next.status = next.time.age >= ENDING_AGE ? "completed" : "ended";
  next.review = buildLifeReview(next, next.status === "completed" ? "completed" : "user_ended");
  next.history = [historyEntry(next, "The participant requested a Life Review.", "player", undefined, 90), ...next.history].slice(0, 80);
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const formatMoney = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${Math.round(value).toLocaleString()}`;
};

export const threadTypeForEvent = (kind: GameEvent["kind"]): ThreadType => {
  if (kind === "job_opportunity" || kind === "career_setback") return "career";
  if (kind === "business_opportunity") return "entrepreneurial";
  if (kind === "financial_event") return "financial";
  if (kind === "network_opportunity") return "network";
  if (kind === "housing_event") return "housing";
  return "career";
};
