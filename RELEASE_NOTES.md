# Release Notes — Text Motion Native `v1.0.0-rc.1`

**Release Status**: **Release Candidate 1 (`v1.0.0-rc.1`)** — Pending live Adobe host execution checkpoint (Section 7.20) and external Inno Setup 6 binary build (`ISCC.exe`).

## What's Inside `v1.0.0-rc.1`
- **92 Unique Typography Animations**: Complete `60 / 60` specification coverage across Viral Reels, Cinematic, Impact & Glitch, Editorial, Corporate, 3D/Perspective, Kinetic, and Loops, plus all `10` signature presets (`Apple Blur`, `Spring Up`, `Bullet Train`, `RGB Glitch`, `Feather Wipe`, `Podcast Split`, `Squash Pop`, `Ink Bleed`, `ChatGPT Color Flow`, `Liquid Text Reveal`) and `Blue-to-White Blur Reveal`.
- **Focused Dark-Mode Interface**: Clean `TEXT MOTION` header, hover-editable `Hello World` preview stage, 3-column `Aa` hover-animated gallery, contextual unit-formatted sliders (`650 ms`, `35 ms`, `20`), and Settings (`⚙`) drawer housing Effects, Plugins, Presets/MOGRT, Apply Modes, and Diagnostics.
- **Hardened Dual-Host ExtendScript Adapters**:
  - Premiere Pro 2023 (`23.6.0`) Vector Motion -> Motion automatic fallback (`coerceVec2`), `23.976` fps drop-frame keyframe clamping, `0.09s` QE clip resolution tolerance, and readback-verified rollback.
  - After Effects 2023 (`23.x`) native `ADBE Text Animators`, `Range` / `Expressible` selectors, grapheme-aware Telugu/multilingual preservation, `.mogrt` export, and atomic undo groups.
- **Production Diagnostics & Safe Deployment**: 9-stage apply trace (`Export Report`), deployment manifest/hash verifier (`verify-cep-install.ps1`), and backup-safe upgrade scripts.

## Pre-Release Verification Gate
Automated test suites (`phase1` through `phase7`), catalog audits, syntax checks, PowerShell AST validation, and native C++ math tests all passed (`Exit 0`). Interactive testing inside running **Premiere Pro 23.6.0** and **After Effects 23.x** plus compiling `TextMotionNative-Setup-v1.0.0-rc.1.exe` with Inno Setup 6 are required before promoting to `v1.0.0` (see [docs/LIVE_HOST_VERIFICATION.md](./docs/LIVE_HOST_VERIFICATION.md)).
