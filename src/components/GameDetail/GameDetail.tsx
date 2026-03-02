import { useState } from "react";
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { useStore } from "../../store/useStore";
import type { Game, ScraperResult } from "../../types";

interface Props {
  game: Game;
  onClose: () => void;
}

export default function GameDetail({ game, onClose }: Props) {
  const { updateGame } = useStore();
  const [launching, setLaunching] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const coverSrc = game.cover_path ? convertFileSrc(game.cover_path) : null;

  async function handleLaunch() {
    setLaunching(true);
    setError(null);
    try {
      await invoke("launch_game", { gameId: game.id });
      setStatusMsg("Launched!");
      setTimeout(() => setStatusMsg(null), 2000);
    } catch (e) {
      setError(String(e));
    } finally {
      setLaunching(false);
    }
  }

  async function handleScrape() {
    setScraping(true);
    setError(null);
    setStatusMsg(null);
    try {
      const result = await invoke<ScraperResult>("scrape_game", {
        gameId: game.id,
        title: game.title,
      });

      if (result.igdb_id != null) {
        // Merge scraped data into local game object
        const updated: Game = {
          ...game,
          igdb_id: result.igdb_id,
          cover_path: result.cover_path ?? game.cover_path,
          release_year: result.release_year ?? game.release_year,
          description: result.description ?? game.description,
          title: result.title ?? game.title,
        };
        updateGame(updated);
        setStatusMsg("Metadata updated!");
      } else {
        setStatusMsg("No results found on IGDB.");
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setScraping(false);
      setTimeout(() => setStatusMsg(null), 3000);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-bg-modal rounded-xl shadow-card w-full max-w-2xl mx-4 flex overflow-hidden animate-slideUp max-h-[90vh]">
        {/* Cover */}
        <div className="w-48 shrink-0 bg-bg-secondary">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={game.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full cover-placeholder min-h-[280px] flex items-center justify-center">
              <span className="text-text-dim text-xs font-retro text-center p-4 break-words">
                {game.title}
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 flex flex-col p-5 overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-lg font-semibold text-text-primary leading-snug">
                {game.title}
              </h2>
              {game.release_year && (
                <span className="text-sm text-text-muted">{game.release_year}</span>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-text-dim hover:text-text-primary text-xl leading-none mt-0.5"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {/* Description */}
          {game.description ? (
            <p className="text-sm text-text-muted leading-relaxed mb-4 flex-1">
              {game.description}
            </p>
          ) : (
            <p className="text-sm text-text-dim italic mb-4 flex-1">
              No description. Click "Scrape metadata" to fetch from IGDB.
            </p>
          )}

          {/* Stats */}
          <div className="flex gap-4 text-xs text-text-dim mb-5">
            <span>▶ Played {game.play_count}×</span>
            {game.last_played && (
              <span>Last: {game.last_played.slice(0, 10)}</span>
            )}
          </div>

          {/* Status / error */}
          {error && (
            <p className="text-red-400 text-xs mb-3 bg-red-900/20 p-2 rounded">
              {error}
            </p>
          )}
          {statusMsg && !error && (
            <p className="text-accent-cyan text-xs mb-3">{statusMsg}</p>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={handleLaunch}
              disabled={launching}
              className="flex-1 py-2.5 bg-accent-purple hover:bg-accent-purpleDim disabled:opacity-50
                         text-white font-semibold rounded-lg shadow-neon transition-all duration-150
                         text-sm disabled:cursor-not-allowed"
            >
              {launching ? "Launching…" : "▶  Launch"}
            </button>
            <button
              onClick={handleScrape}
              disabled={scraping}
              className="px-4 py-2.5 border border-border-accent text-accent-purple hover:bg-accent-purple/10
                         disabled:opacity-50 rounded-lg transition-colors text-sm disabled:cursor-not-allowed"
            >
              {scraping ? "…" : "Scrape"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
