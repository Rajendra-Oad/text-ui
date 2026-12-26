# ExtendScript recipes (Premiere 2023). Verify each on the user's build.

## Selection and clip
```js
var seq = app.project.activeSequence;
var sel = seq.getSelection();      // array of trackItems
var clip = sel[0];
```

## Find a component and property
```js
function getProp(clip, compName, propName) {
  for (var i = 0; i < clip.components.numItems; i++) {
    var c = clip.components[i];
    if (c.displayName === compName) {
      for (var j = 0; j < c.properties.numItems; j++) {
        if (c.properties[j].displayName === propName) return c.properties[j];
      }
    }
  }
  return null;
}
// Motion: "Position", "Scale", "Rotation", "Anchor Point"; Opacity: "Opacity"
```

## Keyframes
```js
var pos = getProp(clip, "Motion", "Position");
pos.setTimeVarying(true);
pos.addKey(t1);                    // t = seconds (number) or Time
pos.setValueAtKey(t1, [0.5, 0.6], true);
pos.addKey(t2);
pos.setValueAtKey(t2, [0.5, 0.5], true);
pos.setInterpolationTypeAtKey(t1, 5, true); // test which constant gives bezier/ease on v23
```
Position is normalized, so pixels = value * frame size:
`seq.frameSizeHorizontal`, `seq.frameSizeVertical`.

## Alignment (whole clip)
- Center: Position = [0.5, 0.5]
- Left edge: needs clip width, so use Anchor Point plus Position math, or a MOGRT param.
- Multi-clip: loop over `sel` and set the same Position/Anchor values.

## MOGRT route (word/character reveal)
```js
seq.importMGT(path, timeInTicks, videoTrackIndex, audioTrackIndex);
var mg = clipItem.getMGTComponent();   // read mg.properties for exposed params
// set "Source Text", speed, etc. by displayName
```
Param names in the .mogrt must be stable, since the panel finds them by name.
Keep a table in the repo: preset id -> mogrt file -> param names.

## Safe return pattern
```js
function run(jsonStr) {
  try { var d = JSON.parse(jsonStr); /* work */ return JSON.stringify({ok:true}); }
  catch (e) { return JSON.stringify({ok:false, error: String(e)}); }
}
```
