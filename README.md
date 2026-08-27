# VENTURE//SHIFT

An AI-directed business simulation powered by WebMCP.

You are the CEO of Meridian Systems, an early-stage enterprise AI company. The deterministic simulation enforces finance, people, customers, product, and time. An AI Director observes the company through semantic WebMCP capabilities and creates bounded circumstances in the surrounding business world.

> The engine defines what is possible. The human defines what they do. Through WebMCP, the agent defines how the world responds.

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

The app works without an AI-capable browser by using the local Director adapter. In a WebMCP-capable environment, the same handlers are registered through `document.modelContext.registerTool`.

## How the loop works

1. Choose a CEO action such as hiring, product investment, financing, or cost reduction.
2. Advance the quarter. The engine applies payroll, revenue, product, morale, customer, and runway rules.
3. The Director reads structured state and may create one bounded external event.
4. Resolve the event and let the choice become permanent company history.
5. Toggle Director View to inspect behavior metrics, open threads, budget, interpretation, and actual tool calls.

There is intentionally no `setCompanyState` capability. The agent can create circumstances, but only the deterministic engine can calculate consequences.

## WebMCP surface

Read tools include `get_company_state`, `get_financial_state`, `get_team`, `get_customers`, `get_competitors`, `get_company_history`, `get_ceo_behavior`, `get_open_threads`, and `get_director_budget`.

Bounded Director tools include `create_competitor_move`, `introduce_customer_opportunity`, `trigger_employee_event`, `create_investor_offer`, and `create_acquisition_offer`.

## Broader direction

The same interaction architecture can support executive training, incident response, cybersecurity exercises, supply-chain planning, workforce training, and digital twins. This MVP demonstrates the architecture through a company strategy game; it does not claim to implement those domains.

## License

MIT
