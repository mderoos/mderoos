import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { useStore } from "../../store/useStore";
import GameCard from "../GameCard/GameCard";
import GameDetail from "../GameDetail/GameDetail";
import type { Game } from "../../types";

export default function GameGrid() {
  const { systemId } = useParams<{ systemId: string }>();
  const { systems, games, setGames, selectedGame, setSelectedGame } = useStore();
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const system = systems.find((s) => s.id === systemId);
  const allGames: Game[] = systemId ? (games[systemId] ?? []) : [];
  const filtered = filter.trim()
    ? allGames.filter((g) =>
        g.title.toLowerCase().includes(filter.toLowerCase())
      )
    : allGames;

  useEffect(() => {
    if (!systemId) return;
    setFilter("");
    setLoading(true);
    setError(null);
    invoke<Game[]>("get_games", { systemId })
      .then((g) => setGames(systemId, g))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [systemId]);

  if (!system) {
    return (
      <div className="flex items-center justify-center h-full text-text-dim text-sm">
        System not found.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-4 px-6 py-4 border-b border-border-subtle bg-bg-secondary/40">
        <h1 className="text-base font-semibold text-text-primary shrink-0">
          {system.name}
        </h1>
        <span className="text-text-dim text-sm">
          {allGames.length} games
        </span>
        <input
          type="search"
          placeholder="Search…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="ml-auto w-56 bg-bg-card border border-border-subtle rounded-lg px-3 py-1.5
                     text-sm text-text-primary placeholder-text-dim focus:outline-none
                     focus:border-accent-purple transition-colors"
        />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5">
        {loading && (
          <div className="flex items-center justify-center h-full text-text-dim text-sm">
            Loading…
          </div>
        )}
        {error && (
          <div className="text-red-400 text-sm p-4 bg-red-900/20 rounded-lg">
            {error}
          </div>
        )}
        {!loading && !error && allGames.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
            <p className="text-text-dim text-sm">No games found for {system.name}.</p>
            <p className="text-text-dim text-xs">
              Go to Settings and click "Scan ROMs" for this system.
            </p>
          </div>
        )}
        {!loading && !error && allGames.length > 0 && (
          <>
            {filtered.length === 0 ? (
              <p className="text-text-dim text-sm">No games match "{filter}".</p>
            ) : (
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
                }}
              >
                {filtered.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    onClick={() => setSelectedGame(game)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail panel */}
      {selectedGame && selectedGame.system_id === systemId && (
        <GameDetail
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
        />
      )}
    </div>
  );
}
