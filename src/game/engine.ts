import { clamp, runwayMonths, type AfterActionReview, type CompanyState, type Customer, type Employee, type GameEvent, type GameState, type HistoryEntry, type OfferProfile, type PlayerAction } from "./types";

export const BASE_MONTHLY_EXPENSES = 11_500;

export const employeePayroll = (employees: Employee[]): number =>
  employees.filter((employee) => employee.status === "employee").reduce((total, employee) => total + employee.salary / 12, 0);

export const revenueFromCustomers = (customers: Customer[]): number =>
  customers.filter((customer) => customer.status === "active" || customer.status === "at_risk").reduce((total, customer) => total + customer.mrr, 0);

export const recalculateCompany = (company: CompanyState, employees: Employee[], customers: Customer[]): CompanyState => {
  const monthlyRevenue = revenueFromCustomers(customers);
  const monthlyExpenses = BASE_MONTHLY_EXPENSES + company.marketingBudget + employeePayroll(employees);
  const valuation = Math.max(0, Math.round(monthlyRevenue * 48 + company.productQuality * 25_000 + company.reputation * 30_000));
  return { ...company, monthlyRevenue, monthlyExpenses, valuation };
};

const offerMultipliers: Record<OfferProfile, number> = { conservative: 0.65, balanced: 1, aggressive: 1.4 };

export const calculateInvestorOffer = (company: CompanyState, profile: OfferProfile): number =>
  Math.round(Math.max(250_000, company.valuation * offerMultipliers[profile] * (company.stage === "seed" ? 0.8 : 1)));

export const calculateAcquisitionOffer = (company: CompanyState, profile: OfferProfile): number =>
  Math.round(Math.max(1_000_000, company.valuation * ({ conservative: 1.05, balanced: 1.5, aggressive: 2.1 }[profile])));

const average = (values: number[], fallback: number): number =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : fallback;

export const buildAfterActionReview = (state: GameState, outcome: AfterActionReview["outcome"]): AfterActionReview => {
  const activeEmployees = state.employees.filter((employee) => employee.status === "employee");
  const activeCustomers = state.customers.filter((customer) => customer.status === "active" || customer.status === "at_risk");
  const importantPlayerHistory = state.history
    .filter((entry) => entry.category === "player")
    .sort((a, b) => b.importance - a.importance || b.turn - a.turn)
    .slice(0, 8)
    .sort((a, b) => a.turn - b.turn)
    .map((entry) => ({
      historyId: entry.id, turn: entry.turn, year: entry.year, quarter: entry.quarter,
      summary: entry.summary, category: entry.category, importance: entry.importance,
    }));
  const majorScenarioEvents = state.history.filter((entry) => entry.category === "director").slice(0, 8);
  const causes: AfterActionReview["scenarioEvolution"]["causes"] = [];
  if (state.behavior.controlPreference >= 60) {
    causes.push({ trigger: "Founder-controlled decisions", consequence: "Runway and ownership tension became central to the scenario.", evidence: `Control preference reached ${state.behavior.controlPreference}.` });
  }
  if (state.behavior.productFocus >= 60) {
    causes.push({ trigger: "Engineering-heavy product investment", consequence: "Product strength made competitors and strategic customers more relevant.", evidence: `Product focus reached ${state.behavior.productFocus}; product quality ended at ${state.company.productQuality}.` });
  }
  if (state.behavior.employeeLoyalty >= 60) {
    causes.push({ trigger: "Retention-focused leadership", consequence: "Employee continuity and talent competition became meaningful pressure points.", evidence: `Employee loyalty reached ${state.behavior.employeeLoyalty}.` });
  }
  if (state.behavior.growthAggression >= 60) {
    causes.push({ trigger: "Aggressive growth choices", consequence: "Capital, hiring, and operational pressure moved to the foreground.", evidence: `Growth aggression reached ${state.behavior.growthAggression}.` });
  }
  if (state.behavior.customerFocus >= 60) {
    causes.push({ trigger: "Customer-led strategy", consequence: "Enterprise opportunities and customer requirements shaped the run.", evidence: `Customer focus reached ${state.behavior.customerFocus}.` });
  }
  if (!causes.length) {
    causes.push({ trigger: "Balanced CEO decisions", consequence: "The Director continued existing market and runway threads without a dominant strategic emphasis.", evidence: "No single leadership metric exceeded the adaptive emphasis threshold." });
  }
  const emphasis = causes.slice(0, 2).map((cause) => cause.trigger.toLowerCase()).join(" and ");
  const directorEmphasis = majorScenarioEvents.length
    ? `The Director introduced ${majorScenarioEvents.length} bounded situation${majorScenarioEvents.length === 1 ? "" : "s"} around ${emphasis}.`
    : "The Director observed the run without introducing a major external situation.";
  return {
    gameId: state.metadata.gameId,
    finalState: {
      year: state.time.year, quarter: state.time.quarter, valuation: state.company.valuation,
      annualRecurringRevenue: state.company.monthlyRevenue * 12, cash: state.company.cash,
      employees: activeEmployees.length, customers: activeCustomers.length,
      founderOwnership: state.company.founderOwnership, morale: state.company.morale, reputation: state.company.reputation,
    },
    performance: {
      survival: outcome === "bankruptcy" ? 0 : clamp(70 + Math.min(30, state.time.turn * 4)),
      growth: clamp((state.company.monthlyRevenue / 42_000) * 45 + state.company.reputation * 0.35),
      financialDiscipline: clamp(state.behavior.financialDiscipline * 0.7 + (state.company.cash > 0 ? 30 : 0)),
      employeeOutcomes: clamp(average(activeEmployees.map((employee) => (employee.morale + employee.loyalty) / 2), state.company.morale)),
      customerOutcomes: clamp(average(activeCustomers.map((customer) => (customer.health + customer.satisfaction) / 2), state.company.reputation)),
      productExecution: clamp(state.company.productQuality * 0.65 + (100 - state.company.technicalDebt) * 0.25 + state.company.engineeringCapacity * 0.1),
    },
    leadershipProfile: { ...state.behavior },
    criticalDecisions: importantPlayerHistory,
    majorScenarioEvents,
    scenarioEvolution: { summary: `${directorEmphasis} The simulation kept its rules and outcomes deterministic while the scenario adapted to the participant's decisions.`, causes },
    outcome,
  };
};

export const historyEntry = (
  state: GameState,
  summary: string,
  category: HistoryEntry["category"] = "company",
  entityIds?: string[],
  importance = 50,
): HistoryEntry => ({
  id: `${state.time.turn}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  turn: state.time.turn, year: state.time.year, quarter: state.time.quarter,
  category, summary, entityIds, importance, createdAt: new Date().toISOString(),
});

const withBehavior = (state: GameState, changes: Partial<GameState["behavior"]>): GameState["behavior"] => {
  const behavior = { ...state.behavior };
  for (const [key, value] of Object.entries(changes)) {
    const metric = key as keyof GameState["behavior"];
    behavior[metric] = clamp(behavior[metric] + (value ?? 0));
  }
  return behavior;
};

export const applyPlayerAction = (state: GameState, action: PlayerAction): GameState => {
  if (state.status !== "active") return state;
  let next = structuredClone(state) as GameState;
  const add = (summary: string, category: HistoryEntry["category"] = "player", entityIds?: string[]) => {
    next.history = [historyEntry(next, summary, category, entityIds), ...next.history].slice(0, 80);
  };

  switch (action) {
    case "hire_engineer":
      if (next.company.cash < 15_000) return state;
      next.company.cash -= 15_000;
      next.employees.push({
        id: `engineer-${next.time.turn}`, name: "Sam Okafor", role: "Product Engineer", department: "engineering",
        salary: 145_000, performance: 72, morale: next.company.morale, loyalty: 58, burnout: 5, ambition: 70,
        status: "employee", joinedTurn: next.time.turn, history: [],
      });
      next.company.engineeringCapacity = clamp(next.company.engineeringCapacity + 18, 0, 140);
      next.behavior = withBehavior(next, { innovation: 4, productFocus: 3, financialDiscipline: -2 });
      add("CEO hired Sam Okafor to increase engineering capacity.", "employee");
      break;
    case "invest_product":
      if (next.company.cash < 50_000) return state;
      next.company.cash -= 50_000;
      next.company.productQuality = clamp(next.company.productQuality + 7);
      next.company.technicalDebt = clamp(next.company.technicalDebt - 6);
      next.company.engineeringCapacity = clamp(next.company.engineeringCapacity + 4, 0, 140);
      next.behavior = withBehavior(next, { productFocus: 7, innovation: 5, growthAggression: -2 });
      add("CEO funded a product and architecture investment.");
      break;
    case "pursue_customer":
      if (next.company.cash < 10_000) return state;
      next.company.cash -= 10_000;
      next.company.salesCapacity = clamp(next.company.salesCapacity + 8, 0, 140);
      next.company.reputation = clamp(next.company.reputation + 2);
      next.behavior = withBehavior(next, { customerFocus: 5, growthAggression: 5, financialDiscipline: -2 });
      add("CEO directed the team toward a new enterprise customer.", "customer");
      break;
    case "reduce_spending":
      next.company.marketingBudget = Math.max(0, next.company.marketingBudget - 6_000);
      next.company.morale = clamp(next.company.morale - 3);
      next.behavior = withBehavior(next, { financialDiscipline: 8, employeeLoyalty: -3, growthAggression: -3 });
      add("CEO reduced discretionary spending to protect runway.");
      break;
    case "raise_capital":
      if (next.company.cash < 0) return state;
      next.company.cash += 500_000;
      next.company.founderOwnership = clamp(next.company.founderOwnership - 8);
      next.company.stage = next.company.stage === "seed" ? "series_a" : next.company.stage;
      next.behavior = withBehavior(next, { growthAggression: 6, controlPreference: -7, riskTolerance: -2 });
      add("CEO accepted a $500K venture round from Apex Ventures.", "investor");
      break;
    case "reject_financing":
      next.behavior = withBehavior(next, { controlPreference: 8, riskTolerance: 4, financialDiscipline: 2 });
      add("CEO rejected external financing and chose to remain founder-controlled.", "investor");
      break;
    case "increase_compensation": {
      const employee = next.employees.find((candidate) => candidate.status === "employee" && candidate.department === "engineering");
      if (!employee) return state;
      employee.salary += 12_000;
      employee.morale = clamp(employee.morale + 10);
      employee.loyalty = clamp(employee.loyalty + 8);
      next.company.morale = clamp(next.company.morale + 3);
      next.behavior = withBehavior(next, { employeeLoyalty: 7, financialDiscipline: -3 });
      add(`CEO increased ${employee.name}'s compensation to protect retention.`, "employee", [employee.id]);
      break;
    }
    case "layoff": {
      const employee = next.employees.find((candidate) => candidate.status === "employee" && candidate.department !== "executive");
      if (!employee) return state;
      employee.status = "departed";
      employee.departedTurn = next.time.turn;
      next.company.morale = clamp(next.company.morale - 12);
      next.behavior = withBehavior(next, { financialDiscipline: 7, employeeLoyalty: -8 });
      add(`CEO laid off ${employee.name} to extend runway.`, "employee", [employee.id]);
      break;
    }
  }
  next.company = recalculateCompany(next.company, next.employees, next.customers);
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const advanceQuarter = (state: GameState): GameState => {
  if (state.status !== "active" || state.pendingEvents.some((event) => event.status === "pending")) return state;
  const next = structuredClone(state) as GameState;
  const revenue = revenueFromCustomers(next.customers);
  const expenses = BASE_MONTHLY_EXPENSES + next.company.marketingBudget + employeePayroll(next.employees);
  next.company.cash += (revenue - expenses) * 3;
  next.company.technicalDebt = clamp(next.company.technicalDebt + (next.company.productQuality < 50 ? 4 : -1));
  next.company.productQuality = clamp(next.company.productQuality - Math.round(next.company.technicalDebt / 45));
  next.company.morale = clamp(next.company.morale + (revenue >= expenses ? 2 : -4));
  next.employees = next.employees.map((employee) => employee.status !== "employee" ? employee : ({
    ...employee,
    morale: clamp(employee.morale + (revenue >= expenses ? 2 : -5) - Math.round(employee.burnout / 20)),
    burnout: clamp(employee.burnout + (expenses > revenue ? 4 : -2)),
  }));
  next.customers = next.customers.map((customer) => {
    if (customer.status === "churned") return customer;
    const health = clamp(customer.health + (next.company.supportCapacity > 50 ? 2 : -2) - (next.company.technicalDebt > 45 ? 3 : 0));
    return { ...customer, health, satisfaction: health, status: health < 35 ? "churned" : health < 55 ? "at_risk" : "active" };
  });
  next.time.turn += 1;
  next.time.quarter = (next.time.quarter === 4 ? 1 : next.time.quarter + 1) as 1 | 2 | 3 | 4;
  if (next.time.quarter === 1) next.time.year += 1;
  next.director.budget = Math.min(next.director.maxBudget, next.director.budget + 15);
  next.director.lastCycleStatus = "observing";
  next.company = recalculateCompany(next.company, next.employees, next.customers);
  next.history = [historyEntry(next, `Quarter advanced. Meridian closed the period at ${formatMoney(next.company.cash)} cash.`), ...next.history].slice(0, 80);
  if (next.company.cash <= 0) {
    next.status = "bankrupt";
    next.review = buildAfterActionReview(next, "bankruptcy");
  }
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const resolveEvent = (state: GameState, eventId: string, choiceId: string): GameState => {
  const next = structuredClone(state) as GameState;
  const event = next.pendingEvents.find((candidate) => candidate.id === eventId && candidate.status === "pending");
  if (!event) return state;
  event.status = "resolved";
  const employeeId = event.entityIds[0];
  const employee = next.employees.find((candidate) => candidate.id === employeeId);
  if (event.kind === "employee_event" && employee && choiceId === "match") {
    employee.salary += 24_000; employee.loyalty = clamp(employee.loyalty + 12); employee.morale = clamp(employee.morale + 8);
    next.behavior = withBehavior(next, { employeeLoyalty: 5, financialDiscipline: -2 });
  } else if (event.kind === "employee_event" && employee && choiceId === "let-go") {
    employee.status = "departed"; employee.departedTurn = next.time.turn; next.company.morale = clamp(next.company.morale - 10);
  } else if (event.kind === "customer_opportunity" && choiceId === "accept") {
    next.customers.push({ id: `customer-${next.time.turn}`, name: "Pioneer Health", industry: "Healthcare", mrr: 24_000, health: 72, satisfaction: 72, strategicValue: 82, status: "active", requirements: ["security review", "audit logs"], history: [] });
    next.company.reputation = clamp(next.company.reputation + 4);
  } else if (event.kind === "investor_offer" && choiceId === "accept") {
    next.company.cash += Number(event.metadata.amount ?? 500_000);
    next.company.founderOwnership = clamp(next.company.founderOwnership - 8);
    next.company.stage = "series_a";
  } else if (event.kind === "acquisition_offer" && choiceId === "accept") {
    next.status = "acquired";
  }
  next.company = recalculateCompany(next.company, next.employees, next.customers);
  next.history = [historyEntry(next, `${event.title}: ${choiceId.replaceAll("-", " ")}.`, "player", event.entityIds, 65), ...next.history].slice(0, 80);
  if (next.status === "acquired") next.review = buildAfterActionReview(next, "acquisition");
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const endSimulation = (state: GameState): GameState => {
  if (state.status !== "active") return state.review ? state : { ...state, review: buildAfterActionReview(state, state.status === "bankrupt" ? "bankruptcy" : "acquisition") };
  const next = structuredClone(state) as GameState;
  next.status = "ended";
  next.history = [historyEntry(next, "CEO ended the simulation and requested an After Action Review.", "player", undefined, 90), ...next.history].slice(0, 80);
  next.review = buildAfterActionReview(next, next.company.monthlyRevenue >= next.company.monthlyExpenses ? "profitable" : next.company.monthlyRevenue > 42_000 ? "growth" : "user_ended");
  next.metadata.updatedAt = new Date().toISOString();
  return next;
};

export const formatMoney = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${Math.round(value).toLocaleString()}`;
};

export const formatRunway = (company: CompanyState): string => {
  const value = runwayMonths(company);
  return Number.isFinite(value) ? `${value.toFixed(1)} mo` : "profitable";
};
