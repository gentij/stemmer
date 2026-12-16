## 🎧 Stemmer vX.Y.Z

This maintenance release fixes the Apple Silicon installer from v0.3.0.
That installer could show “Stemmer is damaged and can’t be opened” because
the app bundle lacked a complete signature. The new DMG contains an
ad-hoc-signed app bundle. The extraction deck and `stem-splitter-core 1.3.0`
are unchanged.

---

### ✨ Extraction Deck (introduced in v0.3.0)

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

The app is ad-hoc signed, not signed with an Apple Developer ID or notarized.
For a copy you downloaded from this release, macOS may require
[Privacy & Security → Open Anyway](https://support.apple.com/en-us/102445#openanyway)
after the first launch attempt. If macOS still says the app is damaged, check
that you installed the new DMG, and report the issue if it persists.

---

### 🐞 Feedback

Please report bugs or feature requests via GitHub Issues.
