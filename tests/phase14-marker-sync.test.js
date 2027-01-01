'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');

console.log('--- Running Phase 14 Marker Sync Tests ---');

var extDir = path.join(__dirname, '..', 'extension');
global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var seg = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
var cap = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var kg = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));

// 1. Exact frame-accurate marker mapping at 24, 29.97, 30, 60 FPS
var rates = [24, 29.97, 30, 60];
var rawMarkers = [
  { timeSec: 1.000, name: 'start' },   // right on clipStartSec (0.000)
  { timeSec: 1.482, name: 'word2' },   // mid-frame
  { timeSec: 2.137, name: 'word3' },
  { timeSec: 2.911, name: 'word4' }
];
for (var ri = 0; ri < rates.length; ri++) {
  var fps = rates[ri];
  var res = cap.fromMarkers(rawMarkers, 1.0, 'One two three four', { fps: fps, unitDuration: 0.45 });
  assert.strictEqual(res.hasWordTimings, true);
  assert.strictEqual(res.timingMode, 'markers');
  assert.strictEqual(res.matchedCount, 4);
  assert.strictEqual(res.wordCount, 4);
  assert.strictEqual(res.estimated, false);
  for (var wi = 0; wi < rawMarkers.length; wi++) {
    var rel = Math.max(0, rawMarkers[wi].timeSec - 1.0);
    var err = Math.abs(res.words[wi].startTime - rel);
    assert(err <= (1 / fps), 'Word ' + wi + ' at ' + fps + 'fps must land within 1 frame (err=' + err + ')');
  }
}

// 2. Markers before clipStart are ignored; tiny negative float drift at inPoint is kept
var drift = cap.fromMarkers(
  [{ timeSec: 0.5 }, { timeSec: 1.999 }, { timeSec: 2.6 }],
  2.0,
  'Alpha beta',
  { fps: 30, unitDuration: 0.4 }
);
assert.strictEqual(drift.matchedCount, 2);
assert.strictEqual(drift.words[0].startTime, 0);
assert(Math.abs(drift.words[1].startTime - 0.6) <= 1 / 30);

// 3. Fewer markers than words keep markers exact and space remaining words monotonically
var partial = cap.fromMarkers(
  [{ timeSec: 1.2 }, { timeSec: 1.8 }],
  1.0,
  'One two three four',
  { fps: 30, unitDuration: 0.4 }
);
assert.strictEqual(partial.matchedCount, 2);
assert.strictEqual(partial.wordCount, 4);
assert.strictEqual(partial.estimated, true);
assert(partial.words[0].estimated === false && partial.words[1].estimated === false);
assert(partial.words[2].estimated === true && partial.words[3].estimated === true);
assert(partial.words[0].startTime < partial.words[1].startTime);
assert(partial.words[1].startTime < partial.words[2].startTime);
assert(partial.words[2].startTime < partial.words[3].startTime);

// 4. Duplicate words match cleanly by charRange and evaluator schedules match markers within 1 frame
var dupSynced = cap.fromMarkers(
  [{ timeSec: 0.4 }, { timeSec: 1.1 }, { timeSec: 1.9 }],
  0.0,
  'go go now',
  { fps: 24, unitDuration: 0.35 }
);
var preset = registry.getById('pop-in') || registry.getById('spring-up');
assert(preset, 'Expected pop-in or spring-up preset');
var gp = evaluator.buildGranularPlan(preset, 'go go now', 'word', {
  phase: 'in',
  duration: 0.35,
  captionTimings: dupSynced
});
assert.strictEqual(gp.usingWordTimestamps, true);
assert.strictEqual(gp.schedules.length, 3);
assert(Math.abs(gp.schedules[0].startSec - 0.4) <= 1 / 24);
assert(Math.abs(gp.schedules[1].startSec - 1.1) <= 1 / 24);
assert(Math.abs(gp.schedules[2].startSec - 1.9) <= 1 / 24);

// 5. Keyframe generator emits AE expressible selector with exact marker [start, end] pairs & PPRO multiClip delaySec
var aeGen = kg.generate(preset, { phase: 'in', scope: 'word', duration: 0.35, captionTimings: dupSynced }, {
  hostId: 'AEFT', fps: 24, width: 1920, height: 1080, sourceText: 'go go now'
});
assert(aeGen.aeAnimatorPlan && aeGen.aeAnimatorPlan.animators && aeGen.aeAnimatorPlan.animators.length > 0, 'AE animator plan missing');
var sel = aeGen.aeAnimatorPlan.animators[0].selector;
assert.strictEqual(sel.kind, 'expressible', 'Marker-synced word animation must use AE expressible selector');
assert(sel.expression && sel.expression.indexOf('var w=[') === 0, 'AE expression must embed exact marker [start,end] pairs');
assert(sel.expression.indexOf(dupSynced.words[1].startTime.toFixed(4)) !== -1, 'AE expression must contain marker 2 timestamp');

var pproGen = kg.generate(preset, { phase: 'in', scope: 'word', duration: 0.35, pproStrategy: 'multi-clip', captionTimings: dupSynced }, {
  hostId: 'PPRO', fps: 24, width: 1920, height: 1080, sourceText: 'go go now'
});
assert(pproGen.multiClipPlan && pproGen.multiClipPlan.units.length === 3);
assert(Math.abs(pproGen.multiClipPlan.units[2].delaySec - 1.9) <= 1 / 24);

// 6. UI wires #tm-btn-sync-markers inside Word Timings card
var tabAnimSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-animations.js'), 'utf8');
assert(tabAnimSrc.indexOf('id="tm-btn-sync-markers"') !== -1, 'Sync Markers button missing in tab-animations.js');
assert(tabAnimSrc.indexOf('tmGetMarkers') !== -1 && tabAnimSrc.indexOf('TM.captionTiming.fromMarkers') !== -1);

console.log('PASS: Marker frame snapping (24/29.97/30/60 FPS) & inPoint drift guard');
console.log('PASS: Partial markers monotonic extrapolation & duplicate-word charRange matching');
console.log('PASS: Evaluator, AE expressible selector & PPRO multiClipPlan marker timing parity');
console.log('PASS: Sync Markers button wired inside existing Word Timings card');
console.log('ALL PHASE 14 MARKER SYNC TESTS PASSED.');
