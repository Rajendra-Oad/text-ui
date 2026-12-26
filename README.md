# Text UI (`TextMotionNative`)

Zero-build Vanilla HTML/CSS/JS **Adobe CEP 11** text animation panel for **Premiere Pro** and **After Effects** (2023–2025), with a built-in **GitHub Auto-Updater** (`Rajendra-Oad/text-ui`).

See [`AGENTS.md`](AGENTS.md) for architecture rules, UI decisions, and contributor/AI guidelines.

## Install (Per-User, Live-Update Ready)

Close Premiere Pro / After Effects, then run:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope
```

This installs to `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` (user-writable, no Admin/UAC needed so 1-click updates work). Open **Window → Extensions → Text UI**.

Verify an existing install:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
```

## Key Features
- **Preset Gallery & Full-Bleed Preview Stage:** Scrubbable 3px progress bar, keyframe markers, Play/Replay controls, keyboard shortcuts (`Space`, `R`), and 360px+ responsive layout.
- **3-Tab Customize Inspector:** `Motion` | `Style` | `Layout` with non-destructive Text Case, Stroke, Drop Shadow, 9-point Anchor Snap grid (roving `tabindex` + arrow keys), Auto-Wrap/Captions (SRT/JSON), Undo/Redo, and preset import/export.
- **GitHub Auto-Updater:** Top-down slide notification banner with color-coded badges (`BUG FIX`, `FEATURE`, `MAJOR`, `NATIVE`), expandable release notes, live download progress, `js/presets.user.js` preservation, and browser download fallback for native/read-only installs.

## Test

```powershell
foreach ($t in 'phase1-engine.test.js','phase2-effects.test.js','phase3-text-animation.test.js','phase4-plugin-integration.test.js','phase5-animation-library.test.js','phase6-gallery.test.js','phase7-production-stability.test.js') {
    node "tests\$t"
    if ($LASTEXITCODE -ne 0) { throw "Failed: $t" }
}
```

## Publishing a Release

1. Bump numeric `ExtensionBundleVersion` and `<Extension ... Version="...">` in [`extension/CSXS/manifest.xml`](extension/CSXS/manifest.xml).
2. Commit, tag, and push:

```powershell
git add .
git commit -m "[fix] describe change"
git tag v1.0.1
git push origin main --tags
```

[`.github/workflows/release.yml`](.github/workflows/release.yml) automatically packages `extension.zip` and publishes the GitHub Release.

## Experimental Native Plug-in & Installer

- Build native `.aex` (experimental): `.\scripts\build-native.ps1` (`TEXTMOTION_AE_SDK_ROOT` overrides SDK path).
- Build Inno Setup installer: `.\scripts\build-installer.ps1 -Compile` (definition: [`installer/TextMotionNative.iss`](installer/TextMotionNative.iss)).
