# Native foundation architecture

## Plug-in ABI

`TextMotionNative.aex` is an AEEffect-style native plug-in built from the
After Effects 2023 SDK headers. This is the ABI validated by the existing
Skeleton sample in Premiere Pro 2023. The original Skeleton source and build
files are not modified.

Registration values:

| Field | Value |
|---|---|
| Display name | `Text Motion Native` |
| Effect | `Fade Up` (first implementation) |
| Match name | `TextMotionNative.FadeUp` |
| Category | `TextMotion Native` |
| Entry point | `EffectMain` |
| Binary | `dist/native/TextMotionNative.aex` |

## Render path

Premiere supplies the effect with a raster `PF_LayerDef`. The render path:

1. Converts `current_time / time_step` to a deterministic frame number.
2. Clamps invalid parameter values at the math boundary.
3. Applies delay, duration, progress, easing, direction, and distance.
4. Clears every output row, respecting `rowbytes`.
5. Samples the input at the translated source row.
6. Scales premultiplied RGBA channels together to preserve valid alpha.

8-bit and 16-bit deep-color pixel paths are implemented. The effect does not
create allocations, threads, GPU dependencies, or intermediate video files
during rendering.

## Effect Controls

The plug-in exposes Animation Progress, Vertical Distance, Opacity, Duration,
Start Delay, Easing, and Direction. Duration and delay are frame-based and use
the host's `current_time` and `time_step`, so the same frame produces the same
result regardless of preview or render invocation order.

## Text access investigation

The Premiere SDK tree inspected for this phase provides video/sequence/PPix and
roll-crawl suites, but no Premiere equivalent of After Effects' editable
`TextDocument`/text-layer property surface for a raster video effect. The
After Effects SDK text/AEGP interfaces cannot be assumed to work in Premiere.

Therefore this phase intentionally does not implement letter, word, or line
splitting. Future options are a plugin-owned text renderer or a MOGRT/graphics
architecture, both requiring separate feasibility work.

