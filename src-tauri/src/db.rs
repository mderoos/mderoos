use rusqlite::{Connection, Result as SqlResult};
use serde::{Deserialize, Serialize};
use std::path::Path;
use tauri::State;

use crate::AppState;

// ── Types ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Game {
    pub id: i64,
    pub system_id: String,
    pub title: String,
    pub file_path: String,
    pub cover_path: Option<String>,
    pub igdb_id: Option<i64>,
    pub release_year: Option<i32>,
    pub description: Option<String>,
    pub last_played: Option<String>,
    pub play_count: i32,
}

// ── Database ─────────────────────────────────────────────────────────────────

pub struct Database {
    conn: Connection,
}

impl Database {
    pub fn new(path: &Path) -> SqlResult<Self> {
        let conn = Connection::open(path)?;
        let db = Database { conn };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> SqlResult<()> {
        self.conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS games (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                system_id    TEXT    NOT NULL,
                title        TEXT    NOT NULL,
                file_path    TEXT    NOT NULL UNIQUE,
                cover_path   TEXT,
                igdb_id      INTEGER,
                release_year INTEGER,
                description  TEXT,
                last_played  TEXT,
                play_count   INTEGER NOT NULL DEFAULT 0
            );
            ",
        )
    }

    pub fn get_games(&self, system_id: &str) -> SqlResult<Vec<Game>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, system_id, title, file_path, cover_path, igdb_id,
                    release_year, description, last_played, play_count
             FROM games
             WHERE system_id = ?1
             ORDER BY title COLLATE NOCASE",
        )?;
        let games = stmt
            .query_map([system_id], |row| {
                Ok(Game {
                    id: row.get(0)?,
                    system_id: row.get(1)?,
                    title: row.get(2)?,
                    file_path: row.get(3)?,
                    cover_path: row.get(4)?,
                    igdb_id: row.get(5)?,
                    release_year: row.get(6)?,
                    description: row.get(7)?,
                    last_played: row.get(8)?,
                    play_count: row.get(9)?,
                })
            })?
            .collect::<SqlResult<Vec<_>>>()?;
        Ok(games)
    }

    pub fn get_game(&self, game_id: i64) -> SqlResult<Game> {
        self.conn.query_row(
            "SELECT id, system_id, title, file_path, cover_path, igdb_id,
                    release_year, description, last_played, play_count
             FROM games WHERE id = ?1",
            [game_id],
            |row| {
                Ok(Game {
                    id: row.get(0)?,
                    system_id: row.get(1)?,
                    title: row.get(2)?,
                    file_path: row.get(3)?,
                    cover_path: row.get(4)?,
                    igdb_id: row.get(5)?,
                    release_year: row.get(6)?,
                    description: row.get(7)?,
                    last_played: row.get(8)?,
                    play_count: row.get(9)?,
                })
            },
        )
    }

    /// Insert a new game or update its title if the file_path already exists.
    pub fn upsert_game(&self, game: &Game) -> SqlResult<()> {
        self.conn.execute(
            "INSERT INTO games (system_id, title, file_path)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(file_path) DO UPDATE SET title = excluded.title",
            rusqlite::params![game.system_id, game.title, game.file_path],
        )?;
        Ok(())
    }

    pub fn update_game_metadata(
        &self,
        game_id: i64,
        igdb_id: Option<i64>,
        cover_path: Option<&str>,
        release_year: Option<i32>,
        description: Option<&str>,
    ) -> SqlResult<()> {
        self.conn.execute(
            "UPDATE games
             SET igdb_id = ?1, cover_path = ?2, release_year = ?3, description = ?4
             WHERE id = ?5",
            rusqlite::params![igdb_id, cover_path, release_year, description, game_id],
        )?;
        Ok(())
    }

    pub fn increment_play_count(&self, game_id: i64) -> SqlResult<()> {
        self.conn.execute(
            "UPDATE games
             SET play_count = play_count + 1, last_played = datetime('now')
             WHERE id = ?1",
            [game_id],
        )?;
        Ok(())
    }
}

// ── Tauri commands ───────────────────────────────────────────────────────────

#[tauri::command]
pub fn get_games(system_id: String, state: State<AppState>) -> Result<Vec<Game>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.get_games(&system_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_game_metadata(
    game_id: i64,
    igdb_id: Option<i64>,
    cover_path: Option<String>,
    release_year: Option<i32>,
    description: Option<String>,
    state: State<AppState>,
) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.update_game_metadata(
        game_id,
        igdb_id,
        cover_path.as_deref(),
        release_year,
        description.as_deref(),
    )
    .map_err(|e| e.to_string())
}
