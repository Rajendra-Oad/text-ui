# Boris FX Sapphire Compatibility (`v16.502` / Sapphire 2023.52)

- **Installed Suite Verified on Disk**: `Boris FX Sapphire Plug-ins 2023.52 for After Effects and Compatible Products` (`DisplayVersion: 16.502`, InstallLocation: `D:\Sapphire 2023.5 Adobe\`, `282` `.aex` files in MediaCore).
- **Important Note**: Disk inspection revealed `S_BlurRadial.aex` is **not present** in Sapphire 2023.52 on this workstation. `S_BlurRadial` is classified **`Not Installed`** on disk (`Zoom Burst` maps to `BCC Radial Blur` -> Sapphire `S_BlurMotion` -> Native `Radial Blur`).

| Candidate | Disk Status | Live Host Status | Mapped Abstract Channels | Performance Cost | Integrated Presets |
|---|---|---|---|---|---|
| `S_Shake` | Detected on Disk | Implemented — Host Testing Required | `shakeIntensity`, `shakeFrequency`, `seed`, `ampX`, `ampY`, `tilt` | Moderate | Slam & Shake |
| `S_Glow` | Detected on Disk | Implemented — Host Testing Required | `glowIntensity`, `glowRadius`, `glowColor`, `glowThreshold` | Moderate | Neon Flicker, Neon Pulse, Power Up, Blue-to-White |
| `S_Blur` | Detected on Disk | Implemented — Host Testing Required | `blurAmount` | Moderate | Blur Reveal, Fade Through Blur, Depth Push, Blue-to-White |
| `S_BlurDirectional` | Detected on Disk | Implemented — Host Testing Required | `blurAmount`, `blurDirection` | Moderate | Whip Swipe |
| `S_BlurMotion` | Detected on Disk | Implemented — Host Testing Required | `blurAmount` | Heavy | Zoom Burst, Whip Swipe (alt) |
| `S_BlurRadial` | **Not Installed** | Not Installed | `blurAmount` | Heavy | Excluded unless runtime reports |
| `S_Distort` | Detected on Disk | Implemented — Host Testing Required | `distortionAmount` | Heavy | Glitch Hit (optional) |
| `S_WarpTransform` | Detected on Disk | Implemented — Host Testing Required | `transform` | Moderate | Adapter cataloged |
| `S_Flicker` | Detected on Disk | Implemented — Host Testing Required | `flickerIntensity`, `seed` | Lightweight | Flicker FX |
| `S_Glint` | Detected on Disk | Implemented — Host Testing Required | `glowIntensity`, `glowRadius` | Heavy | Light Sweep (alt) |
| `S_Rays` | Detected on Disk | Implemented — Host Testing Required | `glowIntensity`, `glowRadius` | Heavy | Power Up |
| `S_EdgeRays` | Detected on Disk | Implemented — Host Testing Required | `glowIntensity`, `glowRadius` | Heavy | Adapter cataloged |
| `S_Gradient` | Detected on Disk | Implemented — Host Testing Required | Color gradient | Lightweight | Adapter cataloged |
| `S_DissolveGlow` | Detected on Disk | Implemented — Host Testing Required | Glow dissolve | Heavy | Adapter cataloged |
| `S_DissolveShake` | Detected on Disk | Implemented — Host Testing Required | Shake dissolve | Moderate | Adapter cataloged |
| `S_DissolveBlur` | Detected on Disk | Implemented — Host Testing Required | Blur dissolve | Moderate | Adapter cataloged |

Live Adobe Premiere Pro 23.6.0 & After Effects 23.x verification is pending; VM mock verification succeeded in `tests/phase4-plugin-integration.test.js`.
