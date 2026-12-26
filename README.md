# Text UI

A lightweight, minimalist **Adobe Premiere Pro & After Effects CEP panel** for smooth text animations, presets, and motion controls—with a built-in **1-click GitHub Auto-Updater** (`Rajendra-Oad/text-ui`).

<p align="center">
  <img src="./assets/01-animations-gallery.png" width="320" alt="Text UI Animations Gallery" />
</p>

---

## Key Features

- **Minimalist Dark Studio UI:** High-contrast dark interface with a full-bleed preview stage, square bottom corners for an unclipped 3px scrubbable progress bar, readable `0.6x` / `1x` / `1.5x` speed pills, compact `360–440px` responsive layout, WCAG-compliant contrast, and `prefers-reduced-motion` / `prefers-reduced-transparency` support.
- **3-Tab Customize Inspector:** Focused editing across **Motion** (easing curve grid, speed, stagger, order, timing, keyframes, wiggle, motion blur), **Style** (font, non-destructive Text Case, `B / I / U / S`, Stroke, Drop Shadow), and **Layout** (spacing, alignment, 9-point Anchor Snap, `Pos X / Pos Y`, Auto-Wrap, SRT/JSON captions).
- **Full Keyboard Navigation:** Shortcuts for playback (`Space`, `R`) and Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), roving `tabindex` + 2D arrow keys on the 9-point anchor grid, full keyboard control on custom select menus, visible focus rings, and an accessible live toast region.
- **Preset Protection:** User-saved presets live in `extension/js/presets.user.js` and are preserved across installers and live auto-updates.
- **1-Click GitHub Auto-Updater:** Checks `Rajendra-Oad/text-ui` Releases silently on startup (or manually via **⋯ → Check for Updates**), backs up the current install before updating, rolls back on error, and labels every release with color-coded badges:
  - `BUG FIX` (Amber `#B45309`) — Patch bump (`1.0.x`) or `[fix]` tag
  - `FEATURE` (Blue `#1D64D8`) — Minor bump (`1.x.0`) or `[feat]` tag
  - `MAJOR` (Purple `#6D28D9`) — Major bump (`x.0.0`) or `[major]` tag
  - `NATIVE` (Red `#B91C1C`) — Includes `.aex` / installer assets (browser download + restart)

---

## Screenshots

| Animations Gallery | Customize — Motion | Customize — Style |
| :---: | :---: | :---: |
| ![Animations Gallery](./assets/01-animations-gallery.png) | ![Customize Motion](./assets/02-animations-customize.png) | ![Customize Style](./assets/07-customize-style.png) |

| Customize — Layout | Auto-Updater Banner | Settings & Status |
| :---: | :---: | :---: |
| ![Customize Layout](./assets/08-customize-layout.png) | ![Auto-Updater Banner](./assets/09-auto-updater.png) | ![Settings Status](./assets/03-settings-status.png) |

| Effects Library | Plugins Inventory | Presets Manager |
| :---: | :---: | :---: |
| ![Settings Effects](./assets/04-settings-effects.png) | ![Settings Plugins](./assets/05-settings-plugins.png) | ![Settings Presets](./assets/06-settings-presets.png) |

---

## Supported Host Apps

### Adobe Premiere Pro (2023–2025)
- **Open:** `Window → Extensions → Text UI`
- **Workflow:** Select one or more text/graphic clips on the timeline, preview an animation (with `Clip` sync to pull Source Text), tune Motion / Style / Layout, and click **Apply to Clip** (or **Apply to N Clips** for multi-selection batch apply).
- **Host notes:** **Create** is After Effects only (disabled in Premiere with tooltip). Properties that Premiere's DOM cannot natively write (`Word Gap`, `Underline`, `Motion Blur` / `Stroke` depending on route) are flagged with `(Preview)` / `(AE/Preview)` labels and `partialNotices`.
- **Live hot-reload updates:** Panel-only CEP releases (`text-ui.zip`) update in place inside `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` and reload the panel live without restarting Premiere Pro.
- **When a restart is required:** Releases flagged `NATIVE` (containing an updated `TextMotionNative.aex` binary or `.exe` installer) open in your browser for manual install and require restarting Premiere Pro.

### Adobe After Effects (2023–2025)
- **Open:** `Window → Extensions → Text UI`
- **Workflow:** Select a text layer and click **Apply to Clip**, or click **Create** to build a new animated text layer directly in the active composition (consumes Speed, Stagger, Distance, Motion Blur, styling, and keyframes). MOGRT export is also available under **Motion → More Settings → AE Layer & MOGRT**.
- **Host notes:** Styling not natively supported on AE `TextDocument` (such as `wordGap`, underline mode/thickness, and `strikethrough`) is marked preview-only and surfaced in `partialNotices`.
- **Live hot-reload updates:** Panel-only CEP releases (`text-ui.zip`) update in place and reload the panel live without restarting After Effects.
- **When a restart is required:** Releases flagged `NATIVE` (updated `.aex` plugin or installer) require closing After Effects, installing the release package, and restarting.

---

## How Auto-Updates Work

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
  Premiere Pro / After Effects (Text UI)
  ┌──────────────────────────────────────────┐
  │ Top-down banner slides in:               │
  │ [BUG FIX]  v1.0.2 → v1.0.3   [Update Now]│
  │   └─► Downloads text-ui.zip to temp      │
  │   └─► Extracts & backs up current install│
  │   └─► Preserves js/presets.user.js       │
  │   └─► Copies updated files & verifies    │
  │   └─► Reloads panel live (no terminal)   │
  └──────────────────────────────────────────┘
```

If the install folder is read-only (e.g., under `Program Files`) or the release is flagged `NATIVE`, the primary button automatically switches to **Download Release** and opens the GitHub release page in your browser.

---

## One-Time Installation

Close Premiere Pro and After Effects, then run in PowerShell from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope
```

This installs **Text UI** to `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` (user-writable, no Admin/UAC needed so 1-click updates work) and sets `PlayerDebugMode=1` for CSXS 9–12.

Open the panel via **Window → Extensions → Text UI**.

Verify or uninstall:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-cep.ps1
```

---

## Releasing Updates

1. Bump numeric `ExtensionBundleVersion` and `<Extension ... Version="...">` in [`extension/CSXS/manifest.xml`](extension/CSXS/manifest.xml) (no `-rc` suffix).
2. Commit, tag, and push:

```powershell
git add .
git commit -m "[fix] describe your change"
git tag v1.0.3
git push origin main --tags
```

[`.github/workflows/release.yml`](.github/workflows/release.yml) automatically packages `extension/` into `text-ui.zip`, verifies `index.html`, and publishes the GitHub Release via `softprops/action-gh-release@v2`.

---

## Project Structure

```text
.
├── .github/workflows/release.yml   # Automated tag → text-ui.zip GitHub Release workflow
├── assets/                         # README UI screenshots (served on GitHub)
├── extension/                      # Zero-build Adobe CEP 11 panel
│   ├── CSXS/manifest.xml           # Bundle metadata, Menu="Text UI", Node flags
│   ├── index.html                  # Shell, update banner, preview stage, settings sheet
│   ├── css/studio.css              # Single dark-studio stylesheet & design tokens
│   ├── host/ppro/index.jsx         # Premiere Pro ExtendScript engine (ES3)
│   ├── host/ae/index.jsx           # After Effects ExtendScript engine (ES3)
│   ├── js/core/                    # Easing, segmentation, evaluator, keyframes, bridge
│   ├── js/services/                # Preview, controller, presets, diagnostics, updater
│   ├── js/ui/                      # Animations, Effects, Plugins, Presets views
│   └── js/presets.user.js          # Protected user presets (preserved on update)
├── installer/TextMotionNative.iss  # Optional Inno Setup per-user installer
├── native/                         # Optional experimental C++ plug-in (.aex)
├── scripts/                        # Install, verify, uninstall, diagnostics & build scripts
└── tests/                          # 7 Node test suites (phase1 through phase7)
```

---

## Troubleshooting

- **Panel doesn't appear in `Window → Extensions`:** Re-run `scripts\install-cep.ps1 -UserScope`, make sure Premiere Pro / After Effects was restarted, and check for duplicate copies with `scripts\verify-cep-install.ps1`.
- **Update button shows `Download Release` instead of `Update Now`:** Either the install folder is read-only (reinstall with `-UserScope` into `%APPDATA%`), or the release includes a native `.aex` / installer update (`NATIVE` badge) requiring manual download and host restart.
- **No update banner appears:** Make sure `Rajendra-Oad/text-ui` is public and has a published release tag higher than `ExtensionBundleVersion` in `extension/CSXS/manifest.xml`. You can also trigger a manual check via **⋯ → Check for Updates** (dismissed versions are remembered in `localStorage` until a newer tag is released).
- **Run local verification checks:**
  ```powershell
  foreach ($t in 'phase1-engine.test.js','phase2-effects.test.js','phase3-text-animation.test.js','phase4-plugin-integration.test.js','phase5-animation-library.test.js','phase6-gallery.test.js','phase7-production-stability.test.js') {
      node "tests\$t"
      if ($LASTEXITCODE -ne 0) { throw "Failed: $t" }
  }
  ```
- **Note on internal IDs:** Bundle ID `com.textmotionnative.panel` and the optional native binary `TextMotionNative.aex` intentionally keep their internal names so existing registrations, local storage, and host paths remain compatible.
