# Architecture

LIFE//SHIFT is an Adaptive Simulation Runtime. The playable scenario is a fictional life from age 18 to 28. The platform is not limited to that domain.

```mermaid
flowchart TD
  human[Human]
  engine[DeterministicEngine]
  cycle[DirectorCycle]
  webmcp[WebMCP]
  director[AIDirector]
  world[EvolvingWorld]
  human -->|"life decisions"| engine
  engine -->|"rules scoring state truth"| cycle
  cycle -->|"pending world evaluation"| webmcp
  webmcp -->|"structured context plus bounded capabilities"| director
  director -->|"observe or intervene once"| world
  world -->|"new circumstances"| human
```

Invariant: a Director Cycle can produce zero or one world intervention. Never more.

The engine is pure TypeScript. It calculates income, living cost, debt, net worth, skills, career, network, freedom, stability, wellbeing, action eligibility, and Life Review. It never trusts model-generated numbers. The AI cannot set those metrics and cannot type a salary.

After Advance 1 Year, the engine opens `director.currentCycle` with status `pending` and `reason: year_advanced`. `get_pending_director_cycle` moves it to `evaluating`. A matching mutation auto-completes as INTERVENED. `complete_director_cycle` with `observe_only` completes as OBSERVE ONLY. Completed cycles are stored in `cycleHistory` (cap 20).

The local Director adapter exists only when WebMCP is unavailable. It uses the same cycle API. Native registration is `document.modelContext.registerTool()` at startup. The UI does not fake ChatGPT auto-invocation: DIRECTOR EVALUATING appears only after the pending cycle is read.
