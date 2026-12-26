# Adobe Effect Processing Order Reference (`v0.5.0-p2`)

Incorrect effect ordering silently breaks masks, blurs, transparent text regions, and nested motion transforms. Phase 2 enforces strict component ordering in both adapters and documents the exact host pipelines below.

---

## 1. Premiere Pro 23.6 Rendering Pipeline

In Premiere Pro's **Effect Controls** panel, rendering proceeds in the following order:

```text
Source Media / Essential Graphics ("Text" + "Vector Motion" inside Graphic)
   │
   ▼
Standard Video Effects on TrackItem.components (top → bottom order)
   ├─ Effect #1: Transform (AE.ADBE Geometry2)     ◄── Moves glyphs BEFORE Crop/Blur
   ├─ Effect #2: Crop (AE.ADBE Crop)                ◄── Stationary clip boundary / wipe
   ├─ Effect #3: Gaussian Blur / Directional Blur   ◄── Repeat Edge Pixels = On
   └─ Effect #4: Tint (optional luminance approx)   ◄── Color tint after blur/matte
   │
   ▼
Fixed Effects (evaluated AFTER standard effects)
   ├─ Opacity (intrinsic alpha + UI opacity masks)
   └─ Motion (Position / Scale / Rotation / Anchor Point)
```

### Critical Rules Derived From This Pipeline

1. **Why `Mask Slide Up` Uses `Transform` ABOVE `Crop` (Never Intrinsic `Motion` or `Vector Motion`)**:
   - If you animate intrinsic `Motion.Position` while `Crop` is on the clip, `Crop` cuts the rasterized frame *before* `Motion` shifts it — causing the crop edge to slide up and down *with* the text instead of acting as a stationary invisible wall.
   - If you animate `Vector Motion.Position` inside a graphic whose outer `Crop` is static, `Vector Motion` renders first (good), **however** on standard video clips, non-vector graphics, MOGRTs, or adjusted layers `Vector Motion` may be absent or conflict with user layout positioning.
   - By inserting **`Transform` (`AE.ADBE Geometry2`) strictly ABOVE `Crop` (`AE.ADBE Crop`)**, pixels shift downward (`+90px -> 0`) inside `Transform` **before** `Crop` slices away pixels below the stationary bottom boundary (`Crop Bottom`).
   - `TM.applyPlanToClip` explicitly inspects existing `clip.components` indices: if an existing `Crop` precedes `Transform` (`transformIdx > cropIdx` or `Crop` already exists without a preceding `Transform`), execution stops BEFORE mutating any keyframes with `EFFECT_ORDER_CONFLICT`.

2. **Gaussian Blur + Repeat Edge Pixels**:
   - Enabling `Repeat Edge Pixels` on `Gaussian Blur` prevents soft transparent borders from eroding thin typography strokes or darkening against alpha boundaries. Wait: note on Premiere's `Gaussian Blur` with text over transparent alpha — transparent areas remain transparent; `Repeat Edge Pixels` primarily prevents outer frame-edge clipping when text sits near sequence boundaries.

3. **Transparency & Multi-Layer Graphics**:
   - Standard clip effects (`Gaussian Blur`, `Directional Blur`, `Crop`, `Tint`) operate on the composited alpha output of all internal Essential Graphics layers (`Text`, shapes, backgrounds). Adding these effects to a single graphic clip containing multiple text elements will blur or crop the whole graphic together unless split across separate clips/tracks.

4. **`Letterbox Wipe` & `Curtain Reveal` Center Calibration**:
   - `Crop Top/Bottom/Left/Right` percentages operate on full sequence/clip frame coordinates (`0..100%`).
   - Centering blindly at `50% / 50%` clips around frame center rather than off-center text (e.g., lower thirds at `y=78%` or left-aligned captions at `x=22%`).
   - Phase 2 computes `topPeak = cy * 100%` and `botPeak = (1 - cy) * 100%` (and horizontally `leftPeak = cx * 100%`, `rightPeak = (1 - cx) * 100%`) using `Vector Motion.Position` + inner `Text.Position` (`textAnchorNorm`) so top/bottom or left/right flaps meet on the text anchor instead of sequence center.

---

## 2. After Effects 23.x Rendering Pipeline (TextLayer vs AVLayer)

After Effects renders layers strictly according to layer type (**"Continuously Rasterize" / Vector Text order**):

```text
TextLayer:
  1. Source Text (Text Document)
  2. Text Animators (ADBE Text Position 3D, ADBE Text Fill Color, ADBE Text Blur, ADBE Text Opacity)
  3. Vector Fill / Stroke Rasterization
  4. Layer Masks (ADBE Mask Parade -> ADBE Mask Atom, clipped in Layer Space)
  5. Effects (ADBE Effect Parade: Gaussian Blur 2, Directional Blur, Linear Wipe, etc.)
  6. Layer Transform (ADBE Transform Group: Position, Scale, Rotation, Opacity)
```

### Critical Rules Derived From This Pipeline

1. **Why AE `Mask Slide Up` Uses `Text Animator Position 3D` + Stationary `ADBE Mask Atom`**:
   - On an AE layer, **Layer Masks (`Step 4`) render BEFORE Layer Transform (`Step 6`)**, moving *with* the layer if `ADBE Position` is animated.
   - However, **Text Animators (`Step 2`) evaluate BEFORE Layer Masks (`Step 4`)**!
   - Placing a stationary `TM_ClipMask` (`ADBE Mask Atom`) sized around exact resting `layer.sourceRectAtTime()` bounds and animating `ADBE Text Position 3D` (`[0, +90, 0] -> [0, 0, 0]`) slides glyphs up through a 100% stationary mask while leaving `Layer Transform` completely untouched and keeping text 100% editable.

2. **Bounds-Exact `Letterbox Wipe` & `Curtain Reveal` via `sourceRectAtTime()`**:
   - Reading `rect = layer.sourceRectAtTime(midSec, false)` yields the exact pixel bounding box `[rect.left, rect.top, rect.left + rect.width, rect.top + rect.height]` in layer space regardless of `Left`, `Center`, or `Right` Paragraph justification.
   - Animating `ADBE Mask Shape` vertices directly around `rect` ensures center-origin wipes open from the true geometric center of the glyphs, not the composition center.

3. **Non-Text Layer Caution**:
   - On standard footage/precomp AVLayers (`!(layer instanceof TextLayer)`), Text Animators do not exist. `ae/index.jsx` detects non-TextLayers and emits an explicit notice when `Mask Slide Up` or `Blue-to-White` color fill animation is applied to non-text layers.
