use once_cell::sync::Lazy;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::State;

use crate::config::load_config_internal;
use crate::AppState;

// ── Token cache ───────────────────────────────────────────────────────────────

pub struct IgdbToken {
    pub access_token: String,
    pub expires_at: Instant,
}

// Reuse a single reqwest Client across calls
static HTTP: Lazy<Client> = Lazy::new(Client::new);

// ── IGDB API types ───────────────────────────────────────────────────────────

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    expires_in: u64,
}

#[derive(Deserialize)]
struct IgdbGame {
    id: i64,
    name: Option<String>,
    summary: Option<String>,
    first_release_date: Option<i64>,
    cover: Option<IgdbCover>,
}

#[derive(Deserialize)]
struct IgdbCover {
    image_id: String,
}

// ── Public result type ───────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize)]
pub struct ScraperResult {
    pub title: Option<String>,
    pub igdb_id: Option<i64>,
    pub cover_path: Option<String>,
    pub release_year: Option<i32>,
    pub description: Option<String>,
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async fn fetch_token(client_id: &str, client_secret: &str) -> Result<IgdbToken, String> {
    let resp = HTTP
        .post("https://id.twitch.tv/oauth2/token")
        .query(&[
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("grant_type", "client_credentials"),
        ])
        .send()
        .await
        .map_err(|e| format!("Token request failed: {e}"))?;

    let data: TokenResponse = resp
        .json()
        .await
        .map_err(|e| format!("Token parse failed: {e}"))?;

    Ok(IgdbToken {
        access_token: data.access_token,
        // Refresh 60 seconds before expiry
        expires_at: Instant::now() + Duration::from_secs(data.expires_in.saturating_sub(60)),
    })
}

async fn valid_token(
    token_lock: &Mutex<Option<IgdbToken>>,
    client_id: &str,
    client_secret: &str,
) -> Result<String, String> {
    // Check if cached token is still valid
    {
        let guard = token_lock.lock().map_err(|e| e.to_string())?;
        if let Some(t) = &*guard {
            if t.expires_at > Instant::now() {
                return Ok(t.access_token.clone());
            }
        }
    }

    // Fetch a fresh token and cache it
    let token = fetch_token(client_id, client_secret).await?;
    let access_token = token.access_token.clone();
    {
        let mut guard = token_lock.lock().map_err(|e| e.to_string())?;
        *guard = Some(token);
    }
    Ok(access_token)
}

fn unix_to_year(ts: i64) -> i32 {
    // Rough approximation: seconds since 1970-01-01
    1970 + (ts / 31_557_600) as i32
}

// ── Tauri command ─────────────────────────────────────────────────────────────

/// Fetch game metadata from IGDB and save the cover image to disk.
/// Also persists results to the database.
#[tauri::command]
pub async fn scrape_game(
    game_id: i64,
    title: String,
    state: State<'_, AppState>,
) -> Result<ScraperResult, String> {
    let config = load_config_internal()?;
    let credentials = config
        .igdb
        .ok_or("IGDB credentials not configured. Add them in Settings.")?;

    let token = valid_token(&state.igdb_token, &credentials.client_id, &credentials.client_secret).await?;

    // Query IGDB
    let body = format!(
        r#"search "{}"; fields id,name,summary,first_release_date,cover.image_id; limit 1;"#,
        title.replace('"', "\\\"")
    );

    let resp = HTTP
        .post("https://api.igdb.com/v4/games")
        .header("Client-ID", &credentials.client_id)
        .header("Authorization", format!("Bearer {token}"))
        .body(body)
        .send()
        .await
        .map_err(|e| format!("IGDB request failed: {e}"))?;

    let games: Vec<IgdbGame> = resp
        .json()
        .await
        .map_err(|e| format!("IGDB parse failed: {e}"))?;

    if games.is_empty() {
        return Ok(ScraperResult {
            title: None,
            igdb_id: None,
            cover_path: None,
            release_year: None,
            description: None,
        });
    }

    let game = &games[0];

    // Download cover image
    let covers_dir = crate::config::exe_dir().join("data").join("covers");
    std::fs::create_dir_all(&covers_dir).ok();

    let cover_path = if let Some(cover) = &game.cover {
        let url = format!(
            "https://images.igdb.com/igdb/image/upload/t_cover_big/{}.jpg",
            cover.image_id
        );
        let dest = covers_dir.join(format!("{}.jpg", game.id));

        match HTTP.get(&url).send().await {
            Ok(img_resp) => match img_resp.bytes().await {
                Ok(bytes) => {
                    std::fs::write(&dest, &bytes).ok();
                    Some(dest.to_string_lossy().to_string())
                }
                Err(_) => None,
            },
            Err(_) => None,
        }
    } else {
        None
    };

    let release_year = game.first_release_date.map(unix_to_year);

    // Persist to database
    {
        let db = state.db.lock().map_err(|e| e.to_string())?;
        db.update_game_metadata(
            game_id,
            Some(game.id),
            cover_path.as_deref(),
            release_year,
            game.summary.as_deref(),
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(ScraperResult {
        title: game.name.clone(),
        igdb_id: Some(game.id),
        cover_path,
        release_year,
        description: game.summary.clone(),
    })
}
