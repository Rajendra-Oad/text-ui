# AGENTS.md — Text UI (`TextMotionNative`)

Guide for AI coding assistants and contributors working on this repository. Read this before making edits so existing design decisions and working features are preserved.

## Identity & Stack
- **Product Name (user-facing):** `Text UI` (`ExtensionBundleName="Text UI"`, `<Menu>Text UI</Menu>` in `extension/CSXS/manifest.xml`, `<title>Text UI</title>` and header brand in `extension/index.html`).
- **Internal Technical IDs (DO NOT rename):**
  - CEP Bundle ID / Extension ID: `com.textmotionnative.panel`
  - GitHub repo for Auto-Updater: `Rajendra-Oad/text-ui`
  - Native plugin binary/source: `native/`, `dist/native/TextMotionNative.aex`
  - Protected user presets file: `extension/js/presets.user.js` (must never be overwritten by installer or auto-updater)
  - User data dir: `Documents/TextMotion/` (SFX & user presets)
- **Architecture:** Zero-build Vanilla HTML/CSS/JS Adobe CEP 11 panel (`extension/`) targeting Premiere Pro & After Effects 2023–2025. No bundler, no framework.
- **Node.js in CEP:** Enabled in `extension/CSXS/manifest.xml` (`--enable-nodejs` and `--mixed-context`).

## Non-Negotiable UI & UX Decisions
1. **Preview Stage corners (`.tm-stage-card` in `extension/css/studio.css`):**
   - **MUST remain `border-radius: 10px 10px 0 0;`** — top corners rounded, **bottom-left and bottom-right MUST be `0`** so the 3px `#tm-stage-progress` bar runs flush edge-to-edge without clipping.
2. **Full-bleed Preview Stage:**
   - Do NOT re-add safe-zone overlays or `16:9`/`9:16`/`1:1` inner frame boxes. Keep `#tm-stage` full-bleed (`#111111`, `170px` height) with floating Play/Replay buttons resting at `opacity: 0.78` (`1` on hover/focus-within).
   - Default sample text is `"Go big now"`.
3. **3-Tab Customize Inspector (`extension/js/ui/tab-animations.js`):**
   - Tabs: `Motion` | `Style` | `Layout`. Default on open: `Motion`.
   - Do NOT re-add a duplicate speed strip (`#tm-cust-speed-seg`) in `.tm-inspector-subhd-right`; keep `#tm-ctrl-speed` in `Motion` and `#tm-speed-seg` in the Gallery toolbar.
   - Non-destructive `Text Case` (`As Typed`, `AA`, `aa`, `Aa`, `Sent.`): store raw text separately from formatted text.
   - `Word Gap` uses an inline `(Preview)` badge (`#tm-row-word-gap .tm-bar-label` wraps cleanly at `360px`); `Premiere Mode` replaces `PPRO Route`.
   - `replace_props` apply uses a non-blocking **Undo** toast (no `global.confirm()`).
4. **Dark Studio Design Tokens & Accessibility (`extension/css/studio.css`):**
   - `:root` tokens: `--bg-app: #18181A`, `--bg-stage: #111111`, `--bg-thumb: #141414`, `--bg-card-footer: #222224`, `--bg-track: #121214`, `--bg-toast: #232326`, `--bg-segment-active: #3a3a3c`, `--text-muted: #8e8e95`, `--border-alpha: rgba(255, 255, 255, 0.14)`.
   - Button/active pill blue: `--accent-blue: #1d64d8` (`:hover` `#1752b3`, `:active` `#134496`, ≥ 5.4:1 contrast vs `#FFFFFF`).
   - Respect `@media (prefers-reduced-motion: reduce)` (CSS + `preview-renderer.js` `matchMedia`), `@media (prefers-reduced-transparency: reduce)`, visible `:focus-visible` outlines, roving `tabindex` + 2D arrows on `#tm-pos-grid`, keyboard navigation on `#tm-custom-select-menu`, `role="status" aria-live="polite"` on `#tm-toast`, and ≥ `20×20px` / `24×24px` hit targets.
5. **GitHub Auto-Updater & Release Popup (`extension/js/services/updater.js`):**
   - Top-down slide banner `#tm-update-banner` anchored at `top: 38px; z-index: 30` (above Preview Stage), dismissible via `×` or `Later` (persisted in `localStorage` `tmDismissedUpdateVersion`).
   - Color-coded badges (all ≥ 4.5:1 with `#FFFFFF`): `BUG FIX` `#B45309`, `FEATURE` `#1D64D8`, `MAJOR` `#6D28D9`, `NATIVE` `#B91C1C`.
   - Fetches `https://api.github.com/repos/Rajendra-Oad/text-ui/releases/latest` (6s timeout, silent offline fallback).
   - Live update downloads `extension.zip`, extracts (`Expand-Archive` on Windows / `unzip` on macOS/Linux), backs up current install, preserves existing `js/presets.user.js`, verifies `index.html`, and reloads. Falls back to `Download Release` in browser when read-only or native asset (`.aex`/`.exe`/etc.).
   - `.github/workflows/release.yml` automatically zips `extension/` into `extension.zip` and publishes a GitHub Release on pushing tags matching `v*.*.*`.

## Key Layout
- `extension/index.html` — Shell, top-down `#tm-update-banner`, Preview Stage, Settings sheet (`#tm-diag-drawer`), script load order.
- `extension/css/studio.css` — Single stylesheet (do not add legacy `panel.css`).
- `extension/js/core/` — Easing, schema, segmentation, caption timing, evaluator, keyframe generator, plugin discovery/adapters, capabilities, host bridge, selection, navigation.
- `extension/js/services/` — `preview-renderer.js`, `application-controller.js`, `parameter-inspector.js`, `effect-stack.js`, `preset-manager.js`, `diagnostics.js`, `updater.js`.
- `extension/js/ui/` — `tab-animations.js`, `tab-effects.js`, `tab-plugins.js`, `tab-presets.js`.
- `extension/host/ppro/index.jsx` & `extension/host/ae/index.jsx` — ExtendScript host engines (ES3; do not re-add legacy `jsx/host.jsx`).
- `scripts/install-cep.ps1` — Installs to user-writable `%APPDATA%\Adobe\CEP\extensions\com.textmotionnative.panel` (`-UserScope` supported, default).
- `scripts/verify-cep-install.ps1` — SHA-256 verification of installed CEP panel.
- `artifacts/` — Required JSON artifacts referenced by tests (do not delete).

## Verification Commands
Run all 7 Node test suites (PowerShell):
```powershell
foreach ($t in 'phase1-engine.test.js','phase2-effects.test.js','phase3-text-animation.test.js','phase4-plugin-integration.test.js','phase5-animation-library.test.js','phase6-gallery.test.js','phase7-production-stability.test.js') {
    node "tests\$t"
    if ($LASTEXITCODE -ne 0) { throw "Failed: $t" }
}
```
Before releasing:
1. Bump `ExtensionBundleVersion` and `<Extension ... Version="...">` in `extension/CSXS/manifest.xml` (numeric only, no `-rc` suffix).
2. Commit, tag `vX.Y.Z`, and push: `git tag vX.Y.Z; git push origin main --tags`.
3. Install locally for live host testing: `powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1 -UserScope`.
