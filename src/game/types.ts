export type Department =
  | "executive"
  | "engineering"
  | "product"
  | "sales"
  | "customer_success"
  | "operations";

export type HistoryCategory =
  | "player"
  | "company"
  | "employee"
  | "customer"
  | "competitor"
  | "investor"
  | "market"
  | "director";

export type EventKind =
  | "competitor_move"
  | "customer_opportunity"
  | "employee_event"
  | "investor_offer"
  | "acquisition_offer"
  | "market_shift"
  | "media";

export type OfferProfile = "conservative" | "balanced" | "aggressive";

export interface HistoryEntry {
  id: string;
  turn: number;
  year: number;
  quarter: number;
  category: HistoryCategory;
  summary: string;
  entityIds?: string[];
  importance: number;
  createdAt: string;
}

export interface CompanyState {
  name: string;
  industry: string;
  stage: "seed" | "series_a" | "series_b" | "growth";
  cash: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  reputation: number;
  morale: number;
  productQuality: number;
  technicalDebt: number;
  engineeringCapacity: number;
  salesCapacity: number;
  supportCapacity: number;
  valuation: number;
  founderOwnership: number;
  marketingBudget: number;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: Department;
  salary: number;
  performance: number;
  morale: number;
  loyalty: number;
  burnout: number;
  ambition: number;
  status: "candidate" | "employee" | "departed";
  joinedTurn?: number;
  departedTurn?: number;
  history: HistoryEntry[];
}

export interface Customer {
  id: string;
  name: string;
  industry: string;
  mrr: number;
  health: number;
  satisfaction: number;
  strategicValue: number;
  status: "prospect" | "active" | "at_risk" | "churned";
  requirements: string[];
  history: HistoryEntry[];
}

export interface Competitor {
  id: string;
  name: string;
  stage: string;
  capitalStrength: number;
  productStrength: number;
  salesStrength: number;
  reputation: number;
  threatLevel: number;
  relationship: "unknown" | "neutral" | "competitive" | "hostile";
  history: HistoryEntry[];
}

export interface Investor {
  id: string;
  name: string;
  type: "angel" | "venture" | "strategic" | "private_equity";
  reputation: number;
  interest: number;
  history: HistoryEntry[];
}

export interface MarketState {
  category: string;
  sentiment: number;
  enterpriseDemand: number;
  regulatoryPressure: number;
  talentCompetition: number;
}

export interface CEOBehavior {
  riskTolerance: number;
  growthAggression: number;
  employeeLoyalty: number;
  productFocus: number;
  financialDiscipline: number;
  customerFocus: number;
  innovation: number;
  controlPreference: number;
}

export interface StoryThread {
  id: string;
  title: string;
  type: "competitor" | "employee" | "customer" | "investor" | "market" | "regulatory" | "strategic";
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
  severity: "minor" | "moderate" | "major";
  choices?: EventChoice[];
  entityIds: string[];
  createdTurn: number;
  status: "pending" | "resolved";
  metadata: Record<string, string | number | boolean>;
}

export interface CriticalDecision {
  historyId: string;
  turn: number;
  year: number;
  quarter: number;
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

export interface AfterActionReview {
  gameId: string;
  finalState: {
    year: number;
    quarter: number;
    valuation: number;
    annualRecurringRevenue: number;
    cash: number;
    employees: number;
    customers: number;
    founderOwnership: number;
    morale: number;
    reputation: number;
  };
  performance: {
    survival: number;
    growth: number;
    financialDiscipline: number;
    employeeOutcomes: number;
    customerOutcomes: number;
    productExecution: number;
  };
  leadershipProfile: CEOBehavior;
  criticalDecisions: CriticalDecision[];
  majorScenarioEvents: HistoryEntry[];
  scenarioEvolution: ScenarioEvolutionSummary;
  outcome: "bankruptcy" | "acquisition" | "profitable" | "growth" | "user_ended";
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

export interface DirectorState {
  budget: number;
  maxBudget: 100;
  recentActions: DirectorAction[];
  interpretation: string;
  lastCycleStatus: "idle" | "observing" | "updated";
}

export interface GameState {
  version: string;
  time: { year: number; quarter: 1 | 2 | 3 | 4; turn: number };
  company: CompanyState;
  employees: Employee[];
  customers: Customer[];
  competitors: Competitor[];
  investors: Investor[];
  market: MarketState;
  history: HistoryEntry[];
  behavior: CEOBehavior;
  threads: StoryThread[];
  pendingEvents: GameEvent[];
  director: DirectorState;
  metadata: { gameId: string; createdAt: string; updatedAt: string };
  status: "active" | "bankrupt" | "acquired" | "ended";
  review?: AfterActionReview;
}

export type PlayerAction =
  | "hire_engineer"
  | "invest_product"
  | "pursue_customer"
  | "reduce_spending"
  | "raise_capital"
  | "reject_financing"
  | "increase_compensation"
  | "layoff";

export const clamp = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, Math.round(value)));

export const runwayMonths = (company: CompanyState): number => {
  const netBurn = company.monthlyExpenses - company.monthlyRevenue;
  return netBurn <= 0 ? Infinity : company.cash / netBurn;
};
