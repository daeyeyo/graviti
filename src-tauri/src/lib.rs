use std::fs;
use std::path::{Path, PathBuf};
use tauri::Manager;

fn resolve_graviti_videos_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let base_dir = app
        .path()
        .video_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|err| format!("Unable to resolve user Videos directory: {err}"))?;

    let target_dir = base_dir.join("Graviti");
    fs::create_dir_all(&target_dir)
        .map_err(|err| format!("Unable to create Graviti recordings directory: {err}"))?;
    Ok(target_dir)
}

#[tauri::command]
fn get_recordings_dir(app: tauri::AppHandle) -> Result<String, String> {
    let dir = resolve_graviti_videos_dir(&app)?;
    Ok(dir.to_string_lossy().into_owned())
}

#[tauri::command]
fn save_recording_to_disk(
    app: tauri::AppHandle,
    filename: String,
    data: Vec<u8>,
) -> Result<String, String> {
    let safe_name = Path::new(&filename)
        .file_name()
        .and_then(|name| name.to_str())
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .ok_or_else(|| "Invalid recording filename.".to_string())?;

    let dir = resolve_graviti_videos_dir(&app)?;
    let full_path = dir.join(safe_name);

    fs::write(&full_path, &data)
        .map_err(|err| format!("Failed to write recording to disk: {err}"))?;

    Ok(full_path.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_recording_to_disk,
            get_recordings_dir
        ])
        .run(tauri::generate_context!())
        .expect("error while running Graviti desktop application");
}
