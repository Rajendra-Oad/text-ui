# After Effects 2023 Native Text Animator Compatibility Reference (`v0.6.0-p3`)

This document describes how `extension/js/core/keyframe-generator.js` and `extension/host/ae/index.jsx` construct, validate, and roll back native After Effects `TextLayer` Text Animators.

---

## 1. Validated Match Names Used

| Feature | AE Match Name | Notes & Fallbacks |
|---|---|---|
| Animator Container | `ADBE Text Animators` | Child of `ADBE Text Properties`. User animators untouched (`TM_*` naming marks owned animators). |
| Animator Item | `ADBE Text Animator` | Multiple independent animators supported per layer (e.g. In vs Out / Highlight vs DimFuture). |
| Animator Props Group | `ADBE Text Animator Properties` | Holds animated text properties below. |
| Position | `ADBE Text Position 3D` | `[dx, dy, 0]` relative to text resting coordinates. |
| Scale | `ADBE Text Scale 3D` | `[sx, sy, 100]` percentage vector. |
| Rotation | `ADBE Text Rotation` | Scalar degrees (`-180..+180`). |
| Opacity | `ADBE Text Opacity` | `0..100%`. |
| Tracking | `ADBE Text Tracking Amount` | Scalar tracking offset. |
| Fill Color | `ADBE Text Fill Color` | `[r, g, b, 1]` in `0..1` normalized range. |
| Stroke Color / Width | `ADBE Text Stroke Color`, `ADBE Text Stroke Width` | Wrapped in safe `try/catch` for `Hormozi Pop` optional stroke. |
| Per-Character Blur | `ADBE Text Blur` | Checked dynamically via `canAddProperty('ADBE Text Blur')`. Falls back explicitly to layer `ADBE Gaussian Blur 2` (`[blurriness]`) with partial notice when rejected by host build. |
| Range Selector | `ADBE Text Selector` | `ADBE Text Percent Start`, `End`, `Offset` keyframed within `[inPoint, outPoint]`. |
| Range Advanced | `ADBE Text Range Advanced` | `ADBE Text Range Units` (`1=%`, `2=Idx`), `ADBE Text Range Type2` (`1=Chars`, `2=Chars Excl Spaces`, `3=Words`, `4=Lines`), `ADBE Text Range Shape` (`1=Square`, `2=Ramp Up`, `3=Ramp Down`), `ADBE Text Smoothness`, `ADBE Text Randomize Order`, `ADBE Text Random Seed`. |
| Expression Selector | `ADBE Text Expressible Selector` | `ADBE Text Expressible Amount` expression referencing `textIndex`, `time`, `inPoint` for `Wave Flow`, `center-out`, `outside-in`, `alternating`, `Hormozi Pop`, `Karaoke Glow`, `range`, and `keyword` targets. |
| Source Text Document | `ADBE Text Document` | Snapshotted before applying `Scramble Decode` expressions; refuses silent expression overwrite in `Add` mode (`EXPRESSION_CONFLICT`). |

---

## 2. Preset Mapping Summary

- **`word-cascade`, `letter-wave`, `pop-and-drop`, `snap-zoom`, `slow-rise`, `soft-float`, `clean-fade-scale`**: Single Range Selector (forward/reverse/random with seed) or Expressible Selector (center-out/outside-in/alternating/range/keyword) animating Position/Scale/Opacity/Rotation without creating N×keyframes.
- **`blue-to-white-blur-reveal` (Char/Word/Line)**: Animator drives `ADBE Text Position 3D` + `ADBE Text Opacity` + `ADBE Text Fill Color` (`#2563EB -> #FFFFFF`) + `ADBE Text Blur` (or `ADBE Gaussian Blur 2` fallback).
- **`typewriter-erase` / `reverse-typewriter`**: Range Selector `Shape = 1 (Square)`, `Smoothness = 0`, `ADBE Text Opacity = 0`, animating `Start` (`0->100`) / `End` (`100->0`) at exact `typingSpeed` (`18 cps` default).
- **`wave-flow`**: `ADBE Text Expressible Selector` evaluating `sin(2*PI*freq*(time - inPoint) - (textIndex - 1)*phaseOffset) * 100` — seamless loop with a single expression and zero per-character keyframes.
- **`hormozi-pop` / `karaoke-glow`**: Word timestamp table embedded in Expressible Selector `Amount`, driving highlight fill `#FFD400`, optional scale pop, stroke, and dim future word animator (`60%` opacity).
- **`scramble-decode`**: Deterministic `seedRandom()` expression on `ADBE Text Document` referencing `value` so source text string remains untouched and restorable cleanly.

---

## 3. Existing Animator Preservation & Rollback

1. User-created animators lacking the `TM_` prefix are never deleted even in `Replace` mode.
2. Any newly added animator, mask, effect, or Source Text expression is pushed onto `addedProps` / `srcExprSnap`.
3. On failure during selector keyframing or verification, `TMAE.rollbackSnapshots` restores keyframes, restores prior `Source Text` expression, and `TMAE.cleanupAddedProps` deletes newly added `TM_` items inside the AE undo group.
