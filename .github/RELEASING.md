# Releasing Stemmer

1. Update the version in `package.json`, `src-tauri/Cargo.toml`,
   `src-tauri/Cargo.lock`, and `src-tauri/tauri.conf.json`. Update
   `.github/RELEASE_TEMPLATE.md` with the notes for that version.
2. After merging, push an annotated `vX.Y.Z` tag on the merged commit. The
   Release workflow builds installers and uploads them to a **draft**.
3. Wait for all platform jobs to pass. Check the draft includes the Apple
   Silicon `.dmg`, Windows `.msi`, and Linux `.deb` and `.AppImage`.
4. On Apple Silicon, download the DMG **from the draft release**. Check its
   app bundle with `scripts/verify-macos-dmg.sh /path/to/downloaded.dmg`.
   Install the app from that DMG and launch it from Finder, not from a local
   build. Keep Gatekeeper enabled. An ad-hoc-signed build may need
   [Privacy & Security → Open Anyway](https://support.apple.com/en-us/102445#openanyway)
   on first launch; a “damaged” alert is a release blocker.
5. Publish the draft only after the download and launch check passes. If an
   installer fails, leave the release in draft rather than announcing it.

If a published release has a broken installer, add a warning to those release
notes. Fix the installer in a new version rather than moving the published tag.
