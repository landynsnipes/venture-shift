import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { applyPlayerAction, advanceQuarter, endSimulation, resolveEvent } from "../game/engine";
import { createInitialState } from "../game/initialState";
import type { DirectorAction, GameEvent, GameState, PlayerAction } from "../game/types";

interface GameStore extends GameState {
  view: "ceo" | "director";
  toolActivity: DirectorAction[];
  setView: (view: "ceo" | "director") => void;
  playerAction: (action: PlayerAction) => void;
  advance: () => void;
  resolve: (eventId: string, choiceId: string) => void;
  end: () => void;
  addEvent: (event: GameEvent) => void;
  recordTool: (action: DirectorAction) => void;
  updateInterpretation: (interpretation: string) => void;
  reset: () => void;
}

const initial = createInitialState();

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      ...initial,
      view: "ceo",
      toolActivity: [],
      setView: (view) => set({ view }),
      playerAction: (action) => set((state) => {
        const { view, toolActivity, setView, playerAction, advance, resolve, end, addEvent, recordTool, updateInterpretation, reset, ...game } = state;
        return { ...applyPlayerAction(game, action), view, toolActivity };
      }),
      advance: () => set((state) => {
        const { view, toolActivity, setView, playerAction, advance, resolve, end, addEvent, recordTool, updateInterpretation, reset, ...game } = state;
        return { ...advanceQuarter(game), view, toolActivity };
      }),
      resolve: (eventId, choiceId) => set((state) => {
        const { view, toolActivity, setView, playerAction, advance, resolve, end, addEvent, recordTool, updateInterpretation, reset, ...game } = state;
        return { ...resolveEvent(game, eventId, choiceId), view, toolActivity };
      }),
      end: () => set((state) => {
        const { view, toolActivity, setView, playerAction, advance, resolve, end, addEvent, recordTool, updateInterpretation, reset, ...game } = state;
        return { ...endSimulation(game), view, toolActivity };
      }),
      addEvent: (event) => set((state) => ({ pendingEvents: [event, ...state.pendingEvents] })),
      recordTool: (action) => set((state) => ({
        toolActivity: [action, ...state.toolActivity].slice(0, 30),
        director: {
          ...state.director,
          recentActions: [action, ...state.director.recentActions].slice(0, 20),
          lastCycleStatus: action.result === "success" ? "updated" : state.director.lastCycleStatus,
        },
      })),
      updateInterpretation: (interpretation) => set((state) => ({ director: { ...state.director, interpretation } })),
      reset: () => set({ ...createInitialState(), view: "ceo", toolActivity: [] }),
    }),
    {
      name: "venture-shift-game",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        const { view, toolActivity, ...game } = state;
        return game;
      },
      merge: (persisted, current) => ({ ...current, ...(persisted as Partial<GameStore>), view: "ceo", toolActivity: [] }),
    },
  ),
);
