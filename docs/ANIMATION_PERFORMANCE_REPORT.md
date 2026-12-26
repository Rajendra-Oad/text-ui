# Animation Performance Report (`v0.8.0-p5`)

## Target Hardware Baseline
- **CPU**: Intel Core i3-1115G4 (2 cores / 4 threads)
- **RAM**: 8 GB
- **GPU**: Integrated Intel UHD/Iris Graphics (CPU-first CEP / ExtendScript design)
- **Host Versions**: Adobe Premiere Pro 23.6.0 & Adobe After Effects 23.x on Windows 11 x64

## Measured Node Engine Benchmarks (`tests/phase5-animation-library.test.js`)

> [!IMPORTANT]
> The timings below were measured on `Node.js v26.13.0` (`perf_hooks.performance.now()`) during real test execution and reflect **JavaScript catalog initialization, plan construction, and keyframe generation time**—NOT live rendered UI or Premiere/AE timeline FPS. Live Adobe timeline playback FPS has not yet been measured.

| Benchmark Operation | Measured Time | Notes |
|---|---:|---|
| Core module boot & `92`-preset registration (`tInitMs`) | **37.36 ms** | One-time panel startup initialization |
| Evaluate all `92` presets switch sweep | **4.37 ms** total (**0.047 ms/preset**) | Instant contextual preset switching |
| `ChatGPT Color Flow` AE char plan — `10` chars (`9` units) | **1.42 ms** | Includes segmentation + color/animator plan |
| `ChatGPT Color Flow` AE char plan — `50` chars (`42` units) | **0.91 ms** | Warm JIT + cached segmentation |
| `ChatGPT Color Flow` AE char plan — `100` chars (`84` units) | **0.42 ms** | Linear scaling under adaptive sampling |
| `ChatGPT Color Flow` AE char plan — `250` chars (`209` units) | **1.87 ms** | Selector-based AE output (avoids 209x keyframe bloat) |
| `ChatGPT Color Flow` AE char plan — `500` chars (`417` units) | **1.69 ms** | Well below panel frame budget |

### Phase 3 Evaluator + 30-Frame Sampling Benchmarks (`tests/phase3-text-animation.test.js`)
| Text Length | Measured Time |
|---|---:|
| 10 chars (`10` units, 30 frames + plan) | **5.52 ms** |
| 50 chars (`46` units, 30 frames + plan) | **13.90 ms** |
| 100 chars (`91` units, 30 frames + plan) | **9.79 ms** |
| 250 chars (`228` units, 30 frames + plan) | **25.84 ms** |
| 500 chars (`455` units, 30 frames + plan) | **29.39 ms** |

## Optimization Measures Preserved in `v0.8.0-p5`
- Cached `TM.segmentation` unit lookups across repeated preview ticks (`zero` per-frame DOM node creation).
- Preview renderer (`TM.preview`) throttles to `30 FPS` (`~20 FPS` when `>200` segmented units), suspends automatically on `document.hidden`, and animates only the active main preview plus the single hovered card glyph.
- Effect cost classifications (`lightweight`, `moderate`, `heavy`, `very-heavy`) audited across all 92 presets in `animation-catalog.json`.
- Native ExtendScript keyframe writes batch via single `csInterface.evalScript()` JSON payloads with error-bounded curve sampling + frame deduplication.
