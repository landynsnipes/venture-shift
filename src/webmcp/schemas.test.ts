import { describe, expect, it } from "vitest";
import { jobOpportunitySchema, worldEventSchema, toolInputSchemas } from "./schemas";

describe("WebMCP input boundaries", () => {
  it("accepts a bounded job opportunity without a salary field", () => {
    const parsed = jobOpportunitySchema.parse({
      cycleId: "director-cycle-2",
      opportunityType: "startup",
      quality: "strong",
      rationale: "The participant joined a startup and built skills.",
    });
    expect(parsed.quality).toBe("strong");
    expect("salary" in parsed).toBe(false);
  });

  it("rejects arbitrary world rewrites", () => {
    expect(() => worldEventSchema.parse({
      cycleId: "director-cycle-2",
      dimension: "everything",
      direction: "up",
      rationale: "x",
    })).toThrow();
  });

  it("requires cycleId on mutations and constrains world events to one dimension", () => {
    expect(toolInputSchemas.create_job_opportunity.required).toContain("cycleId");
    expect(toolInputSchemas.create_world_event.properties.dimension.enum).toEqual([
      "economy", "laborMarket", "housingMarket", "startupMarket", "interestEnvironment", "technologyTrend",
    ]);
    expect(toolInputSchemas.create_world_event.required).toContain("cycleId");
  });
});
