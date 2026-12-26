# CEP startup diagnostics

The installed blank-panel report was reproduced at the file/layout level:

- Only one `com.textmotionnative.panel` manifest was found.
- `MainPath` resolves to the installed `index.html`.
- `ScriptPath` resolves to the installed `jsx/host.jsx`.
- CSS and JavaScript files referenced by the HTML exist.
- Installed byte lengths matched the workspace copy.
- Premiere 23.6 CEP engine logs were present but empty; no console exception
  was captured from the existing build.

The decisive compatibility difference is startup `ScriptPath`: the working
diagnostic has no `ScriptPath`, while production previously loaded the full
host bridge before the document rendered. Production now points only to a tiny
`jsx/bootstrap.jsx` loader that performs no host work at startup. The existing
`host.jsx` is loaded lazily after HTML/CSS/JavaScript are visible.

The startup path now has a self-contained inline diagnostic shell. It renders
before external CSS or JavaScript and reports HTML, JavaScript, CEP bridge,
Premiere version, and selection state. `window.onerror` and
`window.onunhandledrejection` write visible errors into that shell. The
production panel remains below it and is independent of host availability.

The installer now moves an existing extension outside the CEP extensions
directory to `%LOCALAPPDATA%\TextMotionNative\cep-backups`, preventing backup
directories from becoming competing CEP extension candidates.

Use `scripts/recover-cep-production.ps1`, restart Premiere, and click `Test Host
Connection`. If the panel still does not render, the static inline diagnostic
itself distinguishes an HTML/CEP loading failure from a JavaScript or bridge
failure. The existing C++ AEX and host keyframe engine were not changed.

After installation, run `scripts/verify-cep-install.ps1` to compare the five
runtime files and validate the manifest-resolved MainPath and ScriptPath.

