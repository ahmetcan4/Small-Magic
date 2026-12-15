use std::fs;
use std::path::PathBuf;
use tauri::Manager;

fn saves_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app_data_dir: {e}"))?;
    let dir = base.join("saves");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create saves dir: {e}"))?;
    Ok(dir)
}

#[tauri::command]
fn save_game_slot(app: tauri::AppHandle, slot_id: String, payload: String) -> Result<(), String> {
    let safe_id: String = slot_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    if safe_id.is_empty() {
        return Err("Invalid save slot id".to_string());
    }
    let path = saves_dir(&app)?.join(format!("{safe_id}.json"));
    fs::write(path, payload).map_err(|e| format!("Write save failed: {e}"))
}

#[tauri::command]
fn load_game_slot(app: tauri::AppHandle, slot_id: String) -> Result<Option<String>, String> {
    let safe_id: String = slot_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    let path = saves_dir(&app)?.join(format!("{safe_id}.json"));
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(path).map_err(|e| format!("Read save failed: {e}"))?;
    Ok(Some(content))
}

#[tauri::command]
fn log_crash(app: tauri::AppHandle, message: String) -> Result<(), String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app_data_dir: {e}"))?;
    fs::create_dir_all(&base).map_err(|e| format!("Failed to create log dir: {e}"))?;
    let log_path = base.join("crash.log");
    fs::write(log_path, message).map_err(|e| format!("Crash log write failed: {e}"))
}

#[tauri::command]
fn set_fullscreen(window: tauri::Window, fullscreen: bool) -> Result<(), String> {
    window
        .set_fullscreen(fullscreen)
        .map_err(|e| format!("Fullscreen error: {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_game_slot,
            load_game_slot,
            log_crash,
            set_fullscreen
        ])
        .run(tauri::generate_context!())
        .expect("error while running Ethereal Requiem");
}
