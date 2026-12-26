# Plugin Discovery Architecture (`TM.pluginDiscovery`)

## 1. Strict Disk vs. Runtime Separation
- **Disk Discovery (`Detected on Disk`)**: Performed offline by `scripts/scan-inventory.js` reading Adobe Registry keys (`HKLM\SOFTWARE\Adobe\...`, `Uninstall\*`) and known Adobe folders (`MediaCore`, `Plug-ins`, `CEP\extensions`, `Presets`, `Essential Graphics`) — NEVER recursively scanning the entire disk. Writes `extension/js/inventory-data.js`.
- **Runtime Discovery (`Runtime Detected`)**: Requires active Adobe IPC via `tmDiscoverPlugins` (Premiere QE `qe.project.getVideoEffectList()` + `getVideoEffectByName()`) or `ae_discoverPlugins` (After Effects `app.effects` + optional `canAddProperty()`). A binary found on disk that is missing from runtime discovery is downgraded to `Not Installed` once runtime probing completes.
- **Verified Plugin (`Verified Plugin`)**: Assigned **only** after live host effect insertion, parameter readback verification, and rollback/cleanup succeed (`recordRuntimeVerification`).

## 2. Seven-Category Plugin Taxonomy (Section 4.6)
| Kind | Examples Discovered Locally | ExtendScript Effect Automation |
|---|---|---|
| `native` | `AEFilterGaussianBlur`, `AE.ADBE Motion Blur`, `ADBE Glo2` | Supported via `effect-registry.js` |
| `third_party` | `S_Shake.aex`, `BCCVideoGlitch.aex`, `DeepGlow2.aex` | Supported if runtime-verified & parameters inspectable |
| `cep_extension` | 50 installed CEP bundles (`com.*`) | **Unsupported** (Window > Extensions only; never callable as FX) |
| `scriptui` | AE `.jsx`/`.jsxbin` panels | **Unsupported** as clip FX |
| `preset_ffx_prfpset` | `615` AE `.ffx` + `22` PPRO `.prfpset` | Preset library entries only |
| `mogrt` | `268` Common `.mogrt` templates | Premiere MOGRT import workflow |
| `standalone` | `MochaPro`, `FXConsole`, `Red Giant Universe 5.1` DLL | **Unsupported** / Manual Application Required |

## 3. Caching & Refresh Policy
- Discovery results cache per host (`PPRO` / `AEFT`) in `TM.pluginDiscovery` (`lastDiskScanAt`, `lastRuntimeDiscoveryAt`).
- No background filesystem polling or Adobe process spawning runs automatically.
- Users trigger updates explicitly via **Refresh Plugins** in Settings > Plugins or the Plugins tab.
