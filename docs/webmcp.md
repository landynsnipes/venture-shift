# WebMCP contract

Registration is intentionally direct and discoverable in `src/webmcp/registerTools.ts`.

When `document.modelContext.registerTool` is available, every tool in `src/webmcp/tools.ts` is registered with a name, description, schema, read-only annotation, and executable handler. When it is unavailable, `localDirectorAdapter.invoke` exposes the same handler surface for local development.

## Read capabilities

- `get_company_state`
- `get_financial_state`
- `get_team`
- `get_customers`
- `get_competitors`
- `get_company_history`
- `get_ceo_behavior`
- `get_open_threads`
- `get_director_budget`

## Director capabilities

- `create_competitor_move`
- `introduce_customer_opportunity`
- `trigger_employee_event`
- `create_investor_offer`
- `create_acquisition_offer`

Mutation handlers validate input, referenced entities, budget, and event legality. They create pending events and history entries; they do not directly assign cash, revenue, valuation, behavior, or ownership. Player choices resolve those events through the deterministic engine.

The system intentionally does not expose arbitrary state patches or `setCompanyState`.
