<div align="center">

# Glyphbeat

**Time your text, letter by letter.**

Text animation panel for Adobe Premiere Pro and After Effects.

<b>Premiere Pro</b> · <b>After Effects</b>

[![Version](https://img.shields.io/github/v/release/Rajendra-Oad/text-ui?color=F2B33D&label=version)](https://github.com/Rajendra-Oad/text-ui/releases/latest)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-F2B33D)](https://rajendra-oad.github.io/text-ui/)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS*-555)
![Panel](https://img.shields.io/badge/panel-CEP%2010%E2%80%9315-555)

<img src="./assets/01-animations-gallery.png" width="320" alt="Glyphbeat animation gallery" />

[Live Demo](https://rajendra-oad.github.io/text-ui/) · [Features](#features) · [Host support](#host-support) · [Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [Screenshots](#screenshots) · [Releasing](#releasing) · [Troubleshooting](#troubleshooting) · [Security](#security) · [Roadmap](#roadmap)

</div>

---

## Features

- Live preview with a scrubbable 3px progress bar (square bottom corners so nothing clips) and `0.6x` / `1x` / `1.5x` speed pills.
- **Motion**, **Style**, and **Layout** tabs for easing, stagger, fonts, non-destructive Text Case, stroke, shadow, 9-point anchor snap, position, and SRT/JSON captions.
- Keyboard friendly: `Space`, `R`, `Ctrl+Z` / `Ctrl+Y` inside the panel, 2D arrow keys with roving `tabindex` on the anchor grid, keyboard navigation on custom selects, and visible focus rings.
- Your presets survive updates (`extension/js/presets.user.js`).
- In-panel updater that checks GitHub Releases (`Rajendra-Oad/text-ui`), backs up the current install, and restores the backup if copying fails.

---

## Host support

| Capability | Premiere Pro | After Effects |
| --- | :---: | :---: |
| Apply animation to the selected clip or layer | ✅ | ✅ |
| Create a new animated text layer | — | ✅ |
| Position alignment | ✅ | — |
| Clear Keys button (Settings → Effects) | ✅ | — |
| Export MOGRT | — | ✅ |
| Undo an apply in one step | — | ✅ |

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

After installing, restart Premiere Pro or After Effects and open **Window → Extensions → Glyphbeat**.

<p align="center">
  <img src="./assets/guide-01-download.png" width="680" alt="Step 1: Clone or download Glyphbeat" />
</p>

<p align="center">
  <img src="./assets/guide-02-powershell.png" width="680" alt="Step 2: Run installer" />
</p>

<p align="center">
  <img src="./assets/guide-03-open-panel.png" width="680" alt="Step 3: Open Window -> Extensions -> Glyphbeat" />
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
| 3. Tune **Motion** / **Style** / **Layout** | 3. Tune **Motion** / **Style** / **Layout** |
| 4. **Apply to Clip** / **Apply to N Clips** | 4. **Apply to Clip** |

In Premiere Pro, **Clear Keys** (under **⋯ → Effects**) removes animated Motion/Opacity keyframes on the selected clip immediately.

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
    A["Bump version and push tag vX.Y.Z"] --> C["GitHub Actions packages text-ui.zip<br/>and publishes Release"]
    C --> D["Panel checks on launch"]
    D --> E{"Newer version?"}
    E -- "No" --> F["Nothing to do"]
    E -- "Yes" --> G{"Writable folder and<br/>no native files?"}
    G -- "No" --> H["Download Release in browser"]
    G -- "Yes" --> I["Download, back up, copy<br/>(preserves js/presets.user.js)"]
    I --> J{"Copy succeeded?"}
    J -- "Yes" --> K["Reload panel"]
    J -- "No" --> L["Restore backup"]
```

**Release badges:** `BUG FIX` (patch or `[fix]`), `FEATURE` (minor or `[feat]`), `MAJOR` (major or `[major]`), `NATIVE` (`.aex` or installer included; restart needed).

---

## Screenshots

| Gallery | Motion | Style |
| :---: | :---: | :---: |
| ![Gallery](./assets/01-animations-gallery.png) | ![Motion](./assets/02-animations-customize.png) | ![Style](./assets/07-customize-style.png) |

| Layout | Updater | Status |
| :---: | :---: | :---: |
| ![Layout](./assets/08-customize-layout.png) | ![Updater](./assets/09-auto-updater.png) | ![Status](./assets/03-settings-status.png) |

| Effects | Plugins | Presets |
| :---: | :---: | :---: |
| ![Effects](./assets/04-settings-effects.png) | ![Plugins](./assets/05-settings-plugins.png) | ![Presets](./assets/06-settings-presets.png) |

---

## Releasing

1. Update the version in `extension/CSXS/manifest.xml` (both `ExtensionBundleVersion` and `<Extension Version="...">`, numeric only), `extension/js/core/capabilities.js`, `extension/index.html`, and `installer/TextMotionNative.iss`.
2. Run the tests:

```powershell
Get-ChildItem tests\phase*.test.js | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Failed: $($_.Name)" }
}
```

3. Commit, tag, and push:

```powershell
git add .
git commit -m "[fix] describe your change"
git tag v1.0.4
git push origin main --tags
```

[`.github/workflows/release.yml`](.github/workflows/release.yml) zips `extension/` into `text-ui.zip`, checks that `index.html` is present, and publishes the GitHub Release via `softprops/action-gh-release@v2`.

---

## Project structure

```text
extension/       CEP panel (ships in text-ui.zip)
  CSXS/          manifest.xml
  js/core/       animation engine and host bridge
  js/services/   preview, presets, diagnostics, updater
  js/ui/         panel tabs
  host/ppro, ae/ ExtendScript for each app
docs/            GitHub Pages demo site (index.html, styles.css, demo.js, assets/) + reference docs
assets/          README screenshots
scripts/         install, verify, build, diagnose
installer/       optional Inno Setup installer
native/          experimental C++ plug-in
tests/           7 Node test suites
```

---

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Panel missing from **Window → Extensions** | Rerun `install-cep.ps1 -UserScope`, restart the app, run `verify-cep-install.ps1` to find duplicate copies |
| **Download Release** instead of **Update Now** | The folder is read-only (reinstall with `-UserScope`) or the release has native files |
| No update banner | The repo must be public with a release newer than the manifest version; try **⋯ → Check for Updates** |
| Update check fails with HTTP 403 | GitHub limits anonymous requests per network; try again later |

---

## Security

- `PlayerDebugMode=1` lets any unsigned CEP panel load. For public distribution, sign the package as a ZXP.
- `extension/.debug` opens local debugging ports. Delete it from installs you share with others (or exclude it from `.github/workflows/release.yml`).
- The updater trusts whatever is published in this repository's Releases, so protect the GitHub account with two-factor authentication.

---

## Roadmap

- Migrate to UXP for future Adobe host releases (Premiere Pro 2023 users still need this CEP build).
- Add **Clear Keys** and alignment for After Effects, plus a two-click confirm on **Clear Keys** in Premiere Pro.
- Gate `.github/workflows/release.yml` on tag-vs-manifest checks, Node tests, and exclude `extension/.debug` from release zips.
- Verify downloaded release zips against a SHA-256 checksum.
- Sign the package as a ZXP.

<sub>An earlier version used Asteria as a design reference. Adobe, Adobe Premiere, and After Effects are either registered trademarks or trademarks of Adobe in the United States and/or other countries. This project is not affiliated with or endorsed by Adobe.</sub>
