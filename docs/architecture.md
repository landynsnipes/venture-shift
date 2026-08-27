# Architecture

VENTURE//SHIFT has three deliberately separated layers:

```mermaid
flowchart LR
  Human[CEO] --> Actions[Player Actions]
  Actions --> Engine[Deterministic Engine]
  Engine --> State[Game State]
  State --> UI[Application UI]
  State --> Reads[WebMCP Reads]
  Reads --> Director[AI Director]
  Director --> Mutations[Bounded WebMCP Mutations]
  Mutations --> Engine
```

The engine is pure TypeScript logic. It calculates payroll, recurring revenue, burn, runway, customer health, product quality, technical debt, morale, valuation, scoring, and terminal states. It never trusts model-generated numbers.

The application store is the orchestration boundary. UI actions call engine functions, WebMCP handlers call the same state transition functions, and persistence serializes the game state to localStorage.

Rules, objectives, legal actions, scoring, state transitions, constraints, and safety boundaries are deterministic. Scenario progression is adaptive: the Director chooses which valid situation emerges, when existing actors become relevant, and how open threads evolve in response to the participant's history.

The local Director adapter exists only for development and demos when WebMCP is unavailable. It uses the same capability handlers and is clearly identified in the UI; it is not a replacement for the native WebMCP integration. Native registration begins at application startup with `document.modelContext.registerTool()`.
