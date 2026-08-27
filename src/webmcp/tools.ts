import { acquisitionOfferSchema, competitorMoveSchema, customerOpportunitySchema, employeeEventSchema, investorOfferSchema, toolInputSchemas } from "./schemas";
import { useGameStore } from "../store/gameStore";
import { calculateAcquisitionOffer, calculateInvestorOffer, formatMoney, historyEntry } from "../game/engine";
import type { DirectorAction, GameEvent, GameState } from "../game/types";

type ToolHandler = (input?: unknown) => Promise<unknown>;
export interface VentureTool { name: string; description: string; inputSchema?: Record<string, unknown>; annotations?: { readOnlyHint: boolean }; execute: ToolHandler; }

const state = (): GameState => {
  const current = useGameStore.getState();
  const { view: _view, toolActivity: _activity, ...game } = current;
  return game;
};

const log = (toolName: string, input: Record<string, unknown>, result: DirectorAction["result"], summary: string) => {
  useGameStore.getState().recordTool({ id: `${Date.now()}-${toolName}`, toolName, input, result, summary, turn: useGameStore.getState().time.turn, createdAt: new Date().toISOString() });
};

const reject = (toolName: string, input: Record<string, unknown>, summary: string): never => {
  log(toolName, input, "rejected", summary);
  throw new Error(summary);
};

const spend = (toolName: string, input: Record<string, unknown>, cost: number, summary: string, event: Omit<GameEvent, "id" | "createdTurn" | "status">) => {
  const current = useGameStore.getState();
  if (current.director.budget < cost) reject(toolName, input, "Director Budget is insufficient for this intervention.");
  const nextEvent: GameEvent = { ...event, id: `${toolName}-${Date.now()}`, createdTurn: current.time.turn, status: "pending" };
  const eventHistory = historyEntry(current, `${nextEvent.title}: ${nextEvent.description}`, "director", nextEvent.entityIds, nextEvent.severity === "major" ? 85 : 70);
  const threadType = nextEvent.kind === "competitor_move" ? "competitor"
    : nextEvent.kind === "employee_event" ? "employee"
    : nextEvent.kind === "customer_opportunity" ? "customer"
    : nextEvent.kind === "investor_offer" || nextEvent.kind === "acquisition_offer" ? "investor"
    : "market";
  useGameStore.setState((previous) => ({
    pendingEvents: [nextEvent, ...previous.pendingEvents],
    history: [eventHistory, ...previous.history].slice(0, 80),
    threads: previous.threads.map((thread) => thread.type === threadType || ((nextEvent.kind === "investor_offer" || nextEvent.kind === "acquisition_offer") && thread.id === "runway-pressure") || thread.relatedEntityIds.some((id) => nextEvent.entityIds.includes(id))
      ? { ...thread, status: "escalating", importance: Math.min(100, thread.importance + 8), lastReferencedTurn: previous.time.turn }
      : thread),
    director: { ...previous.director, budget: previous.director.budget - cost },
  }));
  log(toolName, input, "success", summary);
  return { ok: true, eventId: nextEvent.id, summary, budgetRemaining: current.director.budget - cost };
};

const readTool = (name: string, description: string, execute: ToolHandler): VentureTool => ({
  name,
  description,
  annotations: { readOnlyHint: true },
  execute: async (input) => {
    const result = await execute(input);
    log(name, input && typeof input === "object" ? input as Record<string, unknown> : {}, "success", `Read ${name.replaceAll("_", " ")}.`);
    return result;
  },
});

export const readTools: VentureTool[] = [
  readTool("get_company_state", "Read the current company state and time.", async () => ({ time: state().time, company: state().company, status: state().status })),
  readTool("get_financial_state", "Read cash, revenue, expenses, burn, and runway.", async () => {
    const current = state();
    const burn = current.company.monthlyExpenses - current.company.monthlyRevenue;
    return { cash: current.company.cash, monthlyRevenue: current.company.monthlyRevenue, monthlyExpenses: current.company.monthlyExpenses, netBurn: burn, runwayMonths: burn <= 0 ? null : current.company.cash / burn, valuation: current.company.valuation };
  }),
  readTool("get_team", "Read current employees and team capacity.", async () => ({ employees: state().employees, engineeringCapacity: state().company.engineeringCapacity, salesCapacity: state().company.salesCapacity, morale: state().company.morale })),
  readTool("get_customers", "Read customers, health, and recurring revenue.", async () => state().customers),
  readTool("get_competitors", "Read known competitors and their threat levels.", async () => state().competitors),
  readTool("get_company_history", "Read immutable company history.", async () => state().history),
  readTool("get_ceo_behavior", "Read deterministically derived CEO behavior metrics.", async () => state().behavior),
  readTool("get_open_threads", "Read unresolved narrative threads.", async () => state().threads.filter((thread) => thread.status !== "resolved")),
  readTool("get_director_budget", "Read the AI Director's remaining intervention budget.", async () => state().director),
];

export const directorTools: VentureTool[] = [
  {
    name: "create_competitor_move",
    description: "Create a bounded response from an existing competitor; the engine determines consequences.",
    inputSchema: toolInputSchemas.create_competitor_move,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = competitorMoveSchema.parse(raw);
      const current = state();
      const competitor = current.competitors.find((item) => item.id === input.competitorId);
      if (!competitor) return reject("create_competitor_move", input, "Unknown competitor.");
      const labels: Record<string, string> = { talent_poaching: "is recruiting your engineering talent", price_cut: "cut prices in your target segment", feature_launch: "launched a competing feature", funding_announcement: "announced a major funding round", customer_poaching: "is targeting your customers", market_expansion: "expanded into your core market" };
      return spend("create_competitor_move", input, input.moveType === "talent_poaching" ? 15 : 12, `${competitor.name} ${labels[input.moveType]}.`, {
        kind: "competitor_move", title: `${competitor.name.toUpperCase()} MAKES A MOVE`, description: `${competitor.name} ${labels[input.moveType]}. This response follows the competitive pressure already present in company history.`, source: "director", severity: "moderate", choices: [{ id: "acknowledge", label: "Acknowledge", description: "Let the market move shape your next CEO decision." }], entityIds: [competitor.id, ...(input.targetEntityId ? [input.targetEntityId] : [])], metadata: { moveType: input.moveType, rationale: input.rationale },
      });
    },
  },
  {
    name: "introduce_customer_opportunity",
    description: "Introduce a plausible enterprise customer opportunity without directly changing company revenue.",
    inputSchema: toolInputSchemas.introduce_customer_opportunity,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = customerOpportunitySchema.parse(raw);
      const value = input.strategicValue === "high" ? 82 : input.strategicValue === "medium" ? 62 : 42;
      return spend("introduce_customer_opportunity", input, 7, `A ${input.segment} customer opportunity appeared.`, {
        kind: "customer_opportunity", title: "A CUSTOMER IS PAYING ATTENTION", description: `Pioneer Health is evaluating Meridian for a ${input.segment} deployment. They require ${input.requirementsProfile}.`, source: "director", severity: "moderate", choices: [{ id: "accept", label: "Pursue opportunity", description: "Spend the next quarter pursuing this account." }, { id: "decline", label: "Decline for now", description: "Protect focus and runway." }], entityIds: [], metadata: { strategicValue: value, segment: input.segment, rationale: input.rationale },
      });
    },
  },
  {
    name: "trigger_employee_event",
    description: "Create a bounded employee circumstance based on a persistent actor.",
    inputSchema: toolInputSchemas.trigger_employee_event,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = employeeEventSchema.parse(raw);
      const current = state();
      const employee = current.employees.find((item) => item.id === input.employeeId && item.status === "employee");
      if (!employee) return reject("trigger_employee_event", input, "Unknown active employee.");
      const copy = {
        retention_risk: { title: "IS QUESTIONING THE FUTURE", description: "has asked for a clearer path and is reconsidering their future at Meridian.", match: "Offer a retention package", letGo: "Let them go" },
        burnout: { title: "IS SHOWING SIGNS OF BURNOUT", description: "is showing signs of burnout after sustained pressure. Their workload needs a leadership response.", match: "Reduce their load", letGo: "Push through the quarter" },
        promotion_interest: { title: "IS READY FOR MORE", description: "believes their contribution has outgrown their current role and is asking for a promotion.", match: "Promote and retain", letGo: "Defer the promotion" },
        talent_poaching: { title: "HAS ANOTHER OFFER", description: "has been approached by a better-funded competitor. Their loyalty and recent treatment will shape what happens next.", match: "Match the offer", letGo: "Let them go" },
      }[input.eventType];
      return spend("trigger_employee_event", input, 10, `${employee.name} is reconsidering their future at Meridian.`, {
        kind: "employee_event", title: `${employee.name.toUpperCase()} ${copy.title}`, description: `${employee.name} ${copy.description}`, source: "director", severity: "major", choices: [{ id: "match", label: copy.match, description: "Invest in the employee outcome." }, { id: "let-go", label: copy.letGo, description: "Accept the deterministic consequence of not intervening." }], entityIds: [employee.id], metadata: { eventType: input.eventType, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_investor_offer",
    description: "Introduce a financing offer; ownership changes only if the CEO accepts it.",
    inputSchema: toolInputSchemas.create_investor_offer,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = investorOfferSchema.parse(raw);
      const current = state();
      const investor = current.investors.find((item) => item.id === input.investorId);
      if (!investor) return reject("create_investor_offer", input, "Unknown investor.");
      const amount = calculateInvestorOffer(current.company, input.offerProfile);
      return spend("create_investor_offer", input, 18, `${investor.name} offered ${formatMoney(amount)} in new capital.`, {
        kind: "investor_offer", title: `${investor.name.toUpperCase()} WANTS IN`, description: `${investor.name} believes Meridian can become a category leader and has calculated a ${input.offerProfile} offer of ${formatMoney(amount)} from the current company state.`, source: "director", severity: "major", choices: [{ id: "accept", label: "Accept offer", description: "Take calculated capital and dilute founder ownership." }, { id: "decline", label: "Decline offer", description: "Keep control and remain bootstrapped." }], entityIds: [investor.id], metadata: { amount, offerProfile: input.offerProfile, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_acquisition_offer",
    description: "Create a bounded acquisition offer for the current company.",
    inputSchema: toolInputSchemas.create_acquisition_offer,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = acquisitionOfferSchema.parse(raw);
      const amount = calculateAcquisitionOffer(state().company, input.offerProfile);
      return spend("create_acquisition_offer", input, 35, `${input.buyer} made a ${formatMoney(amount)} acquisition offer.`, {
        kind: "acquisition_offer", title: `${input.buyer.toUpperCase()} HAS MADE AN OFFER`, description: `${input.buyer} calculated a ${input.offerProfile} offer of ${formatMoney(amount)} for Meridian Systems based on its product, team, and current valuation.`, source: "director", severity: "major", choices: [{ id: "accept", label: "Accept acquisition", description: "End the run with a strategic exit." }, { id: "decline", label: "Decline offer", description: "Keep building independently." }], entityIds: [], metadata: { amount, buyer: input.buyer, offerProfile: input.offerProfile, rationale: input.rationale },
      });
    },
  },
];

export const allTools = [...readTools, ...directorTools];
