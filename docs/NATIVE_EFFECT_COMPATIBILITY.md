# Native Effect Compatibility Reference (`v0.5.0-p2`)

This document specifies all 13 native Adobe effect and animation capabilities registered in `extension/js/core/effect-registry.js` for **Adobe Premiere Pro 2023 (23.6.0)** and **Adobe After Effects 2023 (23.x)**.

> **Verification Policy (Section 2.11):** Classifications derived from offline binary/`.prfpset` inspection and ExtendScript VM harness tests are marked `Implemented — Host Testing Required`, `Partially Supported`, `Preview Only`, or `Unsupported`. Only live session probe + readback tests promote an entry to `Verified Native` at runtime via `TM.capabilities.recordProbe()`.

---

## 1. Compatibility Matrix Summary

| Registry ID | Display Name | Cost | PPRO 23.6 Status | AEFT 23.x Status | Insertion Method |
|---|---|---|---|---|---|
| `gaussianBlur` | Gaussian Blur | Moderate | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `directionalBlur` | Directional Blur | Moderate | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `radialBlur` | Radial Blur | Heavy | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `transform` | Transform | Lightweight | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE (`AE.ADBE Geometry2`) / AE Effect Parade |
| `crop` | Crop | Lightweight | Implemented — Host Testing Required | **Unsupported** (uses `nativeMask`) | PPRO QE (`AE.ADBE Crop`) |
| `linearWipe` | Linear Wipe | Lightweight | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `dropShadow` | Drop Shadow | Moderate | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `basic3d` | Basic 3D | Moderate | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `turbulentDisplace` | Turbulent Displace | Heavy | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `lumetriColor` | Lumetri Color | Heavy | Implemented — Host Testing Required | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `tint` | Tint | Lightweight | **Approximation Tool** (white luminance only) | Implemented — Host Testing Required | PPRO QE / AE Effect Parade |
| `nativeMask` | Native Mask | Lightweight | **Unsupported** via ExtendScript Shape API | Implemented — Host Testing Required (`ADBE Mask Atom`) | AE `ADBE Mask Parade` |
| `textAnimator` | Text Fill & Animators | Lightweight | **Unsupported** (Source Text color/animators inaccessible) | Implemented — Host Testing Required | AE `ADBE Text Animators` |

---

## 2. Effect Identifiers, Properties, Insertion & Rollback Contracts

### `gaussianBlur` — Gaussian Blur
- **MatchName Candidates:** PPRO `AE.ADBE Gaussian Blur 2`, `AE.ADBE Gaussian Blur`, `AE.ADBE Fast Blur` · AEFT `ADBE Gaussian Blur 2`, `ADBE Gaussian Blur`
- **QE Lookup Names:** `Gaussian Blur`, `Fast Blur`
- **Properties:**
  - `blurriness` (`scalar`, `0..3000`, default `0`, keyframeable): `AE.ADBE Gaussian Blur 2-0001` / `ADBE Gaussian Blur 2-0001` / aliases `['Blurriness', 'Blur']`
  - `repeatEdgePixels` (`bool`, `0..1`, default `1`, non-keyframeable): set to `1` during Phase 2 blur animations so text glows/edges are not clipped harshly at bounding edges.
- **Verification:** Confirm component existence after QE/Parade insert, verify `Blurriness` key count & endpoint readback within `+/- 0.75`.
- **Rollback:** AE deletes newly inserted effect property; PPRO zeroes `Blurriness = 0`, restores snapshots, and reports if component remains attached on DOM.

### `directionalBlur` — Directional Blur
- **MatchName Candidates:** PPRO `AE.ADBE Motion Blur`, `AE.ADBE Directional Blur` · AEFT `ADBE Motion Blur`
- **QE Lookup Name:** `Directional Blur`
- **Properties:**
  - `direction` (`angle`, `-32768..32768`, default `90`, keyframeable): `AE.ADBE Motion Blur-0001` / `ADBE Motion Blur-0001`
  - `blurLength` (`scalar`, `0..1000`, default `0`, keyframeable): `AE.ADBE Motion Blur-0002` / `ADBE Motion Blur-0002`
- **Verification:** Confirm `Direction` value & `Blur Length` keyframe readback within `+/- 1.0`.

### `transform` — Transform (Clip Effect)
- **MatchName Candidates:** PPRO `AE.ADBE Geometry2`, `AE.ADBE Transform` · AEFT `ADBE Geometry2`
- **QE Lookup Name:** `Transform`
- **Coordinate System Handling:** Unlike intrinsic `Motion` (`[0.5, 0.5]` normalized on Graphics/Clips or pixel depending on clip), the `Transform` effect (`AE.ADBE Geometry2`) uses pixel coordinates centered at `[W/2, H/2]` in standard sequences. `TM.applyPlanToClip` probes `TM.restValue(targetPosProp, mid)` at runtime (`> 10` = `px`, else `norm`) and computes deltas relative to actual resting values — zero hardcoded coordinate assumptions.
- **Properties:** `anchorPoint` (`point2d`), `position` (`point2d`), `uniformScale` (`bool`), `scaleHeight` (`scalar`), `scaleWidth` (`scalar`), `rotation` (`angle`), `opacity` (`scalar`).

### `crop` — Crop
- **PPRO MatchNames:** `AE.ADBE Crop`, `PR.ADBE Crop` (QE `"Crop"`)
- **Properties:** `left`, `top`, `right`, `bottom` (`scalar`, `0..100%`, keyframeable), `edgeFeather` (`scalar`, `0..200`, keyframeable).
- **AEFT Alternative:** After Effects does not provide `ADBE Crop`; AEFT automatically routes masking presets (`Mask Slide Up`, `Letterbox Wipe`, `Curtain Reveal`) to `nativeMask` (`ADBE Mask Atom` in `ADBE Mask Parade`) using `layer.sourceRectAtTime()`.

### `linearWipe` — Linear Wipe
- **MatchNames:** PPRO `AE.ADBE Linear Wipe` · AEFT `ADBE Linear Wipe`
- **Properties:** `completion` (`0..100%`), `wipeAngle` (`angle`), `feather` (`0..1000`).

### `radialBlur`, `dropShadow`, `basic3d`, `turbulentDisplace`, `lumetriColor`
- Defined in `effect-registry.js` and `TMAE.EFFECT_DEFS` / `TM.EFFECT_DEFS` for live host discovery (`Discover FX`) with full property schemas (`scalar`, `angle`, `point2d`, `color`) and parameter type validation ready for ongoing presets.

### `tint` — Tint (Color Approximation Investigated for PPRO)
- **MatchNames:** PPRO `AE.ADBE Tint` (`Map Black To`, `Map White To`, `Amount to Tint`).
- **Role in Premiere Blue-to-White Blur Reveal:** When `endColor === '#FFFFFF'` and `Tint` is available in QE, `Map White To` is set to `startColor` (`#2563EB`) via `setColorValue(255, r, g, b, true)` and `Amount to Tint` animates `100% -> 0%`, shifting bright white highlights from blue to resting white. Because dark/colored resting fills or non-white `endColor` values cannot match arbitrary fill transitions via `Tint`, Premiere Pro ALWAYS surfaces an explicit `Partially Supported` notice describing the limitation.

### `nativeMask` & `textAnimator` (After Effects Only)
- **Masking:** `ADBE Mask Parade` -> `ADBE Mask Atom` -> `ADBE Mask Shape` (`Shape` vertices calculated from `layer.sourceRectAtTime()`) + `ADBE Mask Feather`.
- **Text Animators:** `ADBE Text Properties` -> `ADBE Text Animators` -> `ADBE Text Animator` -> `ADBE Text Position 3D` (`Mask Slide Up`), `ADBE Text Fill Color` (`[r, g, b, 1]` 0..1 for `Blue-to-White Blur Reveal`).
