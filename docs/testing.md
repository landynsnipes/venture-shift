# Testing

Run `npm test` for deterministic engine tests and `npm run build` for type-checking and production compilation.

The engine suite covers payroll, customer revenue, product investment, behavior deltas, quarter progression, budget regeneration, derived runway, blocking progression while an event is pending, and deterministic After Action Review generation.

Manual checks:

1. Refresh the browser and confirm company state remains.
2. Use New Run and confirm the canonical seed returns.
3. Advance quarters and confirm the actual tool activity appears in Director View.
4. Resolve employee, customer, investor, and acquisition event choices.
5. Confirm invalid IDs and insufficient Director Budget are rejected by tool handlers.
6. Run one product-focused bootstrapped path, one capital-funded growth path, and one cost-disciplined path from the same seed.
7. End an active run, confirm the AAR uses real history and Director events, refresh, and confirm the AAR persists.
8. Confirm a bankruptcy and accepted acquisition both generate the appropriate AAR outcome.
