import {
  businessOpportunitySchema,
  careerSetbackSchema,
  completeDirectorCycleSchema,
  financialEventSchema,
  housingEventSchema,
  jobOpportunitySchema,
  networkOpportunitySchema,
  toolInputSchemas,
  worldEventSchema,
} from "./schemas";
import { useGameStore } from "../store/gameStore";
import { availableActions, financialEventAmount, formatMoney, historyEntry, jobOfferIncome, nudgeWorld, threadTypeForEvent } from "../game/engine";
import { completeIntervenedCycle, completeObservedCycle, markCycleEvaluating, validateCycleForMutation, validateObserveOnly } from "../game/directorCycle";
import type { DirectorAction, DirectorCycleError, GameEvent, GameState, WorldDimension } from "../game/types";

type ToolHandler = (input?: unknown) => Promise<unknown>;
export interface VentureTool { name: string; description: string; inputSchema?: Record<string, unknown>; annotations?: { readOnlyHint: boolean }; execute: ToolHandler; }

const state = (): GameState => {
  const current = useGameStore.getState();
  const { view: _view, toolActivity: _activity, hasBegun: _begun, ...game } = current;
  return game;
};

const log = (toolName: string, input: Record<string, unknown>, result: DirectorAction["result"], summary: string) => {
  useGameStore.getState().recordTool({ id: `${Date.now()}-${toolName}`, toolName, input, result, summary, turn: useGameStore.getState().time.turn, createdAt: new Date().toISOString() });
};

const fail = (toolName: string, input: Record<string, unknown>, error: DirectorCycleError): DirectorCycleError => {
  log(toolName, input, "rejected", error.message);
  return error;
};

const spend = (toolName: string, input: Record<string, unknown> & { cycleId?: string }, cost: number, summary: string, event: Omit<GameEvent, "id" | "createdTurn" | "status">, after?: (previous: GameState) => Partial<GameState>) => {
  const current = useGameStore.getState();
  const cycleError = validateCycleForMutation(current, input.cycleId);
  if (cycleError) return fail(toolName, input, cycleError);
  if (current.director.budget < cost) {
    return fail(toolName, input, { ok: false, code: "DIRECTOR_BUDGET_INSUFFICIENT", message: "Director Budget is insufficient for this intervention." });
  }
  const nextEvent: GameEvent = { ...event, id: `${toolName}-${Date.now()}`, createdTurn: current.time.turn, status: "pending" };
  const eventHistory = historyEntry(current, `${nextEvent.title}: ${nextEvent.description}`, "director", nextEvent.entityIds, nextEvent.severity === "major" ? 85 : 70);
  const threadType = threadTypeForEvent(nextEvent.kind);
  useGameStore.setState((previous) => {
    const extra = after?.(previous) ?? {};
    return {
      pendingEvents: [nextEvent, ...previous.pendingEvents],
      history: [eventHistory, ...previous.history].slice(0, 80),
      threads: previous.threads.map((thread) => thread.type === threadType
        ? { ...thread, status: "escalating" as const, importance: Math.min(100, thread.importance + 8), lastReferencedTurn: previous.time.turn }
        : thread),
      director: completeIntervenedCycle({ ...previous.director, budget: previous.director.budget - cost }, toolName, nextEvent.id, summary),
      ...extra,
    };
  });
  log(toolName, input, "success", summary);
  return { ok: true, eventId: nextEvent.id, summary, budgetRemaining: current.director.budget - cost, cycleStatus: "complete", cycleOutcome: "intervened" };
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

const inspect = ["get_life_state", "get_life_history", "get_decision_profile", "get_open_threads", "get_financial_state", "get_career_state", "get_world_state", "get_available_opportunities", "get_director_budget"];

export const readTools: VentureTool[] = [
  readTool("get_life_state", "Read age, turn, life metrics, context, and run status.", async () => {
    const current = state();
    return { time: current.time, life: current.life, context: current.context, status: current.status };
  }),
  readTool("get_life_history", "Read immutable life history.", async () => state().history),
  readTool("get_decision_profile", "Read derived decision-profile metrics. Not a diagnosis. Not editable.", async () => state().profile),
  readTool("get_open_threads", "Read unresolved life threads.", async () => state().threads.filter((thread) => thread.status !== "resolved")),
  readTool("get_financial_state", "Read cash, income, debt, net worth, and living cost.", async () => {
    const { life } = state();
    return { cash: life.cash, annualIncome: life.annualIncome, debt: life.debt, housingEquity: life.housingEquity, netWorth: life.netWorth, annualLivingCost: life.annualLivingCost };
  }),
  readTool("get_career_state", "Read career track, skills, network, and job context.", async () => {
    const current = state();
    return { career: current.life.career, skills: current.life.skills, network: current.life.network, track: current.context.careerTrack, jobLabel: current.context.jobLabel, hasStartup: current.context.hasStartup, hasSideProject: current.context.hasSideProject, hasBusiness: current.context.hasBusiness, promotionEligible: current.context.promotionEligible };
  }),
  readTool("get_world_state", "Read coarse world conditions. Values are bounded categories, not a full economy.", async () => state().world),
  readTool("get_available_opportunities", "Read which player actions the engine currently allows.", async () => availableActions(state())),
  readTool("get_director_budget", "Read remaining Director Budget and cycle state.", async () => state().director),
];

export const directorTools: VentureTool[] = [
  {
    name: "get_pending_director_cycle",
    description: "Returns the Director evaluation that became pending after the participant lived a chapter. Inspect life state, history, decision profile, threads, finances, career, world, and Director Budget. Make at most one justified world intervention bound to this cycleId. Never make the participant's life decisions. If no intervention is warranted, call complete_director_cycle with outcome observe_only.",
    annotations: { readOnlyHint: false },
    execute: async () => {
      const current = useGameStore.getState();
      const cycle = current.director.currentCycle;
      if (!cycle || (cycle.status !== "pending" && cycle.status !== "evaluating")) {
        log("get_pending_director_cycle", {}, "success", "No Director Cycle is pending.");
        return { ok: true, pending: false, cycle: cycle ?? null };
      }
      useGameStore.setState((previous) => ({ director: markCycleEvaluating(previous.director) }));
      log("get_pending_director_cycle", { cycleId: cycle.id }, "success", "Director Cycle is ready for evaluation.");
      return {
        ok: true,
        pending: true,
        cycle: { ...cycle, status: "evaluating" },
        inspect,
        constraint: "A Director Cycle can produce zero or one world intervention. Never more. Bind mutations to cycle.id. Do not set cash, income, or scores directly.",
      };
    },
  },
  {
    name: "complete_director_cycle",
    description: "Close the current Director Cycle without changing the world. Use only when no external development is warranted this year.",
    inputSchema: toolInputSchemas.complete_director_cycle,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = completeDirectorCycleSchema.parse(raw);
      const current = useGameStore.getState();
      const error = validateObserveOnly(current, input.cycleId);
      if (error) return fail("complete_director_cycle", input, error);
      useGameStore.setState((previous) => ({ director: completeObservedCycle(previous.director, input.summary) }));
      log("complete_director_cycle", input, "success", input.summary);
      return { ok: true, cycleStatus: "complete", cycleOutcome: "observe_only", summary: input.summary };
    },
  },
  {
    name: "create_job_opportunity",
    description: "Introduce a bounded job opportunity. The engine calculates compensation from life state and quality.",
    inputSchema: toolInputSchemas.create_job_opportunity,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = jobOpportunitySchema.parse(raw);
      const current = state();
      const amount = jobOfferIncome(current.life, input.quality, input.opportunityType);
      const labels = { corporate: "a corporate role", startup: "a startup role", promotion: "a promotion", relocation: "a role that would require relocating" };
      return spend("create_job_opportunity", input, input.quality === "exceptional" ? 14 : 10, `A ${input.quality} ${input.opportunityType} opportunity appeared.`, {
        kind: "job_opportunity",
        title: "A ROLE IS OPEN",
        description: `A ${input.quality} opening for ${labels[input.opportunityType]} is on the table. The engine priced it at ${formatMoney(amount)} annual income from current skills, career, and the labor market.`,
        source: "director",
        severity: input.quality === "exceptional" ? "major" : "moderate",
        choices: [
          { id: "accept", label: "Take the role", description: "Accept the engine-calculated compensation and tradeoffs." },
          { id: "decline", label: "Decline", description: "Keep the current path." },
        ],
        entityIds: [],
        metadata: { opportunityType: input.opportunityType, quality: input.quality, amount, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_career_setback",
    description: "Create a bounded career setback. The engine calculates income and wellbeing effects.",
    inputSchema: toolInputSchemas.create_career_setback,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = careerSetbackSchema.parse(raw);
      const copy = {
        layoff: { title: "THE JOB DISAPPEARS", description: "The current role is ending. This is a circumstance, not a score rewrite." },
        stalled: { title: "PROGRESS STALLS", description: "Advancement has slowed. The next year will feel heavier unless the path changes." },
        hours_spike: { title: "THE HOURS JUMP", description: "The role still exists, but it is asking for more of the year." },
      }[input.setbackType];
      return spend("create_career_setback", input, 12, `Career setback: ${input.setbackType}.`, {
        kind: "career_setback", title: copy.title, description: copy.description, source: "director", severity: input.setbackType === "layoff" ? "major" : "moderate",
        choices: [
          { id: "accept", label: "Face it", description: "Let the engine apply the setback and keep deciding." },
          { id: "acknowledge", label: "Acknowledge", description: "The circumstance still applies." },
        ],
        entityIds: [], metadata: { setbackType: input.setbackType, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_business_opportunity",
    description: "Introduce a bounded business or side-project development. The engine calculates numeric effects.",
    inputSchema: toolInputSchemas.create_business_opportunity,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = businessOpportunitySchema.parse(raw);
      const copy = {
        customer: "Someone wants to pay for the work.",
        mentor: "A more experienced person has noticed the work.",
        cofounder: "Someone wants to build it with you.",
        traction: "The project is starting to get attention.",
      }[input.opportunityKind];
      return spend("create_business_opportunity", input, 9, `Business opportunity: ${input.opportunityKind}.`, {
        kind: "business_opportunity", title: "SOMETHING IS WORKING", description: `${copy} Quality is ${input.quality}; the engine will translate that into income, network, and skill effects if you lean in.`,
        source: "director", severity: "moderate",
        choices: [
          { id: "accept", label: "Lean in", description: "Spend attention on this opening." },
          { id: "decline", label: "Stay the course", description: "Protect focus." },
        ],
        entityIds: [], metadata: { opportunityKind: input.opportunityKind, quality: input.quality, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_financial_event",
    description: "Create a bounded financial circumstance. The engine sets the dollar amount from life state and severity.",
    inputSchema: toolInputSchemas.create_financial_event,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = financialEventSchema.parse(raw);
      const amount = financialEventAmount(state().life, input.severity, input.eventKind);
      const copy = {
        expense: `An unexpected cost of ${formatMoney(amount)} lands.`,
        windfall: `Unexpected money of ${formatMoney(amount)} appears.`,
        rate_shift: "The interest environment around housing and debt has shifted.",
      }[input.eventKind];
      return spend("create_financial_event", input, input.severity === "major" ? 14 : 8, `Financial event: ${input.eventKind}.`, {
        kind: "financial_event", title: input.eventKind === "windfall" ? "UNEXPECTED MONEY" : input.eventKind === "rate_shift" ? "RATES MOVE" : "AN UNEXPECTED COST",
        description: copy, source: "director", severity: input.severity,
        choices: [{ id: "accept", label: "Continue", description: "Let the engine apply the calculated amount." }],
        entityIds: [], metadata: { eventKind: input.eventKind, severity: input.severity, amount, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_network_opportunity",
    description: "Introduce a bounded network opening. The engine updates network and career if accepted.",
    inputSchema: toolInputSchemas.create_network_opportunity,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = networkOpportunitySchema.parse(raw);
      return spend("create_network_opportunity", input, 7, "A network opportunity appeared.", {
        kind: "network_opportunity", title: "SOMEONE OPENS A DOOR",
        description: `A ${input.quality} introduction is available. It does not rewrite scores until you respond.`,
        source: "director", severity: "minor",
        choices: [
          { id: "accept", label: "Show up", description: "Invest time in the relationship." },
          { id: "decline", label: "Skip it", description: "Protect time." },
        ],
        entityIds: [], metadata: { quality: input.quality, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_housing_event",
    description: "Create a bounded housing circumstance. The engine calculates cash, equity, or mobility effects.",
    inputSchema: toolInputSchemas.create_housing_event,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = housingEventSchema.parse(raw);
      const copy = {
        repair: "Something in housing needs money now.",
        appreciation: "The housing environment around an owned home has moved in a favorable direction.",
        relocation_pressure: "A better opportunity may require leaving the current housing situation.",
      }[input.eventKind];
      return spend("create_housing_event", input, 11, `Housing event: ${input.eventKind}.`, {
        kind: "housing_event", title: input.eventKind === "repair" ? "HOUSING NEEDS MONEY" : input.eventKind === "appreciation" ? "HOUSING MOVES" : "A MOVE IS ON THE TABLE",
        description: copy, source: "director", severity: "moderate",
        choices: [
          { id: "accept", label: "Respond", description: "Let the engine apply the housing consequence." },
          { id: "decline", label: "Hold still", description: "Absorb less of the change." },
        ],
        entityIds: [], metadata: { eventKind: input.eventKind, amount: 4_000, rationale: input.rationale },
      });
    },
  },
  {
    name: "create_world_event",
    description: "Expensive. Move exactly one world dimension one notch. Cannot rewrite life metrics.",
    inputSchema: toolInputSchemas.create_world_event,
    annotations: { readOnlyHint: false },
    execute: async (raw) => {
      const input = worldEventSchema.parse(raw);
      return spend("create_world_event", input, 22, `World ${input.dimension} moved ${input.direction}.`, {
        kind: "world_event", title: "THE WIDER WORLD SHIFTS",
        description: `The ${input.dimension} moved ${input.direction} one notch. Life scores are unchanged until later years resolve against the new condition.`,
        source: "director", severity: "moderate",
        choices: [{ id: "acknowledge", label: "Noted", description: "Continue from the new world condition." }],
        entityIds: [], metadata: { dimension: input.dimension, direction: input.direction, rationale: input.rationale },
      }, (previous) => ({ world: nudgeWorld(previous.world, input.dimension as WorldDimension, input.direction) }));
    },
  },
];

export const allTools = [...readTools, ...directorTools];
