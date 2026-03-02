use tauri::State;

use crate::config::load_config_internal;
use crate::AppState;

/// Launch the emulator associated with the game's system.
/// Replaces `{rom}` in the emulator's args with the game's file path.
#[tauri::command]
pub fn launch_game(game_id: i64, state: State<AppState>) -> Result<(), String> {
    let config = load_config_internal()?;

    let game = {
        let db = state.db.lock().map_err(|e| e.to_string())?;
        db.get_game(game_id).map_err(|e| e.to_string())?
    };

    let system = config
        .systems
        .iter()
        .find(|s| s.id == game.system_id)
        .ok_or_else(|| format!("System '{}' not found in config", game.system_id))?;

    let emulator = config
        .emulators
        .iter()
        .find(|e| e.id == system.emulator_id)
        .ok_or_else(|| format!("Emulator '{}' not found in config", system.emulator_id))?;

    let args: Vec<String> = emulator
        .args
        .iter()
        .map(|arg| arg.replace("{rom}", &game.file_path))
        .collect();

    std::process::Command::new(&emulator.executable_path)
        .args(&args)
        .spawn()
        .map_err(|e| format!("Failed to launch '{}': {e}", emulator.executable_path))?;

    // Fire-and-forget play count update
    if let Ok(db) = state.db.lock() {
        db.increment_play_count(game_id).ok();
    }

    Ok(())
}
