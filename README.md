# Text UI

A lightweight, minimalist **Adobe Premiere Pro & After Effects CEP extension** for applying smooth text animations, presets, and motion controls—with a built-in **1-click GitHub Auto-Updater** so you never have to run terminal commands for updates.

<p align="center">
  <img src="./assets/01-animations-gallery.png" width="320" alt="Text UI Animations Gallery" />
</p>

> For contributor rules, design tokens, and AI coding guidelines, see [`AGENTS.md`](AGENTS.md).

---

## Features

- **Minimalist Studio UI:** High-contrast dark interface with a live full-bleed preview stage (square bottom corners for the unclipped 3px scrubbable progress bar), readable `0.6x` / `1x` / `1.5x` speed pills, compact `360–440px` responsive layout, WCAG-compliant contrast, and `prefers-reduced-motion` support.
- **3-Tab Customize Inspector:** Fast tuning across **Motion**, **Style** (including non-destructive Text Case, Stroke, and Drop Shadow), and **Layout** (9-point Anchor Snap, spacing, Auto-Wrap, and SRT/JSON captions) without cluttering the Premiere Pro workspace.
- **Smart Preset Management:** Built-in animation library plus user-saved presets (`js/presets.user.js`) that stay untouched across updates, plus JSON import/export and non-blocking **Undo** toast on `Replace Props`.
- **In-Panel GitHub Auto-Updater:** Automatically checks `Rajendra-Oad/text-ui` Releases and slides down a top-down notification banner when a new version is available—no terminal or manual zipping required.
- **Clear Update Badges:** Color-coded pills distinguish every release type (all ≥ 4.5:1 contrast with white text):
  - `BUG FIX` (Amber `#B45309`) — Patch bump (`1.0.x`) or `[fix]` tag
  - `FEATURE` (Blue `#1D64D8`) — Minor bump (`1.x.0`) or `[feat]` tag
  - `MAJOR` (Purple `#6D28D9`) — Major bump (`x.0.0`) or `[major]` tag
  - `NATIVE` (Red `#B91C1C`) — Includes `.aex` / installer update (browser download + restart)
- **Offline-Safe & Rollback Protected:** Backs up the existing extension before overwriting files and restores automatically if an update fails.
- **Keyboard Navigation:** Full keyboard support for browsing presets, scrubbing playback, navigating custom selects, and stepping across the 9-point Anchor Snap grid.

---

## Screenshots

| Animations Gallery | Customize Inspector | Settings & Update Status |
| :---: | :---: | :---: |
| ![Gallery](./assets/01-animations-gallery.png) | ![Customize](./assets/02-animations-customize.png) | ![Settings](./assets/03-settings-status.png) |

| Style Tab | Layout Tab | Auto-Updater Banner |
| :---: | :---: | :---: |
| ![Style](./assets/04-customize-style.png) | ![Layout](./assets/05-customize-layout.png) | ![Auto-Updater](./assets/06-auto-updater.png) |

---

## How It Works

```text
  GitHub Repo (Rajendra-Oad/text-ui)
  ┌──────────────────────────────────────────┐
  │ Push tag (e.g. v1.0.3)                   │
  │   └─► GitHub Actions (.github/workflows) │
  │         └─► Zips extension/ → text-ui.zip│
  │               └─► Publishes Release      │
  └─────────────────────┬────────────────────┘
                        │ HTTPS check on launch / "..." → Check for Updates
                        ▼
  Premiere Pro Panel (Text UI)
  ┌──────────────────────────────────────────┐
  │ Top-down banner slides in:               │
  │ [BUG FIX]  v1.0.2 → v1.0.3   [Update Now]│
  │   └─► Downloads text-ui.zip to temp      │
  │   └─► Backs up current install           │
  │   └─► Preserves js/presets.user.js       │
  │   └─► Overwrites files in %APPDATA%      │
  │   └─► Reloads panel live (no terminal)   │
  └──────────────────────────────────────────┘
```

- **Zero-build CEP 11 stack:** Runs directly from `extension/` (no bundler, no framework, `--enable-nodejs` + `--mixed-context` enabled in [`extension/CSXS/manifest.xml`](extension/CSXS/manifest.xml)).
- **Internal technical IDs preserved:** CEP bundle ID remains `com.textmotionnative.panel` and the optional native binary remains `TextMotionNative.aex`.

---

## Installation

Close Premiere Pro and After Effects, then run in PowerShell from the repo root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope
```

Installs to `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` (user-writable, no Admin/UAC prompt required) and enables `PlayerDebugMode=1` for CSXS 9–12. Open via **Window → Extensions → Text UI**.

Verify or uninstall:

```powershell
# SHA-256 verification (includes js/services/updater.js)
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1

# Uninstall
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-cep.ps1
```

---

## Publishing a Release

1. Bump numeric `ExtensionBundleVersion` and `<Extension ... Version="...">` in [`extension/CSXS/manifest.xml`](extension/CSXS/manifest.xml) (no `-rc` suffix).
2. Commit, tag, and push:

```powershell
git add .
git commit -m "[fix] describe your change"
git tag v1.0.3
git push origin main --tags
```

[`.github/workflows/release.yml`](.github/workflows/release.yml) automatically packages `extension/` into `text-ui.zip` and publishes the GitHub Release via `softprops/action-gh-release@v2`.

---

## Keyboard Shortcuts

| Context | Key | Action |
| --- | --- | --- |
| Global (outside text inputs/buttons) | `Space` | Play / Pause preview |
| Global (outside text inputs) | `R` | Replay preview |
| Global / Customize | `Ctrl+Z` / `Cmd+Z` | Undo parameter change |
| Global / Customize | `Ctrl+Y` / `Ctrl+Shift+Z` | Redo parameter change |
| Preview Progress Bar | `←` / `→` / `↓` / `↑` | Scrub preview frame |
| Preview Progress Bar | `Home` / `End` | Jump to start / end |
| 9-Point Anchor Snap Grid | `←` `→` `↑` `↓` | Move focus across 3×3 grid (roving `tabindex`) |
| 9-Point Anchor Snap Grid | `Enter` / `Space` | Activate focused anchor |
| Custom Select Dropdown | `Space` / `Enter` / `↓` | Open menu & focus current option |
| Custom Select Dropdown | `↓` / `↑` / `Home` / `End` | Navigate options |
| Custom Select Dropdown | `Enter` / `Space` | Select option & return focus |
| Custom Select Dropdown | `Escape` / `Tab` | Close menu & return focus to trigger |
| Preset Cards | `Enter` / `Space` | Select focused preset |

---

## Running Tests

```powershell
foreach ($t in 'phase1-engine.test.js','phase2-effects.test.js','phase3-text-animation.test.js','phase4-plugin-integration.test.js','phase5-animation-library.test.js','phase6-gallery.test.js','phase7-production-stability.test.js') {
    node "tests\$t"
    if ($LASTEXITCODE -ne 0) { throw "Failed: $t" }
}
```

## Roadmap

- [ ] Strip auto-generated `**Full Changelog**: ...` lines from GitHub release summaries in the update banner.
- [ ] Live Premiere Pro & After Effects QA sign-off (`cep_node` self-update + reload, native keyframe parity, multi-clip batch apply).
- [ ] Expanded creator/caption preset packs with word-level timing templates.
- [ ] Experimental native `.aex` and Inno Setup builds (`scripts/build-native.ps1`, `scripts/build-installer.ps1 -Compile`).
