// ── Domain types ─────────────────────────────────────────────────────────────
// These mirror the Rust structs in src-tauri/src/

export interface Game {
  id: number;
  system_id: string;
  title: string;
  file_path: string;
  cover_path?: string;
  igdb_id?: number;
  release_year?: number;
  description?: string;
  last_played?: string;
  play_count: number;
}

export interface SystemConfig {
  id: string;
  name: string;
  rom_path: string;
  emulator_id: string;
  /** File extensions to scan (without dot, lowercase). E.g. ["sfc", "smc"] */
  extensions: string[];
}

export interface EmulatorConfig {
  id: string;
  name: string;
  executable_path: string;
  /** Arg template; use {rom} and optionally {core} as placeholders. */
  args: string[];
}

export interface IgdbCredentials {
  client_id: string;
  client_secret: string;
}

export interface Config {
  systems: SystemConfig[];
  emulators: EmulatorConfig[];
  igdb?: IgdbCredentials;
}

export interface ScanResult {
  added: number;
  skipped: number;
  total: number;
}

export interface ScraperResult {
  title?: string;
  igdb_id?: number;
  cover_path?: string;
  release_year?: number;
  description?: string;
}
