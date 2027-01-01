# Motion audit (1 Jan 2027, base commit 3583c8c)

Environment: headless Chromium 159, Linux container, 360x800. This is not CEP 11 (CEF 88), not the target i3 and not a live Adobe host.
Method: intervals between preview evaluator passes over 8 s; 4x = DevTools CPU throttle.

| Preview interval | Before 1x | After 1x | Before 4x | After 4x |
|---|---|---|---|---|
| median ms | 48.6 | 16.6 | 60.9 | 31.2 |
| p95 ms | 55.0 | 24.0 | 67.7 | 35.4 |
| passes over 42 ms | 126/174 | 1/474 | 110/149 | 1/258 |

All code changes: `extension/js/services/preview-renderer.js`, mirrored in `docs/extension/`.

## 1. Preview judder (fixed)
- Symptom: a "30 FPS" preview updated about every 49 ms.
- Root cause: `now - last < 33.33` rejected rAF frames arriving slightly early, so it waited a third frame.
- Change: 4 ms tolerance (stage and card loops). Stage targets 60 fps up to 60 units, 30 fps up to 200, 20 fps above.
- Expected / actual: even pacing; see table. Card loops were not measured separately.
- Limit: 60 fps costs more CPU than before. CPU and memory were not measured.

## 2. Paused position moved after hiding the panel (fixed)
- Root cause: `visibilitychange` recomputed `pauseOffsetMs` from the running clock even when paused.
- Change: recompute only while playing.
- Before: 44% became 39% after hide and resume. After: stayed at 43% while hidden.

## 3. Arabic letters split in preview (fixed)
- Root cause: one span per character breaks cursive joining.
- Change: Arabic-script text uses word units for character presets.
- Before 14 spans, after 4. Latin unchanged (12). Preview only; host output not changed.
- Telugu keeps grapheme units (covered by the phase 3 test). Conjunct handling on CEF 88 is unverified.

## Checks
All 7 JS suites and `check-es3.js` pass. No requestAnimationFrame calls in 2 s while paused.
One resource request returned 403 in one sandbox run; source not identified.

## Spec coverage
| Section | Status |
|---|---|
| 1 research | Only the CEP 11 runtime checked (CEF 88, github.com/Adobe-CEP/CEP-Resources). Listed libraries not reviewed; no dependency added |
| 2 baseline | Partial: timings above, no recordings or traces |
| 3 flicker, 4 interruption, 9 navigation | Not tested |
| 5 motion tokens, 7 recipes, 11 visual refinement | Not done |
| 6 typography | Partial: issue 3 |
| 8 preview accuracy | Partial: issues 1 and 2; preview-to-host and 24/30/60 fps conversion not compared |
| 10 optimization | Partial: idle scheduler check only |
| 12 test matrix | Partial: one viewport |
| Premiere / After Effects apply | Blocked: no host available |

## Preset keyframe review (1 Jan 2027)
Checked start, end and loop-seam values per phase, and extra direction reversals from easing. Feel in Premiere or After Effects was not judged.

- Squash Pop (fixed): `elasticOut` over hand-keyed overshoot caused an extra bounce. Now `cubicOut`.
- Reverse Typewriter (fixed): default phase was `in`, which leaves the text erased. Now `out`.
- Added: Side Slam, Pendulum Drop, Stretch Snap, Zoom Through (exit), Handmade Jitter (loop). Catalog audit: 97 presets, 0 validation errors. Test preset counts updated from 92 to 97.
- Trend sources: adobebasics.com/blogs/news/trending-text-animations-premiere-pro, typoanim.com/blog/motion-design-trends-2027 (template sellers, not Adobe).
- Not verified: how the five new presets apply in a live host.
