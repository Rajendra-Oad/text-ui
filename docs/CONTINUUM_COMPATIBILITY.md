# Boris FX Continuum Compatibility (`v16.5.3` / Continuum 2023.5)

- **Installed Suite Verified on Disk**: `Boris FX Continuum 2023.5 Plug-ins for Adobe and Compatible Products` (`DisplayVersion: 16.5.3`, InstallLocation: `D:\ContinuumAE\`, `455` `.aex` files in MediaCore).
- **Adobe 2023 Compatibility Policy**: Integrates only with Continuum 2023.5 (`16.5.3`) APIs; does **not** assume or require Continuum 2027 BCC Text.
- **Anti-Spoof Matching**: Runtime matching verifies `BCC` / `Boris FX` / `Continuum` identifiers so Adobe native `Glow`, `Blur`, `Radial Blur`, and `Directional Blur` never falsely trigger Continuum status.

| Candidate | Binary on Disk | Live Host Status | Proprietary UI / Notes | Mapped Channels | Cost |
|---|---|---|---|---|---|
| `BCC Video Glitch` | `BCCVideoGlitch.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Automatable via ExtendScript params (verify live) | `glitchIntensity`, `rgbSeparation`, `distortionAmount`, `seed` | Heavy |
| `BCC Glow` | `BCCGlow2.aex` / `BCCFilmGlow.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Automatable scalar/color params | `glowIntensity`, `glowRadius`, `glowColor` | Moderate |
| `BCC Gaussian Blur` | `BCCGaussianBlur.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Equivalent to native Gaussian Blur | `blurAmount` | Moderate |
| `BCC Directional Blur` | `BCCDirectionalBlur.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Equivalent to native Directional Blur | `blurAmount`, `blurDirection` | Moderate |
| `BCC Radial Blur` | `BCCRadialBlur.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Zoom/radial blur for Zoom Burst | `blurAmount` | Heavy |
| `BCC Motion Blur` | `BCCMotionBlur.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Heavy CPU cost | Adapter cataloged | Heavy |
| `BCC Lens Blur` | `BCCLensBlur.aex` / `BCCFastLensBlur.aex` | Implemented — Host Testing Required | Very Heavy CPU warning triggered | `blurAmount` | Very Heavy |
| `BCC Light Sweep` | `BCCLightSweep.aex` (`Detected on Disk`) | Implemented — Host Testing Required | 2D Center vector `[x,y]` normalized in PPRO, pixel in AE | `lightSweepPosition`, `highlightIntensity`, `glowColor` | Moderate |
| `BCC Light Rays` (`BCCRays`) | `BCCRays.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Volumetric glow rays | `glowIntensity`, `glowRadius` | Heavy |
| `BCC Turbulence` | `BCCTurbulence.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Noise displacement | `distortionAmount` | Heavy |
| `BCC RGB Pixel Noise` | `BCCRGBPixelNoise.aex` (`Detected on Disk`) | Implemented — Host Testing Required | Digital RGB grain | Adapter cataloged | Moderate |
| `BCC Type On Text` | `BCCTypeOnText.aex` (`Detected on Disk`) | **Partially Supported** | Internal typography controls require live host parameter inspection; native AE Text Animator remains primary | Proprietary/Inspect | Moderate |
| `BCC Title Studio` | `BCCTitleStudio.aex` (`Detected on Disk`) | **Partially Supported** (Blocked for auto-scripting) | Uses custom 3D scene UI; internal text/keyframes are NOT writable reliably via standard ExtendScript arrays | Custom UI | Very Heavy |
