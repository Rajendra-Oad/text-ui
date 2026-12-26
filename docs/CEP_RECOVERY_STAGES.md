# CEP startup recovery stages

The recovery keeps the production ID `com.textmotionnative.panel` and uses the
working diagnostic extension as the compatibility baseline.

- Stage A: the existing production HTML remains self-rendering through inline
  critical markup and CSS.
- Stage B: the production stylesheet is loaded after the static shell exists;
  it cannot hide the shell if it fails.
- Stage C: the existing production gallery/customization interface remains in
  `index.html`.
- Stage D: `panel.js` initializes after the document exists and catches startup
  errors visibly.
- Stage E: `bootstrap.jsx` is the only manifest ScriptPath. It does no Premiere
  work; `host.jsx` loads only after the panel calls the bridge.
- Stage F: Fade Up remains in the existing host engine and is reached only after
  runtime/selection capability checks. No new animation was added.

Run `scripts/recover-cep-production.ps1` with Premiere closed. It copies the
currently installed production folder to `%LOCALAPPDATA%\TextMotionNative\cep-backups`
before replacing it, preserving the production extension ID.

