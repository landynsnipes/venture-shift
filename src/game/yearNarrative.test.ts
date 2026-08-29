import { describe, expect, it } from "vitest";
import { buildLifeReview } from "./engine";
import { createInitialState } from "./initialState";
import { applyPlayerAction } from "./engine";
import { buildYearUnfolded, situationLines, trajectoryFor } from "./yearNarrative";

describe("player-facing year narrative", () => {
  it("starts Age 18 on an OPEN trajectory with human situation lines", () => {
    const start = createInitialState();
    expect(trajectoryFor(start)).toBe("OPEN");
    expect(situationLines(start).join(" ")).toMatch(/career|Money is tight|freedom/i);
  });

  it("writes a year-unfolded paragraph from the actual choices", () => {
    const before = createInitialState();
    let after = applyPlayerAction(before, "take_corporate");
    after = applyPlayerAction(after, "invest_skills");
    const text = buildYearUnfolded(before, after, ["take_corporate", "invest_skills"]);
    expect(text).toMatch(/corporate/i);
    expect(text).toMatch(/skills/i);
  });

  it("gives the Life Review a public descriptor and tagline", () => {
    const review = buildLifeReview(applyPlayerAction(createInitialState(), "join_startup"), "user_ended");
    expect(review.descriptor).toBeTruthy();
    expect(review.tagline).toMatch(/life|stability|options|skill/i);
  });
});
