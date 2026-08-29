export type HistoryCategory =
  | "player"
  | "life"
  | "career"
  | "money"
  | "housing"
  | "network"
  | "world"
  | "director";

export type EventKind =
  | "job_opportunity"
  | "career_setback"
  | "business_opportunity"
  | "financial_event"
  | "network_opportunity"
  | "housing_event"
  | "world_event";

export type CareerTrack = "entry_service" | "corporate" | "startup" | "business";
export type HousingKind = "family_supported" | "renting" | "owned";
export type EducationKind = "high_school" | "skills_program" | "degree_track";
export type MarketTone = "weak" | "neutral" | "strong";
export type HousingTone = "tight" | "balanced" | "hot";
export type InterestTone = "low" | "balanced" | "high";
export type OpportunityQuality = "modest" | "strong" | "exceptional";
export type EventSeverity = "minor" | "moderate" | "major";

export type PlayerAction =
  | "take_corporate"
  | "join_startup"
  | "keep_job"
  | "invest_skills"
  | "build_side_project"
  | "save_aggressively"
  | "move_city"
  | "prioritize_life"
  | "start_business"
  | "buy_home"
  | "take_promotion";

export interface HistoryEntry {
  id: string;
  turn: number;
  age: number;
  category: HistoryCategory;
  summary: string;
  entityIds?: string[];
  importance: number;
  createdAt: string;
}

export interface LifeState {
  cash: number;
  debt: number;
  annualIncome: number;
  housingEquity: number;
  netWorth: number;
  career: number;
  skills: number;
  network: number;
  freedom: number;
  stability: number;
  wellbeing: number;
  annualLivingCost: number;
}

export interface LifeContext {
  location: string;
  jobLabel: string;
  careerTrack: CareerTrack;
  housing: HousingKind;
  education: EducationKind;
  employer?: string;
  hasStartup: boolean;
  hasSideProject: boolean;
  hasBusiness: boolean;
  ownsHome: boolean;
  promotionEligible: boolean;
  savingMode: boolean;
  skillInvestCount: number;
  saveYearCount: number;
  lastCareerAction?: PlayerAction;
}

export interface WorldState {
  economy: MarketTone;
  laborMarket: MarketTone;
  housingMarket: HousingTone;
  startupMarket: MarketTone;
  interestEnvironment: InterestTone;
  technologyTrend: MarketTone;
}

export type WorldDimension = keyof WorldState;

export interface DecisionProfile {
  riskTolerance: number;
  careerAmbition: number;
  financialDiscipline: number;
  autonomyPreference: number;
  stabilityPreference: number;
  learningOrientation: number;
  entrepreneurialDrive: number;
  mobility: number;
}

export type ThreadType = "financial" | "career" | "entrepreneurial" | "housing" | "network" | "burnout" | "mobility" | "skills";

export interface StoryThread {
  id: string;
  title: string;
  type: ThreadType;
  status: "open" | "escalating" | "resolved" | "dormant";
  importance: number;
  createdTurn: number;
  lastReferencedTurn: number;
  relatedEntityIds: string[];
  summary: string;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
}

export interface GameEvent {
  id: string;
  kind: EventKind;
  title: string;
  description: string;
  source: "engine" | "director";
  severity: EventSeverity;
  choices?: EventChoice[];
  entityIds: string[];
  createdTurn: number;
  status: "pending" | "resolved";
  metadata: Record<string, string | number | boolean>;
}

export interface CriticalDecision {
  historyId: string;
  turn: number;
  age: number;
  summary: string;
  category: HistoryCategory;
  importance: number;
}

export interface ScenarioCause {
  trigger: string;
  consequence: string;
  evidence: string;
}

export interface ScenarioEvolutionSummary {
  summary: string;
  causes: ScenarioCause[];
}

export interface LifeReview {
  gameId: string;
  finalState: {
    age: number;
    cash: number;
    debt: number;
      netWorth: number;
      annualIncome: number;
    career: number;
    skills: number;
    freedom: number;
    stability: number;
    wellbeing: number;
  };
  decisionProfile: DecisionProfile;
  definingDecisions: CriticalDecision[];
  majorLifeEvents: HistoryEntry[];
  worldAdaptation: ScenarioEvolutionSummary;
  descriptor?: string;
  tagline?: string;
  outcome: "completed" | "user_ended";
}

export interface DirectorAction {
  id: string;
  toolName: string;
  input: Record<string, unknown>;
  result: "success" | "rejected";
  summary: string;
  turn: number;
  createdAt: string;
}

export type DirectorCycleStatus =
  | "idle"
  | "pending"
  | "evaluating"
  | "intervened"
  | "observed"
  | "complete";

export interface DirectorCycle {
  id: string;
  turn: number;
  reason: "year_advanced";
  status: DirectorCycleStatus;
  openedAt: string;
  completedAt?: string;
  interventionTool?: string;
  interventionEventId?: string;
  summary?: string;
}

export type DirectorCycleErrorCode =
  | "DIRECTOR_CYCLE_REQUIRED"
  | "DIRECTOR_CYCLE_NOT_FOUND"
  | "DIRECTOR_CYCLE_WRONG_TURN"
  | "DIRECTOR_CYCLE_ALREADY_RESOLVED"
  | "DIRECTOR_BUDGET_INSUFFICIENT";

export interface DirectorCycleError {
  ok: false;
  code: DirectorCycleErrorCode;
  message: string;
}

export interface DirectorState {
  budget: number;
  maxBudget: number;
  currentCycle?: DirectorCycle;
  cycleHistory: DirectorCycle[];
  recentActions: DirectorAction[];
  interpretation?: string;
}

export interface YearMark {
  age: number;
  beat: string;
}

export interface GameState {
  version: string;
  time: { age: number; turn: number };
  life: LifeState;
  context: LifeContext;
  world: WorldState;
  history: HistoryEntry[];
  profile: DecisionProfile;
  threads: StoryThread[];
  pendingEvents: GameEvent[];
  director: DirectorState;
  metadata: { gameId: string; createdAt: string; updatedAt: string };
  status: "active" | "completed" | "ended";
  yearActions: PlayerAction[];
  yearBaseline?: GameState;
  yearMarks: YearMark[];
  review?: LifeReview;
}

export type DecisionSlot = "career" | "growth" | "lifestyle";

export const STARTING_AGE = 18;
export const ENDING_AGE = 60;
export const HOME_CITY = "Vesper Reach";
export const AWAY_CITY = "Kestrel";

export interface LifeStage {
  from: number;
  to: number;
  label: string;
}

export const LIFE_STAGES: LifeStage[] = [
  { from: 18, to: 28, label: "18–28" },
  { from: 28, to: 40, label: "28–40" },
  { from: 40, to: 50, label: "40–50" },
  { from: 50, to: 60, label: "50–60" },
];

export const LIFE_STAGE_MARKS = [18, 28, 40, 50, 60] as const;

export const stageForAge = (age: number): LifeStage | undefined =>
  LIFE_STAGES.find((stage) => stage.from === age);

export const displayCity = (location: string): string => {
  if (location === "Harbor City") return HOME_CITY;
  if (location === "Ridgeport") return AWAY_CITY;
  return location;
};

export const clamp = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, Math.round(value)));
