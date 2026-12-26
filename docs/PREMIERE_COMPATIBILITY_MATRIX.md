# Premiere Pro 2023 (23.6.0) Compatibility Matrix (`v1.0.0-rc.1`)

All statuses derive from [artifacts/phase7/animation-verification-matrix.json](../artifacts/phase7/animation-verification-matrix.json). No preset is labeled `Verified Native` prior to live Section 7.20 Premiere 23.6.0 execution (`verifiedNativeInLiveHost: 0`).

## Summary Counts (92 Presets)
| Premiere Status | Count | Scope / Technical Notes |
|---|---:|---|
| `Host Testing Required` (Native Clip + Native Effects) | **78** | Vector Motion / Motion (with automatic Motion fallback via `coerceVec2`), Opacity, Gaussian Blur, Directional Blur, Radial Blur, Crop, Linear Wipe, Basic 3D (Simulated 3D), Turbulent Displace, Drop Shadow |
| `Partially Supported` | **7** | `tracking-fade` (`Scale Width` approx), `blue-to-white-blur-reveal` & `chatgpt-color-flow` (`Tint`/whole-clip color limitation), `glitch-hit` & `rgb-glitch` (displacement+flicker fallback, NO RGB split), `light-sweep` & `power-up` (native Drop Shadow/scale approx) |
| `Preview Only` (AE MOGRT or Multi-Clip Required for Per-Unit) | **7** | Procedural per-unit modes (`typewriter-erase`, `reverse-typewriter`, `scramble-decode`, `wave-flow`, `karaoke-glow`, `hormozi-pop`, `podcast-split`) |
| `Unsupported` | **0** | All 92 presets are previewable and classified explicitly |

## Premiere Property & Execution Reference
| Native Component / Effect | Match Name / Resolution | Validated Type | Known Host Constraints |
|---|---|---|---|
| `Vector Motion` / `Motion` | `AE.ADBE Vector Motion` / `AE.ADBE Motion` | `point2d` norm (`[0..1]`) + `scalar` Scale/Rotation | Auto-fallback to `Motion` if `Vector Motion.Position` fails `coerceVec2()` |
| `Opacity` | `AE.ADBE Opacity` | `scalar` `[0..100]` | Always required on clip video track |
| `Gaussian Blur` | `AE.ADBE Gaussian Blur 2` | `scalar` Blurriness + `Repeat Edge Pixels` | Requires QE `addVideoEffect` (`0.09s` tolerance in `findQEClip`) + DOM readback |
| `Directional Blur` | `AE.ADBE Motion Blur` / Directional Blur | `scalar` Blur Length + `angle` Direction | Readback verified |
| `Radial Blur` | `AE.ADBE Radial Blur` | `scalar` Amount | Gracefully partial-degraded if QE omits Radial Blur |
| `Basic 3D` | `AE.ADBE Basic 3D` | `angle` Tilt / Swivel | Explicitly labeled **Simulated 3D** |
| `Linear Wipe` | `AE.ADBE Linear Wipe` | `scalar` Completion (`0..100%`), Angle, Feather | Handles `Feather Wipe`, `Underline Draw`, `Chapter Title Wipe` |
| `Turbulent Displace` | `AE.ADBE Turbulent Displace` | `scalar` Amount & Size | Settled strictly to `0` at animation end |
| `Crop` / `Transform` | `AE.ADBE Crop` / `AE.ADBE Geometry2` | `scalar` `%` / `point2d` px | Enforces `Transform` strictly **above** `Crop` for stationary `Mask Slide Up` |
| `Drop Shadow` & `Tint` | `AE.ADBE Drop Shadow` / `AE.ADBE Tint` | `color` RGBA + `scalar` | Used for `Sticker Peel` (`Drop Shadow`) and white-ending `Tint` color approx |
