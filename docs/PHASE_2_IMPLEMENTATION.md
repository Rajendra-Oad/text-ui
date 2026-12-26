# Phase 2 Implementation — Native Text Animation Effects & Multi-Channel Composition

**Build Version:** `v0.5.0-p2` (`manifest.xml` `0.5.0`, `TextMotionNative.iss` `0.5.0`)
**Target Hosts:** Adobe Premiere Pro 2023 (`23.6.0` at `D:\Adobe Pr\Adobe Premiere Pro 2023\`) & Adobe After Effects 2023 (`23.x`)
**Target Hardware:** Windows 11 64-bit, Intel Core i3-1115G4 (2C/4T), 8 GB RAM, Integrated Intel UHD Graphics (CPU-first)

---

## 1. Phase 2 Architecture Summary

Phase 2 builds directly on the Phase 1 reusable engine (`easing.js`, `preset-schema.js`, `animation-registry.js`, `evaluator.js`, `keyframe-generator.js`) and transactional host adapters (`host/ppro/index.jsx`, `host/ae/index.jsx`) while preserving the dark-mode vertical single-scroll studio shell (`studio.css`, `index.html`, `tab-animations.js`, `tab-effects.js`, `tab-plugins.js`, `tab-presets.js`).

### Core Capabilities Added in Phase 2
1. **Schema v2 & Multi-Channel Composition (`preset-schema.js`, `evaluator.js`, `keyframe-generator.js`)**:
   - Independent animation channels (`transform`, `opacity`, `blur`, `color`, `mask`, `distortion`, `glow`) with per-channel timing sub-windows (`startPct..endPct`) and independent channel easing overrides.
   - Hex color string stops (`#2563EB -> #3B82F6 -> #93C5FD -> #E0F2FE -> #FFFFFF`), linear RGB color interpolation (`interpolateColorHex`), and normalized `[r, g, b, 1]` RGBA conversion for After Effects + `[255, r, g, b]` conversion for Premiere Pro.
   - Sequence/comp resolution & bounds-aware adjustments across `1920x1080` and `1080x1920`: automatic offscreen travel calculation for `Whip Swipe` (`offscreenTravel`), anchor/bounds-centered vertical & horizontal reveal splits (`textAnchorNorm`, AE `sourceRectAtTime`), and strict `transform` before `crop` processing-order markers for `Mask Slide Up`.
2. **Centralized Native Effect Registry (`extension/js/core/effect-registry.js`)**:
   - Defines 13 native effect/capability descriptors (`gaussianBlur`, `directionalBlur`, `radialBlur`, `transform`, `crop`, `linearWipe`, `dropShadow`, `basic3d`, `turbulentDisplace`, `lumetriColor`, `tint`, `nativeMask`, `textAnimator`) with matchName candidate arrays, localized displayName fallbacks, parameter types/bounds, keyframe support flags, insertion/verification/rollback strategies, performance classification (`lightweight` | `moderate` | `heavy`), and runtime scalar vs. vector validation (`validatePropertyWrite`).
   - Merges live host discovery results via `recordHostDiscovery(hostId, report)` and `TM.capabilities.recordProbe(hostId, probeData)`.
3. **Host Effect Discovery, Insertion, Verification & Rollback (`host/ppro/index.jsx`, `host/ae/index.jsx`)**:
   - **Premiere Pro (`$._TMN_.discoverEffects`, `$._TMN_.verifyPhase1`, `TM.ensureEffect`, `TM.cleanupInsertedEffects`)**: Probes `qe.project.getVideoEffectByName()` + `qe.project.getVideoEffectList()`, reuses compatible already-attached effects without duplicating them, inserts missing effects through QE wrapped in safe guards, re-reads `TrackItem.components` to verify actual insertion, resolves properties dynamically via matchName + case-insensitive alias patterns, verifies keyframe timestamps/values, and reports incomplete rollback explicitly if Premiere's read-only `TrackItem.components` DOM prevents programmatic effect removal (zeroing animated effect parameters when removal is unsupported).
   - **After Effects (`$._TMN_.ae_discoverEffects`, `$._TMN_.ae_verifyPhase1`, `TMAE.ensureEffect`, `TMAE.ensureMask`, `TMAE.ensureTextAnimator`, `TMAE.cleanupAddedProps`)**: Validates `canAddProperty` prior to insertion, wraps applies in `app.beginUndoGroup`, computes exact glyph bounding boxes via `layer.sourceRectAtTime()` for `Letterbox Wipe` / `Curtain Reveal` / `Mask Slide Up`, drives `ADBE Text Fill Color` + `ADBE Text Position 3D` via native Text Animators, and deletes newly inserted effects/masks/animators during failure rollback.
4. **CPU-First Shared Preview & Contextual Controls (`preview-renderer.js`, `tab-animations.js`, `diagnostics.js`)**:
   - Capped at `30 FPS` and paused automatically on `document.hidden`, with hover-only card glyph previews.
   - Preview stage now renders CSS Gaussian blur, CSS directional streak approximation (`Whip Swipe` flagged `Approximate Preview`), live `#RRGGBB` text color transitions (`Blue-to-White Blur Reveal`), stationary clipping masks (`#tm-preview-clip` overflow box + feather mask), and dynamic `clip-path: inset(...)` reveals (`Letterbox Wipe`, `Curtain Reveal`).
   - Contextual Controls reveal `Blur (px)`, `Blur Angle`, `Feather (px)`, `Clip Edge (%)` (PPRO `Mask Slide Up`), `Mask Origin`, `Opacity (%)`, and `Start/End Color` pickers only for presets that use them.
   - Diagnostics drawer adds **Verify P1** and **Discover FX** buttons wired directly to `tmVerifyPhase1` / `tmDiscoverEffects` (Premiere) and `ae_verifyPhase1` / `ae_discoverEffects` (After Effects).

---

## 2. Phase 2 Animation Presets Implemented

| # | Preset ID | Display Name | Duration / Ease | Channels Used | PPRO Status | AEFT Status |
|---|---|---|---|---|---|---|
| 01 | `blur-reveal` | Blur Reveal | `0.50s` · `cubicOut` | `blur` (`40 -> 0`), `opacity` (`0 -> 100`) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 02 | `fade-through-blur` | Fade Through Blur | `0.65s` · `sineInOut` | `blur` (`12 -> 0`), `opacity` (`0 -> 100`) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 03 | `whip-swipe` | Whip Swipe | `0.25s` · `expoOut` | `transform` (`offscreen -> 0`), `blur` (`120 -> 0` @ `90°`), `opacity` (`0 -> 100`) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 04 | `mask-slide-up` | Mask Slide Up | `0.45s` · `cubicOut` | `transform` (`+90px -> 0`), `mask` (stationary clip boundary) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 05 | `letterbox-wipe` | Letterbox Wipe | `0.50s` · `cubicOut` | `mask` (`Top/Bottom 50% -> 0%`, anchor-centered) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 06 | `curtain-reveal` | Curtain Reveal | `0.50s` · `cubicOut` | `mask` (`Left/Right 50% -> 0%`, alignment-aware) | Implemented — Host Testing Required | Implemented — Host Testing Required |
| 07 | `blue-to-white-blur-reveal` | Blue-to-White Blur Reveal | `0.60s` · `cubicOut` | `transform` (`+40px -> 0`), `blur` (`24 -> 0`), `opacity` (`0 -> 100`), `color` (`#2563EB -> #FFFFFF`) | **Partially Supported** (Y/Blur/Op native; optional `Tint` white approx) | Implemented — Host Testing Required (Native Text Fill Animator) |

Note: In accordance with Section 2.11, mock-tested presets are classified honestly as **Implemented — Host Testing Required** (or **Partially Supported**) until executed and verified inside a live Adobe Premiere Pro 23.6.0 / After Effects 23.x session.

---

## 3. Files Created & Modified

| Action | File | Summary |
|---|---|---|
| Created | `extension/js/core/effect-registry.js` | Centralized Native Effect Registry (13 definitions, property validation, runtime discovery cache). |
| Created | `tests/phase2-effects.test.js` | Automated Phase 2 unit + PPRO/AE VM + mock-DOM test suite (`1920x1080` & `1080x1920`). |
| Created | `docs/NATIVE_EFFECT_COMPATIBILITY.md` | Full effect matchName, property, verification/rollback, and host compatibility reference. |
| Created | `docs/EFFECT_PROCESSING_ORDER.md` | Adobe pipeline ordering analysis for stationary masks, blurs, transforms, and text animators. |
| Created | `docs/PHASE_2_HOST_TESTING.md` | Manual live-host verification runbook for Premiere 23.6.0 and After Effects 23.x. |
| Modified | `extension/js/core/preset-schema.js` | Schema v2 color stops, channel sub-windows, `hostRequiredEffects`, and bounds flags. |
| Modified | `extension/js/core/evaluator.js` | Multi-channel timing/easing evaluation and hex color interpolation. |
| Modified | `extension/js/core/keyframe-generator.js` | Sub-window sampling, offscreen travel, anchor-centered crops, `effectOperations` planning. |
| Modified | `extension/js/core/animation-registry.js` | Added the 7 Phase 2 native effect presets + `PHASE2_IDS`. |
| Modified | `extension/js/core/capabilities.js` | Enabled Phase 2 effect execution gating + honest `Partially Supported` handling + discovery cache. |
| Modified | `extension/js/core/host-bridge.js` | Mapped `tmDiscoverEffects`, `tmVerifyPhase1`, `ae_discoverEffects`, `ae_verifyPhase1`. |
| Modified | `extension/js/core/selection.js` | Propagated `textAnchorNorm` and AE `textBounds` for bounds-aware reveals. |
| Modified | `extension/host/ppro/index.jsx` | QE effect discovery/insertion, matchName/alias property resolution, pipeline order checks, Tint approx, rollback cleanup, `tmVerifyPhase1`. |
| Modified | `extension/host/ae/index.jsx` | Effect parade `canAddProperty` insertion, `sourceRectAtTime` masks, Text Animator `Position 3D`/`Fill Color`, full rollback removal, `ae_verifyPhase1`. |
| Modified | `extension/js/services/application-controller.js` | Propagates effect operations, mask geometry, partial notices, and readback status classification. |
| Modified | `extension/js/services/preview-renderer.js` | Stationary `#tm-preview-clip` wrapper, `clip-path: inset(...)`, feather mask, CSS directional blur approx, live hex colors. |
| Modified | `extension/js/services/preset-manager.js` | Category tags updated for the 7 Phase 2 presets. |
| Modified | `extension/js/services/diagnostics.js` | Wired `Verify P1` & `Discover FX` diagnostic probes and runtime capability recording. |
| Modified | `extension/js/ui/tab-animations.js` | Added `Mask & Wipe` category, contextual Phase 2 controls, cost indicator, and `~`/`!` card status dots. |
| Modified | `extension/index.html`, `extension/css/studio.css`, `extension/CSXS/manifest.xml` | Added `effect-registry.js` script tag, diagnostics buttons, `.tm-preview-clip` rule, version `0.5.0-p2`. |
| Modified | `scripts/test-host-path-resolution.ps1` | Updated from legacy `jsx/host.jsx` checks to validate active `bootstrap.jsx` + `host/ppro/index.jsx` + `host/ae/index.jsx` + `index.html`. |
| Modified | `scripts/install-cep.ps1`, `scripts/verify-cep-install.ps1`, `installer/TextMotionNative.iss` | Added `js\core\effect-registry.js` and updated version metadata to `0.5.0`. |

---

## 4. Known Limitations & Remaining Blockers

1. **Premiere Pro 23.6.0 & After Effects 23.x Live Host Session Required**: Neither Adobe application was running / reachable via CEP inside the sandbox during execution, so live host keyframe creation and playback remain `Implemented — Host Testing Required` (see `docs/PHASE_2_HOST_TESTING.md`).
2. **Premiere Pro Arbitrary Text Fill Color Limitation**: Premiere Essential Graphics `Source Text` stores styling inside an opaque serialized blob that is not keyframeable via `ComponentParam`; arbitrary `startColor -> endColor` fill transitions on non-white or colored resting text are unsupported natively in Premiere Pro and cannot be fabricated.
3. **Premiere Pro Programmatic Effect Deletion Limitation**: Premiere's `TrackItem.components` ExtendScript DOM is read-only for removing effects. When rollback occurs after a newly inserted QE effect in Premiere, `TM.cleanupInsertedEffects` zeroes the inserted effect's parameters, attempts optional QE removal, and explicitly reports incomplete effect removal when Premiere's DOM keeps the component attached (user `Ctrl+Z` / manual delete clears it).
4. **Premiere Pro Text Bounds**: ExtendScript does not expose glyph-level `sourceRectAtTime()` in Premiere Pro; `Letterbox Wipe`, `Curtain Reveal`, and `Mask Slide Up` calibrate center/boundary from `Vector Motion.Position` + inner `Text.Position` and expose `Clip Edge (%)` / `Mask Origin` sliders for off-center paragraphs.
