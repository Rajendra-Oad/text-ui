# Phase 1 — Environment and native feasibility audit

Date: 2026-12-14  
Workspace: `D:\coding\TextMotionNative`

## Result

The original Phase 1 environment blocker is resolved. The verified toolchain
and SDK are now available, and the independent native effect has compiled as a
64-bit `.aex`. Premiere loading of the separate Skeleton sample is verified by
the user; Text Motion Native runtime loading still requires the manual test in
[`PREMIERE_MANUAL_TEST.md`](PREMIERE_MANUAL_TEST.md).

## Observed environment

| Check | Result |
|---|---|
| Premiere Pro 2023 | Installed and Skeleton loading was verified by the user |
| MSVC | 19.44.35230, Visual Studio Build Tools 2022 |
| CMake / Ninja | CMake 4.4.4 / Ninja 1.13.2 reported by the user; build used the installed VS Ninja 1.12.1 executable |
| Inno Setup | 6.7.3 reported by the user; not used in this phase |
| After Effects SDK | `D:\AdobeSDK\AfterEffects-2023\AfterEffectsSDK` |
| Premiere SDK | `D:\AdobeSDK\PremierePro-2022\Premiere Pro 22.0 C++ SDK` |

## Adobe SDK and text feasibility

Adobe documents the Premiere C++ SDK as a download from the Adobe Developer
Console. It was not present locally, so the project does not invent `PrSDK` or
effect ABI declarations. A raster video effect is therefore not assumed to be
able to enumerate characters, words, lines, or editable text properties.

The next feasibility gate requires:

1. A compatible Premiere Pro 23.x installation.
2. The matching licensed Premiere C++ SDK and its sample effect.
3. MSVC C++17, CMake, and a Windows x64 build environment.
4. A minimal SDK sample compiled and loaded in Premiere before any text
   animation implementation.
5. Evidence from the SDK/API and a live Premiere test showing whether editable
   text is exposed to the selected plugin architecture.

## Added artifact

`dist/native/TextMotionNative.aex` is a genuine x64 Adobe effect binary built
from the verified After Effects 2023 SDK effect ABI. It is independent of the
Skeleton project and is not installed by the build itself.

## Verification performed

- Environment and SDK audit: passed using the verified local locations above.
- Native compilation: passed; x64 Release-style Ninja build completed with two
  parallel jobs.
- Deterministic math tests: passed, 1/1.
- Binary verification: passed; DLL headers report x64 and exports include
  `EffectMain` and `PluginDataEntryFunction2`.
- Installation scripts: PowerShell parse validation passed; not executed in
  this session.
- Text Motion Native Premiere runtime loading: pending manual test.
- Skeleton preservation: the original SDK sample tree and installed path were
  not modified.

## Official dependency route

Obtain the Premiere Pro C++ SDK from Adobe's Developer Console, then install
Visual Studio C++ build tools, CMake, and Inno Setup from their official
distributions. After that, rerun the audit and compile the SDK's minimal sample
before enabling a TextMotionNative effect target.

