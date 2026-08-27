# Judge guide

## Five-minute inspection

1. Open the app and note the canonical Meridian Systems starting state.
2. Take several CEO actions: reject financing, hire an engineer, and invest in product.
3. Advance the quarter.
4. Resolve the external event that appears.
5. Open Director View.
6. Inspect the interpretation, CEO behavior bars, open budget, history, and actual WebMCP activity.
7. Refresh the browser and confirm the run persists.
8. Start a new run and choose a different strategy.

## What to look for

CEO actions change internal state through deterministic rules. The Director does not directly edit state; it creates a pending customer, competitor, employee, investor, or acquisition circumstance. The player's resolution becomes permanent history. The same starting company therefore supports different outcomes without a pre-authored decision tree.

The WebMCP registration is in `src/webmcp/registerTools.ts`. Read and mutation capabilities are listed in `src/webmcp/tools.ts`. The application intentionally has no arbitrary state setter.

## Demo line

“The engine defines what is possible. The human defines what they do. Through WebMCP, the AI defines how the world responds.”
