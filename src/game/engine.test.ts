import { describe, expect, it } from "vitest";
import { applyPlayerAction, advanceYear, availableActions, buildLifeReview, completeLife, jobOfferIncome, selectYearAction } from "./engine";
import { actionSlot, DECISION_SECTIONS } from "./yearStart";
import { createInitialState } from "./initialState";
import { attentionBlurb, beatFromChoices, choiceBeat, yearChanges } from "./yearNarrative";

describe("LIFE//SHIFT deterministic engine", () => {
  it("starts every run from the same Age 18 state", () => {
    const a = createInitialState();
    const b = createInitialState();
    expect(a.time).toEqual({ age: 18, turn: 1 });
    expect(a.life.cash).toBe(3_000);
    expect(a.life.annualIncome).toBe(24_000);
    expect(a.life.debt).toBe(0);
    expect(a.life.skills).toBe(20);
    expect(a.context.careerTrack).toBe("entry_service");
    expect(a.life.cash).toBe(b.life.cash);
    expect(a.profile.riskTolerance).toBe(b.profile.riskTolerance);
  });

  it("applies a corporate path without allowing arbitrary state writes", () => {
    const next = applyPlayerAction(createInitialState(), "take_corporate");
    expect(next.life.annualIncome).toBeGreaterThanOrEqual(42_000);
    expect(next.life.stability).toBeGreaterThan(45);
    expect(next.life.freedom).toBeLessThan(75);
    expect(next.profile.stabilityPreference).toBeGreaterThan(50);
    expect(next.context.careerTrack).toBe("corporate");
    expect(next.yearActions).toEqual(["take_corporate"]);
  });

  it("advances one chapter, opens a Director Cycle, and does not bankrupt the run", () => {
    const next = advanceYear(createInitialState());
    expect(next.time).toEqual({ age: 28, turn: 2 });
    expect(next.director.currentCycle?.status).toBe("pending");
    expect(next.director.currentCycle?.reason).toBe("year_advanced");
    expect(next.director.currentCycle?.id).toBe("director-cycle-2");
    expect(next.status).toBe("active");
  });

  it("blocks year advancement while a player event is unresolved", () => {
    const state = createInitialState();
    state.pendingEvents.push({
      id: "event", kind: "job_opportunity", title: "Test", description: "Test", source: "director",
      severity: "moderate", choices: [], entityIds: [], createdTurn: 1, status: "pending", metadata: {},
    });
    expect(advanceYear(state)).toBe(state);
  });

  it("does not let the AI type a salary; quality maps through life state", () => {
    const life = createInitialState().life;
    const modest = jobOfferIncome(life, "modest", "corporate");
    const exceptional = jobOfferIncome(life, "exceptional", "corporate");
    expect(modest).toBeGreaterThanOrEqual(42_000);
    expect(exceptional).toBeGreaterThan(modest);
  });

  it("unlocks a business only after skill, network, and cash thresholds", () => {
    const state = createInitialState();
    expect(availableActions(state)).not.toContain("start_business");
    state.life.skills = 45;
    state.life.network = 40;
    state.life.cash = 4_000;
    expect(availableActions(state)).toContain("start_business");
    state.life.cash = 3_999;
    expect(availableActions(state)).not.toContain("start_business");
  });

  it("reaches a Life Review at age 60 after four chapters", () => {
    let state = createInitialState();
    for (let i = 0; i < 4; i += 1) {
      state.pendingEvents = [];
      state = applyPlayerAction(state, "keep_job");
      state = advanceYear(state);
    }
    expect(state.time.age).toBe(60);
    expect(advanceYear(state)).toBe(state);
    const reviewed = completeLife(state);
    expect(reviewed.status).toBe("completed");
    expect(reviewed.review?.finalState.age).toBe(60);
    expect(reviewed.review?.outcome).toBe("completed");
  });

  it("builds a Life Review from real history and decision profile", () => {
    let state = applyPlayerAction(createInitialState(), "invest_skills");
    state = applyPlayerAction(state, "join_startup");
    state.history.unshift({
      id: "director-event", turn: 2, age: 19, category: "director",
      summary: "A startup customer appeared after the side-path opened.", importance: 85, createdAt: new Date().toISOString(),
    });
    const review = buildLifeReview(state, "user_ended");
    expect(review.definingDecisions.some((decision) => decision.summary.includes("skills") || decision.summary.includes("startup"))).toBe(true);
    expect(review.majorLifeEvents[0].summary).toContain("startup");
    expect(review.worldAdaptation.causes.length).toBeGreaterThan(0);
  });

  it("diverges Run A (corporate/save) from Run B (startup/move)", () => {
    let runA = applyPlayerAction(createInitialState(), "take_corporate");
    runA = applyPlayerAction(runA, "save_aggressively");
    runA = applyPlayerAction(runA, "invest_skills");
    let runB = applyPlayerAction(createInitialState(), "join_startup");
    runB = applyPlayerAction(runB, "build_side_project");
    runB = applyPlayerAction(runB, "move_city");
    expect(runA.life.stability).toBeGreaterThan(runB.life.stability);
    expect(runB.life.freedom).toBeGreaterThan(runA.life.freedom);
    expect(runA.profile.financialDiscipline).toBeGreaterThan(runB.profile.financialDiscipline);
    expect(runB.profile.entrepreneurialDrive).toBeGreaterThan(runA.profile.entrepreneurialDrive);
    expect(runA.context.careerTrack).not.toBe(runB.context.careerTrack);
    expect(buildLifeReview(runA, "user_ended").worldAdaptation.summary).not.toBe(buildLifeReview(runB, "user_ended").worldAdaptation.summary);
  });

  it("swaps exclusive career choices instead of stacking them", () => {
    const corporate = selectYearAction(createInitialState(), "take_corporate");
    const swapped = selectYearAction(corporate, "join_startup");
    expect(swapped.yearActions).toEqual(["join_startup"]);
    expect(swapped.context.careerTrack).toBe("startup");
    expect(swapped.life.annualIncome).toBeLessThan(corporate.life.annualIncome);
  });

  it("lets career, growth, and lifestyle sit together and caps one per slot", () => {
    let state = selectYearAction(createInitialState(), "take_corporate");
    state = selectYearAction(state, "invest_skills");
    state = selectYearAction(state, "save_aggressively");
    expect(state.yearActions).toEqual(["take_corporate", "invest_skills", "save_aggressively"]);
    state = selectYearAction(state, "build_side_project");
    expect(state.yearActions).toEqual(["take_corporate", "build_side_project", "save_aggressively"]);
    expect(state.life.cash).toBe(3_000);
  });

  it("puts every year decision in exactly one Work, Growth, or Life section", () => {
    const keys = Object.keys(actionSlot);
    expect(keys).toHaveLength(11);
    expect(new Set(DECISION_SECTIONS.map((section) => section.slot)).size).toBe(3);
    expect(new Set(Object.values(actionSlot)).size).toBe(3);
  });

  it("keeps a selected career card available so it can be unselected", () => {
    const selected = selectYearAction(createInitialState(), "take_corporate");
    expect(selected.context.careerTrack).toBe("corporate");
    expect(availableActions(selected)).toContain("take_corporate");
    const cleared = selectYearAction(selected, "take_corporate");
    expect(cleared.yearActions).toEqual([]);
    expect(cleared.context.careerTrack).toBe("entry_service");
  });
});

describe("year resolution copy", () => {
  it("turns choices into short beats and metric deltas", () => {
    expect(choiceBeat.take_corporate.title).toBe("Corporate path");
    expect(beatFromChoices(["take_corporate", "invest_skills", "save_aggressively"])).toBe("Skills");
    const start = createInitialState();
    let chosen = selectYearAction(start, "take_corporate");
    chosen = selectYearAction(chosen, "invest_skills");
    chosen = selectYearAction(chosen, "save_aggressively");
    const after = advanceYear(chosen);
    const changes = yearChanges(chosen.yearBaseline ?? start, after);
    expect(changes.map((item) => item.label)).toEqual(["Cash", "Income", "Freedom", "Stability"]);
    expect(changes[1].from).toBe("$24K");
    expect(after.time.age).toBe(28);
    expect(after.life.annualIncome).toBeGreaterThan(42_000);
    expect(after.life.netWorth).toBeGreaterThan(start.life.netWorth);
    expect(after.life.cash).toBeGreaterThan(start.life.cash);
    expect(availableActions(after)).not.toContain("take_corporate");
    expect(availableActions(after)).toContain("take_promotion");
    expect(availableActions(after)).toContain("keep_job");
    expect(attentionBlurb(start.threads[0])).toBe("Cash is thin");
    expect(attentionBlurb(start.threads[1])).toBe("No path chosen");
  });

  it("makes a second skill chapter specialize instead of repeating the first boost", () => {
    let year1 = selectYearAction(createInitialState(), "take_corporate");
    year1 = selectYearAction(year1, "invest_skills");
    const after18 = advanceYear(year1);
    const skillsAt28 = after18.life.skills;
    const careerAt28 = after18.life.career;
    let year2 = selectYearAction(after18, "invest_skills");
    expect(year2.life.skills - skillsAt28).toBe(6);
    expect(year2.life.career - careerAt28).toBe(6);
    expect(year2.context.skillInvestCount).toBe(2);
  });

  it("splits Life A (corporate/save) from Life B (startup/move) by age 40", () => {
    const play = (state: ReturnType<typeof createInitialState>, actions: Array<"take_corporate" | "invest_skills" | "save_aggressively" | "take_promotion" | "join_startup" | "build_side_project" | "move_city" | "keep_job">) => {
      let next = { ...state, pendingEvents: [] as typeof state.pendingEvents };
      for (const action of actions) next = selectYearAction(next, action);
      return advanceYear(next);
    };

    let lifeA = createInitialState();
    lifeA = play(lifeA, ["take_corporate", "invest_skills", "save_aggressively"]);
    expect(lifeA.time.age).toBe(28);
    expect(availableActions(lifeA)).toContain("take_promotion");
    lifeA = play(lifeA, ["take_promotion", "invest_skills", "save_aggressively"]);

    let lifeB = createInitialState();
    lifeB = play(lifeB, ["join_startup", "build_side_project", "move_city"]);
    lifeB = play(lifeB, ["keep_job", "build_side_project", "invest_skills"]);

    expect(lifeA.time.age).toBe(40);
    expect(lifeB.time.age).toBe(40);
    expect(lifeA.context.careerTrack).toBe("corporate");
    expect(lifeB.context.careerTrack).toBe("startup");
    expect(lifeA.context.location).not.toBe(lifeB.context.location);
    expect(lifeA.life.annualIncome).toBeGreaterThan(lifeB.life.annualIncome);
    expect(lifeB.life.freedom).toBeGreaterThan(lifeA.life.freedom);
    expect(lifeA.life.stability).toBeGreaterThan(lifeB.life.stability);
    expect(lifeA.life.netWorth).toBeGreaterThan(lifeB.life.netWorth);
    expect(availableActions(lifeA)).not.toContain("take_corporate");
    expect(availableActions(lifeB)).not.toContain("join_startup");
    expect(availableActions(lifeA)).not.toEqual(availableActions(lifeB));
  });
});
