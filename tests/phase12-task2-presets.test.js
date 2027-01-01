'use strict';

var assert = require('assert');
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
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

console.log('--- Running Phase 12 Task 2 Presets Tests ---');

var ids = ['split-reveal', 'line-stack', 'blink-cursor-hold', 'word-highlight-sweep', 'number-count-up'];
ids.forEach(function (id) {
  var p = registry.getById(id);
  assert(p, id + ' must be registered');
  assert.strictEqual(schema.validate(p).valid, true, id + ' schema must be valid');
});

// 1. Host gating & honest capability warnings
var pproIds = registry.getAll('PPRO').map(function (p) { return p.id; });
['blink-cursor-hold', 'word-highlight-sweep', 'number-count-up'].forEach(function (id) {
  assert.strictEqual(pproIds.indexOf(id), -1, id + ' must be AE-only (excluded from PPRO)');
  assert.strictEqual(capabilities.validatePresetForHost(registry.getById(id), 'full', 'PPRO').executable, false);
});
assert(pproIds.indexOf('split-reveal') !== -1, 'split-reveal must be available in PPRO');
assert(pproIds.indexOf('line-stack') !== -1, 'line-stack must be available in PPRO');
assert(capabilities.validatePresetForHost(registry.getById('line-stack'), 'full', 'PPRO').warnings.some(function (w) { return /alternating line-by-line/i.test(w); }), 'line-stack must warn on PPRO whole-clip fallback');
assert(capabilities.validatePresetForHost(registry.getById('word-highlight-sweep'), 'word', 'AEFT').warnings.some(function (w) { return /Shape Layer/i.test(w); }), 'word-highlight-sweep must honestly note Shape Layer box in AE');
console.log('PASS: Registration, schema validity, AE-only gating & honest warnings');

// 2. Split Reveal (cropLeft + cropRight 50 -> 0)
var splitGen = keyframeGen.generate(registry.getById('split-reveal'), { phase: 'in', duration: 0.65 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 2 });
assert.strictEqual(splitGen.tracks.cropLeft[0].value, 50);
assert.strictEqual(splitGen.tracks.cropLeft[splitGen.tracks.cropLeft.length - 1].value, 0);
assert.strictEqual(splitGen.tracks.cropRight[0].value, 50);
assert.strictEqual(splitGen.tracks.cropRight[splitGen.tracks.cropRight.length - 1].value, 0);
console.log('PASS: Split Reveal crop keyframes (PPRO + AEFT)');

// 3. Line Stack (alternating sides)
var lsPlan = evaluator.buildGranularPlan(registry.getById('line-stack'), 'First line\nSecond line\nThird line', 'line', { phase: 'in', duration: 0.5, staggerMs: 120 });
assert.strictEqual(lsPlan.schedules.length, 3);
var ls0 = evaluator.evaluateUnitAtTime(lsPlan, 0, 0, lsPlan.segmentation.units[0]);
var ls1 = evaluator.evaluateUnitAtTime(lsPlan, 1, 0, lsPlan.segmentation.units[1]);
var ls2 = evaluator.evaluateUnitAtTime(lsPlan, 2, 0, lsPlan.segmentation.units[2]);
assert(ls0.posX < -50 && ls1.posX > 50 && ls2.posX < -50, 'Lines must alternate entry sides (got ' + ls0.posX + ', ' + ls1.posX + ', ' + ls2.posX + ')');
var lsAe = keyframeGen.generate(registry.getById('line-stack'), { phase: 'in', scope: 'line', sourceText: 'Line 1\nLine 2' }, { hostId: 'AEFT', fps: 30, sourceText: 'Line 1\nLine 2' });
assert(lsAe.aeAnimatorPlan && lsAe.aeAnimatorPlan.animators[0].selector.kind === 'expressible');
console.log('PASS: Line Stack alternating sides & AE selector');

// 4. Blink Cursor Hold (extends span after typing completes)
var bcPlan = evaluator.buildGranularPlan(registry.getById('blink-cursor-hold'), 'Hello', 'character', { phase: 'in' });
var lastTypeEnd = bcPlan.schedules[bcPlan.schedules.length - 1].endSec;
assert(bcPlan.proceduralParams.showCursor === true, 'Cursor must be visible');
assert(bcPlan.totalDuration >= lastTypeEnd + 1.4, 'Total duration must include blinking cursor hold after typing (got ' + bcPlan.totalDuration + ' vs last=' + lastTypeEnd + ')');
console.log('PASS: Blink Cursor Hold typing + hold duration');

// 5. Word Highlight Sweep (active word box + readable contrast)
var whsPlan = evaluator.buildGranularPlan(registry.getById('word-highlight-sweep'), 'One two three', 'word', { phase: 'in', duration: 0.25, staggerMs: 250, highlightColor: '#F2B33D' });
var w0Inactive = evaluator.evaluateUnitAtTime(whsPlan, 0, 0.3, whsPlan.segmentation.units[0]);
var w1Active = evaluator.evaluateUnitAtTime(whsPlan, 1, 0.3, whsPlan.segmentation.units[1]);
assert.strictEqual(w0Inactive.bgColor, 'transparent', 'Inactive word box must be transparent');
assert.strictEqual(w1Active.bgColor, '#F2B33D', 'Active word must show highlight color box');
assert.strictEqual(w1Active.color, '#111111', 'Bright amber highlight box must pick dark contrast ink');
var whsAe = keyframeGen.generate(registry.getById('word-highlight-sweep'), { phase: 'in', scope: 'word', sourceText: 'One two three' }, { hostId: 'AEFT', fps: 30, sourceText: 'One two three' });
assert(whsAe.aeAnimatorPlan && /Shape Layer/i.test(whsAe.aeAnimatorPlan.boxNote || ''), 'AE plan must carry honest boxNote');
console.log('PASS: Word Highlight Sweep box, contrast ink & AE honesty');

// 6. Number Count-up (prefix/suffix/commas/decimals + non-numeric passthrough + AE expression)
var cuPlan = evaluator.buildGranularPlan(registry.getById('number-count-up'), '$1,250.50 (+42%)', 'full', { phase: 'in', duration: 1.0, easing: 'linear' });
var cu0 = evaluator.evaluateUnitAtTime(cuPlan, 0, 0, cuPlan.segmentation.units[0]);
var cuHalf = evaluator.evaluateUnitAtTime(cuPlan, 0, 0.5, cuPlan.segmentation.units[0]);
var cu1 = evaluator.evaluateUnitAtTime(cuPlan, 0, 1.0, cuPlan.segmentation.units[0]);
assert.strictEqual(cu0.displayText, '$0.00 (+0%)');
assert.strictEqual(cuHalf.displayText, '$625.25 (+21%)');
assert.strictEqual(cu1.displayText, '$1,250.50 (+42%)');
var cuText = evaluator.buildGranularPlan(registry.getById('number-count-up'), 'Hello', 'full', { phase: 'in', duration: 1.0 });
assert.strictEqual(evaluator.evaluateUnitAtTime(cuText, 0, 0.5, cuText.segmentation.units[0]).displayText, 'Hello', 'Non-numeric text must pass through untouched');
var cuAe = keyframeGen.generate(registry.getById('number-count-up'), { phase: 'in', duration: 1.0, sourceText: '99%' }, { hostId: 'AEFT', fps: 30, sourceText: '99%' });
assert(cuAe.aeAnimatorPlan && cuAe.aeAnimatorPlan.extraActions.some(function (a) { return a.kind === 'countUpExpression'; }), 'AE plan must emit countUpExpression');
console.log('PASS: Number Count-up formatting, passthrough & AE countUpExpression');

console.log('ALL PHASE 12 TASK 2 PRESET TESTS PASSED.');
