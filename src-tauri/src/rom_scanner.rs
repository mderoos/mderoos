use serde::{Deserialize, Serialize};
use std::path::Path;
use tauri::State;

use crate::db::Game;
use crate::AppState;

// ── Types ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanResult {
    pub added: usize,
    pub skipped: usize,
    pub total: usize,
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/// Extract a human-readable title from a ROM filename.
/// Strips the extension and removes common ROM-naming noise like `(USA)`, `[!]`, etc.
fn title_from_filename(filename: &str) -> String {
    let stem = Path::new(filename)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(filename);

    // Remove everything after the first `(` or `[`
    let cleaned = stem
        .split('(')
        .next()
        .unwrap_or(stem)
        .split('[')
        .next()
        .unwrap_or(stem)
        .trim()
        .to_string();

    if cleaned.is_empty() {
        stem.to_string()
    } else {
        cleaned
    }
}

// ── Tauri command ─────────────────────────────────────────────────────────────

/// Scan `path` for files whose extension is in `extensions`, insert them into
/// the database under `system_id`, and return a summary.
#[tauri::command]
pub fn scan_roms(
    system_id: String,
    path: String,
    extensions: Vec<String>,
    state: State<AppState>,
) -> Result<ScanResult, String> {
    let rom_path = Path::new(&path);
    if !rom_path.is_dir() {
        return Err(format!("Directory not found: {path}"));
    }

    let db = state.db.lock().map_err(|e| e.to_string())?;

    let mut added = 0usize;
    let mut skipped = 0usize;
    let mut total = 0usize;

    let entries = std::fs::read_dir(rom_path).map_err(|e| e.to_string())?;

    for entry in entries.flatten() {
        let entry_path = entry.path();
        if !entry_path.is_file() {
            continue;
        }

        let ext = entry_path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.to_lowercase())
            .unwrap_or_default();

        if !extensions.contains(&ext) {
            continue;
        }

        total += 1;

        let filename = entry_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or_default()
            .to_string();

        let game = Game {
            id: 0,
            system_id: system_id.clone(),
            title: title_from_filename(&filename),
            file_path: entry_path.to_string_lossy().to_string(),
            cover_path: None,
            igdb_id: None,
            release_year: None,
            description: None,
            last_played: None,
            play_count: 0,
        };

        match db.upsert_game(&game) {
            Ok(_) => added += 1,
            Err(_) => skipped += 1,
        }
    }

    Ok(ScanResult {
        added,
        skipped,
        total,
    })
}
