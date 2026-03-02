use std::sync::Mutex;
use tauri::Manager;

pub mod config;
pub mod db;
pub mod emulator;
pub mod igdb;
pub mod rom_scanner;

use db::Database;
use igdb::IgdbToken;

// ── Shared application state ─────────────────────────────────────────────────

pub struct AppState {
    pub db: Mutex<Database>,
    pub igdb_token: Mutex<Option<IgdbToken>>,
}

// ── Entry point ───────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = config::exe_dir().join("data");
            std::fs::create_dir_all(&data_dir)?;

            let db = Database::new(&data_dir.join("emudash.db"))
                .map_err(|e| format!("DB init failed: {e}"))?;

            app.manage(AppState {
                db: Mutex::new(db),
                igdb_token: Mutex::new(None),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Config
            config::load_config,
            config::save_config,
            // Database
            db::get_games,
            db::update_game_metadata,
            // ROM scanning
            rom_scanner::scan_roms,
            // Metadata scraping
            igdb::scrape_game,
            // Emulator
            emulator::launch_game,
        ])
        .run(tauri::generate_context!())
        .expect("error while running EmuDash");
}
