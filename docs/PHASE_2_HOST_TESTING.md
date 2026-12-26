# Phase 2 Manual Real-Host Verification Runbook (`2.0`, `2.10`, `2.13`)

Use this checklist to validate Phase 1 and Phase 2 against live installations on Windows 11:
- **Adobe Premiere Pro 2023 (`23.6.0`)**: `D:\Adobe Pr\Adobe Premiere Pro 2023\`
- **Adobe After Effects 2023 (`23.x`)**

> Because live Adobe host IPC is unavailable inside automated headless sandboxes, every test marked `Implemented — Host Testing Required` must be verified manually with this runbook before promoting its compatibility status to `Verified Native`.

---

## 1. Deploy & Verify Installation

Run from `d:\coding\TextMotionNative` (close Premiere Pro and After Effects first):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1
```

Confirm:
- All listed extension files report `Match = True` against SHA-256 checksums.
- `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel\CSXS\manifest.xml` reports `0.5.0`.
- `PlayerDebugMode = 1` is present under `HKCU\Software\Adobe\CSXS.11`.

---

## 2. Section 2.0 — Mandatory Phase 1 Host Verification Checklist

### A. Premiere Pro 23.6.0
1. Launch Premiere Pro 23.6.0 and create two sequences:
   - `Seq_1080p` (`1920x1080`, `29.97 fps` or `23.976 fps`)
   - `Seq_Reels` (`1080x1920`, `30 fps` and `60 fps`)
2. Add two Type Tool text graphics on `V1`:
   - `Title A`: 4-second clip (`start = 0s`, `inPoint = 0s`, resting centered text `"Go big now"`)
   - `Title B`: Trimmed clip (`clip.inPoint.seconds > 2.0s`, duration `1.2s`, off-center lower-third)
3. Open **Window > Extensions > Text Motion Studio**. Verify header shows `v0.5.0-p2` and `Premiere Pro 23.6.x`.
4. Open Settings (`⚙`) -> Diagnostics and click **Verify P1** (`tmVerifyPhase1`), then **Discover FX** (`tmDiscoverEffects`):
   - [ ] Verify `Vector Motion` vs `Motion` component resolution (`vectorVsMotion.vectorCompName`).
   - [ ] Inspect `innerTextComponent` properties and `sourceText` extraction (`readText`).
   - [ ] Confirm `timing.trimmedStartOffset === true` on `Title B` and keyframes land inside `[inPoint, outPoint]`.
   - [ ] Confirm normalized vs pixel coordinates and `Uniform Scale` / `Scale Width` presence (`scaleProps`).
   - [ ] Confirm `interpolationModes` test reports `'0'` (Linear), `'4'` (Hold), `'5'` (Bezier) behavior on `23.6.0`.
   - [ ] Confirm `rollbackRestoredCleanly === true` (zero lingering test keys on clip).
5. Apply all 7 Phase 1 presets (`Pop & Drop`, `Snap Zoom`, `Slow Rise`, `Clean Fade-Scale`, `Breathing Pulse`, `Floating Bob`, `Soft Float`) and verify Effect Controls keyframes + smooth timeline playback without clip duration alteration.

### B. After Effects 23.x
1. Open AE 2023 and create comps `Comp_1080p` (`1920x1080`, `29.97 fps`) and `Comp_Reels` (`1080x1920`, `23.976 fps`).
2. Create an editable `TextLayer` (also test a trimmed layer `inPoint = 2.0s` -> `outPoint = 5.0s`).
3. Open **Window > Extensions > Text Motion Studio** -> Settings (`⚙`) -> click **Verify P1** (`ae_verifyPhase1`) and **Discover FX** (`ae_discoverEffects`):
   - [ ] Confirm `sourceRect` returns real pixel dimensions and `rollbackRestoredCleanly === true`.
   - [ ] Confirm `ADBE Gaussian Blur 2`, `ADBE Motion Blur`, `ADBE Mask Atom`, and `ADBE Text Animator` report `available: true`.
4. Apply all 7 Phase 1 presets; press `U` in AE Timeline to verify keyframes + temporal Bezier easing (`KeyframeInterpolationType.BEZIER`).

---

## 3. Section 2.3 & 2.10 — Phase 2 Native Effect Verification

Test every Phase 2 preset in both `1920x1080` and `1080x1920`, in **In**, **Out**, and **In + Out** phases, and with **2+ selected clips/layers**:

1. **01 — Blur Reveal (`blur-reveal`)**:
   - Confirm `Gaussian Blur` is added (or reused if already on clip — zero duplicates!), `Repeat Edge Pixels` checked, `Blurriness` animates `40 -> 0` over `500 ms` (`cubicOut`), `Opacity` `0% -> 100%`, original position unchanged.
2. **02 — Fade Through Blur (`fade-through-blur`)**:
   - Confirm `Blur` `12 -> 0` and `Opacity` `0% -> 100%` over `650 ms` (`sineInOut`).
3. **03 — Whip Swipe (`whip-swipe`)**:
   - Confirm `Directional Blur` inserted (`Blur Length` `120 -> 0`, `Direction` `90°`), horizontal sweep offscreen -> rest in `250 ms` (`expoOut`). Compare `1920x1080` vs `1080x1920` offscreen travel distance.
4. **04 — Mask Slide Up (`mask-slide-up`)**:
   - **Premiere**: Verify `Transform` sits strictly **above** `Crop` in Effect Controls; adjust `Clip Edge (%)` slider if text is below center; verify letters emerge cleanly from behind a stationary bottom edge (`+90 px -> 0` over `450 ms`) without shifting the crop rectangle itself. Also test applying when `Crop` already exists to confirm `EFFECT_ORDER_CONFLICT` blocks corruption.
   - **After Effects**: Press `U` & `M` on the TextLayer; confirm static `TM_ClipMask` (`ADBE Mask Atom`) matches resting text bounds (`sourceRectAtTime`) and `TM_SlideAnimator` (`ADBE Text Position 3D`) animates `[0, +90, 0] -> [0, 0, 0]` cleanly.
5. **05 — Letterbox Wipe (`letterbox-wipe`)**:
   - Test with centered text and lower-third text (`y = 75%`); test `Mask Origin = Center`, `Top`, `Bottom` + `Edge Feather > 0`.
   - Confirm AE uses bounds-centered `TM_RevealMask` (`ADBE Mask Shape`), and PPRO calibrates `Crop Top`/`Bottom` to `textAnchorNorm`.
6. **06 — Curtain Reveal (`curtain-reveal`)**:
   - Test with **Left-Aligned**, **Centered**, and **Right-Aligned** text paragraphs. Confirm horizontal center reveal tracks actual bounds in AE (`sourceRectAtTime`) and anchor in PPRO.
7. **07 — Blue-to-White Blur Reveal (`blue-to-white-blur-reveal`)**:
   - **After Effects**: Confirm `Position` rises `+40 px -> 0`, `Gaussian Blur 2` `24 -> 0`, `Opacity` `0% -> 100%`, and `TM_ColorAnimator` (`ADBE Text Fill Color`) smoothly transitions `#2563EB -> #93C5FD -> #FFFFFF` over `600 ms` while keeping original Source Text editable.
   - **Premiere Pro**: Confirm toast & warning banner display `Partially Supported` notice explicitly stating native blur/position/opacity applied and `Tint` approximation used only for white-ending fills. Verify non-white `End Color` skips `Tint` honestly without claiming full fill support.

---

## 4. Preservation, Rollback & Hardware Performance Checks

- [ ] **Existing Effect & Keyframe Preservation**: Add an unrelated effect (e.g. `Drop Shadow`) and keyframe at midpoint before applying in `Add` (`combine`) mode -> confirm preserved untouched.
- [ ] **Failure Rollback**: Trigger an error condition (e.g. `Mask Slide Up` with pre-existing `Crop` above `Transform`, or locked/invalid property) -> verify original keyframes/values remain intact and incomplete-removal warning displays if an effect could not be removed by PPRO DOM.
- [ ] **Hardware Check (i3-1115G4 / 8 GB RAM / `--disable-gpu`)**: Verify CEP panel stays responsive while scrubbing timeline, hover preview runs only on hovered/selected card (`~30 FPS`), and minimization/hidden tab drops CPU preview timer activity to zero.
