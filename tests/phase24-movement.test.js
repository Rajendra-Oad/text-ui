'use strict';

var assert = require('assert');
global.window = global;
function j(f) { return require('../extension/js/' + f); }
['presets.js', 'core/easing.js', 'core/preset-schema.js', 'core/effect-registry.js',
 'core/text-segmentation.js', 'core/caption-timing.js', 'core/phase5-library.js'].forEach(j);
var reg = j('core/animation-registry.js');
var ev = j('core/evaluator.js');
var gen = j('core/keyframe-generator.js');

console.log('--- Running Phase 24 Movement Layer, Spring, Mask, Stagger & Host Parity Tests ---');

var all = reg.getAll();
assert.strictEqual(all.length, 108, 'Expected all 108 registered presets');

var move = { type: 'slide', dir: 'right', distance: 100 };
var fail = { plan: [], PPRO: [], AEFT: [] };

for (var i = 0; i < all.length; i++) {
  var p = all[i];
  var snapBefore = JSON.stringify(p.keyframes);

  // 1. Check In & Out plan displacement across ALL 108 presets
  [['in', 0, -100], ['out', 1, 100]].forEach(function (cfg) {
    var ph = cfg[0], tFrac = cfg[1], expectedDelta = cfg[2];
    var a = ev.buildPhasePlan(p, { phase: ph });
    var b = ev.buildPhasePlan(p, { phase: ph, movement: (function () { var o = {}; o[ph] = move; return o; }()) });
    var at = tFrac * a.totalDuration;
    var d = ev.evaluateAtTime(b, at).posX - ev.evaluateAtTime(a, at).posX;
    if (Math.abs(d - expectedDelta) > 0.5) fail.plan.push(p.id + ':' + ph + '(d=' + d.toFixed(2) + ')');
  });

  // 2. Check PPRO & AEFT native keyframe payloads change cleanly with movement layer
  ['PPRO', 'AEFT'].forEach(function (host) {
    try {
      var baseJson = JSON.stringify(gen.generate(p, { phase: 'in' }, { hostId: host, fps: 30, clipDurationSec: 5 }));
      var mvJson = JSON.stringify(gen.generate(p, { phase: 'in', movement: { 'in': move } }, { hostId: host, fps: 30, clipDurationSec: 5 }));
      if (mvJson === baseJson) fail[host].push(p.id);
    } catch (e) {
      fail[host].push(p.id + ':' + e.message);
    }
  });

  // 3. Ensure zero mutation of shared preset definitions
  assert.strictEqual(JSON.stringify(p.keyframes), snapBefore, 'Preset mutated: ' + p.id);
}

console.log('Coverage check across ' + all.length + ' presets:');
console.log('  plan failures:', fail.plan.length, fail.plan.slice(0, 6).join(', '));
console.log('  PPRO failures:', fail.PPRO.length, fail.PPRO.slice(0, 6).join(', '));
console.log('  AEFT failures:', fail.AEFT.length, fail.AEFT.slice(0, 6).join(', '));

// Allow known non-PPRO AE-only presets to be reported honestly in PPRO if skipped/unsupported;
// require 0 plan failures and 0 AEFT failures!
assert.strictEqual(fail.plan.length, 0, 'Plan movement failures: ' + fail.plan.join(', '));
assert.strictEqual(fail.AEFT.length, 0, 'AEFT movement failures: ' + fail.AEFT.join(', '));
assert.strictEqual(fail.PPRO.length, 0, 'PPRO movement failures: ' + fail.PPRO.join(', '));

// 4. Spring easing behavior: damping & oscillations produce real overshoot & differ from snappy
var appleBlur = reg.getById('apple-blur');
var bouncyPlan = ev.buildPhasePlan(appleBlur, {
  phase: 'in', duration: 0.8,
  movement: { 'in': { type: 'spring', dir: 'up', distance: 80, ease: 'springBouncy', damping: 2.4, oscillations: 4 } }
});
var snappyPlan = ev.buildPhasePlan(appleBlur, {
  phase: 'in', duration: 0.8,
  movement: { 'in': { type: 'spring', dir: 'up', distance: 80, ease: 'springSnappy', damping: 8, oscillations: 2 } }
});
var minBouncyY = Infinity;
for (var s = 0; s <= 40; s++) {
  var st = ev.evaluateAtTime(bouncyPlan, (s / 40) * bouncyPlan.totalDuration);
  if (st.posY < minBouncyY) minBouncyY = st.posY;
}
assert(minBouncyY < -2, 'Bouncy spring must overshoot past resting Y=0 (got ' + minBouncyY.toFixed(2) + ')');
var midB = ev.evaluateAtTime(bouncyPlan, 0.35 * bouncyPlan.totalDuration).posY;
var midS = ev.evaluateAtTime(snappyPlan, 0.35 * snappyPlan.totalDuration).posY;
assert(Math.abs(midB - midS) > 1, 'Bouncy vs Snappy spring must produce distinct trajectories');
console.log('PASS: Spring easing damping/oscillation overshoot verified (minY=' + minBouncyY.toFixed(2) + ')');

// 5. Mask controls (all 6 modes + feather) across preview plan, PPRO, and AEFT
['wipe-right', 'wipe-left', 'wipe-down', 'wipe-up', 'letterbox', 'curtain'].forEach(function (maskMode) {
  var mp = ev.buildPhasePlan(appleBlur, {
    phase: 'in', duration: 0.6,
    movement: { 'in': { type: 'none', mask: maskMode, maskFeather: 18 } }
  });
  var startState = ev.evaluateAtTime(mp, 0);
  var endState = ev.evaluateAtTime(mp, mp.totalDuration);
  var startCropSum = (startState.cropTop || 0) + (startState.cropBottom || 0) + (startState.cropLeft || 0) + (startState.cropRight || 0);
  var endCropSum = (endState.cropTop || 0) + (endState.cropBottom || 0) + (endState.cropLeft || 0) + (endState.cropRight || 0);
  assert(startCropSum >= 95, 'Mask ' + maskMode + ' must start closed (got ' + startCropSum + ')');
  assert(endCropSum < 1, 'Mask ' + maskMode + ' must finish open (got ' + endCropSum + ')');
  assert.strictEqual(startState.cropFeather, 18, 'Mask feather must propagate');

  ['PPRO', 'AEFT'].forEach(function (host) {
    var payload = gen.generate(appleBlur, { phase: 'in', movement: { 'in': { type: 'none', mask: maskMode, maskFeather: 18 } } }, { hostId: host, fps: 30, clipDurationSec: 4 });
    var hasCrop = Object.keys(payload.tracks || {}).some(function (k) { return /^crop/.test(k); });
    assert(hasCrop, host + ' payload must include crop tracks for mask ' + maskMode);
  });
});
console.log('PASS: All 6 mask modes + feather verified in preview, PPRO, and AEFT payloads');

// 6. Independent movement stagger on word and letter (character) scopes
var wordCascade = reg.getById('word-cascade');
['word', 'character'].forEach(function (scope) {
  var gpSplit = ev.buildGranularPlan(wordCascade, 'Go big now', scope, {
    phase: 'in', duration: 0.5, staggerMs: 120,
    movement: { 'in': { type: 'slide', dir: 'right', distance: 80, stagger: 0 } }
  }, 5);
  // At t = 0.05s, unit 0 and last unit both started moving horizontally together (stagger=0),
  // whereas preset opacity/posY still staggered at 120ms!
  var unitToks = (gpSplit.segmentation && gpSplit.segmentation.tokens) || gpSplit.units || [];
  var u0 = ev.evaluateUnitAtTime(gpSplit, 0, 0.05, unitToks[0]);
  var uLastIdx = gpSplit.schedules.length - 1;
  var uLast = ev.evaluateUnitAtTime(gpSplit, uLastIdx, 0.05, unitToks[uLastIdx]);
  assert(uLast.posX < -40 && u0.posX < -40, scope + ': independent movement stagger=0 must move all units simultaneously (got u0=' + u0.posX + ', uLast=' + uLast.posX + ')');
  assert(u0.opacity > uLast.opacity, scope + ': preset stagger=120ms must remain independent of movement stagger=0 (got u0=' + u0.opacity + ', uLast=' + uLast.opacity + ')');
});
console.log('PASS: Independent movement stagger verified on word & character (letter) scopes');

console.log('ALL PHASE 24 MOVEMENT TESTS PASSED.');
