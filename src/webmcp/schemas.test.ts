import { describe, expect, it } from "vitest";
import { acquisitionOfferSchema, competitorMoveSchema, toolInputSchemas } from "./schemas";

describe("WebMCP input boundaries", () => {
  it("accepts a bounded competitor move", () => {
    expect(competitorMoveSchema.parse({
      competitorId: "atlas-ai",
      moveType: "talent_poaching",
      targetEntityId: "maya-chen",
      rationale: "Atlas has more capital and Meridian has strong engineering talent.",
    }).moveType).toBe("talent_poaching");
  });

  it("rejects arbitrary or oversized acquisition payloads", () => {
    expect(() => acquisitionOfferSchema.parse({
      buyer: "Unknown",
      offerProfile: "unbounded",
      rationale: "x",
    })).toThrow();
  });

  it("exposes the same constrained enum that the host receives", () => {
    expect(toolInputSchemas.create_competitor_move.properties.moveType.enum).toEqual([
      "price_cut", "feature_launch", "funding_announcement", "talent_poaching", "customer_poaching", "market_expansion",
    ]);
    expect(toolInputSchemas.create_investor_offer.properties.offerProfile.enum).toEqual(["conservative", "balanced", "aggressive"]);
    expect(toolInputSchemas.create_investor_offer.required).toContain("offerProfile");
    expect(toolInputSchemas.create_acquisition_offer.required).toContain("offerProfile");
  });
});
