# Phase 5 Host Testing & CEP Deployment Guide (`v0.8.0-p5`)

## Current CEP Deployment Status (Observed on This Machine)
- Workspace extension source (`extension\CSXS\manifest.xml`): **`0.8.0`** (`BUILD_VERSION = '0.8.0-p5'`).
- Installed CEP copy at `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel\CSXS\manifest.xml`: **`0.6.0`** (stale vs workspace `0.8.0`).
- Automated sandboxed writes into `%APPDATA%` are restricted by environment permissions; folder ownership/ACLs were **not** altered.

## Exact PowerShell Installation & Verification Commands (Run Normally Outside Sandbox)
Run these commands in a standard Windows PowerShell session to sync `v0.8.0-p5` cleanly while preserving `js\presets.user.js` and custom `Documents\TextMotion\user-presets.json`:

```powershell
cd D:\coding\TextMotionNative
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\test-host-path-resolution.ps1
```

## Live Host Verification Protocol (Pending Inside Running Adobe Applications)
Live Premiere Pro `23.6.0` (`D:\Adobe Pr\Adobe Premiere Pro 2023\`) and After Effects `23.x` sessions have not yet been executed interactively against `v0.8.0-p5`. Verify the following checklist before promoting any item from `Implemented — Host Testing Required` to `Verified Native`:

### A. Premiere Pro 2023 (23.6.0)
1. Open Text Motion Native panel (`Window -> Extensions -> Text Motion Native`) and confirm badge reads **`v0.8.0-p5`**.
2. Confirm preview defaults to **`Hello World`**, animation cards show **`Aa`**, no top-left preview mode chip appears, and card dividers render cleanly inside dark borders.
3. Select an Essential Graphics text clip (`Hello World`) and test:
   - Whole-clip native transforms: `Rubber Band`, `Spring Up`, `Squash Pop`.
   - `Basic 3D` simulated 3D: `Flip Up`, `Cube Turn` -> verify `Tilt` / `Swivel` keyframes under Effect Controls.
   - `Linear Wipe`: `Feather Wipe`, `Chapter Title Wipe` -> verify `Transition Completion` & `Feather`.
   - `Turbulent Displace`: `Ink Bleed`, `Liquid Text Reveal` -> verify `Amount` settles to `0` at end.
   - `Drop Shadow`: `Sticker Peel` -> verify existing user effects remain untouched.
   - `Tracking Fade`: confirm explicit warning banner stating Premiere Pro uses `Scale Width + Opacity` approximation.
4. Test **Combined Phases (`In + Out` / `Hold Loop`)**: `Apple Blur` (In) + `Breathing Pulse` (Hold Loop) + `Feather Wipe` (Out) and confirm non-overlapping keyframe windows on the timeline.
5. Save a custom preset via **Save Preset** and confirm `%USERPROFILE%\Documents\TextMotion\user-presets.json` updates on disk and persists across panel reload.

### B. After Effects 2023 (23.x)
1. Select a TextLayer in a 1920x1080 or 1080x1920 comp (`v0.8.0-p5`).
2. Test **`Tracking Fade`** -> verify native `ADBE Text Tracking Amount` Text Animator is added even on `Entire Text` scope, while existing user Text Animators remain intact.
3. Test **`ChatGPT Color Flow`** (`Character` scope) -> verify 5-stop fill color transition (`#2563EB -> #38BDF8 -> #A78BFA -> #E0E7FF -> #FFFFFF`) via native `ADBE Text Fill Color` Text Animator + Blur + Position Y.
4. Test **`Basic 3D`** (`Flip Up`, `Cube Turn`), **`Linear Wipe`** (`Feather Wipe`), and **`Turbulent Displace`** (`Ink Bleed`, `Liquid Text Reveal`).
5. Trigger undo (`Ctrl+Z`) to confirm atomic `beginUndoGroup` / `endUndoGroup` rollback.
