#!/usr/bin/env bash

set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: $0 PATH_TO_DMG" >&2
  exit 2
fi

DMG="$1"
if [ ! -f "$DMG" ]; then
  echo "DMG not found: $DMG" >&2
  exit 2
fi

SHA256="$(shasum -a 256 "$DMG" | awk '{print $1}')"
echo "DMG SHA-256: $SHA256"

hdiutil verify "$DMG"

MOUNT_POINT="$(mktemp -d "${TMPDIR:-/tmp}/stemmer-dmg.XXXXXX")"
MOUNTED=0
cleanup() {
  if [ "$MOUNTED" -eq 1 ]; then
    hdiutil detach "$MOUNT_POINT" >/dev/null || true
  fi
  rmdir "$MOUNT_POINT" 2>/dev/null || true
}
trap cleanup EXIT

hdiutil attach -readonly -nobrowse -mountpoint "$MOUNT_POINT" "$DMG" >/dev/null
MOUNTED=1

APP_COUNT="$(find "$MOUNT_POINT" -maxdepth 2 -type d -name '*.app' -print | wc -l | tr -d ' ')"
if [ "$APP_COUNT" -ne 1 ]; then
  echo "Expected exactly one .app bundle in the DMG, found $APP_COUNT" >&2
  exit 1
fi

APP_PATH="$(find "$MOUNT_POINT" -maxdepth 2 -type d -name '*.app' -print -quit)"
echo "Verifying app: $APP_PATH"
codesign --verify --deep --strict --verbose=2 "$APP_PATH"
