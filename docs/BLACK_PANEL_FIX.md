# Black panel fix (v0.1.1)

## What was wrong
1. **Regression**: an earlier build had inline CSS + a static diagnostic shell in `index.html`. The latest
   "bootstrap" change deleted both while `docs/CEP_RECOVERY_STAGES.md` still claims they exist. The panel then
   depended 100% on external CSS/JS, so any load/render problem = black panel with no clue why.
2. `panel.js` called `toast()` but `index.html` had **no `#toast` element** -> TypeError on every Apply result.
3. Host timeouts (1.5 s load / 1.8 s call) were far too short for Premiere -> false "timed out / unavailable".
4. Manifest allowed only Premiere `[23.0,24.0)` -> invisible on 2024/2025.
5. Heavy CSS (gradients, infinite transform animation, `clamp()`, flex-gap, `color-scheme`) that the working
   smoke-test panel does not use; these are common triggers for black CEP panels on some GPUs/old CEF builds.
6. Install script could not detect stale/duplicate copies or stale CEP cache, so old broken builds could keep loading.

## What changed
- `index.html`: fully self-contained, conservative CSS, always-visible status bar, script-load error handlers.
- `manifest.xml`: now structurally identical to the smoke test that renders (no ScriptPath, no MinSize), host `[23.0,99.9]`.
- `panel.js`: loads `jsx/host.jsx` itself with `$.evalFile` (no ScriptPath), 8 s / 15 s timeouts, visible boot stages,
  animation starts only after a successful boot (click LOOPING to pause), `#toast` exists, defensive path handling.
- `scripts/install-cep.ps1`: sets PlayerDebugMode (CSXS 9-12), warns about system-wide copies, moves competing copies,
  clean copy (cannot nest), clears CEP cache, SHA-256 verifies. `scripts/diagnose-cep.ps1`: read-only report.
- `jsx/host.jsx` is **unchanged** (keyframe logic not touched).

## Install
1. Close Premiere. 2. `powershell -ExecutionPolicy Bypass -File .\scripts\install-cep.ps1`
3. Start Premiere -> Window > Extensions > Text Motion Native.

## Reading the result
The blue/red bar under the title tells you the exact stage:
- "Connected to Premiere 23.x ..." -> everything works.
- Red "...bridge was not found" -> page is fine but not running inside Premiere's CEP.
- Red "Failed to load js/..." -> files not fully copied; re-run the installer.
- Still fully black -> not this extension's code: run `scripts\diagnose-cep.ps1` and check duplicate copies,
  PlayerDebugMode, GPU driver, and open http://localhost:18742 for the panel console.
