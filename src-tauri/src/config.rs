use serde::{Deserialize, Serialize};
use std::path::PathBuf;

// ── Types ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EmulatorConfig {
    pub id: String,
    pub name: String,
    pub executable_path: String,
    /// Argument template; use `{rom}` and optionally `{core}` as placeholders.
    pub args: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SystemConfig {
    pub id: String,
    pub name: String,
    pub rom_path: String,
    pub emulator_id: String,
    /// File extensions to include when scanning (without leading dot, lowercase).
    pub extensions: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct IgdbCredentials {
    pub client_id: String,
    pub client_secret: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Config {
    pub systems: Vec<SystemConfig>,
    pub emulators: Vec<EmulatorConfig>,
    pub igdb: Option<IgdbCredentials>,
}

impl Default for Config {
    fn default() -> Self {
        Config {
            systems: vec![],
            emulators: vec![EmulatorConfig {
                id: "retroarch".to_string(),
                name: "RetroArch".to_string(),
                executable_path: "retroarch.exe".to_string(),
                args: vec![
                    "-L".to_string(),
                    "{core}".to_string(),
                    "{rom}".to_string(),
                ],
            }],
            igdb: None,
        }
    }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

pub fn config_path() -> PathBuf {
    exe_dir().join("config.json")
}

pub fn exe_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(|| PathBuf::from("."))
}

/// Read config from disk; returns default if file does not exist yet.
pub fn load_config_internal() -> Result<Config, String> {
    let path = config_path();
    if !path.exists() {
        return Ok(Config::default());
    }
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&content).map_err(|e| e.to_string())
}

// ── Tauri commands ───────────────────────────────────────────────────────────

#[tauri::command]
pub fn load_config() -> Result<Config, String> {
    load_config_internal()
}

#[tauri::command]
pub fn save_config(config: Config) -> Result<(), String> {
    let path = config_path();
    let content = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    std::fs::write(&path, content).map_err(|e| e.to_string())
}
