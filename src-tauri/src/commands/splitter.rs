use crate::modules::stem_splitter;
use stem_splitter_core::Stem;
use tauri::AppHandle;

#[tauri::command]
pub async fn extract_stems(
    app: AppHandle,
    input: String,
    output: String,
    range: Option<stem_splitter::ExtractionRange>,
    stems: Vec<Stem>,
    acceleration: stem_splitter::AccelerationSettings,
) -> Result<stem_splitter::ExtractionResult, String> {
    stem_splitter::extract(app, input, output, range, stems, acceleration).await
}

#[tauri::command]
pub async fn inspect_track(input: String) -> Result<stem_splitter::TrackInfo, String> {
    tauri::async_runtime::spawn_blocking(move || stem_splitter::inspect(&input))
        .await
        .map_err(|e| e.to_string())?
}
