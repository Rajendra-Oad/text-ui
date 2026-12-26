# Changelog

All notable changes to **Text Motion Native** are documented here.

## [1.0.0-rc.1] — 2026-12-20 (Phase 7 Release Candidate)
### Fixed
- **Premiere Host Adapter (`extension/host/ppro/index.jsx`)**: Fixed `tmTestPluginEffect` crash (`s.clips[0]` -> non-Audio scan of `s.sel`); added `TM.coerceVec2()` and automatic `Vector Motion -> Motion` fallback for non-2D Position values; widened `TM.findQEClip` start tolerance to `0.09s` (> 1 frame at `23.976` fps) with fallback matching when QE item names differ; extended `TM.readText` across non-standard component names.
- **Timebase Safety (`keyframe-generator.js`)**: Clamped frame-quantized keyframes strictly within clip duration to prevent `23.976` / `29.97` / `59.94` fps frame rounding overshoot past clip bounds.
- **Memory & Lifecycle (`preview-renderer.js`, `selection.js`, `tab-animations.js`)**: Added `stopAllCardGlyphs()` + `destroy()` + `getMetrics()` to clear detached RAF loops across searches/mounts; deduplicated `TM.selection.onChange` listeners (`0` listener or RAF leaks in 100-cycle tests).
- **Recovery Script (`scripts/recover-cep-production.ps1`)**: Replaced obsolete `jsx\host.jsx` reference with active `jsx\bootstrap.jsx`, `host\ppro\index.jsx`, and `host\ae\index.jsx` checks.

### Added
- **Production Diagnostics & Pipeline Trace (`application-controller.js`, `diagnostics.js`, `index.html`)**: 9-stage apply trace (`selection` -> `capability` -> `plan` -> `hostExecute` -> `readback`), non-PII diagnostic report export, deployment version mismatch checks (`Verify Install`, `Run Diagnostics`, `Export Report`).
- **Deployment & Verification**: Upgraded `scripts/verify-cep-install.ps1` (manifest version, build version, duplicate `com.textmotionnative.panel` scan, SHA-256 checks), updated `installer/TextMotionNative.iss` (`v1.0.0-rc.1` backup + preset preservation + logging), and generated `artifacts/phase7/animation-verification-matrix.json` across all 92 presets.
- **Automated Regression Tests**: Added `tests/phase6-gallery.test.js` and `tests/phase7-production-stability.test.js`.

## [0.9.0-p6] — 2026-12-20 (Phase 6 Gallery Redesign)
- Redesigned extension UI to minimal wireframe layout (`TEXT MOTION` header, `Hello World` clean hover-editable stage, `All | Favorites | Recent | Saved` view tabs, `In | Out | Loop | In+Out`, `All | Letter | Word | Line`, 3-column `Aa` grid, `Apple Blur` formatted controls, Settings `⚙` sub-tab drawer, and `Save Preset | Apply Animation` footer).

## [0.8.0-p5] — 2026-12-20 (Phase 5 Complete Animation Library)
- Completed 60/60 original specification animations, 10 Section 5.2 signature variants, `92` total unique validated presets (`0` duplicates), `Basic 3D`, `Linear Wipe`, `Turbulent Displace`, `Drop Shadow`, AE Tracking Animator, combined `In + Loop + Out` phases, file-based `user-presets.json` storage, and `artifacts/phase5/animation-catalog.json`.

## [0.7.0-p4] — Phase 4 Third-Party Plugin Integration
- Implemented disk + runtime plugin discovery (`Sapphire 2023.52`, `Continuum 2023.5`), adapter parameter resolver, backend engine selector, native fallbacks, ownership isolation, and rollback reporting.

## [0.6.0-p3] — Phase 3 Granular Text Engine
- Implemented grapheme-aware segmentation (English, Telugu, Romanized Telugu, emoji), stagger orders, AE native Text Animators & Selectors, SRT/JSON caption timing model, and PPRO MOGRT / Multi-Clip routes.

## [0.5.0-p2] & Earlier — Phases 0–2 Foundation
- Built shared easing/evaluator/keyframe engine, native effect registry, Premiere Pro & After Effects ExtendScript adapters, transactional keyframe write/readback/rollback, and CEP dark UI.
