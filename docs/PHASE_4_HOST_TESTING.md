# Phase 4 Host Testing Protocol & Honest Status Ledger

## 1. Automated Verification vs. Live Host Status
- **Automated Node VM Suites (`tests/phase1-engine.test.js`, `tests/phase2-effects.test.js`, `tests/phase3-text-animation.test.js`, `tests/phase4-plugin-integration.test.js`)**: Verified with mocked Premiere DOM/QE (`23.6.0`) and After Effects (`23.x`) sandboxes against real disk inventory (`extension/js/inventory-data.js`).
- **Live Adobe Application Testing (`Premiere Pro 23.6.0` & `After Effects 23.x`)**: **Pending external user execution** because `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` currently holds stale `0.3.0` (sandboxed file-write access to `%APPDATA%` returns `Access is denied`), and neither Adobe host process is running inside the sandbox.

## 2. User Deployment & Live Host Test Instructions

### Step A — Deploy `v0.7.0-p4` from Normal User PowerShell
Close Adobe Premiere Pro 2023 and After Effects 2023 completely, then run:
```powershell
cd D:\coding\TextMotionNative
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
```
Confirm `verify-cep-install.ps1` reports `Match = True` for every file including `js\core\plugin-discovery.js`, `js\core\plugin-adapters.js`, and `CSXS\manifest.xml` (`0.7.0`).

### Step B — Premiere Pro 2023 (`23.6.0`) Live Verification Checklist
1. Launch Premiere Pro 2023 -> Open `Window > Extensions > Text Motion Native`.
2. Open a sequence (`1920x1080` @ 29.97fps and `1080x1920` @ 60fps), add an **Essential Graphics Text** clip and select it.
3. Click Settings gear (`#tm-btn-settings`) -> verify **Build Chip** reads `v0.7.0-p4`.
4. Click **Refresh Plugins** -> verify `S_Shake`, `S_Glow`, `S_Blur`, `S_BlurDirectional`, `BCC Video Glitch`, `BCC Light Sweep` show actual `Runtime Detected` vs `Not Installed` counts from `qe.project.getVideoEffectList()`, while `Red Giant Universe` remains `Unsupported` and `BCC Title Studio` stays `Partially Supported`.
5. Select a **disposable test clip** -> click **Test Effect on Clip** -> confirm modal -> verify `S_Shake` parameter list is returned dynamically (`Seed`, `Frequency`, `Amplitude`, etc.) and cleaned up (or check `cleanupIncomplete` note if QE `removeVideoEffectAt` is unavailable in 23.6.0).
6. Select `Slam & Shake`:
   - Test with `Effect Engine = Auto` (or `Sapphire`) -> click **Apply Animation** -> confirm `S_Shake` is inserted and keyframed WITHOUT modifying any pre-existing user `S_Shake` effect on the same clip.
   - Test with `Effect Engine = Native Adobe` -> verify Scale `300%->100%` + seeded Position/Rotation shake keyframes and zero Sapphire effects inserted.
7. Select `Glitch Hit`:
   - Test `Continuum` (`BCC Video Glitch`) vs `Native Adobe` (verify Preview hides RGB split in Native mode and only applies displacement + opacity flicker).
   - Disable **Fallback** checkbox and select an unavailable effect -> verify Apply blocks cleanly without fake success.

### Step C — After Effects 2023 (`23.x`) Live Verification Checklist
1. Launch After Effects 2023 -> Open `Window > Extensions > Text Motion Native`.
2. Create a TextLayer (`1920x1080` @ 30fps) -> click Settings > **Refresh Plugins** -> verify `app.effects` runtime scan populates Sapphire & Continuum availability.
3. Select `Neon Flicker` -> test both **Sapphire (`S_Glow`)** (verifying `TM_s_glow` ownership isolation from any pre-existing user glow effect) and **Native Adobe** (`ADBE Glo2` Radius & Intensity keyframes + Opacity flicker).
4. Record actual CPU render/preview observations on Intel Core i3-1115G4 / 8 GB RAM (`Depth Push` w/ `BCC Lens Blur` `VERY-HEAVY` warning vs `Gaussian Blur` fallback).
