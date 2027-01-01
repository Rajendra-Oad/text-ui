'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));

function near(a, b, tol, msg) {
  assert(Math.abs(a - b) <= tol, (msg || 'Mismatch') + ': got ' + a + ', expected ' + b);
}

console.log('--- Running Phase 13 Task 3 Controls Tests ---');

// 1. Intensity 0..200% scales distance, rotation, and overshoot identically in preview & keyframeGen
var hinge = registry.getById('hinge-up');
var p0 = evaluator.buildPhasePlan(hinge, { phase: 'in', intensity: 0, overshoot: 1.7 });
var p100 = evaluator.buildPhasePlan(hinge, { phase: 'in', intensity: 100, overshoot: 1.7 });
var p200 = evaluator.buildPhasePlan(hinge, { phase: 'in', intensity: 200, overshoot: 1.7 });

near(p0.windows[0].tracks.posY[0].v, 0, 0.01, 'Intensity 0% must zero posY distance');
near(p0.windows[0].tracks.rotation[0].v, 0, 0.01, 'Intensity 0% must zero rotation');
near(p0.easeSpec.overshoot, 0, 0.01, 'Intensity 0% must zero overshoot');

near(p100.windows[0].tracks.posY[0].v, 60, 0.01, 'Intensity 100% keeps posY');
near(p100.windows[0].tracks.rotation[0].v, -14, 0.01, 'Intensity 100% keeps rotation');
near(p100.easeSpec.overshoot, 1.7, 0.01, 'Intensity 100% keeps overshoot');

near(p200.windows[0].tracks.posY[0].v, 120, 0.01, 'Intensity 200% doubles posY distance');
near(p200.windows[0].tracks.rotation[0].v, -28, 0.01, 'Intensity 200% doubles rotation');
near(p200.easeSpec.overshoot, 3.4, 0.01, 'Intensity 200% doubles overshoot');

var g200 = keyframeGen.generate(hinge, { phase: 'in', intensity: 200, overshoot: 1.7 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 2 });
var prevStart = evaluator.evaluateAtTime(p200, 0);
near(g200.tracks.posY[0].value, prevStart.posY, 0.1, 'Preview posY must match generated keyframe at 200%');
near(g200.tracks.rotation[0].value, prevStart.rotation, 0.1, 'Preview rotation must match generated keyframe at 200%');
console.log('PASS: Intensity 0-200% scales distance, rotation & overshoot with preview/keyframe parity');

// 2. Separate In and Out presets with independent durations
var slideUp = registry.getById('slide-up');
var collapseOut = registry.getById('collapse-out');
var comboPlan = evaluator.buildPhasePlan(slideUp, {
  phase: 'in-out',
  inDuration: 0.4,
  holdDuration: 0.5,
  outDuration: 0.9,
  outPreset: collapseOut
});
assert.strictEqual(comboPlan.windows.length, 2);
near(comboPlan.windows[0].endSec - comboPlan.windows[0].startSec, 0.4, 0.01, 'In duration must be 0.4s');
near(comboPlan.windows[1].endSec - comboPlan.windows[1].startSec, 0.9, 0.01, 'Out duration must be 0.9s');
assert(comboPlan.windows[1].tracks.scale && !comboPlan.windows[0].tracks.scale, 'Out window must use collapse-out scale track independently');

var comboGen = keyframeGen.generate(slideUp, {
  phase: 'in-out',
  inDuration: 0.4,
  holdDuration: 0.5,
  outDuration: 0.9,
  outPreset: collapseOut
}, { hostId: 'PPRO', fps: 30 });
assert(comboGen.tracks.posY && comboGen.tracks.scale && comboGen.tracks.opacity, 'Combined In/Out keyframes must emit both In posY and Out scale tracks');
console.log('PASS: Independent In/Out presets and durations');

// 3. UI controls present & Intensity 0-200% wired
var tabSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-animations.js'), 'utf8');
assert(/"tm-ctrl-intensity",\s*0,\s*200/.test(tabSrc), 'Intensity slider must span 0 to 200%');
assert(/"tm-row-intensity":\s*true/.test(tabSrc), 'Intensity slider must be available for any preset');
assert(tabSrc.indexOf('id="tm-ctrl-in-preset"') !== -1 && tabSrc.indexOf('id="tm-ctrl-out-preset"') !== -1, 'Side-by-side In and Out preset menus must exist');
assert(tabSrc.indexOf('tm-io-pair-grid') !== -1 && tabSrc.indexOf('tm-ctrl-in-dur') !== -1 && tabSrc.indexOf('tm-ctrl-out-dur') !== -1, 'In/Out durations must live in side-by-side grid');
assert(tabSrc.indexOf('tm-ctrl-clip-stagger') !== -1, 'Clip stagger delay control must remain present');
console.log('PASS: UI slider range, side-by-side In/Out menus & clip stagger control');

// 4. Old saved presets without new fields still normalize & load cleanly
var oldPreset = {
  id: 'legacy-saved-1',
  name: 'Old Saved Slide',
  category: 'slide',
  anchor: 'start',
  duration: 0.55,
  ease: 'easeOut',
  tracks: { posY: [{ t: 0, v: 40 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
};
var normOld = schema.normalize(oldPreset);
assert(normOld && schema.validate(normOld).valid, 'Legacy saved preset must validate cleanly');
var oldGen = keyframeGen.generate(normOld, {}, { hostId: 'PPRO', fps: 30, clipDurationSec: 2 });
assert(oldGen.keyframeCount >= 2, 'Legacy saved preset must generate keyframes with default intensity=100');
console.log('PASS: Old saved preset compatibility');

console.log('ALL PHASE 13 TASK 3 CONTROLS TESTS PASSED.');
