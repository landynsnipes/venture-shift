import { describe, expect, it } from "vitest";
import { acquisitionOfferSchema, competitorMoveSchema } from "./schemas";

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
      amount: 999_999_999,
      rationale: "x",
    })).toThrow();
  });
});
