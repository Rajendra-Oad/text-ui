#!/usr/bin/env bash
set -euo pipefail

# Text UI — One-Click macOS Installer (Adobe Premiere Pro & After Effects 2020–2027+)
# Double-click this file in Finder (or run: bash Install-Text-UI.command).

echo ""
echo "==================================================="
echo "  Text UI - One-Click Installer (macOS / CEP)"
echo "==================================================="
echo ""

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BUNDLE_ID="com.rajendraoad.textui"
LEGACY_ID="com.textmotionnative.panel"
EXT_ROOT="$HOME/Library/Application Support/Adobe/CEP/extensions"
TARGET="$EXT_ROOT/$BUNDLE_ID"
LEGACY_DIR="$EXT_ROOT/$LEGACY_ID"
BACKUP_ROOT="$HOME/Library/Application Support/TextMotionNative/cep-backups"
STAMP="$(date +%Y%m%d-%H%M%S)"

if [ -f "$SCRIPT_DIR/extension/index.html" ] && [ -f "$SCRIPT_DIR/extension/CSXS/manifest.xml" ]; then
  SRC="$SCRIPT_DIR/extension"
  echo "Installing from repository folder..."
elif [ -f "$SCRIPT_DIR/index.html" ] && [ -f "$SCRIPT_DIR/CSXS/manifest.xml" ]; then
  SRC="$SCRIPT_DIR"
  echo "Installing standalone Text UI package..."
else
  echo "ERROR: Could not find Text UI files next to Install-Text-UI.command."
  echo "Extract the full ZIP archive first, then run Install-Text-UI.command again."
  echo ""
  read -r -p "Press Return to close..." _
  exit 1
fi

if pgrep -f "Adobe Premiere Pro|Adobe After Effects" >/dev/null 2>&1; then
  echo "WARNING: Premiere Pro or After Effects appears to be running."
  echo "Restart it after installation to load Text UI."
  echo ""
fi

for v in 9 10 11 12 13 14 15; do
  defaults write "com.adobe.CSXS.$v" PlayerDebugMode 1
done
killall cfprefsd >/dev/null 2>&1 || true
echo "PlayerDebugMode=1 set for CSXS.9 - CSXS.15 (Adobe 2020 - 2027+)."

mkdir -p "$EXT_ROOT" "$BACKUP_ROOT"

PREV_PRESET=""
if [ "$SRC" = "$TARGET" ]; then
  echo "Package is already inside target folder; skipping copy."
else
  if [ -d "$LEGACY_DIR" ] && [ "$LEGACY_DIR" != "$SRC" ]; then
    LEG_DEST="$BACKUP_ROOT/$LEGACY_ID-$STAMP"
    mv "$LEGACY_DIR" "$LEG_DEST"
    echo "Moved legacy install to: $LEG_DEST"
    if [ -f "$LEG_DEST/js/presets.user.js" ]; then
      PREV_PRESET="$LEG_DEST/js/presets.user.js"
    fi
  fi

  if [ -d "$TARGET" ]; then
    DEST="$BACKUP_ROOT/$BUNDLE_ID-$STAMP"
    mv "$TARGET" "$DEST"
    echo "Backed up previous install to: $DEST"
    if [ -f "$DEST/js/presets.user.js" ]; then
      PREV_PRESET="$DEST/js/presets.user.js"
    fi
  fi

  mkdir -p "$TARGET"
  cp -R "$SRC"/. "$TARGET"/
  rm -f "$TARGET/Install-Text-UI.bat" "$TARGET/Install-Text-UI.command" "$TARGET/.debug"

  if [ -n "$PREV_PRESET" ] && [ -f "$PREV_PRESET" ]; then
    mkdir -p "$TARGET/js"
    cp "$PREV_PRESET" "$TARGET/js/presets.user.js"
    echo "Preserved existing js/presets.user.js."
  fi
fi

for req in "index.html" "CSXS/manifest.xml" "js/presets.user.js"; do
  if [ ! -f "$TARGET/$req" ]; then
    echo "ERROR: Verification failed ($req missing)."
    read -r -p "Press Return to close..." _
    exit 1
  fi
done

echo ""
echo "[OK] Installed Text UI to:"
echo "     $TARGET"
echo ""
echo "Open Premiere Pro or After Effects -> Window -> Extensions -> Text UI."
echo ""
read -r -p "Press Return to close..." _
