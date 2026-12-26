# Phase 4 Implementation Summary (`v0.7.0-p4`)

## 1. Objective and Scope
Phase 4 integrates installed Adobe-compatible third-party effect plugins into Text Motion Native (`v0.7.0-p4`) for Adobe Premiere Pro 2023 (23.6.0) and After Effects 2023 (23.x) on Windows 11 x64 (Intel Core i3-1115G4 / 8 GB RAM / Integrated Graphics), while preserving native Adobe fallbacks, editable text, existing keyframes/effects, and CPU-first 30 FPS preview rendering.

## 2. Installed Suite Audit on Target Workstation
Inspected directly via Windows Uninstall Registry (`HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall`) and `scripts/scan-inventory.js`:
- **Boris FX Sapphire Plug-ins 2023.52** (`v16.502`): `D:\Sapphire 2023.5 Adobe\` + `282` `.aex` files in `C:\Program Files\Adobe\Common\Plug-ins\7.0\MediaCore\BorisFX\Sapphire Plug-ins`. Status: `Detected on Disk` (awaiting live Adobe runtime discovery + verification).
- **Boris FX Continuum 2023.5** (`v16.5.3`): `D:\ContinuumAE\` + `455` `.aex` files in `C:\Program Files\Adobe\Common\Plug-ins\7.0\MediaCore\Continuum Plug-ins`. Note: Adobe 2023 compatible (`16.5.3`); does **not** assume Continuum 2027 BCC Text. Status: `Detected on Disk`.
- **Boris FX Mocha Plug-ins 2023** (`v10.05.38`): `2` binaries (`MochaPro`, `MochaVR`). Status: `Partially Supported` / `Manual Application Required` (custom planar tracking UI).
- **RE:VisionFX Effections Plus** (`v25.08`): `65` binaries in MediaCore. Status: `Detected on Disk`.
- **Other Discovered Third-Party Binaries**: `Deep Glow 2` (`1`), `Shadow Studio 3` (`1`), `Displacer Pro` (`1`), `Depth Scanner 2` (`3`), `RGS Grow Bounds` (`1`), `Film Impact` (`87` PPRO transitions), `Red Giant Magic Bullet` (`7`), `Red Giant Trapcode` (`9` AE), `Crate's Godrays` (`1` AE), `Glitchify 1.0.0` (`1` AE), `Video Copilot FXConsole` (tooling only — `Unsupported` as automatable effect).
- **Red Giant Universe** (`5.1`): Runtime DLL only (`C:\Program Files\Red Giant\Universe\Runtimes\5.1\Universe_5_1.dll`), `0` `.aex`/`.prm` binaries in MediaCore -> classified **`Unsupported`** (`Not Installed`).
- **50 Installed CEP Extensions & ScriptUI Panels**: Strictly separated from effect plugins (`automatableAsEffect: false`, `Unsupported` as inline ExtendScript effects).

## 3. Architecture & Modules Added / Updated
| Module | Responsibility |
|---|---|
| `extension/js/core/plugin-discovery.js` | Disk vs Runtime separation, 7-category taxonomy, status tracking (`Not Installed` -> `Detected on Disk` -> `Runtime Detected` -> `Verified Plugin`), caching & manual refresh |
| `extension/js/core/plugin-adapters.js` | Sapphire, Continuum & Generic adapters, dynamic matchName/alias parameter resolution, scalar/bool/enum/color/2D/3D validation, Backend Selector & Native Fallback Engine |
| `extension/js/core/preset-schema.js` | Schema `v4`: `very-heavy` cost tier, `shake`/`glitch` channels, `glowColor` stops, `pluginStrategies` & `nativeFallback` metadata |
| `extension/js/core/evaluator.js` | Abstract plugin channel tracks (`shakeIntensity`, `shakeFrequency`, `glowIntensity`, `glowRadius`, `glowColor`, `glitchIntensity`, `rgbSeparation`, `distortionAmount`, `lightSweepPosition`, `highlightIntensity`) + seeded deterministic waveform (`computeSeededShakeAt`) |
| `extension/js/core/keyframe-generator.js` | Backend selection integration, native fallback synthesis (seeded shake/displacement), superseded native effect stripping, `pluginOperations` plan emission |
| `extension/js/core/effect-registry.js` | Added AE native Glow (`ADBE Glo2`) with PPRO honest `supported: false` declaration |
| `extension/js/core/animation-registry.js` | Added 8 Phase 4 presets (`slam-and-shake`, `glitch-hit`, `neon-flicker`, `neon-pulse`, `power-up`, `zoom-burst`, `light-sweep`, `depth-push`) + enhanced existing `whip-swipe` & `blue-to-white-blur-reveal` in place (`56` presets total, zero duplicates) |
| `extension/js/core/capabilities.js` | `v0.7.0-p4`, backend-aware validation, fallback gating, superseded effect stripping |
| `extension/js/core/host-bridge.js` | Added `tmDiscoverPlugins`, `tmInspectEffectParams`, `tmTestPluginEffect`, `ae_discoverPlugins`, `ae_inspectEffectParams`, `ae_testPluginEffect` |
| `extension/host/ppro/index.jsx` | QE + DOM third-party plugin discovery, dynamic `ComponentParam` inspection, ownership-safe effect insertion (`pluginOperations`), radial blur & Drop Shadow glow approx, incomplete rollback reporting |
| `extension/host/ae/index.jsx` | `app.effects` plugin discovery, `PropertyValueType` validation (`CUSTOM_VALUE`/`NO_VALUE` rejection), `TM_` ownership isolation, native Glow (`ADBE Glo2`), `pluginOperations` apply + clean removal rollback |
| `extension/js/services/application-controller.js` | Backend preference wiring, inspected parameter forwarding, `Verified Plugin` / `Verified Native Fallback` status reporting |
| `extension/js/services/preview-renderer.js` | Glow halo, conditional RGB separation (disabled on native Glitch fallback), radial zoom blur, light sweep gleam, distortion skew |
| `extension/js/services/diagnostics.js` & `extension/index.html` | Compact Plugins drawer section (`Refresh Plugins`, `Inspect Effect`, confirmed `Test Effect on Clip`, `View Native Fallback`) |
| `extension/js/ui/tab-animations.js` & `tab-plugins.js` | Effect Engine selector, Allow Fallback toggle, contextual Shake/Glow/Glitch controls, card vendor badges, Plugins tab Refresh |

## 4. Deployment Blocker Note (`%APPDATA%`)
Inspecting `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel\CSXS\manifest.xml` inside the workspace revealed stale build `0.3.0` installed in the user's CEP folder. Automated sandboxed commands cannot overwrite `%APPDATA%` (`Access is denied`). Running `powershell -ExecutionPolicy Bypass -File scripts\install-cep.ps1` and `scripts\verify-cep-install.ps1` in a standard user PowerShell terminal is required to deploy `v0.7.0-p4`.
