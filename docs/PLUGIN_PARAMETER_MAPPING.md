# Plugin Parameter Mapping & Type Safety (`TM.pluginAdapters`)

## 1. Dynamic Index-Free Resolution
No third-party plugin adapter writes to hardcoded numerical property indices (`properties[i]`). Both JS planning (`pluginAdapters.resolveParameters`) and ExtendScript execution (`TM.resolveDynamicParam` in PPRO / `TMAE.resolveDynamicParam` in AE) resolve properties by:
1. Exact or normalized `matchName` match (`matchNamePatterns`), independent of plugin sub-version parameter ordering.
2. Case-insensitive / punctuation-normalized `displayName` alias lookup (`aliases`).
3. Rejecting the operation (`PLUGIN_PARAM_MISSING`) when required channels fail to match dynamically.

## 2. Property Value Type Validation
| Host Type | AE `PropertyValueType` / PPRO Check | Enforced Rules |
|---|---|---|
| `scalar` / `angle` | `OneD` / numeric scalar | Must be finite scalar (`!Array.isArray`), clamped to discovered `[min, max]` |
| `bool` | `boolean` / checkbox | Converted strictly to `1` / `0`; rejects vectors |
| `enum` | Dropdown index | Maps valid option string or integer index; rejects unknown options |
| `color` | `COLOR` (`[r,g,b,1]`) / PPRO `setColorValue` | Hex `#RRGGBB` converted to normalized `[0..1]` in AE and `[255,r,g,b]` in PPRO |
| `point2d` / `point3d` | `TwoD` / `ThreeD` (`[x,y]` / `[x,y,z]`) | Dimension verified before write; writing scalar into vector throws `TYPE_MISMATCH` |
| `custom` / `no_value` | `CUSTOM_VALUE` / `NO_VALUE` | Explicitly rejected (`PLUGIN_PARAM_UNSUPPORTED`) — never written blindly |

## 3. Abstract Channel Table
| Abstract Channel | Sapphire Target | Continuum Target | Generic Target | Scale / Conversion |
|---|---|---|---|---|
| `shakeIntensity` | `S_Shake` (`Amplitude`) | — | — | `val * 0.04` (0..100 -> 0..4.0) |
| `shakeFrequency` | `S_Shake` (`Frequency`) | — | — | `1:1` Hz |
| `glowIntensity` | `S_Glow` (`Brightness`), `S_Rays` (`Rays Bright`) | `BCC Glow` (`Intensity`) | `Deep Glow 2` (`Exposure`) | Sapphire `*0.035`, Deep Glow `*0.025`, BCC `1:1` |
| `glowRadius` | `S_Glow` (`Glow Width`), `S_Rays` (`Rays Length`) | `BCC Glow` (`Glow Radius`) | `Deep Glow 2` (`Radius`) | Sapphire `*0.004` normalized |
| `glowColor` | `S_Glow` (`Color`) | `BCC Glow` / `BCC Light Sweep` (`Glow Color`) | `Deep Glow 2` (`Tint`) | Normalized RGBA / Premiere RGBA |
| `blurAmount` | `S_Blur` (`Blur Width`), `S_BlurDirectional` (`Blur Length`) | `BCC Gaussian Blur` / `Directional Blur` / `Radial Blur` / `Lens Blur` | — | Sapphire `*0.0025`, BCC `1:1` (Lens `*0.6`) |
| `blurDirection` | `S_BlurDirectional` (`Angle`) | `BCC Directional Blur` (`Angle`) | — | Degrees `-360..360` |
| `glitchIntensity` | — | `BCC Video Glitch` (`Glitch Amount`) | `Glitchify` (`Glitch`) | `1:1` |
| `rgbSeparation` | — | `BCC Video Glitch` (`Color Split`) | — | `1:1` |
| `distortionAmount` | `S_Distort` (`Amount`) | `BCC Video Glitch` (`Horizontal Offset`), `BCC Turbulence` | `Displacer Pro` (`Translate X`) | `1:1` (`S_Distort *0.005`) |
| `lightSweepPosition` | — | `BCC Light Sweep` (`Center` `point2d`) | — | Normalized `[0..1, 0.5]` (PPRO) / `[W*p, H*0.5]` (AE) |
