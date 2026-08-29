# Testing

Run `npm test` for deterministic engine tests and `npm run build` for type-checking and production compilation.

The engine suite covers the identical Age 18 start, corporate vs startup deltas, four-chapter progression (18–28–40–50–60), Director Cycle opening, blocked advance during pending events, quality-to-income mapping, unlock thresholds, age-60 Life Review, and Run A / Run B divergence.

The WebMCP suite covers bounded schemas (no salary field), cycle-bound mutations, observe-only completion, structured rejection codes, and the absence of `setLifeState`.

Native ChatGPT / Chrome acceptance (WebMCP connected):

1. BEGIN LIFE → one work, growth, and life choice → **LIVE 18–28** → world responding + copyable Director prompt.
2. Agent calls `get_pending_director_cycle` → UI DIRECTOR EVALUATING.
3. One mutation with matching `cycleId` → INTERVENED → NEW DEVELOPMENT.
4. Second mutation with same `cycleId` returns `DIRECTOR_CYCLE_ALREADY_RESOLVED`.
5. On a later chapter, `complete_director_cycle` observe-only.

Manual checks:

1. Refresh preserves the run (`life-shift-game`, version 4).
2. START ANOTHER LIFE returns the canonical Age 18 seed.
3. Director View shows real tool activity.
4. Quiet chapters, opportunities, and setbacks are all possible.
5. Life Review matches history. Replay immediately.
6. Two career cards cannot stay selected in the same chapter.
