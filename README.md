# Stemmer

A beautiful desktop application for separating audio tracks into individual stems using AI-powered source separation.

![Stemmer retro cassette workstation with a tape bay, four-stem mixer, and recent exports](./docs/Stemmer.png)

## Features

- 🎵 AI-powered stem separation (vocals, drums, bass, etc.)
- ✂️ Export selected stems from a whole track or a custom section
- 🎨 Full-window retro cassette deck with a rear settings panel
- 🎚️ Interactive stem mixer with volume controls
- 📊 Waveform visualization
- 📁 Reopen recent exports
- ⚙️ Customizable settings

## Download

👉 **[Download the latest release](https://github.com/gentij/stemmer/releases/latest)**

## Installation

### Prerequisites

- Node.js 18+ and pnpm
- Rust 1.98.0
- System dependencies for [Tauri 2](https://v2.tauri.app/start/prerequisites/)

### Setup

```bash
# Clone the repository
git clone https://github.com/gentij/stemmer.git
cd stemmer

# Install dependencies
pnpm install

# Run in development
pnpm tauri dev

# Build for production
pnpm tauri build
```

## Usage

1. Load an audio file by dragging it in or using the file picker.
2. Choose **Whole track**, or choose **Custom section** to set Start and End. The cue fields advance as you complete each segment; you can also use Tab.
3. Select the stems you want (all four are selected by default) and click **Extract selected stems**. The WAVs are saved directly to your output folder; there's no separate preview or second split.
4. Audition the stems in the cassette mixer, open their folder, or revisit an export from **Recent exports**. With no control focused, **Space** plays or pauses and **← / →** skip 10 seconds.

A short section can run fewer inference windows, but Stemmer still decodes
the input and the first extraction may need to download the model. Selecting
fewer stems writes fewer WAV files without reducing Demucs inference per window.
If you've already extracted stems, restart Stemmer after changing acceleration settings.

### Verify extraction

Run `pnpm test:extraction` (Node.js 22.6+), `pnpm build`, and
`cargo test --locked --manifest-path src-tauri/Cargo.toml --all-targets`.
In the app, export only drums from a custom section of a track and listen
using the cassette controls. Then export a different section from the same
track and open both entries from **Recent exports**.

## Audio Processing

Stemmer uses [stem-splitter-core](https://github.com/gentij/stem-splitter-core) for AI-powered audio source separation.

## License

MIT License © 2025 Gentrit Jashari  
See the [LICENSE](./LICENSE) file for details.

## Credits

**Author**: gentij

---

Made with ❤️ using Tauri + Vue + TypeScript
