# VENTURE//SHIFT

**An adaptive business simulation powered by WebMCP**

VENTURE//SHIFT is a browser-based business simulation where the player leads an early-stage technology company while an AI Director controls the surrounding business environment through bounded WebMCP capabilities.

Traditional simulations frequently depend on predetermined scenarios and branching decision trees. VENTURE//SHIFT demonstrates a different architecture: developers define deterministic rules, objectives, state, and constraints, while an AI Director dynamically introduces valid situations based on the participant's actual decisions.

The business simulation is the reference implementation. The same interaction architecture can be generalized to simulation-heavy training domains such as cybersecurity exercises, incident response, leadership development, sales training, operations, emergency management, and workplace safety.

> The engine defines what is possible. The human decides what to do. The AI decides how the world responds.

## The problem

Scenario-based training is difficult to scale because meaningful simulations require designers to anticipate what users may do and author corresponding branches in advance. As scenarios grow, so does branching complexity, and repeated exercises can become predictable once participants recognize scripted paths.

VENTURE//SHIFT explores whether WebMCP can allow an AI agent to become a constrained scenario participant instead. Rules, scoring, and outcomes remain deterministic while the agent adapts the environment around the participant's decisions.

## Run locally

```bash
npm install
npm run dev
```

The production checks are:

```bash
npm test
npm run build
```

The app works without an AI-capable browser by using the local Director adapter. In a WebMCP-capable environment, the same handlers are registered imperatively at startup through the native `document.modelContext.registerTool()` API.

## How the loop works

1. Choose a CEO action such as hiring, product investment, financing, or cost reduction.
2. Advance the quarter. The engine applies payroll, revenue, product, morale, customer, and runway rules.
3. The Director reads structured state and may create one bounded external event.
4. Resolve the event and let the choice become permanent company history.
5. Toggle Director View to inspect behavior metrics, open threads, budget, interpretation, and actual tool calls.
6. End the run whenever you want and inspect a deterministic After Action Review built from the real state, decisions, and Director events.

There is intentionally no `setCompanyState` capability. The agent can create circumstances, but only the deterministic engine can calculate consequences.

## WebMCP surface

Read tools include `get_company_state`, `get_financial_state`, `get_team`, `get_customers`, `get_competitors`, `get_company_history`, `get_ceo_behavior`, `get_open_threads`, and `get_director_budget`.

Bounded Director tools include `create_competitor_move`, `introduce_customer_opportunity`, `trigger_employee_event`, `create_investor_offer`, and `create_acquisition_offer`.

## Why WebMCP

Without WebMCP, an agent must infer simulation state through pixels or indirect UI interaction. With WebMCP, the application exposes structured state and semantic capabilities, the agent creates a bounded situation, and the deterministic engine validates it and computes consequences.

WebMCP is not used merely as an automation mechanism. It is the interface through which the AI Director becomes a bounded participant inside the simulation.

## After Action Review

The simulation evaluates more than valuation. The AAR summarizes financial performance, growth, employee and customer outcomes, product execution, leadership behavior, critical decisions, and how the scenario evolved around the participant.

## Potential impact

Organizations rely on simulations for business education, leadership development, cybersecurity exercises, emergency response, safety training, operations, sales, and decision practice. VENTURE//SHIFT demonstrates an alternative architecture:

1. Developers define deterministic rules and objectives.
2. Participants make decisions inside the simulation.
3. WebMCP exposes structured state and bounded capabilities.
4. An AI Director adapts the scenario to those decisions.
5. Deterministic systems continue to calculate and score outcomes.

The result is a simulation that remains structured, measurable, and constrained while becoming more adaptive and replayable. This MVP demonstrates the architecture through a business simulation; it does not claim to implement every listed domain.

## Adaptive simulation

Rules remain trusted. Outcomes remain measurable. Scenarios become adaptive.

The simulation supplies reality. The human supplies decisions. The agent supplies emergence.

## License

MIT
