# Tyvani — Signed Windows Live-Host QA Checklist & Results

**Branch:** `release/tyvani-signed-rc`
**Bundle ID:** `com.rajendraoad.textui`
**Version:** `1.1.1`
**Build Machine Findings (2027-01-02):**
- `C:\Program Files\Adobe` contains legacy After Effects `CC`–`CC 2018` and `CS5`–`CS6` only. **Premiere Pro 2023** and **After Effects 2023** are **not** installed on this machine.
- Official Adobe `ZXPSignCmd.exe` `4.1.103` (`win64`) downloaded to `%LOCALAPPDATA%\Tyvani\tools\ZXPSignCmd.exe` (`SHA-256: DC2E711A46504830062AC1AFEDE1F8EE08C1E21399B6C30D7D38CF907C35BCF5`) and verified running.

## Automated Pre-Release Results
| Check | Status | Notes |
| --- | --- | --- |
| Clean staging allowlist (`scripts/build-zxp-stage.ps1`) | Pending run | Zero `.debug`, zero symlinks, zero user paths/secrets |
| ES3 compatibility (`node scripts/check-es3.js`) | Pass | 6 JSX files, 0 issues |
| Node test suites (`tests/phase*.test.js`, incl. Phase 21) | Pending run | Includes external preset migration & signed ZXP updater checks |
| Playwright compact UI & toolbar checks (`240–760px`) | Pass | 0 overflow, 0 layout shift, 0 truncated names at 320–760px |
| `Tyvani-Windows.zxp` creation & timestamp verification | **Waiting on user** | Run `scripts/create-cert.ps1` and `scripts/sign-zxp.ps1` locally to enter `.p12` password privately |

## Live-Host QA Checklist (Windows, `PlayerDebugMode` Disabled, Disposable Projects)

> Disable `PlayerDebugMode` (set to `0` or remove value) **only on your QA test account** before running this matrix, and confirm `Window > Extensions > Tyvani` still loads cleanly via the signed ZXP.

### Installation & Security
- [ ] Existing extension and `%APPDATA%\Tyvani` + `Documents\TextMotion\user-presets.json` backed up.
- [ ] `Tyvani-Windows.zxp` SHA-256 verified against `Tyvani-Windows.zxp.sha256`.
- [ ] `ZXPSignCmd.exe -verify Tyvani-Windows.zxp -certInfo` succeeds with valid signature AND valid timestamp.
- [ ] Installed via Adobe UPIA / ExManCmd / Anastasiy's Extension Manager (no `.debug` installed).
- [ ] Confirmed `PlayerDebugMode` is NOT set to `1` for target CSXS version.
- [ ] Unrelated Adobe extensions remain unaffected.

### Premiere Pro 2023 (v23.x) — Disposable `.prproj`
- [ ] Startup loads cleanly (`Window > Extensions > Tyvani`); onboarding appears only on fresh install and never repeats after restart.
- [ ] Preview stage plays smoothly at 1×/1.5×; resize handle drag + click-to-toggle playback works.
- [ ] Compact `Phase` / `Unit` / `Speed` dropdowns align flush right on wide panels with zero clipping or shift.
- [ ] Preset selection, parameter sliders (no unintended playback restart), `Apply to clip`, and `Remove`.
- [ ] Representative presets: `Soft Blur`, `Kinetic Flash` (honest partial badge/warning), `Blue Blur`, `Color Flow`, `Side Slam`, `Pendulum`, `Hand Jitter`, `Zoom Through`.
- [ ] Captions workflow (import/preview/apply SRT) & Marker Sync.
- [ ] SFX Studio: preview sound, add WAV to timeline with existing music 1s ahead (confirm no overwrite).
- [ ] Undo / `Restore Previous` reverts only Tyvani-managed properties (unrelated user keyframes preserved).
- [ ] Save custom preset → restart Premiere → preset persists in `%APPDATA%\Tyvani\user-presets.json` / `Documents\TextMotion\user-presets.json`.

### After Effects 2023 (v23.x) — Disposable `.aep`
- [ ] Startup loads cleanly with `PlayerDebugMode` disabled.
- [ ] All AE-only presets visible & working (`Creator Pop`, `Karaoke Glow`, `Typewriter`, `Type Erase`, `Scramble`, `Blink Cursor`, `Word Sweep`, `Count Up`).
- [ ] `Kinetic Flash` (per-word Text Animator + optional BG word), `Blue Blur`, `Word Sweep`, In/Out & Loop presets.
- [ ] Letter Morph (`flip`, `squash`, `blur`, `scramble`; verify `weight` shows honest AE 26+ guard on AE 23).
- [ ] Undo, `Remove` (preserves unrelated user keyframes & unowned effects), alignment & Clear Keys confirm gate.
- [ ] Save preset → restart After Effects → preset persists externally.

### Performance (Intel Core i3 / 8 GB RAM)
- [ ] Cold launch time (shell visible): `_____ ms`
- [ ] First click to preset preview: `_____ ms`
- [ ] First Edit inspector open: `_____ ms`
- [ ] Stage preview smoothness & idle CPU (paused / collapsed): `_____`
- [ ] Memory footprint after switching 20 presets: `_____ MB`

### Update & Rollback
- [ ] Update banner shows `Download Signed ZXP` (does NOT overwrite files in place).
- [ ] Rollback restores backup cleanly and preserves user presets/settings.

## Sign-off
- [ ] All Windows Premiere Pro 2023 & After Effects 2023 checks passed.
- [ ] Approved to publish `Tyvani-Windows.zxp` + `Tyvani-Windows.zxp.sha256` to GitHub Releases.
