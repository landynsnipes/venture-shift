# WebMCP contract

Registration is in `src/webmcp/registerTools.ts` via `document.modelContext.registerTool()`. When unavailable, `localDirectorAdapter.invoke` uses the same handlers.

## Cycle protocol

Advancing one chapter opens a Director Cycle. The agent should:

1. Call `get_pending_director_cycle` — marks the cycle `evaluating` and returns `cycle.id`.
2. Read life state, history, decision profile, threads, finances, career, world, available actions, and Director Budget.
3. Either invoke **one** mutation with that `cycleId`, or call `complete_director_cycle` with `outcome: "observe_only"`.

Mutations auto-close the cycle. Do not call `complete_director_cycle` after a mutation.

Structured errors:

- `DIRECTOR_CYCLE_REQUIRED`
- `DIRECTOR_CYCLE_NOT_FOUND`
- `DIRECTOR_CYCLE_WRONG_TURN`
- `DIRECTOR_CYCLE_ALREADY_RESOLVED`
- `DIRECTOR_BUDGET_INSUFFICIENT`

## Read capabilities

- `get_life_state`
- `get_life_history`
- `get_decision_profile`
- `get_open_threads`
- `get_financial_state`
- `get_career_state`
- `get_world_state`
- `get_available_opportunities`
- `get_director_budget`

## Director capabilities

- `get_pending_director_cycle`
- `complete_director_cycle`
- `create_job_opportunity`
- `create_career_setback`
- `create_business_opportunity`
- `create_financial_event`
- `create_network_opportunity`
- `create_housing_event`
- `create_world_event`

Mutations require `cycleId` and `rationale`. Job and financial tools take quality or severity enums; the engine maps them to dollars. `create_world_event` is expensive and may move exactly one world dimension one notch. There is no `setLifeState`.
