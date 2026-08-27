import { z } from "zod";

export const competitorMoveSchema = z.object({
  competitorId: z.string().min(1),
  moveType: z.enum(["price_cut", "feature_launch", "funding_announcement", "talent_poaching", "customer_poaching", "market_expansion"]),
  targetEntityId: z.string().optional(),
  rationale: z.string().min(1).max(240),
});

export const customerOpportunitySchema = z.object({
  segment: z.string().min(1).max(80),
  strategicValue: z.enum(["low", "medium", "high"]),
  requirementsProfile: z.string().min(1).max(120),
  rationale: z.string().min(1).max(240),
});

export const employeeEventSchema = z.object({
  employeeId: z.string().min(1),
  eventType: z.enum(["retention_risk", "burnout", "promotion_interest", "talent_poaching"]),
  rationale: z.string().min(1).max(240),
});

export const investorOfferSchema = z.object({
  investorId: z.string().min(1),
  amount: z.number().positive().max(5_000_000),
  rationale: z.string().min(1).max(240),
});

export const acquisitionOfferSchema = z.object({
  buyer: z.string().min(1).max(100),
  amount: z.number().positive().max(100_000_000),
  rationale: z.string().min(1).max(240),
});

export const toolInputSchemas = {
  create_competitor_move: {
    type: "object",
    properties: { competitorId: { type: "string" }, moveType: { type: "string" }, targetEntityId: { type: "string" }, rationale: { type: "string" } },
    required: ["competitorId", "moveType", "rationale"],
  },
  introduce_customer_opportunity: {
    type: "object",
    properties: { segment: { type: "string" }, strategicValue: { type: "string" }, requirementsProfile: { type: "string" }, rationale: { type: "string" } },
    required: ["segment", "strategicValue", "requirementsProfile", "rationale"],
  },
  trigger_employee_event: {
    type: "object",
    properties: { employeeId: { type: "string" }, eventType: { type: "string" }, rationale: { type: "string" } },
    required: ["employeeId", "eventType", "rationale"],
  },
  create_investor_offer: {
    type: "object",
    properties: { investorId: { type: "string" }, amount: { type: "number" }, rationale: { type: "string" } },
    required: ["investorId", "amount", "rationale"],
  },
  create_acquisition_offer: {
    type: "object",
    properties: { buyer: { type: "string" }, amount: { type: "number" }, rationale: { type: "string" } },
    required: ["buyer", "amount", "rationale"],
  },
} as const;
