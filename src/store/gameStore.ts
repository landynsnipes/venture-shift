import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { advanceYear, completeLife, resolveEvent, selectYearAction } from "../game/engine";
import { createInitialState } from "../game/initialState";
import { beatFromChoices, buildYearUnfolded, choiceBeatFor, yearChanges } from "../game/yearNarrative";
import type { YearResolution } from "../game/yearNarrative";
import type { DirectorAction, GameEvent, GameState, PlayerAction } from "../game/types";

interface GameStore extends GameState {
  view: "life" | "director";
  toolActivity: DirectorAction[];
  hasBegun: boolean;
  yearResolution: YearResolution | null;
  setView: (view: "life" | "director") => void;
  beginScenario: () => void;
  playerAction: (action: PlayerAction) => void;
  advance: () => void;
  dismissResolution: () => void;
  resolve: (eventId: string, choiceId: string) => void;
  end: () => void;
  addEvent: (event: GameEvent) => void;
  recordTool: (action: DirectorAction) => void;
  updateInterpretation: (interpretation: string) => void;
  reset: () => void;
}

const strip = (state: GameStore) => {
  const { view: _view, toolActivity: _activity, hasBegun: _begun, yearResolution: _yr, setView: _sv, beginScenario: _bs, playerAction: _pa, advance: _ad, dismissResolution: _dr, resolve: _rs, end: _end, addEvent: _ae, recordTool: _rt, updateInterpretation: _ui, reset: _reset, ...game } = state;
  return game;
};

const initial = createInitialState();

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      ...initial,
      view: "life",
      toolActivity: [],
      hasBegun: false,
      yearResolution: null,
      setView: (view) => set({ view }),
      beginScenario: () => set({ hasBegun: true }),
      playerAction: (action) => set((state) => ({ ...selectYearAction(strip(state), action), view: state.view, toolActivity: state.toolActivity, hasBegun: true, yearResolution: state.yearResolution })),
      advance: () => set((state) => {
        const before = strip(state);
        const choices = [...before.yearActions];
        const fromAge = before.time.age;
        const next = advanceYear(before);
        if (next === before) return state;
        const yearStart = before.yearBaseline ?? before;
        return {
          ...next,
          view: state.view,
          toolActivity: state.toolActivity,
          hasBegun: true,
          yearResolution: {
            fromAge,
            toAge: next.time.age,
            choices,
            beats: choices.map((choice) => choiceBeatFor(choice, yearStart.context.skillInvestCount ?? 0, yearStart.context.saveYearCount ?? 0)),
            changes: yearChanges(yearStart, next),
            unfolded: buildYearUnfolded(yearStart, next, choices),
          },
          yearMarks: [...(before.yearMarks ?? []), { age: fromAge, beat: beatFromChoices(choices) }],
        };
      }),
      dismissResolution: () => set({ yearResolution: null }),
      resolve: (eventId, choiceId) => set((state) => ({ ...resolveEvent(strip(state), eventId, choiceId), view: state.view, toolActivity: state.toolActivity, hasBegun: true, yearResolution: state.yearResolution })),
      end: () => set((state) => ({ ...completeLife(strip(state)), view: state.view, toolActivity: state.toolActivity, hasBegun: true, yearResolution: null })),
      addEvent: (event) => set((state) => ({ pendingEvents: [event, ...state.pendingEvents] })),
      recordTool: (action) => set((state) => ({
        toolActivity: [action, ...state.toolActivity].slice(0, 30),
        director: {
          ...state.director,
          recentActions: [action, ...state.director.recentActions].slice(0, 20),
        },
      })),
      updateInterpretation: (interpretation) => set((state) => ({ director: { ...state.director, interpretation } })),
      reset: () => set({ ...createInitialState(), view: "life", toolActivity: [], hasBegun: false, yearResolution: null, review: undefined }),
    }),
    {
      name: "life-shift-game",
      version: 4,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const { view: _view, toolActivity: _activity, yearResolution: _yr, ...game } = state;
        return game;
      },
      merge: (persisted, current) => {
        const saved = persisted as Partial<GameStore> | undefined;
        if (!saved?.life || saved.version !== "4.0.0") {
          return { ...current, view: "life", toolActivity: [], hasBegun: false };
        }
        const director = saved.director
          ? {
              budget: saved.director.budget ?? 100,
              maxBudget: saved.director.maxBudget ?? 100,
              currentCycle: saved.director.currentCycle,
              cycleHistory: saved.director.cycleHistory ?? [],
              recentActions: saved.director.recentActions ?? [],
              interpretation: saved.director.interpretation,
            }
          : current.director;
        return {
          ...current,
          ...saved,
          director,
          view: "life",
          toolActivity: [],
          hasBegun: saved.hasBegun ?? Boolean(saved.time && saved.time.age > 18),
          yearActions: saved.yearActions ?? [],
          yearBaseline: saved.yearBaseline ?? current.yearBaseline,
          yearMarks: saved.yearMarks ?? [],
          context: saved.context
            ? {
                ...saved.context,
                skillInvestCount: saved.context.skillInvestCount ?? 0,
                saveYearCount: saved.context.saveYearCount ?? 0,
              }
            : current.context,
          yearResolution: null,
        };
      },
    },
  ),
);
