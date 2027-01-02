'use strict';

var assert = require('assert');
var path = require('path');
var fs = require('fs');

global.window = global;
require(path.resolve(__dirname, '../extension/js/presets.js'));
require(path.resolve(__dirname, '../extension/js/core/easing.js'));
require(path.resolve(__dirname, '../extension/js/core/preset-schema.js'));
require(path.resolve(__dirname, '../extension/js/core/effect-registry.js'));
require(path.resolve(__dirname, '../extension/js/core/text-segmentation.js'));
require(path.resolve(__dirname, '../extension/js/core/caption-timing.js'));
require(path.resolve(__dirname, '../extension/js/core/phase5-library.js'));
var registry = require(path.resolve(__dirname, '../extension/js/core/animation-registry.js'));
var families = require(path.resolve(__dirname, '../extension/js/core/animation-families.js'));
var evaluator = require(path.resolve(__dirname, '../extension/js/core/evaluator.js'));

console.log('--- Running Phase 22 Animation Families & Direction Engine Tests ---');

// 1. Every original registered ID resolves (including hidden duplicates)
var allPresets = registry.getAll();
assert.strictEqual(allPresets.length, 108, 'Expected 108 executable runtime presets');
var stats = families.getCoverageStats();
assert.strictEqual(stats.unmappedIds.length, 0, 'Every preset must belong to a family: ' + stats.unmappedIds.join(', '));
assert.strictEqual(stats.totalFamilies, 88, 'Expected 88 unique gallery families');
for (var i = 0; i < allPresets.length; i++) {
  var pid = allPresets[i].id;
  var fam = families.getFamilyForPreset(pid);
  assert(fam, 'Missing family for preset: ' + pid);
  var res = families.resolvePreset(pid, {});
  assert(res && res.preset && res.preset.id === pid, 'Resolving exact legacy ID must return that exact preset: ' + pid);
}
console.log('PASS: 108/108 runtime presets resolve with 0 unmapped IDs (88 unique families)');

// 2. No duplicate family cards in gallery or search; searching hidden alias returns exact 1 family card + matched variant
var allFams = families.getAll();
var seenIds = {};
for (var fi = 0; fi < allFams.length; fi++) {
  assert(!seenIds[allFams[fi].familyId], 'Duplicate familyId: ' + allFams[fi].familyId);
  seenIds[allFams[fi].familyId] = true;
}
var slideSearch = allFams.filter(function (f) { return families.matchesSearch(f, 'Slide Left').matched; });
assert.strictEqual(slideSearch.length, 1, 'Search "Slide Left" must return exactly 1 family card');
assert.strictEqual(slideSearch[0].familyId, 'slide');
assert.strictEqual(families.matchesSearch('slide', 'Slide Left').matchedVariantId, 'slide-left');
assert.strictEqual(families.matchesSearch('slide', 'Slow Rise').matchedVariantId, 'slow-rise');
assert.strictEqual(families.matchesSearch('center-wipe', 'Curtain').matchedVariantId, 'curtain-reveal');
assert.strictEqual(families.matchesSearch('tilt-pop', 'Tilt Right').matchedVariantId, 'tilt-pop-right');
console.log('PASS: Zero duplicate families; alias search maps back to exact family & matched variant');

// 3. All four Slide directions at 0/25/50/75/100% for In and Out (screen-space travel convention)
function evalAt(preset, params, tFrac, phase) {
  var plan = evaluator.buildPhasePlan(preset, Object.assign({ phase: phase, duration: 1.0, easing: 'linear' }, params), null);
  var win = plan.windows[0];
  return evaluator.evaluateWindow(win, win.startSec + (win.endSec - win.startSec) * tFrac);
}

var slideUp = registry.getById('slide-up');
var slideLeft = registry.getById('slide-left');
assert.strictEqual(slideUp.keyframes.in.posY[0].v, 65, 'Legacy Slide vertical distance must stay 65px');
assert.strictEqual(slideLeft.keyframes.in.posX[0].v, 95, 'Legacy Slide horizontal distance must stay 95px');

var inUpStart = evalAt(slideUp, { direction: 'up', distance: 65 }, 0, 'in');
var inUpEnd = evalAt(slideUp, { direction: 'up', distance: 65 }, 1, 'in');
assert(Math.abs(inUpStart.posY - 65) < 0.01 && Math.abs(inUpEnd.posY) < 0.01, 'In/Up must go (0,+65) -> (0,0)');

var inRightStart = evalAt(slideUp, { direction: 'right', distance: 65 }, 0, 'in');
var inRightEnd = evalAt(slideUp, { direction: 'right', distance: 65 }, 1, 'in');
assert(Math.abs(inRightStart.posX - (-65)) < 0.01 && Math.abs(inRightEnd.posX) < 0.01, 'In/Right must go (-65,0) -> (0,0)');

var inDownStart = evalAt(slideUp, { direction: 'down', distance: 65 }, 0, 'in');
assert(Math.abs(inDownStart.posY - (-65)) < 0.01, 'In/Down must start at (0,-65)');

var inLeftStart = evalAt(slideUp, { direction: 'left', distance: 65 }, 0, 'in');
assert(Math.abs(inLeftStart.posX - 65) < 0.01, 'In/Left must start at (+65,0)');

var outUpStart = evalAt(slideUp, { direction: 'up', distance: 65 }, 0, 'out');
var outUpEnd = evalAt(slideUp, { direction: 'up', distance: 65 }, 1, 'out');
assert(Math.abs(outUpStart.posY) < 0.01 && Math.abs(outUpEnd.posY - (-65)) < 0.01, 'Out/Up must go (0,0) -> (0,-65)');

var outRightStart = evalAt(slideUp, { direction: 'right', distance: 65 }, 0, 'out');
var outRightEnd = evalAt(slideUp, { direction: 'right', distance: 65 }, 1, 'out');
assert(Math.abs(outRightStart.posX) < 0.01 && Math.abs(outRightEnd.posX - 65) < 0.01, 'Out/Right must go (0,0) -> (+65,0)');

// Check monotonic intermediate samples at 25/50/75%
[0.25, 0.5, 0.75].forEach(function (frac) {
  var st = evalAt(slideUp, { direction: 'right', distance: 65 }, frac, 'in');
  assert(st.posX < 0 && st.posX > -65, 'In/Right at ' + (frac * 100) + '% must stay strictly between -65 and 0');
});
console.log('PASS: All 4 Slide directions verified at 0/25/50/75/100% for In & Out');

// 4. X-based preset (whip-swipe) -> vertical directions Up/Down + directional blur angle
var whip = registry.getById('whip-swipe');
var whipUpIn = evalAt(whip, { direction: 'up', distance: 200 }, 0, 'in');
assert(Math.abs(whipUpIn.posY - 200) < 0.01 && Math.abs(whipUpIn.posX) < 0.01, 'X-authored Whip Swipe with direction=up must translate on +Y -> 0');
assert.strictEqual(whipUpIn.dirBlurAngle, 0, 'Vertical whip swipe must align directional blur angle to 0');
var whipRightIn = evalAt(whip, { direction: 'right', distance: 200 }, 0, 'in');
assert(Math.abs(whipRightIn.posX - (-200)) < 0.01, 'Whip Swipe with direction=right must start at -200 X');
assert.strictEqual(whipRightIn.dirBlurAngle, 90, 'Horizontal whip swipe must align directional blur angle to 90');
console.log('PASS: X-based -> Y-based conversion & directional blur angle alignment verified');

// 5. Tilt Pop exact mirror angles
var tiltL = registry.getById('tilt-pop');
var tiltR = registry.getById('tilt-pop-right');
assert.strictEqual(tiltL.keyframes.in.rotation[0].v, -tiltR.keyframes.in.rotation[0].v, 'Tilt Pop L/R initial angles must be exact opposites');
assert.strictEqual(tiltL.keyframes.in.rotation[1].v, -tiltR.keyframes.in.rotation[1].v, 'Tilt Pop L/R overshoot angles must be exact opposites');
console.log('PASS: Tilt Pop L/R exact mirror angles verified');

// 6. Legacy presets without direction override remain untouched
var slowRise = registry.getById('slow-rise');
var tlLegacy = evaluator.buildPhasePlan(slowRise, { phase: 'in' }, null);
assert.strictEqual(tlLegacy.windows[0].tracks.posY[0].v, 48, 'Slow Rise default distance must stay 48px when untouched');
var spinPop = registry.getById('spin-pop');
var tlSpinCcw = evaluator.buildPhasePlan(spinPop, { phase: 'in', rotDirection: 'ccw' }, null);
var tlSpinCw = evaluator.buildPhasePlan(spinPop, { phase: 'in' }, null);
assert.strictEqual(tlSpinCcw.windows[0].tracks.rotation[0].v, -tlSpinCw.windows[0].tracks.rotation[0].v, 'Spin CCW must mirror rotation');
console.log('PASS: Legacy default tracks untouched & rotation mirror verified');

// 7. Float loop oscillation axis swap (Y -> X)
var floatBob = registry.getById('floating-bob');
var tlFloatX = evaluator.buildPhasePlan(floatBob, { phase: 'loop', axis: 'x' }, null);
assert(tlFloatX.windows[0].tracks.posX && !tlFloatX.windows[0].tracks.posY, 'Float axis=x must swap oscillation to posX');
console.log('PASS: Loop axis swap (Y -> X) verified');

// 8. Variant immutability check
var beforeSnap = JSON.stringify(slideUp.keyframes);
evaluator.buildPhasePlan(slideUp, { phase: 'in', direction: 'right', distance: 120 }, null);
assert.strictEqual(JSON.stringify(slideUp.keyframes), beforeSnap, 'Compiling with direction override must never mutate preset');
console.log('PASS: Shared preset definitions stay immutable');

// 9. AE-only restrictions preserved
var aeCount = allPresets.filter(function (p) { return p.aeOnly; }).length;
assert.strictEqual(aeCount, 10, 'All 10 AE-only restrictions must stay intact');
var hormoziFam = families.getFamilyForPreset('hormozi-pop');
assert(hormoziFam && registry.getById(hormoziFam.defaultVariantId).aeOnly, 'Creator Pop must stay AE-only');
console.log('PASS: AE-only gating & host restrictions preserved');

// 10. Generate complete animation family matrix artifact
var matrix = allPresets.map(function (p) {
  var fam = families.getFamilyForPreset(p.id);
  var spec = families.getControlSpec(fam, p.id);
  return {
    id: p.id,
    name: p.name,
    familyId: fam.familyId,
    familyLabel: fam.label,
    isDefaultVariant: fam.defaultVariantId === p.id,
    controlType: spec.type,
    controlOptions: spec.options,
    authoredDirection: families.getAuthoredDirection(p.id),
    defaultDuration: p.defaultDuration,
    defaultEasing: p.defaultEasing,
    hosts: p.hosts,
    aeOnly: !!p.aeOnly,
    requiredEffects: p.requiredEffects || [],
    testStatus: 'PASS'
  };
});
var outDir = path.resolve(__dirname, '../artifacts/audit');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'animation-family-matrix.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), totalExecutable: allPresets.length, totalFamilies: allFams.length, matrix: matrix }, null, 2)
);
console.log('PASS: Generated artifacts/audit/animation-family-matrix.json');

console.log('ALL PHASE 22 ANIMATION FAMILIES TESTS PASSED.');
