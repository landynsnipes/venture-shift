import { describe, expect, it } from "vitest";
import { applyPlayerAction, advanceQuarter, buildAfterActionReview, employeePayroll, endSimulation, formatRunway, revenueFromCustomers } from "./engine";
import { createInitialState } from "./initialState";

describe("VENTURE//SHIFT deterministic engine", () => {
  it("calculates payroll and revenue from persistent entities", () => {
    const state = createInitialState();
    expect(employeePayroll(state.employees)).toBeCloseTo(86_500, -1);
    expect(revenueFromCustomers(state.customers)).toBe(42_000);
  });

  it("applies a product investment without allowing arbitrary state writes", () => {
    const state = createInitialState();
    const next = applyPlayerAction(state, "invest_product");
    expect(next.company.cash).toBe(1_150_000);
    expect(next.company.productQuality).toBe(65);
    expect(next.company.technicalDebt).toBe(15);
    expect(next.behavior.productFocus).toBe(57);
  });

  it("advances time and applies three months of net burn", () => {
    const state = createInitialState();
    const next = advanceQuarter(state);
    expect(next.time).toEqual({ year: 1, quarter: 2, turn: 2 });
    expect(next.company.cash).toBeLessThan(state.company.cash);
    expect(next.director.budget).toBe(100);
    expect(next.history[0].summary).toContain("Quarter advanced");
  });

  it("tracks behavior changes and derives runway", () => {
    const state = applyPlayerAction(createInitialState(), "reject_financing");
    expect(state.behavior.controlPreference).toBe(58);
    expect(state.behavior.riskTolerance).toBe(54);
    expect(formatRunway(state.company)).toMatch(/mo/);
  });

  it("blocks quarter advancement while a player event is unresolved", () => {
    const state = createInitialState();
    state.pendingEvents.push({
      id: "event", kind: "employee_event", title: "Test", description: "Test", source: "director",
      severity: "major", choices: [], entityIds: [], createdTurn: 1, status: "pending", metadata: {},
    });
    expect(advanceQuarter(state)).toBe(state);
  });

  it("generates an AAR from real history, behavior, and Director events", () => {
    let state = applyPlayerAction(createInitialState(), "invest_product");
    state = applyPlayerAction(state, "reject_financing");
    state.history.unshift({
      id: "director-event", turn: 2, year: 1, quarter: 2, category: "director",
      summary: "Atlas AI is recruiting Meridian's CTO.", importance: 85, createdAt: new Date().toISOString(),
    });
    const review = buildAfterActionReview(state, "user_ended");
    expect(review.gameId).toBe(state.metadata.gameId);
    expect(review.criticalDecisions.map((decision) => decision.summary)).toContain("CEO funded a product and architecture investment.");
    expect(review.majorScenarioEvents[0].summary).toContain("Atlas AI");
    expect(review.leadershipProfile.controlPreference).toBe(58);
    expect(review.scenarioEvolution.causes.length).toBeGreaterThan(0);
  });

  it("supports intentional ending and terminal bankruptcy reviews", () => {
    const ended = endSimulation(createInitialState());
    expect(ended.status).toBe("ended");
    expect(ended.review?.outcome).toBe("user_ended");

    const fragile = createInitialState();
    fragile.company.cash = 1_000;
    const bankrupt = advanceQuarter(fragile);
    expect(bankrupt.status).toBe("bankrupt");
    expect(bankrupt.review?.outcome).toBe("bankruptcy");
  });
});
