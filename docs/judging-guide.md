# Judge guide

## Five-minute inspection

1. Open the app. Hook: **Play your decisions before you live them.** Click **BEGIN LIFE**.
2. Confirm the canonical Age 18 start: $3K cash, $24K income, service work, **Vesper Reach**. Make one work, one growth, and one life choice (invest in skills, join a startup — or the opposite: corporate path and save).
3. Click **LIVE 18–28**. Confirm the chapter unfolds, then THE WORLD IS RESPONDING. Copy the ChatGPT prompt if WebMCP is connected. The UI must not claim DIRECTOR EVALUATING until a WebMCP agent reads the pending cycle.
4. In a WebMCP-capable ChatGPT session, paste the prompt. The agent calls `get_pending_director_cycle`. The UI should switch to DIRECTOR EVALUATING.
5. The agent reads life/history/profile/threads/finances/career/world/budget, then either one mutation with matching `cycleId` or `complete_director_cycle` observe-only.
6. Confirm NEW DEVELOPMENT or a quiet chapter. A second mutation with the same `cycleId` must return `DIRECTOR_CYCLE_ALREADY_RESOLVED`.
7. Open Director View: cycle panel, Why WebMCP copy, decision profile, budget, actual tool activity.
8. Continue **28–40**, **40–50**, **50–60**, or END EARLY. Confirm Life Review uses real history. **START ANOTHER LIFE**.
9. Refresh: the run persists. Old saves must not load (`life-shift-game` persist key, version 4).

## Divergence proof

Same Age 18 state, same rules, same WebMCP capabilities. Four chapters, not yearly hops.

- Run A: corporate path, skills, aggressive saving, later home. Expect higher stability, financial discipline, housing thread.
- Run B: startup, side project, relocation, high autonomy. Expect higher variance, entrepreneurial thread, different Director circumstances.

If both runs produce causally defensible but different Director histories, the architecture is proven.

## Demo line

“What if you could play your decisions before you lived them?”

Then: “Every time the human lives a chapter, deterministic consequences resolve and a bounded Director turn opens for the AI.”

Close: **Same beginning. Different decisions. Different life.**
