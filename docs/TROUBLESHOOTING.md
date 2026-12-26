# Troubleshooting Guide (`v1.0.0-rc.1`)

## 1. Panel Shows Older Version (`0.6.0` / `0.8.0` instead of `v1.0.0-rc.1`)
- Run `.\scripts\verify-cep-install.ps1` in standard Windows PowerShell.
- If hashes mismatch or `ExtensionBundleVersion` differs, close Adobe apps and run `.\scripts\install-cep.ps1`.
- Note: Do not delete `C:\Program Files\Common Files\Adobe\CEP\extensions\com.hi.textmotion` (separate external extension); Text Motion Native installs strictly as `com.textmotionnative.panel` under `%APPDATA%\Adobe\CEP\extensions\`.

## 2. Panel Appears Black or Blank Inside Premiere Pro
- Verify `PlayerDebugMode = 1` in `HKCU\Software\Adobe\CSXS.11` using `.\scripts\diagnose-cep.ps1`.
- [extension/CSXS/manifest.xml](../extension/CSXS/manifest.xml) includes `--disable-gpu` and `--disable-gpu-compositing` specifically for Intel UHD integrated graphics.
- Run `.\scripts\recover-cep-production.ps1` if files in `%APPDATA%` became partial/corrupted, or inspect Chrome DevTools at `http://localhost:18742` (PPRO) / `http://localhost:18743` (AEFT).

## 3. "Apply Animation" Fails or Claims No Selection
- Open `⚙` Settings -> **Status & Mode** -> click **Run Diagnostics** and **Inspect Clip**.
- Ensure a **video / graphic / text clip** (not Audio-only) is selected in Premiere Pro, or an active Layer is selected in After Effects.
- For custom ExtendScript errors (`PROPERTY_VALUE_INVALID`, `EFFECT_UNAVAILABLE`), click **Export Report** inside `⚙` to inspect all 9 pipeline stages (`selection` -> `capability` -> `plan` -> `hostExecute` -> `readback`).

## 4. "Position is not a 2D coordinate vector" or Effect Not Inserted at 23.976 fps
- Upgraded in `v1.0.0-rc.1`: `TM.coerceVec2` + automatic `Vector Motion -> Motion` fallback handles non-array Vector Motion positions, and `findQEClip` uses a `0.09s` tolerance (> 1 frame at `23.976` fps) with start-time matching when QE item names differ. Re-deploy with `install-cep.ps1` if using older installed files.

## 5. Character / Word Mode Animates Entire Clip in Premiere Pro
- Native Premiere Essential Graphics do not expose per-character animators in `ComponentParam`. Click **More Tuning, Engine & Scope** below the sliders and switch **PPRO Route** to `AE MOGRT Template` (for After Effects-authored `.mogrt` templates) or `Editable Multi-Clip Split`.

## 6. Third-Party Plugin Unavailable
- Disk presence does not guarantee Adobe runtime availability. Open `⚙` -> **Status & Mode** -> click **Refresh Plugins** with a composition/sequence active, or test an installed effect safely on a disposable clip via **Test Effect**. Keep `Fallback` enabled to use native Adobe fallbacks automatically.
