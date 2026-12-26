# Official PProPanel foundation findings

References inspected without modifying the Adobe SDK:

- `D:\AdobeSDK\CEP-Samples\PProPanel\CSXS\manifest.xml`
- `D:\AdobeSDK\CEP-Samples\PProPanel\index.html`
- `D:\AdobeSDK\CEP-Samples\PProPanel\ext.js`
- `D:\AdobeSDK\CEP-Samples\PProPanel\PProPanel.jsx`
- `D:\AdobeSDK\CEP-Samples\PProPanel\jsx\PPRO\Premiere.jsx`
- `D:\AdobeSDK\CEP-Samples\PProPanel\lib\CSInterface.js`
- `D:\AdobeSDK\CEP-Resources\CEP_11.x\CSInterface.js`
- `D:\AdobeSDK\CEP-Resources\CEP_11.x\Documentation\CEP 11.1 HTML Extension Cookbook.md`

## Verified patterns

PProPanel loads `CSInterface.js` in the HTML page and calls `new CSInterface().evalScript(...)`. Its manifest uses a static `MainPath`, a separate `ScriptPath`, and a separate `.debug` file for the host-specific remote-debug port. The production panel now follows the same bridge pattern while retaining its staged, bounded host bootstrap.

The production copy of `lib/CSInterface.js` is the CEP 11 resource file. Its SHA-256 matches the source resource:

`33FCF18BD9906F3D51ECF40AF6F05E769C776D8904F29EFE96C72F5E0B92F0D9`

## Keyframe limitation in the sample

`onPlayWithKeyframes()` in `jsx/PPRO/Premiere.jsx` is a component/effect demonstration. It assumes `videoTracks[0].clips[0]`, assumes component index 2 is the intended blur effect, enumerates its properties, enables time variation, and changes interpolation of existing keys to mode 4 (hold). The sample's `addKey()` and `setValueAtKey()` calls are commented out.

Therefore it is useful evidence for the API call shape, but it is not evidence that arbitrary text properties or character ranges are exposed. Text Motion Native must continue to enumerate and capability-check the selected graphic instead of hardcoding component indices.

## Compatibility notes

The checked-in PProPanel sample is an older Adobe sample manifest (`ExtensionManifest 5.0`, `CSXS 6.0`, host version `9.0`). It is installed separately by `scripts/install-ppropanel.ps1` for runtime comparison; its files are not copied wholesale into production. Text Motion Native retains its Premiere 23.x and CEP 11 manifest targeting.

Live Premiere loading and keyframe readback remain manual verification steps. Static parsing and hash checks do not establish runtime success.
