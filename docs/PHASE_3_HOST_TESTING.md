# Phase 3 Real-Host Verification Runbook (`3.0`, `3.12`, `3.13`)

Target environments:
- **Adobe Premiere Pro 2023 (`23.6.0`)** at `D:\Adobe Pr\Adobe Premiere Pro 2023\`
- **Adobe After Effects 2023 (`23.x`)** on Windows 11 (Intel Core i3-1115G4 / 8 GB RAM)

> **Live Status Note:** Automated Phase 3 VM & unit tests (`tests/phase3-text-animation.test.js`) passed in Node; live Adobe host execution remains **`Implemented — Host Testing Required`** until verified directly in running Premiere Pro & After Effects sessions.

---

## 1. Deploy Updated Extension (`v0.6.0-p3`)

Close Premiere Pro and After Effects, then run:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
```

Confirm `#tm-build-chip` in Settings Drawer displays **`v0.6.0-p3`**.

---

## 2. After Effects 23.x Live Verification Checklist

1. Create comp `Comp_1080p` (`1920x1080`, `29.97 fps`) and add editable `TextLayer`:
   - Line 1: `"Text Motion\nNuvvu Super తెలుగు"` (test multilingual + newline + Romanized Telugu!).
   - Also add an existing custom animator `"User Animator 1"` before applying in `Replace` mode to verify user animators are preserved.
2. Verify all **9 Phase 3 presets** (`Word Cascade`, `Letter Wave`, `Hormozi Pop`, `Karaoke Glow`, `Random Pop`, `Typewriter Erase`, `Reverse Typewriter`, `Scramble Decode`, `Wave Flow`):
   - [ ] `Word Cascade` (`word`, `forward` / `reverse` / `random`): inspect `ADBE Text Animators` (`TM_word-cascade`), `ADBE Text Selector`, keyframe timing inside layer `[inPoint, outPoint]`.
   - [ ] `Letter Wave` (`character`, `center-out`): confirm `ADBE Text Expressible Selector` expression executes smoothly without errors and letters preserve natural spacing.
   - [ ] `Random Pop` (`seed=1337` vs `4242`): verify preview random order matches AE random seed order.
   - [ ] `Typewriter Erase` (`18 cps`) & `Reverse Typewriter`: confirm `Shape = 1 (Square)`, `Smoothness = 0`, crisp character step timing, and reverse erase in `In+Out` / `Out`.
   - [ ] `Scramble Decode`: confirm `Source Text` original value string stays intact when expression is disabled; test `Add` mode when an existing user `Source Text` expression exists (confirm `EXPRESSION_CONFLICT` blocks overwrite!).
   - [ ] `Wave Flow` (`amplitude=16, freq=1.2, phaseOffset=0.55`): confirm seamless sinusoidal character motion via Expression Selector without excess keyframes.
   - [ ] `Hormozi Pop` & `Karaoke Glow`: paste sample word JSON timestamps into **Advanced Scope > Captions**, click **Parse**, verify active words highlight `#FFD400` in exact audio sync!
3. Verify upgraded Phase 1/2 preset scopes:
   - [ ] Apply **Blue-to-White Blur Reveal** (`character`, `45 ms` stagger) — check whether `ADBE Text Blur` exists on AE `23.x` or activates `ADBE Gaussian Blur 2` fallback notice, while `#2563EB -> #FFFFFF` fill color, `+40px -> 0` position, and `0 -> 100%` opacity stagger per character!
   - [ ] Confirm rollback removes newly created `TM_` animators on simulated failure without touching `"User Animator 1"`.

---

## 3. Premiere Pro 23.6.0 Live Verification Checklist

1. Create Essential Graphics clip `"Text Motion"` on `V1` (`Seq_1080p`, `29.97 fps`).
2. **Strategy A (Whole Graphic Fallback)**:
   - [ ] Select `Word` scope + Strategy = `Native Whole Graphic` + `Word Cascade` -> confirm Execution Badge shows `Native Whole Graphic` and toast clearly notes whole-clip application (no false char-level claim).
   - [ ] Select `Typewriter Erase` or `Wave Flow` with Strategy = `Native Whole Graphic` -> confirm Apply is gated with **`MOGRT Required on PPRO`**.
3. **Strategy B (AE MOGRT Template)**:
   - [ ] Export a `.mogrt` from After Effects (`Presets` / `Export MOGRT`), enter filename under **Advanced Scope > MOGRT File**, switch Strategy to `AE MOGRT Template`, confirm modal prompt before import, verify clip imports cleanly at playhead (`importMGT`), binds `Text` / `Speed` / `Stagger`, plays smoothly, and reopens intact after Project Save/Reopen.
4. **Strategy C (Editable Multi-Clip Split)**:
   - [ ] On an Essential Graphics clip with empty unlocked `V2`–`V4` tracks, switch Strategy to `Editable Multi-Clip Split` (`Word` scope -> `"One Two"`), confirm clip count prompt (`2` clips), and verify whether Premiere `23.6.0` exposes JSON `Source Text` vs opaque binary blob on that graphic:
     - If binary: verify clean non-destructive `SPLIT_UNSUPPORTED` message without altering `V1`.
     - If JSON-editable: verify `V2`/`V3` receive independent staggered clips preserving font/size/color while `V1` stays intact.

---

## 4. Performance Verification (Core i3-1115G4 / 8 GB RAM)

- [ ] Test 10, 100, and 250 character strings in CEP preview: verify GPU disabled (`--disable-gpu`), panel CPU `< 25%` idle/playing, hover card glyph stops immediately on mouseleave, and panel pause reduces CPU preview activity to ~0% when hidden or minimized.
