# Premiere Pro 2023 Text Animation Strategies (A, B, and C)

Premiere Pro `23.6.0` does not provide After Effects-style per-character/per-word Text Animators or keyframeable `Source Text` styling on native Essential Graphics clips. Phase 3 separates execution cleanly into three honest strategies.

---

## Strategy A — Native Whole-Graphic Animation (`Native Whole Graphic`)
- Animates the entire selected timeline clip via `Vector Motion` / `Motion`, `Opacity`, `Transform`, `Crop`, `Gaussian Blur`, `Directional Blur`, and optional `Tint` white-luminance approx.
- **Labeling:** When a non-`full` scope (`character`, `word`, `line`) is selected with Strategy A active on a compatible preset (e.g. `Slow Rise`, `Pop & Drop`, `Blue-to-White`), the UI explicitly displays **`Whole-Graphic Fallback`** — never misrepresenting whole-clip motion as independent character animation.
- **Gated Presets:** `Typewriter Erase`, `Reverse Typewriter`, `Scramble Decode`, `Wave Flow`, `Hormozi Pop`, and `Karaoke Glow` cannot run authentically as whole-graphic Premiere keyframes and are blocked from whole-graphic application (`MOGRT / Multi-Clip Required`), refusing destructive `Crop` hacks on proportional text.

---

## Strategy B — Parameterized AE-Authored MOGRT (`MOGRT`)
- Uses Premiere's native `seq.importMGT(path, ticks, videoTrack, audioTrack)` and `clip.getMGTComponent()` APIs paired with genuine `.mogrt` packages compiled and exported from After Effects 2023 (`ae_exportTemplate` in `host/ae/index.jsx`).
- **Safety Gate:** Selecting `AE MOGRT Template` requires both an existing `.mogrt` file path and explicit user confirmation before importing onto the Premiere sequence. Existing text clips are **never silently replaced**.
- **Exposed Parameters Supported (`tmSetTemplateParams`):** `Text`, `Speed`, `Stagger`, `Distance`, `Text Color`, `Box Color`, `Padding`, `Roundness`.
- **Creating Custom Phase 3 MOGRTs Manually / via AE Host:**
  1. Open After Effects 2023, click **Build New Layer** or author your `TextLayer` with `ADBE Text Animator`.
  2. Expose desired controls (`Source Text`, `Stagger`, `Speed`, `Distance`, `Text Color`, `Highlight Color`) via the Essential Graphics panel (`addToMotionGraphicsTemplateAs`).
  3. Export `.mogrt` to `Documents/TextMotion/Templates/` (`Export MOGRT` in AE Panel tab) so Premiere Pro can import and inspect it in **Presets > MOGRT Templates** and bind parameters safely.
  4. Always verify `importMGT` returns non-null in Premiere Pro `23.6.0` (built with compatible AE `23.x` — never fake `.mogrt` zip bundles outside After Effects).

---

## Strategy C — Editable Multi-Clip Split (`Multi-Clip`)
- Implemented via `tmInspectSplitCapability` and `tmExecuteMultiClipSplit` in `extension/host/ppro/index.jsx` (`character`, `word`, or `line` scopes).
- **Pre-Flight Capability Check (`tmInspectSplitCapability`):**
  - Verifies the selected clip exposes a reusable `clip.projectItem`.
  - Verifies `Text -> Source Text` stores parseable JSON containing `textEditValue` (refuses opaque binary `Source Text` blobs with an explicit `SPLIT_UNSUPPORTED` message rather than stripping fonts/sizes/colors/shadows).
  - Counts unlocked empty video tracks above the source clip (`freeTracksAboveCount`).
- **Confirmation & Rollback (`tmExecuteMultiClipSplit`):**
  - Displays expected split clip count and requires `confirmed === true` before touching the timeline.
  - Leaves the **original clip on its track completely untouched**.
  - Duplicates onto free upper tracks (`V(i)`), mutates only `textEditValue` per unit inside a clone of the original JSON (preserving font, size, color, stroke, shadow), trims timing offsets sequentially (`delaySec`), and verifies `TM.readText()` on every created clip.
  - Removes newly created clips automatically on partial failure.
- **Explicit Typography Honesty:** Premiere ExtendScript does not expose glyph advance widths for proportional fonts; split clips preserve source alignment per unit and warn users that manual horizontal spacing adjustment may be needed for character-split layouts.
