import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../../store/useStore";

// Simple console icon using initials — no icon library dependency
function ConsoleIcon({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className="w-8 h-8 flex items-center justify-center rounded bg-bg-secondary text-xs font-retro text-accent-purple shrink-0">
      {initials}
    </span>
  );
}

export default function Sidebar() {
  const { systems } = useStore();
  const navigate = useNavigate();
  const { systemId } = useParams<{ systemId?: string }>();

  return (
    <aside className="w-56 bg-bg-sidebar border-r border-border-subtle flex flex-col h-full shrink-0">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-border-subtle">
        <span className="font-retro text-sm neon-text-purple tracking-wider">
          EMU<span className="text-accent-cyan neon-text-cyan">DASH</span>
        </span>
      </div>

      {/* System list */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {systems.length === 0 && (
          <p className="text-text-dim text-xs px-2 py-4">
            No systems configured.
            <br />
            Go to Settings to add one.
          </p>
        )}
        {systems.map((system) => {
          const active = system.id === systemId;
          return (
            <button
              key={system.id}
              onClick={() => navigate(`/system/${system.id}`)}
              className={[
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all duration-150 text-left",
                active
                  ? "bg-accent-purple/10 text-accent-purple neon-border-purple"
                  : "text-text-muted hover:bg-bg-card hover:text-text-primary",
              ].join(" ")}
            >
              <ConsoleIcon name={system.name} />
              <span className="truncate">{system.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Settings link */}
      <div className="px-2 py-3 border-t border-border-subtle">
        <button
          onClick={() => navigate("/settings")}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-text-muted hover:bg-bg-card hover:text-text-primary transition-colors"
        >
          <span className="text-base">⚙</span>
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
