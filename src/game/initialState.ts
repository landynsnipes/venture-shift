import type { DecisionProfile, GameState, HistoryEntry, LifeState } from "./types";
import { HOME_CITY } from "./types";
import { captureYearStart } from "./yearStart";

const now = () => new Date().toISOString();

const history = (id: string, summary: string, category: HistoryEntry["category"] = "life"): HistoryEntry => ({
  id,
  turn: 1,
  age: 18,
  category,
  summary,
  importance: 50,
  createdAt: now(),
});

const profile = (): DecisionProfile => ({
  riskTolerance: 50,
  careerAmbition: 50,
  financialDiscipline: 50,
  autonomyPreference: 50,
  stabilityPreference: 50,
  learningOrientation: 50,
  entrepreneurialDrive: 50,
  mobility: 55,
});

const life = (): LifeState => ({
  cash: 3_000,
  debt: 0,
  annualIncome: 24_000,
  housingEquity: 0,
  netWorth: 3_000,
  career: 15,
  skills: 20,
  network: 20,
  freedom: 75,
  stability: 45,
  wellbeing: 65,
  annualLivingCost: 12_000,
});

export const createInitialState = (): GameState => {
  const state: GameState = {
  version: "4.0.0",
  time: { age: 18, turn: 1 },
  life: life(),
  context: {
    location: HOME_CITY,
    jobLabel: "Entry-level service work",
    careerTrack: "entry_service",
    housing: "family_supported",
    education: "high_school",
    hasStartup: false,
    hasSideProject: false,
    hasBusiness: false,
    ownsHome: false,
    promotionEligible: false,
    savingMode: false,
    skillInvestCount: 0,
    saveYearCount: 0,
  },
  world: {
    economy: "neutral",
    laborMarket: "neutral",
    housingMarket: "balanced",
    startupMarket: "neutral",
    interestEnvironment: "balanced",
    technologyTrend: "strong",
  },
  history: [
    history("start", `A fictional life begins in ${HOME_CITY} at age 18, with a high-school diploma and service work.`),
    history("housing", "Housing is family-supported. Cash is limited but there is no debt."),
    history("horizon", "The simulation runs in four chapters through age 60: 18–28, 28–40, 40–50, and 50–60.", "life"),
  ],
  profile: profile(),
  threads: [
    { id: "financial-independence", title: "Financial Independence", type: "financial", status: "open", importance: 58, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: [], summary: "Cash is thin. Every chapter either builds a cushion or adds pressure." },
    { id: "career-momentum", title: "Career Momentum", type: "career", status: "open", importance: 48, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: [], summary: "Service work pays the bills. A path has not been chosen yet." },
    { id: "skill-opportunity", title: "Education & Skill Growth", type: "skills", status: "open", importance: 52, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: [], summary: "Skills are early. Investing now changes later eligibility." },
  ],
  pendingEvents: [],
  yearActions: [],
  yearMarks: [],
  director: {
    budget: 100,
    maxBudget: 100,
    cycleHistory: [],
    recentActions: [],
    interpretation: "The Director is watching how this person spends their first adult years.",
  },
  metadata: { gameId: crypto.randomUUID(), createdAt: now(), updatedAt: now() },
  status: "active",
  };
  state.yearBaseline = captureYearStart(state);
  return state;
};
