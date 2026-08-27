import type { GameState, Employee, Customer, HistoryEntry, Competitor, Investor } from "./types";

const now = new Date().toISOString();
const history = (id: string, summary: string, category: HistoryEntry["category"] = "company"): HistoryEntry => ({
  id,
  turn: 1,
  year: 1,
  quarter: 1,
  category,
  summary,
  importance: 50,
  createdAt: now,
});

const employee = (
  id: string,
  name: string,
  role: string,
  department: Employee["department"],
  salary: number,
  performance: number,
  loyalty: number,
): Employee => ({
  id, name, role, department, salary, performance, loyalty,
  morale: 74, burnout: 8, ambition: 60, status: "employee", joinedTurn: 1, history: [],
});

const customer = (id: string, name: string, industry: string, mrr: number, health: number): Customer => ({
  id, name, industry, mrr, health, satisfaction: health, strategicValue: 65,
  status: "active", requirements: ["workflow automation"], history: [],
});

const atlas: Competitor = {
  id: "atlas-ai", name: "Atlas AI", stage: "Series A", capitalStrength: 62,
  productStrength: 55, salesStrength: 68, reputation: 58, threatLevel: 45,
  relationship: "competitive", history: [],
};

const apex: Investor = {
  id: "apex-ventures", name: "Apex Ventures", type: "venture", reputation: 76, interest: 48, history: [],
};

export const createInitialState = (): GameState => ({
  version: "1.0.0",
  time: { year: 1, quarter: 1, turn: 1 },
  company: {
    name: "Meridian Systems", industry: "Enterprise AI", stage: "seed",
    cash: 1_200_000, monthlyRevenue: 42_000, monthlyExpenses: 110_000,
    reputation: 52, morale: 74, productQuality: 58, technicalDebt: 21,
    engineeringCapacity: 61, salesCapacity: 32, supportCapacity: 45,
    valuation: 6_500_000, founderOwnership: 100, marketingBudget: 12_000,
  },
  employees: [
    employee("maya-chen", "Maya Chen", "CTO", "engineering", 185_000, 87, 82),
    employee("eli-brooks", "Eli Brooks", "Senior Engineer", "engineering", 155_000, 79, 74),
    employee("priya-shah", "Priya Shah", "Engineer", "engineering", 125_000, 76, 71),
    employee("jordan-lee", "Jordan Lee", "Product Manager", "product", 135_000, 72, 68),
    employee("sofia-ramirez", "Sofia Ramirez", "Account Executive", "sales", 115_000, 70, 64),
    employee("noah-williams", "Noah Williams", "Customer Success", "customer_success", 105_000, 74, 75),
    employee("ava-patel", "Ava Patel", "Operations", "operations", 98_000, 69, 70),
    employee("alex-morgan", "Alex Morgan", "CEO / Founder", "executive", 120_000, 80, 100),
  ],
  customers: [
    customer("harbor-financial", "Harbor Financial", "Financial Services", 18_000, 78),
    customer("northstar-logistics", "Northstar Logistics", "Logistics", 14_000, 70),
    customer("cobalt-retail", "Cobalt Retail", "Retail", 10_000, 66),
  ],
  competitors: [atlas],
  investors: [apex],
  market: { category: "Enterprise AI automation", sentiment: 64, enterpriseDemand: 58, regulatoryPressure: 22, talentCompetition: 48 },
  history: [
    history("founded", "Meridian Systems founded with a working enterprise AI platform."),
    history("customers", "Three early enterprise customers signed."),
    history("atlas-known", "Atlas AI entered the enterprise automation market.", "competitor"),
  ],
  behavior: {
    riskTolerance: 50, growthAggression: 50, employeeLoyalty: 50, productFocus: 50,
    financialDiscipline: 50, customerFocus: 50, innovation: 50, controlPreference: 50,
  },
  threads: [
    { id: "runway-pressure", title: "Runway Pressure", type: "market", status: "open", importance: 72, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: [], summary: "Burn is high relative to current recurring revenue." },
    { id: "atlas-competition", title: "Atlas Competition", type: "competitor", status: "open", importance: 55, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: ["atlas-ai"], summary: "Atlas has stronger sales capacity and growing capital." },
    { id: "enterprise-expansion", title: "Enterprise Expansion", type: "customer", status: "open", importance: 48, createdTurn: 1, lastReferencedTurn: 1, relatedEntityIds: [], summary: "A larger customer segment is available if the product hardens." },
  ],
  pendingEvents: [],
  director: { budget: 100, maxBudget: 100, recentActions: [], interpretation: "Meridian is an engineering-led company with strong early loyalty, useful product foundations, and a short path to runway pressure.", lastCycleStatus: "idle" },
  metadata: { gameId: crypto.randomUUID?.() ?? `game-${Date.now()}`, createdAt: now, updatedAt: now },
  status: "active",
});
