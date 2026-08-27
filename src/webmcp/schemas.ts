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
  offerProfile: z.enum(["conservative", "balanced", "aggressive"]),
  rationale: z.string().min(1).max(240),
});

export const acquisitionOfferSchema = z.object({
  buyer: z.string().min(1).max(100),
  offerProfile: z.enum(["conservative", "balanced", "aggressive"]),
  rationale: z.string().min(1).max(240),
});

export const toolInputSchemas = {
  create_competitor_move: {
    type: "object",
    properties: {
      competitorId: { type: "string", description: "ID of an existing competitor." },
      moveType: { type: "string", enum: ["price_cut", "feature_launch", "funding_announcement", "talent_poaching", "customer_poaching", "market_expansion"], description: "A bounded strategic move the competitor can make." },
      targetEntityId: { type: "string", description: "Optional existing employee or customer ID affected by the move." },
      rationale: { type: "string", maxLength: 240, description: "Concise application-facing reason for continuing an existing thread." },
    },
    required: ["competitorId", "moveType", "rationale"],
  },
  introduce_customer_opportunity: {
    type: "object",
    properties: {
      segment: { type: "string", maxLength: 80 },
      strategicValue: { type: "string", enum: ["low", "medium", "high"] },
      requirementsProfile: { type: "string", maxLength: 120 },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["segment", "strategicValue", "requirementsProfile", "rationale"],
  },
  trigger_employee_event: {
    type: "object",
    properties: {
      employeeId: { type: "string" },
      eventType: { type: "string", enum: ["retention_risk", "burnout", "promotion_interest", "talent_poaching"] },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["employeeId", "eventType", "rationale"],
  },
  create_investor_offer: {
    type: "object",
    properties: {
      investorId: { type: "string" },
      offerProfile: { type: "string", enum: ["conservative", "balanced", "aggressive"], description: "Determines the deterministic offer amount from valuation and stage." },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["investorId", "offerProfile", "rationale"],
  },
  create_acquisition_offer: {
    type: "object",
    properties: {
      buyer: { type: "string", maxLength: 100 },
      offerProfile: { type: "string", enum: ["conservative", "balanced", "aggressive"], description: "Determines the deterministic offer amount from valuation and company quality." },
      rationale: { type: "string", maxLength: 240 },
    },
    required: ["buyer", "offerProfile", "rationale"],
  },
} as const;
