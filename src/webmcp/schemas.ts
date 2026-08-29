import { z } from "zod";

const cycleId = z.string().min(1).optional();
const rationale = z.string().min(1).max(240);

export const jobOpportunitySchema = z.object({
  cycleId,
  opportunityType: z.enum(["corporate", "startup", "promotion", "relocation"]),
  quality: z.enum(["modest", "strong", "exceptional"]),
  rationale,
});

export const careerSetbackSchema = z.object({
  cycleId,
  setbackType: z.enum(["layoff", "stalled", "hours_spike"]),
  rationale,
});

export const businessOpportunitySchema = z.object({
  cycleId,
  opportunityKind: z.enum(["customer", "mentor", "cofounder", "traction"]),
  quality: z.enum(["modest", "strong", "exceptional"]),
  rationale,
});

export const financialEventSchema = z.object({
  cycleId,
  eventKind: z.enum(["expense", "windfall", "rate_shift"]),
  severity: z.enum(["minor", "moderate", "major"]),
  rationale,
});

export const networkOpportunitySchema = z.object({
  cycleId,
  quality: z.enum(["modest", "strong", "exceptional"]),
  rationale,
});

export const housingEventSchema = z.object({
  cycleId,
  eventKind: z.enum(["repair", "appreciation", "relocation_pressure"]),
  rationale,
});

export const worldEventSchema = z.object({
  cycleId,
  dimension: z.enum(["economy", "laborMarket", "housingMarket", "startupMarket", "interestEnvironment", "technologyTrend"]),
  direction: z.enum(["up", "down"]),
  rationale,
});

export const completeDirectorCycleSchema = z.object({
  cycleId,
  outcome: z.literal("observe_only"),
  summary: z.string().min(1).max(240),
});

const cycleIdProperty = { type: "string" as const, description: "ID of the current pending Director Cycle opened after Advance 1 Year." };

export const toolInputSchemas = {
  create_job_opportunity: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      opportunityType: { type: "string", enum: ["corporate", "startup", "promotion", "relocation"], description: "Bounded job circumstance type. The engine sets compensation." },
      quality: { type: "string", enum: ["modest", "strong", "exceptional"], description: "Relative quality. The engine maps this to income using life state." },
      rationale: { type: "string", maxLength: 240, description: "Why this opportunity follows current history and state." },
    },
    required: ["cycleId", "opportunityType", "quality", "rationale"],
  },
  create_career_setback: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      setbackType: { type: "string", enum: ["layoff", "stalled", "hours_spike"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "setbackType", "rationale"],
  },
  create_business_opportunity: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      opportunityKind: { type: "string", enum: ["customer", "mentor", "cofounder", "traction"] },
      quality: { type: "string", enum: ["modest", "strong", "exceptional"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "opportunityKind", "quality", "rationale"],
  },
  create_financial_event: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      eventKind: { type: "string", enum: ["expense", "windfall", "rate_shift"] },
      severity: { type: "string", enum: ["minor", "moderate", "major"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "eventKind", "severity", "rationale"],
  },
  create_network_opportunity: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      quality: { type: "string", enum: ["modest", "strong", "exceptional"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "quality", "rationale"],
  },
  create_housing_event: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      eventKind: { type: "string", enum: ["repair", "appreciation", "relocation_pressure"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "eventKind", "rationale"],
  },
  create_world_event: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      dimension: { type: "string", enum: ["economy", "laborMarket", "housingMarket", "startupMarket", "interestEnvironment", "technologyTrend"], description: "Exactly one world dimension may move one notch." },
      direction: { type: "string", enum: ["up", "down"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["cycleId", "dimension", "direction", "rationale"],
  },
  complete_director_cycle: {
    type: "object",
    properties: {
      cycleId: cycleIdProperty,
      outcome: { type: "string", enum: ["observe_only"], description: "Use only when no world intervention is warranted this cycle." },
      summary: { type: "string", maxLength: 240, description: "Why the Director chose not to intervene." },
    },
    required: ["cycleId", "outcome", "summary"],
  },
} as const;
