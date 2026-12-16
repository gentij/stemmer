## 🎧 Stemmer vX.Y.Z

Stemmer now ships with `stem-splitter-core 1.3.0` and a new extraction
workflow built around the integrated cassette deck.

---

### ✨ What’s New

- Extract either a whole track or a custom section.
- Select which stems to export; the resulting WAV files are written directly to
  the output folder.
- Integrated cassette deck for auditioning exported stems, with waveform
  displays, per-stem volume controls, transport controls, and recent exports.
- Rear settings panel styled to match the deck, with five color palettes.
- Use **Space** to play or pause and **← / →** to skip 10 seconds.

### 🛠 Improvements

- Clearer duration readouts and cue validation for custom sections.
- Follow extraction through **Prepare → Separate → Export**.

---

### 📦 Downloads

- **macOS (Apple Silicon / arm64):**
  - `Stemmer_X.Y.Z_aarch64.dmg`
- **Windows:**
  - `.msi`
- **Linux:**
  - `.deb`
  - `.AppImage`

---

### ⚠️ Notes

- Exports no longer overwrite existing WAVs. Choose a fresh output folder or
  move the previous files before repeating an export.
- If you've already extracted stems, restart Stemmer after changing acceleration settings.
- Intel macOS builds are not currently published with the current ONNX Runtime setup; macOS releases target Apple Silicon

### ⚠️ macOS Security Notice

Stemmer is currently not code-signed.

On first launch:

1. Right-click the app
2. Click **Open**
3. Confirm **Open**

---

### 🐞 Feedback

Please report bugs or feature requests via GitHub Issues.
