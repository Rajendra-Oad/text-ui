# Guide-aligned implementation

Text Motion Native uses the guide's lightweight architecture with the corrections
required by the verified Premiere 23.6 runtime.

## Runtime boundary

- The production extension remains `com.textmotionnative.panel`.
- The panel uses CEP 11 and the official local `lib/CSInterface.js`.
- `jsx/bootstrap.jsx` loads `jsx/host.jsx` through
  `CSInterface.getSystemPath(SystemPath.EXTENSION)` and `File.exists`.
- Host functions remain in the persistent `$._TMN_` namespace. This is required
  because bare ExtendScript globals did not survive separate CEP `evalScript`
  calls in the verified runtime.
- The current host writer is still the only native animation engine. It performs
  capability checks, writes Position/Opacity keys, reads them back, and rolls
  back unsafe partial writes.

## Modular panel pieces

- `extension/js/presets.js` contains built-in preset data.
- `extension/js/presets.user.js` is a user-editable extension point and is
  preserved by development installs, recovery installs, and the Inno package.
- `extension/js/preview.js` owns preview visibility/pause lifecycle without a
  polling loop or background renderer.
- `extension/js/panel.js` retains host communication, selection state, and the
  existing Fade Up application flow.

Only Fade Up is enabled. Letter, word, line, blur, spring, reveal, and other
features remain visibly gated until a supported native implementation is
verified.

## Packaging

`installer/TextMotionNative.iss` creates the per-user
`TextMotionNative-Setup.exe`. The release package does not set PlayerDebugMode,
does not install `.debug`, and does not install an AEX/PRM effect. The optional
development task is explicit and only adds CEP 11 debugging support on port
18742.

Build with:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-installer.ps1 -Compile
```

Runtime verification inside Premiere is separate from static build checks. The
native Premiere panel surface has previously shown a black-window issue even
when the same installed HTML rendered through CEP DevTools; packaging this
architecture does not claim that host-surface issue is resolved.
