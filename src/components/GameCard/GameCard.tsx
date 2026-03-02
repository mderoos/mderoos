import { convertFileSrc } from "@tauri-apps/api/core";
import type { Game } from "../../types";

interface Props {
  game: Game;
  onClick: () => void;
}

export default function GameCard({ game, onClick }: Props) {
  const coverSrc = game.cover_path ? convertFileSrc(game.cover_path) : null;

  return (
    <button
      onClick={onClick}
      className="group relative rounded-lg overflow-hidden bg-bg-card shadow-card
                 transition-all duration-200 hover:scale-[1.04] hover:shadow-cardHover
                 focus:outline-none focus:ring-2 focus:ring-accent-purple text-left"
    >
      {/* Cover image */}
      <div className="aspect-[3/4] w-full">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={game.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full cover-placeholder flex items-end p-3">
            <span className="text-xs font-retro text-accent-cyan/60 leading-tight break-words line-clamp-3">
              {game.title}
            </span>
          </div>
        )}
      </div>

      {/* Title overlay on hover */}
      <div
        className="absolute inset-0 flex items-end bg-gradient-to-t from-black/80 via-black/0 to-transparent
                      opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-2"
      >
        <span className="text-xs text-white font-medium line-clamp-2 leading-tight">
          {game.title}
        </span>
      </div>

      {/* Play count badge */}
      {game.play_count > 0 && (
        <span className="absolute top-1.5 right-1.5 bg-accent-purple/80 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
          ▶ {game.play_count}
        </span>
      )}
    </button>
  );
}
