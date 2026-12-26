# CEP runtime and responsive repair

## Host diagnostics

The panel now reports four separate layers:

1. `window.__adobe_cep__` and `CSInterface` detection.
2. The raw response from `tmLoadTextMotionHost()`.
3. The raw `evalScript` error for runtime and selection calls.
4. Premiere version and active sequence returned by `tmGetRuntimeInfo()`.

The panel does not convert an `EvalScript error.` response into a successful bridge state. The troubleshooting section opens automatically for JavaScript exceptions and displays the exact failing script response. Calls remain bounded and the production UI renders before the first host call.

## Layout changes

- The fixed footer is now a flex child, so it remains inside the panel bounds.
- The main content owns vertical scrolling.
- The gallery owns its own scroll area and uses two, three, or four columns at 280px, 420px, and 700px minimum widths.
- Controls use `min-width: 0`, compact heights, and flexible grid tracks.
- Diagnostics are collapsed by default.
- The debug port remains `18742` in `extension/.debug`.

## Verification matrix

The following sizes are the manual acceptance matrix:

`280x400`, `320x480`, `380x560`, `480x760`, `600x800`, `900x900`.

Static checks verify source references, JavaScript/ExtendScript parsing, XML validity, and installed-file hashes. They do not establish live Premiere bridge or keyframe behavior. After reinstalling, run `scripts/verify-cep-install.ps1`, then test each size in Premiere with DevTools at `http://localhost:18742/`.
