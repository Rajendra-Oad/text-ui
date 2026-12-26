# Performance & Stability Benchmarks (`v1.0.0-rc.1`)

## Target Hardware Baseline
- **CPU**: Intel Core i3-1115G4 (2 cores / 4 threads)
- **RAM**: 8 GB
- **GPU**: Integrated Intel UHD Graphics (Driver `32.0.101.7092`)
- **Storage / OS**: SSD / Windows 11 64-bit

## Measured Automated Node Benchmarks (Observed in This Session)

> [!IMPORTANT]
> The timings below were measured in Node.js (`perf_hooks`) on JS core evaluation/generation modules and synthetic DOM stress harnesses. **Live CEP process RAM, idle CPU %, and Adobe timeline playback FPS have NOT been measured yet** (pending Section 7.20 host run).

| Operation | Source Suite | Measured Time / Metric |
|---|---|---|
| Core Catalog Boot + 92-Preset Registration | `phase5-animation-library.test.js` | **33.15 ms** |
| Switch Across All 92 Presets | `phase5-animation-library.test.js` | **2.86 ms** total (`0.031 ms/preset`) |
| `ChatGPT Color Flow` AE Character Plan (10 chars / 9 units) | `phase5-animation-library.test.js` | **0.59 ms** |
| `ChatGPT Color Flow` AE Character Plan (50 chars / 42 units) | `phase5-animation-library.test.js` | **0.48 ms** |
| `ChatGPT Color Flow` AE Character Plan (100 chars / 84 units) | `phase5-animation-library.test.js` | **0.90 ms** |
| `ChatGPT Color Flow` AE Character Plan (250 chars / 209 units) | `phase5-animation-library.test.js` | **0.81 ms** |
| `ChatGPT Color Flow` AE Character Plan (500 chars / 417 units) | `phase5-animation-library.test.js` | **1.46 ms** |
| Full Evaluator + 30-Frame Sampling (10..500 chars) | `phase3-text-animation.test.js` | **3.92 ms** (10c) to **29.19 ms** (500c) |

## Stability & Memory Leak Verification (`tests/phase7-production-stability.test.js`)
- `10` consecutive full `TM.ui.animations.mount()` re-mounts: **1** registered `TM.selection` listener (deduplicated; `0` listener leaks).
- `100` preset switches + `100` hover `playCardGlyph`/`stopCardGlyph` cycles + `100` parameter changes: **1** active card glyph loop (`activeCardLoops === 1`); `TM.preview.destroy()` cancels **100%** of active `requestAnimationFrame` handles (**0** leaked RAFs).
- `document.hidden` pause & `30 FPS` / `20 FPS (>200 units)` preview throttling preserved to minimize CPU usage on Intel i3-1115G4.
