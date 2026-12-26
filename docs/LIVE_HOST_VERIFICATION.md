# Live Host Verification & Checkpoint Protocol (`v1.0.0-rc.1` — Section 7.20)

> [!IMPORTANT]
> **Status: BLOCKED AT SECTION 7.20 MANUAL CHECKPOINT**
> Automated verification cannot execute inside a live Premiere Pro `23.6.0` or After Effects `23.x` GUI process, nor can `%APPDATA%\Adobe\CEP\extensions\` be written from this restricted sandbox (installed CEP copy is currently stale at `0.6.0`). Do **not** promote `v1.0.0-rc.1` to `v1.0.0` until all steps below pass interactively and diagnostic JSON output is collected.

## 1. Pre-Flight Synchronization (Run in Standard Windows PowerShell)

1. **Close Adobe Premiere Pro 2023 and Adobe After Effects 2023 completely.**
2. **Deploy and verify exact workspace-to-%APPDATA% hash match** (preserves `js\presets.user.js`, `Documents\TextMotion\user-presets.json`, and backs up previous version under `%LOCALAPPDATA%\TextMotionNative\cep-backups\`):

```powershell
cd D:\coding\TextMotionNative
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\test-host-path-resolution.ps1
```

Confirm output reports `Verified Manifest=1.0.0; BuildVersion=1.0.0-rc.1` with zero mismatches (`0` unrelated extensions like `com.hi.textmotion` modified).

## 2. Premiere Pro 2023 (`23.6.0`) Live Test Protocol
Target install: `D:\Adobe Pr\Adobe Premiere Pro 2023\Adobe Premiere Pro.exe`

1. Open Premiere Pro 2023 -> **Window > Extensions > Text Motion Native**.
2. Confirm top-right status dot `●` turns amber/green on sequence open; click `⚙` -> **Status & Mode**:
   - Confirm Build chip reads **`v1.0.0-rc.1`**.
   - Click **Verify Install** and confirm `versionMatch: true`.
   - Click **Run Diagnostics** and confirm host version `23.6.0` and positive `hostLoaded`.
3. Create a disposable `1920x1080` (`23.976 fps`) and `1080x1920` (`30 fps`) sequence with an editable Type Tool text graphic (`"Hello World"`).
4. Test Core Native Presets + Inspect Effect Controls + Verify Playback:
   - `Pop & Drop` (Motion/Vector Motion Position + Scale + Opacity keys inside `[inPoint, outPoint]`).
   - `Apple Blur` (`Gaussian Blur` inserted via QE -> DOM verified -> `Blurriness 20 -> 0` + `Y +30px -> 0`).
   - `Flip Up` (`Basic 3D` inserted -> `Tilt` animated, labeled simulated 3D).
   - `Feather Wipe` (`Linear Wipe` `Completion` + `Feather`).
   - `Ink Bleed` (`Turbulent Displace` `Amount -> 0`).
   - `Sticker Peel` (`Drop Shadow` + Transform).
   - `Tracking Fade` (verify explicit `Scale Width + Opacity` approximation banner appears).
   - Click **Click Test Effect** (`S_Shake`) inside Settings -> Plugins if Sapphire 2023.52 is active; verify clean insertion, param readback, and cleanup.
5. Test Trimmed clip (`inPoint > 2.0s`), Short clip (`0.45s` Auto-Fit), Combined Phases (`Apple Blur` In + `Breathing Pulse` Loop + `Feather Wipe` Out), Save Preset (`Documents\TextMotion\user-presets.json`), and Ctrl+Z / Rollback.

## 3. After Effects 2023 (`23.x`) Live Test Protocol
Target install: `D:\Adobe Ae\Adobe After Effects 2023\Support Files\AfterFX.exe`

1. Open After Effects 2023 -> `1920x1080` (`29.97 fps`) comp -> create editable `TextLayer` (plus Telugu text `"హలో ప్రపంచం"`).
2. Open **Window > Extensions > Text Motion Native**.
3. Apply:
   - `Word Cascade` & `Letter Wave` -> press `U` and verify `TM_*` native `ADBE Text Animator` + `Range Selector` (and preserved user animators).
   - `Tracking Fade` -> verify native `ADBE Text Tracking Amount` Animator.
   - `ChatGPT Color Flow` (`Character` scope) -> verify `ADBE Text Fill Color` transition + `Position` + `Blur`.
   - `Blue-to-White Blur Reveal` -> verify color `#2563EB -> #FFFFFF`, blur, position, opacity.
   - `Scramble Decode` -> verify deterministic Source Text expression + `Ctrl+Z` atomic undo group.
   - Test **Export MOGRT** and verify import + editable Source Text back in Premiere Pro `23.6.0`.

## 4. Collecting Diagnostic Evidence
Click **`⚙` -> Export Report** inside Premiere Pro and After Effects, and run `.\scripts\diagnose-cep.ps1` while Adobe is open, saving outputs before promoting `v1.0.0-rc.1` to `v1.0.0`.
