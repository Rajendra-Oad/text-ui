# Tyvani Live Host Test Sheet

Run this checklist on a **copy** of a real project before promoting a release beyond Windows beta. Drop any host version or OS from the advertised compatibility list if it is not signed off below.

## Version sign-off matrix

| Host | Version | OS | Tester | Date | Result | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Premiere Pro | 2023 (23.x) | Windows | | | PENDING | |
| Premiere Pro | 2024 (24.x) | Windows | | | PENDING | |
| Premiere Pro | 2025 (25.x) | Windows | | | PENDING | |
| Premiere Pro | 2023 (23.x) | macOS | | | PENDING | Untested |
| Premiere Pro | 2024 (24.x) | macOS | | | PENDING | Untested |
| Premiere Pro | 2025 (25.x) | macOS | | | PENDING | Untested |
| After Effects | 2023 (23.x) | Windows | | | PENDING | |
| After Effects | 2024 (24.x) | Windows | | | PENDING | |
| After Effects | 2025 (25.x) | Windows | | | PENDING | |
| After Effects | 2023 (23.x) | macOS | | | PENDING | Untested |
| After Effects | 2024 (24.x) | macOS | | | PENDING | Untested |
| After Effects | 2025 (25.x) | macOS | | | PENDING | Untested |

> Versions 2020–2022 (CEP 10) and 2026–2027+ (CSXS 12–15) are permitted by `manifest.xml` but should be treated as untested unless added and passed above.

---

## Pre-flight

- [ ] Installed from the release `text-ui.zip` (not a dirty dev folder) using `Install-Text-UI.bat` (Windows) or `Install-Text-UI.command` (macOS).
- [ ] Windows: `powershell -ExecutionPolicy Bypass -File .\scripts\verify-cep-install.ps1` reports `ActiveCopies=1` and matching manifest/build versions.
- [ ] Panel opens under **Window → Extensions → Tyvani** with no blank screen, console errors, or stale cached build version.
- [ ] Testing on a **copy** of a sequence/comp containing existing media and audio.

## 1. Phase 0 safety: SFX overwrite protection (Blocker)

- [ ] Place a music bed on **A1** starting `1.0 s` after the playhead.
- [ ] Select a `3.0 s` sound (or stretched/reverb SFX) and click **Add sound** at playhead.
- [ ] Confirm music on A1 is **completely untouched** and the SFX lands on a free track (e.g. A2), or reports `No audio track has room for this sound. Add a track.` when all tracks are blocked.
- [ ] Re-adding the same rendered file reuses the existing project bin item without duplicate imports.
- [ ] After Effects: **Add sound** places audio at `comp.time` (or selected layer `inPoint`) + offset without modifying other layers.

## 2. Apply, Remove animation, Restore Previous & Undo

- [ ] **Apply** works on a single text/graphic clip (PPRO) and text layer (AE) at 23.976, 24, 25, 29.97, 30, 50, 59.94, and 60 fps.
- [ ] **Preview vs Host**: compare entrance/exit/loop timing at 24, 30, and 60 fps between the 24px timeline strip and the timeline/comp.
- [ ] **Clip Delay**: select 3 clips/layers, set `Clip Delay` to `0.25 s`, click Apply — confirm each clip starts staggered by 0.25 s (PPRO + AE).
- [ ] **Remove animation / Clear Keys**:
  - [ ] Premiere Pro prompts a confirmation dialog; clicking Cancel leaves keyframes intact; confirming removes managed keyframes and effects without erasing user styling.
  - [ ] After Effects removes `TM_*` effects, animators, masks, and transform keyframes while preserving non-`TM_` user effects/animators.
- [ ] **Restore Previous** (PPRO): apply a second preset, then click Restore Previous — confirm previous transform/opacity properties are restored.
- [ ] **Undo** (AE): single `Ctrl+Z` / `Cmd+Z` reverts an entire Apply cleanly.
- [ ] **Position alignment** (PPRO + AE): test 9-point snap, margin, selection target, reset, and horizontal/vertical distribute on multiple layers.

## 3. Create & Export

- [ ] After Effects: **Create** builds a new animated text layer cleanly at comp center with the selected preset and style.
- [ ] After Effects: **Export MOGRT** exports a usable `.mogrt` file (when supported by installed AE version).
- [ ] Premiere Pro: AE-only presets (`hormozi-pop`, `karaoke-glow`, `typewriter-erase`, `reverse-typewriter`, `scramble-decode`, `wave-flow`, `podcast-split`) stay gated out of the Premiere gallery.

## 4. Word-by-word captions

- [ ] Paste multi-line `.srt` and plain text in the **Captions** tab with `wordsPerChunk` = 1 and 2.
- [ ] Premiere Pro: sequential caption clips created on a free track preserving template font, size, and bold.
- [ ] After Effects: `TM_Captions_*` animator uses **Based On: Words**, replaces any prior `TM_Captions_*` animator cleanly, and preserves font/size.

## 5. Presets, Preview & CEF 88 Checks

- [ ] All 5 new trend presets render and apply properly (adjust travel distances if needed for sequence size):
  - [ ] `side-slam` (slams from left with impact squash)
  - [ ] `pendulum-drop` (drops and swings to rest)
  - [ ] `stretch-snap` (tall stretched letters snap into shape)
  - [ ] `zoom-through` (exit rushes past camera)
  - [ ] `handmade-jitter` (loop wobble)
- [ ] `squash-pop` bounces once (no double bounce).
- [ ] `reverse-typewriter` defaults to **Out** (exit) phase in AE.
- [ ] Arabic text uses word-level spans in preview (cursive joining intact); check Telugu/Devanagari conjunct rendering directly on CEF 88.
- [ ] Pause preview, hide/switch tab or panel, restore panel — confirm playhead percentage does not drift.
- [ ] Stage animation runs smoothly without judder; check CPU and memory usage with Task Manager / Activity Monitor on a low-spec machine (target Core i3 / 8 GB RAM).
- [ ] Check `prefers-reduced-motion` pauses autoplay and renders static representative frame.

## 6. Presets persistence

- [ ] Save a custom preset to `js/presets.user.js`, export/import JSON, restart host, confirm custom preset persists.
- [ ] Re-run installer / updater over the existing install and confirm `js/presets.user.js` is **not** overwritten.

## 7. SFX Studio

- [ ] Click each built-in synth (`Pop`, `Click`, `Impact`, `Whoosh`, `Riser`) — plays in panel without touching timeline.
- [ ] Drag waveform trim handles — trimmed region matches audible playback and rendered WAV length.
- [ ] Every slider visibly alters audible output: Volume, Pan, Speed, independent Pitch (`-12` to `+12` semitones), Fade in, Fade out, Low cut, High cut, Reverb, Reverse.
- [ ] Toggle **Play with animation** at `0.6x`, `1x`, and `1.5x` preview speeds — audio timing tracks visual preview.
- [ ] **+ My file** loads a local WAV/MP3/etc. and places the processed WAV cleanly.
- [ ] Existing files placed in `Documents/TextMotion/SFX` (including OneDrive-redirected Documents) still appear.
- [ ] Triggers: `Once`, `Word`, `Letter`, and `Markers` (place sequence/comp markers first and verify hit alignment).
- [ ] **Link sound to preset** is **OFF** by default; turning it ON suggests/switches linked sound when picking presets like Pop In.
- [ ] Save, reload, export, and import sound presets via localStorage.
- [ ] Compare rendered WAV placed on the timeline against in-panel preview audio.

## 8. Auto-Updater & Restart

- [ ] Valid release with matching `text-ui.zip` and `text-ui.zip.sha256` downloads, displays `Verifying checksum...`, installs, preserves `js/presets.user.js`, and reloads cleanly.
- [ ] Tampered/mismatched `text-ui.zip.sha256`: updater aborts **before** extraction, leaves current install intact, deletes temp zip, and surfaces the checksum mismatch error.
- [ ] Legacy release without `text-ui.zip.sha256`: banner displays **Download Release** (not **Update Now**) and opens the browser.
- [ ] Offline / GitHub HTTP 403 fails silently on launch and shows a clear message on manual **Check for Updates**.
- [ ] Fully quit and restart Premiere Pro / After Effects — panel still loads the updated version with saved user presets and SFX presets intact.

---

## Remaining external / non-code release gates

These cannot be completed automatically in CI or by an agent:

- [ ] **Live host pass** completed and recorded above for every advertised OS and version.
- [ ] **ZXP signing** using Adobe's `ZXPSignCmd` and a valid code-signing certificate; remove `PlayerDebugMode` edits from installers afterward.
- [ ] **Trademark check** for the name **Tyvani** against relevant trademark registers.
- [ ] **Audio license audit** for any bundled sample files (the 5 built-in sounds are synthesized from code).
- [ ] **Screenshot refresh** for `README.md` showing the 24px timeline strip and SFX Studio.
