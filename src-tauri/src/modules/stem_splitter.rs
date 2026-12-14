use serde::{Deserialize, Serialize};
use std::{
    ops::Range,
    path::Path,
    sync::{Mutex, TryLockError},
};
use stem_splitter_core::{
    core::audio::read_audio, extract_file, SplitOptions, SplitProgress, Stem, StemExport,
};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AccelerationSettings {
    pub mode: AccelerationMode,
    pub preferred_provider: PreferredProvider,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AccelerationMode {
    Auto,
    Cpu,
    Provider,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PreferredProvider {
    Cuda,
    Coreml,
    Directml,
    Onednn,
    Xnnpack,
}

impl PreferredProvider {
    fn as_env_value(&self) -> &'static str {
        match self {
            Self::Cuda => "cuda",
            Self::Coreml => "coreml",
            Self::Directml => "directml",
            Self::Onednn => "onednn",
            Self::Xnnpack => "xnnpack",
        }
    }
}

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractionRange {
    start_ms: u64,
    end_ms: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackInfo {
    duration_ms: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractionResult {
    output_path: String,
    stems: Vec<StemExport>,
    range: Option<ExtractionRange>,
}

struct TrackTiming {
    sample_rate: u32,
    frames: u64,
}

impl TrackTiming {
    fn read(input: &str) -> Result<Self, String> {
        let audio = read_audio(input).map_err(|e| format!("Could not read track: {e:#}"))?;
        if audio.sample_rate == 0 || audio.channels == 0 {
            return Err("Track contains no audio".into());
        }
        let frames = audio.samples.len() / usize::from(audio.channels);
        if frames == 0 {
            return Err("Track contains no audio".into());
        }
        Ok(Self {
            sample_rate: audio.sample_rate,
            frames: frames as u64,
        })
    }

    fn duration_ms(&self) -> Result<u64, String> {
        let ms = (u128::from(self.frames) * 1_000).div_ceil(u128::from(self.sample_rate));
        u64::try_from(ms).map_err(|_| "Track duration is too large".into())
    }

    fn frame_range(&self, range: ExtractionRange) -> Result<Range<u64>, String> {
        if range.start_ms >= range.end_ms {
            return Err("Section end must be after its start".into());
        }
        if range.end_ms > self.duration_ms()? {
            return Err("Section exceeds the decoded track duration".into());
        }

        // A duration displayed in milliseconds may round up at EOF.
        let to_frame = |ms: u64| {
            ((u128::from(ms) * u128::from(self.sample_rate) + 500) / 1_000)
                .min(u128::from(self.frames)) as u64
        };
        let start = to_frame(range.start_ms);
        let end = to_frame(range.end_ms);
        if start == end {
            return Err("Section contains no audio frames".into());
        }
        Ok(start..end)
    }
}

pub fn inspect(input: &str) -> Result<TrackInfo, String> {
    let duration_ms = TrackTiming::read(input)?.duration_ms()?;
    Ok(TrackInfo { duration_ms })
}

static AUDIO_JOB: Mutex<()> = Mutex::new(());

fn run_audio_job<T>(job: impl FnOnce() -> Result<T, String>) -> Result<T, String> {
    // Provider settings and the model session are process-wide.
    let _job = AUDIO_JOB.try_lock().map_err(|error| match error {
        TryLockError::WouldBlock => "Another extraction is running. Wait for it to finish.",
        TryLockError::Poisoned(_) => "An extraction stopped unexpectedly. Restart Stemmer.",
    })?;
    job()
}

fn apply_acceleration_settings(settings: &AccelerationSettings) {
    match settings.mode {
        AccelerationMode::Auto => {
            std::env::remove_var("STEMMER_FORCE_CPU");
            std::env::remove_var("STEMMER_EP_FORCE");
        }
        AccelerationMode::Cpu => {
            std::env::set_var("STEMMER_FORCE_CPU", "1");
            std::env::remove_var("STEMMER_EP_FORCE");
        }
        AccelerationMode::Provider => {
            std::env::remove_var("STEMMER_FORCE_CPU");
            std::env::set_var(
                "STEMMER_EP_FORCE",
                settings.preferred_provider.as_env_value(),
            );
        }
    }
}

pub async fn extract(
    app: AppHandle,
    input: String,
    output: String,
    range: Option<ExtractionRange>,
    stems: Vec<Stem>,
    acceleration: AccelerationSettings,
) -> Result<ExtractionResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        run_audio_job(|| extract_to_folder(&app, &input, &output, range, &stems, &acceleration))
    })
    .await
    .map_err(|e| e.to_string())?
}

fn extract_to_folder(
    app: &AppHandle,
    input: &str,
    output: &str,
    range: Option<ExtractionRange>,
    stems: &[Stem],
    acceleration: &AccelerationSettings,
) -> Result<ExtractionResult, String> {
    if output.is_empty() {
        return Err("Choose an output directory in Settings".into());
    }

    let file_stem = Path::new(input)
        .file_stem()
        .unwrap_or_else(|| "output".as_ref());
    let output_path = std::path::absolute(output)
        .map_err(|e| format!("Invalid output directory: {e}"))?
        .join(file_stem)
        .into_os_string()
        .into_string()
        .map_err(|_| "Output directory is not a UTF-8 path")?;

    let source_range = range
        .map(|selection| {
            let _ = app.emit(
                "split-progress",
                serde_json::json!({"kind":"stage","stage":"read_audio"}),
            );
            TrackTiming::read(input)?.frame_range(selection)
        })
        .transpose()?;
    apply_acceleration_settings(acceleration);
    register_progress(app);
    let stems = extract_file(
        input,
        source_range,
        stems,
        SplitOptions {
            output_dir: output_path.clone(),
            ..Default::default()
        },
    )
    .map_err(|e| e.to_string())?;

    Ok(ExtractionResult {
        output_path,
        stems,
        range,
    })
}

fn register_progress(app: &AppHandle) {
    stem_splitter_core::set_download_progress_callback({
        let app = app.clone();
        move |downloaded, total| {
            let _ = app.emit(
                "split-progress",
                serde_json::json!({
                    "kind": "download",
                    "downloaded": downloaded,
                    "total": total
                }),
            );
        }
    });

    stem_splitter_core::set_split_progress_callback({
        let app = app.clone();
        move |progress| {
            let payload = match progress {
                SplitProgress::Stage(stage) => serde_json::json!({"kind":"stage","stage":stage}),
                SplitProgress::Chunks {
                    done,
                    total,
                    percent,
                } => {
                    serde_json::json!({"kind":"chunks","done":done,"total":total,"percent":percent})
                }
                SplitProgress::Writing { stem, percent, .. } => {
                    serde_json::json!({"kind":"writing","stem":stem,"percent":percent})
                }
                // The invoke result is authoritative for the output paths.
                SplitProgress::Finished => return,
            };
            let _ = app.emit("split-progress", payload);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extraction_result_transports_only_explicit_stem_paths_and_the_section() {
        let result = ExtractionResult {
            output_path: "/exports/track".into(),
            stems: vec![StemExport {
                stem: Stem::Drums,
                path: "/exports/track/track_frames-48000-96000_drums.wav".into(),
            }],
            range: Some(ExtractionRange {
                start_ms: 1_000,
                end_ms: 2_000,
            }),
        };
        assert_eq!(
            serde_json::to_value(result).unwrap(),
            serde_json::json!({
                "outputPath": "/exports/track",
                "stems": [{"stem": "drums", "path": "/exports/track/track_frames-48000-96000_drums.wav"}],
                "range": {"startMs": 1_000, "endMs": 2_000},
            })
        );
    }

    #[test]
    fn section_uses_original_sample_rate() {
        let track = TrackTiming {
            sample_rate: 48_000,
            frames: 2_400_000,
        };
        assert_eq!(
            track
                .frame_range(ExtractionRange {
                    start_ms: 10_250,
                    end_ms: 42_500,
                })
                .unwrap(),
            492_000..2_040_000
        );
    }

    #[test]
    fn end_display_rounds_up_without_extending_beyond_decoded_audio() {
        let track = TrackTiming {
            sample_rate: 44_100,
            frames: 44_101,
        };
        assert_eq!(track.duration_ms().unwrap(), 1_001);
        assert_eq!(
            track
                .frame_range(ExtractionRange {
                    start_ms: 1_000,
                    end_ms: 1_001,
                })
                .unwrap(),
            44_100..44_101
        );
        assert!(track
            .frame_range(ExtractionRange {
                start_ms: 0,
                end_ms: 1_002,
            })
            .is_err());
    }

    #[test]
    fn rejects_ranges_with_no_audio() {
        let track = TrackTiming {
            sample_rate: 48_000,
            frames: 48_000,
        };
        for (start_ms, end_ms) in [(0, 0), (20, 10), (1_000, 1_001), (0, u64::MAX)] {
            assert!(track
                .frame_range(ExtractionRange { start_ms, end_ms })
                .is_err());
        }
        let low_rate = TrackTiming {
            sample_rate: 100,
            frames: 100,
        };
        assert!(low_rate
            .frame_range(ExtractionRange {
                start_ms: 0,
                end_ms: 1,
            })
            .is_err());
    }

    #[test]
    fn native_exports_do_not_overlap() {
        let err = run_audio_job(|| {
            assert!(run_audio_job::<()>(|| panic!("overlapping export ran")).is_err());
            Err::<(), _>("export failed".into())
        })
        .unwrap_err();
        assert_eq!(err, "export failed");
        assert_eq!(run_audio_job(|| Ok(42)).unwrap(), 42);
    }
}
