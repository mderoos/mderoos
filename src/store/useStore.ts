import { create } from "zustand";
import type { Game, SystemConfig, Config } from "../types";

interface AppStore {
  // Config
  config: Config | null;
  setConfig: (config: Config) => void;

  // Systems (derived from config for convenience)
  systems: SystemConfig[];
  setSystems: (systems: SystemConfig[]) => void;

  // Selected system
  selectedSystemId: string | null;
  setSelectedSystemId: (id: string | null) => void;

  // Games per system
  games: Record<string, Game[]>;
  setGames: (systemId: string, games: Game[]) => void;
  updateGame: (game: Game) => void;

  // Selected game (for detail panel)
  selectedGame: Game | null;
  setSelectedGame: (game: Game | null) => void;
}

export const useStore = create<AppStore>((set) => ({
  config: null,
  setConfig: (config) =>
    set({ config, systems: config.systems }),

  systems: [],
  setSystems: (systems) => set({ systems }),

  selectedSystemId: null,
  setSelectedSystemId: (id) => set({ selectedSystemId: id, selectedGame: null }),

  games: {},
  setGames: (systemId, games) =>
    set((state) => ({ games: { ...state.games, [systemId]: games } })),
  updateGame: (game) =>
    set((state) => {
      const systemGames = state.games[game.system_id] ?? [];
      const updated = systemGames.map((g) => (g.id === game.id ? game : g));
      const selectedGame =
        state.selectedGame?.id === game.id ? game : state.selectedGame;
      return {
        games: { ...state.games, [game.system_id]: updated },
        selectedGame,
      };
    }),

  selectedGame: null,
  setSelectedGame: (game) => set({ selectedGame: game }),
}));
