# Animation Compatibility Matrix (`v0.8.0-p5`)

## Honest Classification Rules
No preset or effect in this matrix is labeled `Verified Native` until tested inside a live running **Adobe Premiere Pro 23.6.0** or **Adobe After Effects 23.x** session on Windows 11. All automated validations in Phase 5 are classified as `Implemented — Host Testing Required` (backed by ES3/ES5 Node VM execution tests) paired with honest backend/fallback labels.

## Host & Strategy Compatibility Overview

| Animation Class / Feature | Premiere Pro 2023 (23.6.0) Strategy | After Effects 2023 (23.x) Strategy | Native Fallback & Disclosure |
|---|---|---|---|
| Whole-clip Transform (`Pop & Drop`, `Snap Zoom`, `Slow Rise`, `Rubber Band`, `Spring Up`, `Squash Pop`, `Spin Idle`, etc.) | Vector Motion / Motion keyframes + Opacity | Layer Transform + native Bezier easing | Equivalent (`Implemented — Host Testing Required`) |
| Native Blur (`Apple Blur`, `Blur Reveal`, `Fade Through Blur`, `Depth Push`, `Bullet Train`, `Whip Swipe`, `Zoom Burst`) | Gaussian / Directional / Radial Blur + Motion | `ADBE Gaussian Blur 2` / Directional / Radial Blur | Equivalent (`Implemented — Host Testing Required`) |
| `Linear Wipe` & `Crop` (`Feather Wipe`, `Underline Draw`, `Chapter Title Wipe`, `Letterbox Wipe`, `Curtain Reveal`, `Editorial Reveal`, `Lower Third Slide`) | `AE.ADBE Linear Wipe` or `AE.ADBE Crop` | `ADBE Linear Wipe` or animated Mask Shape | Equivalent (`Implemented — Host Testing Required`) |
| Simulated 3D (`Flip Up`, `Flashcard Flip`, `Cube Turn`) | `AE.ADBE Basic 3D` (Tilt / Swivel) | `ADBE Basic 3D` (Tilt / Swivel) | **Simulated 3D** labeled explicitly (`Basic 3D`, not native 3D text extrusion) |
| Organic Displacement (`Ink Bleed`, `Liquid Text Reveal`) | `AE.ADBE Turbulent Displace` (+ Gaussian Blur) | `ADBE Turbulent Displace` (+ Gaussian Blur) | Approximate / Native (`Turbulent Displace`) |
| Sticky Peel Shadow (`Sticker Peel`) | Transform + `AE.ADBE Drop Shadow` | Transform + `ADBE Drop Shadow` | Equivalent (`Implemented — Host Testing Required`) |
| `Tracking Fade` | **Partial Approximation** (`Scale Width + Opacity` with explicit warning) | Native `ADBE Text Tracking Amount` Text Animator | PPRO explicitly labeled as approximation |
| Granular Character / Word / Line Presets (`Word Cascade`, `Letter Wave`, `Bounce Stack`, `Line Lift`, `Podcast Split`, `Hormozi Pop`, `Random Pop`) | Native Whole-Graphic fallback (with warning), MOGRT, or confirmed Multi-Clip split | Native `ADBE Text Animators` + Range / Expression Selectors | Never silently faked as native per-char on single PPRO clip |
| Procedural (`Typewriter Erase`, `Reverse Typewriter`, `Scramble Decode`, `Wave Flow`, `Karaoke Glow`) | MOGRT required (`Preview Only` unless MOGRT/Multi-Clip chosen) | Native AE Text Animators / validated Source Text expression | PPRO blocks unsupported direct execution cleanly |
| `Blue-to-White Blur Reveal` & `ChatGPT Color Flow` | Position + Blur + Opacity (+ `Tint` approximation when end=`#FFFFFF` or partial disclosure) | Native `ADBE Text Fill Color` Text Animator | Arbitrary multi-stop per-char color unavailable natively in PPRO Source Text |
| Plugin-Enhanced Glow / Shake / Glitch (`Slam & Shake`, `Impact Slam`, `Shake Alert`, `Neon Flicker`, `Neon Pulse`, `Power Up`, `Light Sweep`, `Glitch Hit`, `RGB Glitch`) | Optional runtime-validated Sapphire (`S_Shake`, `S_Glow`, `S_Blur*`) or Continuum (`BCC Video Glitch`, `BCC Light Sweep`, etc.) | Same optional plugin adapters via `ADBE Effect Parade` | Native fallback always declared; `RGB Glitch` / `Glitch Hit` explicitly state **NO native RGB channel split** |

## Plugin Fallback Quality Legend
- **Equivalent**: Matches the intended motion curve and visual category using native Adobe effects/keyframes (`Rubber Band`, `Flicker On/Off`, `Blur Reveal`, `Feather Wipe`, `Spin Pop`).
- **Close Approximation**: Closely reproduces behavior with native transforms or native Glow/Drop Shadow (`Slam & Shake`, `Impact Slam`, `Shake Alert`, `Neon Flicker`, `Neon Pulse`).
- **Partial Approximation**: Native host lacks specialized optical/shader pass such as chromatic RGB split (`Glitch Hit`, `RGB Glitch`), light rays (`Power Up`, `Light Sweep`), or multi-stop per-char color in Premiere (`ChatGPT Color Flow`, `Blue-to-White Blur Reveal`), and labels the missing capability explicitly.
