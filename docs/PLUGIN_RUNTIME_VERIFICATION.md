# Third-Party Plugin Runtime Verification Report (`v1.0.0-rc.1`)

## Honest Discovery Classification Rule
File presence on disk (`extension/js/inventory-data.js`) establishes **Disk Detected** (`DETECTED_ON_DISK`) only. Effects are promoted to **Runtime Detected** or **Verified Plugin** strictly after live host discovery (`tmDiscoverPlugins` / `ae_discoverPlugins`) or disposable-clip effect insertion (`tmTestPluginEffect` / `ae_testPluginEffect`).

## Local Workstation Disk Inventory vs Runtime Status
| Suite / Product | Version on Disk | Runtime Status | Adobe 2023 Text Role & Notes |
|---|---|---|---|
| **Boris FX Sapphire 2023.52** | `16.502` (`D:/Sapphire 2023.5 Adobe/`) | **Pending Runtime Host Probe** | Candidates: `S_Shake`, `S_Glow`, `S_Blur`, `S_BlurDirectional`, `S_BlurMotion`, `S_Distort`, `S_Flicker`, `S_Glint`, `S_Rays`, `S_WarpTransform`. Note: `S_BlurRadial` is absent on disk (`NOT_INSTALLED`). |
| **Boris FX Continuum 2023.5** | `16.5.3` (`D:/ContinuumAE/`) | **Pending Runtime Host Probe** | Candidates: `BCC Video Glitch`, `BCC Glow`, `BCC Gaussian Blur`, `BCC Directional Blur`, `BCC Radial Blur`, `BCC Motion Blur`, `BCC Lens Blur`, `BCC Light Sweep`, `BCC Turbulence`. `BCC Title Studio` flagged `proprietaryUI` (non-scriptable internal text). |
| **RE:VisionFX Effections Plus** | `25.08` (`MediaCore`) | Disk detected (optional) | Discovered safely without assuming parameter stability |
| **Red Giant Universe / Magic Bullet / Trapcode** | Runtime-only or separate CEP/AE panels | `Unsupported` / Not Automatable via Text Motion | Never misclassified as direct effect automation |
| **Unrelated CEP Extensions** (e.g., `com.hi.textmotion`) | External | Strictly Untouched | Separated in plugin taxonomy; never executed or deleted |

## Fixes Applied in Phase 7
- Fixed `tmTestPluginEffect` selection crash (`s.clips[0]` -> `s.sel[i]` filtering out Audio items) so clicking **Test Effect** in Settings -> Plugins safely inserts `S_Shake`, reads back dynamic parameters, and removes/zeros cleanly in both Premiere Pro and After Effects VMs.
- All plugin-enhanced animations declare explicit Native Adobe fallbacks and disable cleanly (`PLUGIN_UNAVAILABLE_NO_FALLBACK`) if the user unchecks `Fallback`.
