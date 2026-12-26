# CEP production architecture

The production path is the standalone CEP panel in `extension/`. The compiled
`dist/native/TextMotionNative.aex` remains experimental and is not referenced
by the panel, installer, or Apply workflow.

## Host boundary

`extension/js/panel.js` calls the Premiere-only `extension/jsx/host.jsx`
bridge through guarded CEP `evalScript`. Host replies are JSON objects with
`ok`, `message`, and operation-specific data. The ExtendScript is ES3-style and
does not use the native raster plug-in.

## Selection and capability gate

The host reads `activeSequence.getSelection()`, filters video TrackItems, and
requires a graphic/MOGRT/text-like component signal. It enumerates every
component and property and resolves Position and Opacity by match name or
localized display label, never by component/property index.

Before a write, both parameters must report `areKeyframesSupported()` and
expose `setTimeVarying`, `addKey`, and `setValueAtKey`. Existing time-varying or
existing-key streams are rejected to avoid overwriting unrelated animation.

## Fade Up write model

The first keyframe time is `TrackItem.start.seconds`; the second is the lesser
of `TrackItem.end.seconds` and start plus 0.85 seconds. This deliberately uses
sequence-relative TrackItem boundaries, not `inPoint`/`outPoint`, which are
source-relative. The actual `Time` objects are passed to every keyframe API.

The original Position vector is read and copied. Only its Y component is
offset by 80 units after confirming a numeric vector; other dimensions remain
unchanged. Opacity is read and keyed from 0% of the original value to the
original value. Ease-out interpolation uses Premiere's documented mode `2`.

The host reads selection/capability state before writing, rejects unsafe
duplicates, rolls back newly added keys if a later operation fails, and returns
only after the operation has completed. A full key readback verifier remains a
manual Premiere gate because this workspace has not executed the panel against
the user's live project in this turn.

## Known boundary

Premiere's supported ComponentParam surface exposes creator/template parameters
and intrinsic clip components, but does not establish arbitrary per-character
selectors for existing Type Tool graphics. Letter, Word, and Line controls are
therefore visible as disabled investigation states. They are not preview-only
claims and are not written to the host.

