---
name: premiere-text-motion-builder
description: Build, extend, debug and package a Premiere Pro text-animation extension (CEP panel + ExtendScript) for Premiere Pro 2023 (v23.x) on Windows. Use this skill whenever the user mentions a Premiere Pro extension, panel, CEP, ExtendScript, .jsx, text animation presets, entrance/exit/loop animations, keyframes on text or graphics, text alignment in Premiere, MOGRT, or packaging an .exe/.zxp installer for a Premiere plugin, even if they never say "skill".
---

# Premiere Text Motion Builder

Guides an AI coding agent through building a one-click text-animation panel for
**Premiere Pro 2023 (v23.x)**. This skill is a build guide. It does NOT connect to
or control a running Premiere; all code is written to files and tested by the user.

## Hard facts (do not contradict these)

1. Premiere 2023 supports **CEP 11 only**. UXP is not available for Premiere 2023.
   Never suggest UXP.
2. The panel is HTML/CSS/JS (Chromium). Anything touching the timeline must run in
   **ExtendScript (.jsx)** through `CSInterface.evalScript()`.
3. ExtendScript is **ES3**: no `let`/`const`, arrow functions, template strings,
   `Array.prototype.map/forEach` (unless polyfilled), or native `JSON` (include a polyfill).
4. Premiere's API **cannot** create native text with per-character or per-word
   animators. Two supported routes:
   - **Keyframe presets** on a clip already on the timeline (Motion/Opacity/Transform/Crop).
     Works for whole-block entrance, exit, emphasis, loop, and alignment.
   - **MOGRT templates** authored in After Effects for word/character reveals. The panel
     imports them with `sequence.importMGT()` and edits them via `getMGTComponent()`.
5. QE DOM (`qe.*`) is undocumented and build-sensitive. Use it only when the normal
   API cannot do the job, and wrap it in try/catch.
6. Return strings only from `evalScript`. Always return `JSON.stringify` of a
   `{ok:true,...}` or `{ok:false,error:"..."}` object.

## Workflow

Follow in order. Do not skip ahead. Finish and let the user test each step.

1. **Confirm the target.** Premiere 2023 v23.x, Windows, low-spec laptop. Ask for the
   existing project/version if one exists. Keep source files, never ship only compiled output.
2. **Skeleton.** `CSXS/manifest.xml`, `.debug`, `index.html`, `js/CSInterface.js`,
   `js/main.js`, `host/index.jsx`. See `references/cep-skeleton.md`.
3. **Round trip test.** One button calls a `ping()` in the .jsx and shows the result.
   Nothing else is built until this works.
4. **Host modules** (ExtendScript), one job per file: `utils.jsx`, `align.jsx`,
   `keyframes.jsx`, `presets.jsx`, `mogrt.jsx`. See `references/extendscript-recipes.md`.
5. **Presets as data.** Store each animation in `presets/*.json` (name, category,
   duration, property tracks with keyframes and easing). The engine reads JSON and
   applies it. Adding an animation = adding JSON, not code.
6. **UI.** Category tabs, preset grid, duration/speed/ease controls, alignment buttons,
   preview via CSS transforms in the panel (not a Premiere render).
7. **Alignment tools.** Left/center/right/top/middle/bottom to frame or to other
   selected clips. Compute from sequence frame size.
8. **Package.** `.exe` installer (Inno Setup) or ZXP. See `references/packaging-and-testing.md`.
9. **Test checklist** from the same file. Do not call the work finished until the user
   has run it.

## Performance rules (low-spec machines)

- No polling or timers that query the timeline. Run scripts only on user action.
- Batch property writes; avoid calling `evalScript` in loops. Send one JSON payload.
- Avoid heavy UI libraries; prefer vanilla JS or Preact. No animated backgrounds.
- Keep the panel's DOM small; virtualize long preset lists.

## Code rules

- Wrap every ExtendScript entry point in try/catch and return the error text.
- Never assume a selection: check `sequence.getSelection()` length and clip type.
- Positions in Premiere's Motion effect are **normalized (0 to 1)** arrays. Convert from pixels
  using the sequence frame size.
- Keyframe times are seconds in a `Time` object. Verify whether the time is clip-relative
  or sequence-relative on the user's build before trusting it, and put the result in a comment.
- After writing code, give the user a short "how to test this step" list.

## When unsure

If an API behavior is not certain for v23, say so and give the user a tiny test
script to run in the ExtendScript Toolkit/VS Code debugger instead of guessing.
