# Stemmer

A beautiful desktop application for separating audio tracks into individual stems using AI-powered source separation.

![Stemmer Logo](./public/stemmer_logo.svg)

## Features

- 🎵 AI-powered stem separation (vocals, drums, bass, etc.)
- ✂️ Export selected stems from a whole track or a custom section
- 🎨 Retro cassette player interface
- 🎚️ Interactive stem mixer with volume controls
- 📊 Waveform visualization
- 📁 Recent files support
- ⚙️ Customizable settings

## Screenshots & Demo

Stemmer features a **retro cassette-inspired UI**, with multiple color themes inspired by classic synthwave and analog aesthetics.

### 🎥 Demo Video (Retro Theme)

👉 [Watch the demo video](https://github.com/gentij/stemmer/releases/download/v0.1.1/demo-retro.mp4)

### 🎨 Retro Theme – Color Variants

Each screenshot below showcases the **retro theme** in a different color palette:

- **Purple Dream**
- **Ocean Blue**
- **Sunset Orange**
- **Mint Green**
- **Hot Pink**

| Theme | Preview |
|-----|--------|
| Purple Dream | ![Purple Dream](https://github.com/gentij/stemmer/releases/download/v0.1.1/stemmer_purple_dream.png) |
| Ocean Blue | ![Ocean Blue](https://github.com/gentij/stemmer/releases/download/v0.1.1/stemmer_ocean_blue.png) |
| Sunset Orange | ![Sunset Orange](https://github.com/gentij/stemmer/releases/download/v0.1.1/stemmer_sunset_orange.png) |
| Mint Green | ![Mint Green](https://github.com/gentij/stemmer/releases/download/v0.1.1/stemmer_mint_green.png) |
| Hot Pink | ![Hot Pink](https://github.com/gentij/stemmer/releases/download/v0.1.1/stemmer_hot_pink.png) |

> ℹ️ **Note**: The retro theme is just one of the available visual styles.  
> Stemmer is designed to support additional themes in the future.

## Download

👉 **[Download the latest release](https://github.com/gentij/stemmer/releases/latest)**

## Installation

### Prerequisites

- Node.js 18+ and pnpm
- Rust (latest stable)
- System dependencies for [Tauri](https://tauri.app/v1/guides/getting-started/prerequisites)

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
2. Choose **Whole track**, or use **Custom section** and enter a start and end time such as `0:42.500` and `1:05`.
3. Select the stems you want (all four are selected by default) and click **Extract stems**. The WAVs are saved directly to your output folder; there's no separate preview or second split.
4. Audition the exported stems in the cassette mixer, open their folder, or revisit an export from **Recent files**.

A short section can run fewer inference windows, but Stemmer still decodes
the input and the first extraction may need to download the model. Selecting
fewer stems writes fewer WAV files without reducing Demucs inference per window.
If you change acceleration settings after an extraction, restart Stemmer
before using the new settings.

### Verify extraction

Run `pnpm test:extraction` (Node.js 22.6+), `pnpm build`, and
`cargo test --locked --manifest-path src-tauri/Cargo.toml --all-targets`.
In the app, export only drums from a custom section of a track and listen
using the cassette controls. Then export a different section from the same
track and open both entries from **Recent files**.

## Audio Processing

Stemmer uses [stem-splitter-core](https://github.com/gentij/stem-splitter-core) for AI-powered audio source separation.

## License

MIT License © 2025 Gentrit Jashari  
See the [LICENSE](./LICENSE) file for details.

## Credits

**Author**: gentij

---

Made with ❤️ using Tauri + Vue + TypeScript
