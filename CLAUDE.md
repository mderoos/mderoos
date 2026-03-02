# CLAUDE.md

This file provides guidance to AI assistants (Claude Code and similar tools) working in this repository.

---

## Project: EmuDash

EmuDash is a **portable, local-only retro game launcher** for Windows (cross-platform later).
It manages ROM libraries, scrapes metadata and cover art via the IGDB API, and launches games
through RetroArch (or any other configurable emulator).

**Stack:** Tauri 2 · Rust backend · React 18 · TypeScript · Vite · Tailwind CSS · SQLite (rusqlite)

---

## Repository Structure

```
mderoos/
├── CLAUDE.md                        # This file
├── .gitignore
├── index.html                       # Vite entry point
├── package.json
├── vite.config.ts                   # Vite: dev server on port 1420
├── tsconfig.json
├── tsconfig.node.json
├── tailwind.config.ts               # Retrowave colour theme
├── postcss.config.js
│
├── src/                             # React / TypeScript frontend
│   ├── main.tsx                     # ReactDOM entry
│   ├── App.tsx                      # Router + layout
│   ├── vite-env.d.ts
│   ├── types/
│   │   └── index.ts                 # Game, SystemConfig, EmulatorConfig, Config, …
│   ├── store/
│   │   └── useStore.ts              # Zustand global state
│   ├── styles/
│   │   └── theme.css                # Tailwind base + scrollbar + neon utilities
│   └── components/
│       ├── Sidebar/Sidebar.tsx      # System list + Settings link
│       ├── GameGrid/GameGrid.tsx    # Grid of game cards per system
│       ├── GameCard/GameCard.tsx    # Cover art card with hover glow
│       ├── GameDetail/GameDetail.tsx # Modal: details, launch, scrape
│       └── Settings/Settings.tsx   # Configure systems, emulators, IGDB key
│
└── src-tauri/                       # Rust / Tauri backend
    ├── Cargo.toml
    ├── build.rs
    ├── tauri.conf.json              # Window config, asset protocol, no bundle
    ├── capabilities/
    │   └── default.json            # Tauri 2 capability declarations
    └── src/
        ├── main.rs                 # Windows subsystem flag + run()
        ├── lib.rs                  # AppState, command registration, setup hook
        ├── config.rs               # Config struct, load/save from config.json
        ├── db.rs                   # SQLite: Game CRUD via rusqlite
        ├── rom_scanner.rs          # Scan folder → upsert games into DB
        ├── igdb.rs                 # IGDB OAuth2 + metadata + cover download
        └── emulator.rs             # Launch emulator via std::process::Command
```

---

## Development Commands

```bash
# Install frontend dependencies (one-time, after cloning)
npm install

# Start Tauri dev mode (hot-reload UI + Rust recompile on save)
npm run tauri dev

# Build portable Windows binary (no installer)
npm run tauri build
# Output: src-tauri/target/release/emudash.exe

# Type-check TypeScript without building
npx tsc --noEmit

# Build Vite frontend only (no Tauri)
npm run build
```

> **Prerequisites:** Node >= 18, Rust >= 1.77 (stable), Cargo.
> Install Rust: https://rustup.rs

---

## Architecture Overview

### IPC: Tauri Commands

The frontend calls Rust via `invoke()` from `@tauri-apps/api/core`.
All commands return `Result<T, String>`.

| Command | Rust file | Description |
|---|---|---|
| `load_config` | `config.rs` | Read `config.json` next to the exe |
| `save_config` | `config.rs` | Write `config.json` |
| `scan_roms` | `rom_scanner.rs` | Scan folder, insert games into DB |
| `get_games` | `db.rs` | Get all games for a system from DB |
| `update_game_metadata` | `db.rs` | Persist scraped metadata to DB |
| `scrape_game` | `igdb.rs` | IGDB fetch + cover download + DB update |
| `launch_game` | `emulator.rs` | Spawn emulator process |

### Data Flow

```
App startup
  → invoke("load_config")       // systems + emulators from config.json
  → setSystems(config.systems)  // populates Sidebar

User selects system
  → invoke("get_games", {systemId})  // reads SQLite
  → setGames(systemId, games)        // populates GameGrid

User clicks "Scan ROMs" (Settings)
  → invoke("scan_roms", {systemId, path, extensions})
  → DB upserts new game rows

User opens a game card → GameDetail modal
  → "Launch" → invoke("launch_game", {gameId})
  → "Scrape"  → invoke("scrape_game", {gameId, title})
               → cover saved to ./data/covers/<igdb_id>.jpg
               → DB updated, Zustand store updated
```

### Portability

All runtime files are stored **next to the executable** (not in AppData):

| Path | Contents |
|---|---|
| `./config.json` | Systems, emulators, IGDB credentials |
| `./data/emudash.db` | SQLite game database |
| `./data/covers/` | Downloaded cover images (JPEG) |

To move EmuDash to another machine: copy the whole folder.
These paths are excluded from git via `.gitignore`.

---

## UI Design System

**Theme:** Dark retrowave with neon accents.

| Token | Value | Usage |
|---|---|---|
| `bg-bg-primary` | `#0d0d0d` | App background |
| `bg-bg-sidebar` | `#161616` | Sidebar |
| `bg-bg-card` | `#1a1a1a` | Game cards, inputs |
| `accent-purple` | `#b44fff` | Primary accent, active state |
| `accent-cyan` | `#00e5ff` | Secondary accent, logo |
| `shadow-neon` | purple glow | Launch button |
| `shadow-cardHover` | purple outline | Hovered game card |

Font: **Inter** (UI) · **Press Start 2P** (logo only, via Google Fonts).

Cover images are loaded via `convertFileSrc()` from `@tauri-apps/api/core`
which converts local paths to `asset://localhost/...` URLs served by Tauri.

---

## Conventions

### TypeScript / React

- All shared types live in `src/types/index.ts`. Add new domain types there.
- Global state lives in Zustand (`src/store/useStore.ts`); no prop-drilling.
- Use `invoke<T>(command, args)` for all Tauri IPC calls.
- `camelCase` for all JS/TS identifiers; Tauri automatically maps to Rust `snake_case`.

### Rust

- All commands return `Result<T, String>`.
- `AppState` (in `lib.rs`) holds `Mutex<Database>` and `Mutex<Option<IgdbToken>>`.
- Async commands (e.g. IGDB) use `async fn` with `State<'_, AppState>`.
- New modules: declare with `pub mod name;` in `lib.rs` and register in `invoke_handler!`.
- Runtime paths resolved via `config::exe_dir()` — keeps all data portable.

### Security

- Never commit secrets or `config.json` (it contains IGDB credentials).
- Use parameterised queries (`rusqlite::params![]`) — no string-formatted SQL.
- The asset protocol scope is `"**"` for development; tighten for production.

### Git Workflow

- Feature branches: `claude/<short-desc>-<session-id>`
- Never push to `main` or `master` without explicit permission.
- Push with upstream tracking: `git push -u origin <branch-name>`
- Retry on network failure: 2 s → 4 s → 8 s → 16 s (max 4 retries)
- A 403 error = wrong branch name; fix the branch, do not retry.

---

## IGDB Setup (one-time for metadata scraping)

1. Go to https://dev.twitch.tv/console → "Register Your Application"
2. Set OAuth Redirect URL to `http://localhost`
3. Copy **Client ID** and generate a **Client Secret**
4. In EmuDash: Settings → paste credentials → Save
5. On first "Scrape" call, EmuDash fetches a token automatically (valid ~60 days)

---

## Icons (required for production build only)

`npm run tauri dev` works without icons. For a production build:

```bash
# Generate all required icon sizes from a single 1024x1024 PNG:
npx tauri icon path/to/icon.png
# Creates src-tauri/icons/ with 32x32.png, 128x128.png, icon.ico, etc.
```

---

## Risky Operations — Confirm First

Always pause and confirm with the user before:

- Deleting files, branches, or the SQLite database (`./data/emudash.db`)
- Force-pushing (`git push --force`)
- Resetting working state (`git reset --hard`, `git checkout .`)
- Modifying the `tauri.conf.json` security settings (CSP, asset protocol scope)
- Pushing to `main` or `master`
