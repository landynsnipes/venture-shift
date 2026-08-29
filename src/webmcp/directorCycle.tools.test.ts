import { beforeEach, describe, expect, it } from "vitest";
import { createInitialState } from "../game/initialState";
import { advanceYear } from "../game/engine";
import { useGameStore } from "../store/gameStore";
import { allTools } from "./tools";

const invoke = (name: string, input?: unknown) => {
  const tool = allTools.find((candidate) => candidate.name === name);
  if (!tool) throw new Error(name);
  return tool.execute(input);
};

const seedPendingCycle = () => {
  const advanced = advanceYear(createInitialState());
  useGameStore.setState({
    ...advanced,
    view: "life",
    toolActivity: [],
    hasBegun: true,
  });
  return useGameStore.getState().director.currentCycle!;
};

describe("Director Cycle WebMCP protocol", () => {
  beforeEach(() => {
    useGameStore.setState({ ...createInitialState(), view: "life", toolActivity: [], hasBegun: true });
  });

  it("opens a pending cycle after the year resolves", () => {
    const cycle = seedPendingCycle();
    expect(cycle.status).toBe("pending");
    expect(cycle.reason).toBe("year_advanced");
  });

  it("moves the cycle to evaluating when the Director reads it", async () => {
    const cycle = seedPendingCycle();
    const result = await invoke("get_pending_director_cycle") as { pending: boolean; cycle: { status: string; id: string } };
    expect(result.pending).toBe(true);
    expect(result.cycle.id).toBe(cycle.id);
    expect(useGameStore.getState().director.currentCycle?.status).toBe("evaluating");
  });

  it("auto-closes the cycle on a matching mutation and rejects a second one", async () => {
    const cycle = seedPendingCycle();
    await invoke("get_pending_director_cycle");
    const first = await invoke("create_job_opportunity", {
      cycleId: cycle.id,
      opportunityType: "corporate",
      quality: "modest",
      rationale: "Skill growth made a corporate opening plausible.",
    }) as { ok: boolean; cycleOutcome?: string };
    expect(first.ok).toBe(true);
    expect(first.cycleOutcome).toBe("intervened");
    const stored = useGameStore.getState().director.currentCycle;
    expect(stored?.status).toBe("complete");
    expect(stored?.interventionTool).toBe("create_job_opportunity");
    expect(useGameStore.getState().pendingEvents[0]?.metadata.amount).toBeTypeOf("number");

    const second = await invoke("create_financial_event", {
      cycleId: cycle.id,
      eventKind: "expense",
      severity: "moderate",
      rationale: "A second move in the same cycle must be rejected.",
    }) as { ok: false; code: string };
    expect(second.ok).toBe(false);
    expect(second.code).toBe("DIRECTOR_CYCLE_ALREADY_RESOLVED");
  });

  it("supports observe-only completion", async () => {
    const cycle = seedPendingCycle();
    await invoke("get_pending_director_cycle");
    const result = await invoke("complete_director_cycle", {
      cycleId: cycle.id,
      outcome: "observe_only",
      summary: "No intervention warranted.",
    }) as { ok: boolean; cycleOutcome: string };
    expect(result.ok).toBe(true);
    expect(result.cycleOutcome).toBe("observe_only");
    expect(useGameStore.getState().director.currentCycle?.interventionTool).toBeUndefined();
  });

  it("returns structured errors for missing or unknown cycle ids", async () => {
    seedPendingCycle();
    const required = await invoke("create_job_opportunity", {
      opportunityType: "startup",
      quality: "modest",
      rationale: "Missing cycle binding.",
    }) as { ok: false; code: string };
    expect(required.code).toBe("DIRECTOR_CYCLE_REQUIRED");
    const unknown = await invoke("create_network_opportunity", {
      cycleId: "director-cycle-999",
      quality: "modest",
      rationale: "Wrong cycle.",
    }) as { ok: false; code: string };
    expect(unknown.code).toBe("DIRECTOR_CYCLE_NOT_FOUND");
  });

  it("does not expose a setLifeState mutation", () => {
    expect(allTools.some((tool) => tool.name.includes("set_") || tool.name.includes("company"))).toBe(false);
  });
});
