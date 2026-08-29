# LIFE//SHIFT

**Play your decisions before you live them.**

LIFE//SHIFT is an adaptive life simulation powered by WebMCP. The participant makes consequential decisions while a deterministic engine calculates direct tradeoffs and a bounded AI Director adapts the surrounding world.

Every participant starts as the same fictional 18-year-old. The participant advances in four chapters (18–28, 28–40, 40–50, 50–60). Each advance opens a Director Cycle in which an AI may observe the new state and introduce at most one justified external development.

The result is a simulation where the rules remain trusted and measurable while the scenario itself is not prewritten.

This is a fictional tradeoff simulation. It is not a prediction of anyone's future, financial advice, career advice, or a psychological assessment.

## The split

**The simulation supplies reality. The human supplies decisions. The agent supplies emergence.**

Developers author the rules. The participant authors the choices. The agent authors the circumstances.

Traditional simulations require designers to anticipate scenarios in advance. LIFE//SHIFT demonstrates an alternative: developers define rules, state, constraints, and capabilities, while WebMCP allows an AI participant to adapt the scenario to what the human actually does.

Life strategy is the reference experience because its decisions are universally understandable. The same runtime pattern can support leadership training, cybersecurity exercises, incident response, emergency management, sales training, and other decision environments.

## Run locally

```bash
npm install
npm run dev
```

Requires Node 20+. Tests: `npm test`. Production build: `npm run build`.

## How to play

1. Click **BEGIN LIFE**. Every run starts as the same fictional 18-year-old in Vesper Reach.
2. Make life decisions in human language. Hover for engine detail.
3. Click **LIVE 18–28** (then 28–40, 40–50, 50–60). The engine resolves that chapter, then opens a Director Cycle.
4. In ChatGPT with WebMCP, the agent reads `get_pending_director_cycle` and may intervene once. Without WebMCP, a local adapter uses the same tools.
5. At age 60, open **LIFE REVIEW**. Then **START ANOTHER LIFE**.

**Same beginning. Different decisions. Different life.**

## WebMCP

Reads: `get_life_state`, `get_life_history`, `get_decision_profile`, `get_open_threads`, `get_financial_state`, `get_career_state`, `get_world_state`, `get_available_opportunities`, `get_director_budget`, `get_pending_director_cycle`.

Mutations (require `cycleId`, consume Director Budget, at most one per cycle): `create_job_opportunity`, `create_career_setback`, `create_business_opportunity`, `create_financial_event`, `create_network_opportunity`, `create_housing_event`, `create_world_event`.

There is no `setLifeState`. Quality and severity enums are mapped to numbers by the engine.

See [docs/webmcp.md](docs/webmcp.md), [docs/architecture.md](docs/architecture.md), [docs/judging-guide.md](docs/judging-guide.md).
