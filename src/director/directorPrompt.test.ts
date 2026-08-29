import { describe, expect, it } from "vitest";
import { directorPromptFor } from "./directorPrompt";

describe("director prompt", () => {
  it("tells ChatGPT the year, choices, cycle id, and one-shot rule", () => {
    const prompt = directorPromptFor(18, 28, ["take_corporate", "invest_skills", "save_aggressively"], "director-cycle-2");
    expect(prompt).toContain("ages 18 → 28");
    expect(prompt).toContain("corporate path");
    expect(prompt).toContain("director-cycle-2");
    expect(prompt).toContain("observe_only");
    expect(prompt).toContain("at most one");
    expect(prompt).not.toContain("setLifeState");
  });
});
