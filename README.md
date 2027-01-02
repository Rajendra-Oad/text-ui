<div align="center">

# Tyvani

**Words in motion.**

Text animation panel for Adobe Premiere Pro and After Effects.

<b>Premiere Pro</b> · <b>After Effects</b>

[![Version](https://img.shields.io/github/v/release/Rajendra-Oad/text-ui?color=F2B33D&label=version)](https://github.com/Rajendra-Oad/text-ui/releases/latest)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-F2B33D)](https://rajendra-oad.github.io/text-ui/)
![Status](https://img.shields.io/badge/status-Windows%20beta-F2B33D)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS*-555)
![Panel](https://img.shields.io/badge/panel-CEP%2010%E2%80%9315-555)

> **Release status:** Windows beta. Automated Node tests pass, but a live sign-off pass inside Premiere Pro and After Effects (and on macOS) is still pending — see [docs/LIVE_HOST_TEST_SHEET.md](docs/LIVE_HOST_TEST_SHEET.md). The CEP package is currently unsigned and relies on `PlayerDebugMode`.

<img src="./assets/01-animations-gallery.png" width="320" alt="Tyvani animation gallery" />

[Live Demo](https://rajendra-oad.github.io/text-ui/) · [Features](#features) · [Host support](#host-support) · [Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [Screenshots](#screenshots) · [Releasing](#releasing) · [Troubleshooting](#troubleshooting) · [Security](#security) · [Roadmap](#roadmap)

</div>

---

## Features

- Always-visible live preview stage with a **small centered handle** at the bottom edge (drag to resize height; click or press `Enter`/`Space` to toggle only the scrubbable **24px cutting-room timeline strip** without interrupting playback), single-row compact dropdowns (`Phase [In ▾]`, `Unit [Full text ▾]`, `Speed [1× ▾]`) matching the unified `22px` dropdown design across Gallery and Edit tabs, and **1:1 square preset cards** (including the bottom label) with top clearance for badges and favorite stars.
- Compact desktop density by default (optional **Normal** mode in Settings, touch-friendly sizing under `@media (pointer: coarse)`), lazy-mounted inspector/tabs, progressive card batching with full-catalog search, async cached font/plugin scanning, persistent onboarding preferences outside `cep_cache`, and an `Applying…` spinner with double-submit protection.
- Honest support badges (`AE only`, `Needs Sapphire` / `Needs Continuum` / `Needs Plugin`, `Approx`, `N/A`), smooth continuous playback while dragging sliders, preserved gallery scroll & active inspector tab across Back → Edit, safe card `Enter` (select/preview; `Ctrl+Enter` applies), and scoped Remove/Undo that preserves unrelated clip properties and user-keyframed effects.
- **108 animation presets** (92 visible by default, 16 consolidated variants, 10 AE-only presets gated out of Premiere Pro) including **Kinetic Flash** (word-by-word flash & glow reveal with keyword emphasis and optional background typography in AE/Preview), Arabic cursive-joining protection in preview, and `prefers-reduced-motion` support.
- **Motion**, **Style**, and **Layout** tabs for easing, stagger, **Clip Delay** across multi-selected clips, fonts, non-destructive Text Case, stroke, shadow, 9-point anchor snap, position, and SRT/JSON word-by-word captions.
- **SFX Studio** with 5 built-in code-generated sounds (`Pop`, `Click`, `Impact`, `Whoosh`, `Riser`) plus custom audio import and `Documents/TextMotion/SFX` discovery, interactive waveform trimming, volume, pan, speed, independent **Pitch** (`-12` to `+12` semitones), fades, high/low-pass filters, reverb, reverse, **Play with animation**, triggers (**Once**, **Word**, **Letter**, **Markers**), optional preset-to-sound linking (off by default), saved presets (export/import), and full-duration free-track placement checks so existing timeline audio is never overwritten.
- Keyboard friendly: `Space`, `R`, `Ctrl+Z` / `Ctrl+Y` inside the panel, 2D arrow keys with roving `tabindex` on the anchor grid, keyboard navigation on custom selects, and visible focus rings.
- Your presets survive updates (`extension/js/presets.user.js`).
- In-panel updater that checks GitHub Releases (`Rajendra-Oad/text-ui`), verifies the downloaded `text-ui.zip` against `text-ui.zip.sha256` before extracting, backs up the current install, and restores the backup if copying fails.

---

## Host support

| Capability | Premiere Pro | After Effects |
| --- | :---: | :---: |
| Apply animation to the selected clip or layer | ✅ | ✅ |
| Create a new animated text layer | — | ✅ |
| Position alignment (9-point, distribute, reset) | ✅ | ✅ |
| Remove animation / Clear Keys (Settings → Effects) | ✅ (with confirm) | ✅ |
| Word-by-word captions (SRT / plain text) | ✅ | ✅ |
| Clip Delay stagger across selected clips | ✅ | ✅ |
| SFX Studio & sequence/comp markers | ✅ | ✅ |
| Export MOGRT | — | ✅ |
| Undo / restore previous apply | ✅ (`Restore Previous`) | ✅ (native undo group) |

### Windows vs. macOS

| Area | Windows | macOS |
| --- | :---: | :---: |
| CEP panel (`extension/`) & ExtendScript (`ppro`/`ae`) | ✅ | ✅ (untested live) |
| One-click installer | ✅ `Install-Text-UI.bat` | ✅ `Install-Text-UI.command` (untested live) |
| In-panel auto-updater (`text-ui.zip`) | ✅ (`Expand-Archive`) | ✅ (`unzip`, untested live) |
| Cached `fonts-data.js` / `inventory-data.js` | Scanned on Windows | Re-scan inside host on Mac |
| Optional C++ `.aex` plug-in (`native/`) | Experimental | Windows-only (not needed by panel) |

Targets versions **2023–2025**. The manifest also allows **2020–2022** (CEP 10) and **2026–2027+** (CSXS 12–15); treat those as untested. Some properties are preview-only in a given host; the panel labels them (`(Preview)` / `(AE/Preview)`).

---

## Install

No terminal commands needed — just download **`text-ui.zip`** from the [latest release](https://github.com/Rajendra-Oad/text-ui/releases/latest) (or clone/download this repo), extract it, and double-click the installer for your OS:

| OS | One-Click Install | Install Folder |
| --- | --- | --- |
| **Windows** | Double-click **`Install-Text-UI.bat`** | `%APPDATA%\Adobe\CEP\extensions\com.rajendraoad.textui` |
| **macOS** | Double-click **`Install-Text-UI.command`** *(untested live; if Gatekeeper blocks it, right-click → **Open**)* | `~/Library/Application Support/Adobe/CEP/extensions/com.rajendraoad.textui` |

Both installers work without Admin/UAC, enable `PlayerDebugMode=1` for `CSXS.9`–`CSXS.15` (Adobe 2020–2027+), auto-migrate any legacy `com.textmotionnative.panel` folder into backups, and preserve your `js/presets.user.js`.

After installing, restart Premiere Pro or After Effects and open **Window → Extensions → Tyvani**.

<p align="center">
  <img src="./assets/guide-01-download.png" width="680" alt="Step 1: Clone or download Tyvani" />
</p>

<p align="center">
  <img src="./assets/guide-02-powershell.png" width="680" alt="Step 2: Run installer" />
</p>

<p align="center">
  <img src="./assets/guide-03-open-panel.png" width="680" alt="Step 3: Open Window -> Extensions -> Tyvani" />
</p>

<details>
<summary>Optional: manual PowerShell / Terminal commands</summary>

**Windows (PowerShell, from repo root):**
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope   # install
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1      # verify
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-cep.ps1           # remove
```

**macOS (Terminal, if `.command` is not executable yet):**
```bash
chmod +x Install-Text-UI.command
./Install-Text-UI.command
```

</details>

<p align="center">
  <img src="./assets/guide-04-file-explorer.png" width="760" alt="Highlighted File Explorer folder map for TextMotionNative" />
</p>

<p align="center">
  <img src="./assets/guide-05-terminal-live.png" width="760" alt="Highlighted PowerShell terminal install and verification output" />
</p>

---

## Usage

| Premiere Pro | After Effects |
| --- | --- |
| 1. Select text or graphic clips on the timeline | 1. Select a text layer (or use **Create**) |
| 2. Pick an animation and preview it | 2. Pick an animation and preview it |
| 3. Tune **Motion** / **Style** / **Layout** / **SFX** | 3. Tune **Motion** / **Style** / **Layout** / **SFX** |
| 4. **Apply to Clip** / **Apply to N Clips** | 4. **Apply to Clip** |

In Premiere Pro, **Remove** (in the sticky footer or **Settings → Effects**) asks for confirmation before removing Tyvani-managed keyframes on the selected clip (preserving unrelated user-keyframed properties and saving a snapshot first), and **Restore Previous** restores the snapshot saved before the last Apply or Remove.

---

## How it works

### Architecture

```mermaid
flowchart LR
    U(["Editor"]) --> UI
    subgraph PANEL["CEP panel: HTML, CSS, JavaScript"]
        UI["Gallery and inspector"] --> ENG["Animation engine<br/>easing, segmentation, keyframes"]
        ENG --> PRE["Live preview"]
        ENG --> BR["Host bridge"]
        UPD["Updater"]
    end
    BR -- "evalScript + JSON" --> PR["host/ppro/index.jsx<br/>(ExtendScript)"]
    BR -- "evalScript + JSON" --> AE["host/ae/index.jsx<br/>(ExtendScript)"]
    PR --> PT[("Premiere timeline")]
    AE --> AC[("AE composition")]
    UPD <-- "HTTPS" --> GH[("GitHub Releases")]
```

### What happens on Apply

```mermaid
sequenceDiagram
    actor U as Editor
    participant P as Panel
    participant B as Host bridge
    participant H as Host script
    participant A as Premiere / AE
    U->>P: Click Apply
    P->>P: Build keyframe plan
    P->>B: Send plan
    B->>H: evalScript(JSON)
    H->>A: Write keyframes
    A-->>H: Read back values
    H-->>B: ok, verified, warnings
    B-->>P: Result
    P-->>U: Toast message
```

### Release and update

```mermaid
flowchart TD
    A["Bump version and push tag vX.Y.Z"] --> B["GitHub Actions runs ES3 check<br/>and all Node test suites"]
    B --> C["Package text-ui.zip (no .debug)<br/>+ text-ui.zip.sha256, publish Release"]
    C --> D["Panel checks on launch"]
    D --> E{"Newer version?"}
    E -- "No" --> F["Nothing to do"]
    E -- "Yes" --> G{"Writable folder, no native files,<br/>and .sha256 present?"}
    G -- "No" --> H["Download Release in browser"]
    G -- "Yes" --> I["Download zip + verify SHA-256"]
    I -- "Mismatch / invalid" --> M["Delete zip and abort"]
    I -- "Verified" --> N["Back up, copy (preserves<br/>js/presets.user.js)"]
    N --> J{"Copy succeeded?"}
    J -- "Yes" --> K["Reload panel"]
    J -- "No" --> L["Restore backup"]
```

**Release badges:** `BUG FIX` (patch or `[fix]`), `FEATURE` (minor or `[feat]`), `MAJOR` (major or `[major]`), `NATIVE` (`.aex` or installer included; restart needed).

---

## Screenshots

> Captured from the latest standalone Tyvani panel build (`extension/`) in Chromium (`360×740` @2×) with 1:1 square preset cards and unified compact dropdowns; live Premiere Pro / After Effects host captures (with populated host effects/plugins) remain pending the live-host QA pass. `09-auto-updater.png` shows the update banner using sample `v1.1.1 → v1.2.0` release text.

| Gallery | Motion | Style |
| :---: | :---: | :---: |
| ![Gallery](./assets/01-animations-gallery.png) | ![Motion](./assets/02-animations-customize.png) | ![Style](./assets/07-customize-style.png) |

| Layout | SFX Studio | Updater |
| :---: | :---: | :---: |
| ![Layout](./assets/08-customize-layout.png) | ![SFX Studio](./assets/10-customize-sfx.png) | ![Updater](./assets/09-auto-updater.png) |

| Status | Effects | Plugins |
| :---: | :---: | :---: |
| ![Status](./assets/03-settings-status.png) | ![Effects](./assets/04-settings-effects.png) | ![Plugins](./assets/05-settings-plugins.png) |

| Presets |
| :---: |
| ![Presets](./assets/06-settings-presets.png) |

---

## Releasing

1. Update the version in `extension/CSXS/manifest.xml` (both `ExtensionBundleVersion` and `<Extension Version="...">`, numeric only), `extension/js/core/capabilities.js`, `extension/index.html`, and `installer/TextMotionNative.iss`.
2. Run the ES3 check and all test suites:

```powershell
node scripts\check-es3.js
if ($LASTEXITCODE -ne 0) { throw "ES3 check failed" }
Get-ChildItem tests\phase*.test.js | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Failed: $($_.Name)" }
}
```

3. Commit, tag, and push:

```powershell
git add .
git commit -m "[fix] describe your change"
git tag v1.1.2
git push origin main --tags
```

[`.github/workflows/release.yml`](.github/workflows/release.yml) verifies the tag matches `manifest.xml` and `capabilities.js`, runs `node scripts/check-es3.js` and every `tests/phase*.test.js` suite, zips the production whitelist of `extension/` (excluding `.debug`) into `text-ui.zip`, generates `text-ui.zip.sha256`, and publishes both assets via `softprops/action-gh-release@v2`.

---

## Project structure

```text
extension/       CEP panel (ships in text-ui.zip)
  CSXS/          manifest.xml
  js/core/       animation engine and host bridge
  js/services/   preview, sfx-engine, presets, diagnostics, updater, local-scanner
  js/ui/         panel tabs (animations, captions, effects, plugins, presets, sfx)
  host/ppro, ae/ ExtendScript for each app
docs/            GitHub Pages demo site + reference docs & LIVE_HOST_TEST_SHEET.md
assets/          README screenshots
scripts/         install, verify, build, check-es3, diagnose
installer/       optional Inno Setup installer
native/          experimental C++ plug-in
tests/           21 Node test suites (phase1–phase21)
```

---

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Panel missing from **Window → Extensions** | Rerun `install-cep.ps1 -UserScope`, restart the app, run `verify-cep-install.ps1` to find duplicate copies |
| **Download Release** instead of **Update Now** | The folder is read-only (reinstall with `-UserScope`), the release has native files, or the release lacks `text-ui.zip.sha256` |
| **SHA-256 checksum mismatch** | Download was corrupted or altered; update aborted before extraction. Try again later or inspect the GitHub Release manually |
| No update banner | The repo must be public with a release newer than the manifest version; try **⋯ → Check for Updates** |
| Update check fails with HTTP 403 | GitHub limits anonymous requests per network; try again later |

---

## Security

- `PlayerDebugMode=1` lets any unsigned CEP panel load. For public distribution, sign the package as a ZXP with Adobe's `ZXPSignCmd` and remove `PlayerDebugMode` from the installers.
- `extension/.debug` opens local debugging ports. `.github/workflows/release.yml` excludes it from release zips; delete it from any dev install you share manually.
- The updater verifies every downloaded `text-ui.zip` against `text-ui.zip.sha256` before extracting and refuses mismatched or missing checksums. It still trusts the repository's GitHub Releases, so protect the GitHub account with two-factor authentication.
- Built-in SFX Studio sounds are synthesized from code with no third-party audio licenses required.

---

## Roadmap

- Complete the live host sign-off matrix across advertised Windows and macOS host versions ([docs/LIVE_HOST_TEST_SHEET.md](docs/LIVE_HOST_TEST_SHEET.md)) and drop any untested version.
- Refresh README screenshots from live Premiere Pro / After Effects host windows (standalone panel screenshots are already refreshed, including SFX Studio).
- Sign the package as a ZXP with Adobe's `ZXPSignCmd` and remove the `PlayerDebugMode` requirement from installers.
- Complete trademark clearance for the **Tyvani** name.
- Migrate to UXP ahead of Adobe's CEP deprecation timeline (Premiere Marketplace submissions stop Dec 2027; CEP retires end of 2029).

Completed recently:
- Square `1:1` preset cards (including bottom label) with extra top clearance for badges and favorite stars, unified compact `22px` dropdowns across Gallery and Edit tabs, single-row `Phase` / `Unit` / `Speed` toolbar, and inline **Brand Styles** row fix.
- Compact desktop UI density (optional Normal mode), centered drag-to-resize / click-to-toggle playback handle (Hide Preview removed), external `Phase` / `Unit` / `Speed` labels, top-left header text icon removed.
- Persistent cross-install preferences (`%APPDATA%\Tyvani\preferences.json` / `~/Library/Application Support/Tyvani/preferences.json`), scoped `cep_cache` cleanup, lazy-mounted inspector & tabs, progressive gallery rendering, async cached scanning, serialized host queue with `Retry`, and deferred 6h-cached update checks.
- Smooth continuous slider playback, preserved gallery scroll & inspector tab, safe card `Enter` preview, `Applying…` busy guard, `Approx` badges, and scoped PPRO/AE Remove & Undo preserving unrelated user keyframes and effects.
- **Clear Keys** and 9-point alignment/distribute/reset for After Effects, **Restore Previous** snapshot and **Clear Keys** confirmation in Premiere Pro, and **Clip Delay** stagger.
- **SFX Studio** with 5 built-in synthesized sounds, waveform trim, independent pitch/speed, marker trigger, and full-duration overwrite protection.
- CI gate in `.github/workflows/release.yml` (tag/manifest match, `check-es3.js`, all Node test suites, `.debug` exclusion) and SHA-256 verification in the updater.

<sub>An earlier version used Asteria as a design reference. Adobe, Adobe Premiere, and After Effects are either registered trademarks or trademarks of Adobe in the United States and/or other countries. This project is not affiliated with or endorsed by Adobe.</sub>
