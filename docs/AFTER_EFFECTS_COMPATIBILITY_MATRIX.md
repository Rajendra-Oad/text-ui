# After Effects 2023 (23.x) Compatibility Matrix (`v1.0.0-rc.1`)

All entries reflect Phase 7 VM + code audit (`liveHostVerified: false` pending Section 7.20 live AE 23.x verification).

## Summary Counts (92 Presets)
| After Effects Status | Count | Mechanism |
|---|---:|---|
| `Host Testing Required` (Native Transform, Effects & Text Animators) | **85** | `ADBE Transform Group`, `ADBE Effect Parade`, `ADBE Mask Atom`, and `ADBE Text Animators` (`Range` & `Expressible` Selectors) |
| `Partially Supported` (Optional Third-Party Plugin Preferred) | **7** | Presets preferring Sapphire / Continuum shaders (native Displacement / Glow / Blur fallbacks active cleanly) |
| `Unsupported` | **0** | Every preset runnable in AE 23.x |

## Native After Effects Capabilities Targeted
- **Native Text Animators (`ADBE Text Animators`)**:
  - `ADBE Text Position 3D`, `ADBE Text Scale 3D`, `ADBE Text Rotation`, `ADBE Text Opacity`, `ADBE Text Tracking Amount` (`Tracking Fade` even on `All` scope), `ADBE Text Fill Color`, `ADBE Text Stroke Color`, `ADBE Text Stroke Width`, and `ADBE Text Blur` (falling back to layer `ADBE Gaussian Blur 2` if `canAddProperty('ADBE Text Blur')` returns false).
  - Preserves all pre-existing user animators (only `TM_*`-owned animators replaced in `Replace` mode).
- **Selectors**: `ADBE Text Selector` (Forward, Reverse, Random seed via `ADBE Text Randomize Order` / `ADBE Text Random Seed`) and `ADBE Text Expressible Selector` (Center-Out, Outside-In, Alternating, Character Range, Keyword).
- **Text Protection & Undo**: Snapshots `ADBE Text Document` (`Source Text`) before/after execution, protects existing user expressions unless `Replace` mode is explicit, and wraps changes in atomic `app.beginUndoGroup()` / `app.endUndoGroup()`.
- **Unicode & Multilingual Support**: Segmented via grapheme-aware engine (`text-segmentation.js`) preserving Telugu (`\u0C00-\u0C7F`), Romanized Telugu, emoji, combining diacritics, and explicit multiline line breaks without text alteration.
