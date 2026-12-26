# CEP skeleton for Premiere Pro 2023

## Folder layout
```
com.hi.textmotion/
  CSXS/manifest.xml
  .debug
  index.html
  css/style.css
  js/CSInterface.js   (Adobe CSInterface v11)
  js/main.js
  host/index.jsx      (loads the other .jsx files via $.evalFile)
  host/utils.jsx  align.jsx  keyframes.jsx  presets.jsx  mogrt.jsx
  presets/*.json
```

## manifest.xml essentials
- `ExtensionManifest Version="7.0"`, `RequiredRuntime Name="CSXS" Version="11.0"`
- Host: `<Host Name="PPRO" Version="[23.0,99.9]" />`
- `<ScriptPath>./host/index.jsx</ScriptPath>`
- `<CEFCommandLine>` with `--enable-nodejs` and `--mixed-context` only if Node is really needed
- Panel type `Panel`, a fixed `Menu` name, and `Geometry` sizes (min size matters on small screens)

## .debug file
XML listing the extension id and a `Port` for Chrome DevTools (for example 8088) per host.
Use it only during development, and do not ship it.

## Dev install
Windows: set `HKEY_CURRENT_USER\Software\Adobe\CSXS.11`, string `PlayerDebugMode` = `1`,
then copy or symlink the folder to `%APPDATA%\Adobe\CEP\extensions\`. Restart Premiere.
Open from Window > Extensions.

## Round trip
```js
var cs = new CSInterface();
cs.evalScript('ping()', function (res) { console.log(JSON.parse(res)); });
```
```js
// host/index.jsx
function ping() { return JSON.stringify({ok:true, app: app.version}); }
```
