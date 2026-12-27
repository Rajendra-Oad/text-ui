'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

// Load Engine Modules
global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var effectRegistry = require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var segmentation = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
var captionTiming = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

function near(a, b, tol, msg) {
  tol = tol || 1e-4;
  assert(Math.abs(a - b) <= tol, (msg || '') + ' expected ~' + b + ', got ' + a);
}

console.log('--- Running Phase 3 Text Animation Engine Tests ---');

// 1. Grapheme Segmentation: English, Telugu, Romanized Telugu, Combining Accents, Emoji ZWJ, Whitespace, Multiline
var teluguText = 'తెలుగు క్రమ';
var telSeg = segmentation.segment(teluguText, 'character');
assert.strictEqual(telSeg.hasTelugu, true);
assert.strictEqual(telSeg.tokens.map(function (t) { return t.text; }).join(''), teluguText, 'Must preserve exact Telugu source text');
// "తెలుగు" = 3 clusters ("తె", "లు", "గు"), space = 1, "క్రమ" = 2 clusters ("క్ర", "మ")
assert.strictEqual(telSeg.units.length, 5, 'Telugu grapheme clusters must stay intact (not split into code units), got ' + telSeg.units.map(function (u) { return u.text; }).join('|'));

var emojiText = 'Go 👨‍👩‍👧‍👦 e\u0301!';
var emojiSeg = segmentation.segment(emojiText, 'character');
assert.strictEqual(emojiSeg.hasEmoji, true);
assert.strictEqual(emojiSeg.tokens.map(function (t) { return t.text; }).join(''), emojiText);
assert.strictEqual(emojiSeg.units[2].text, '👨‍👩‍👧‍👦', 'Emoji ZWJ sequence must remain 1 grapheme');
assert.strictEqual(emojiSeg.units[3].text, 'e\u0301', 'Base + combining acute must remain 1 grapheme');

// Word segmentation with multiple spaces & explicit multiline breaks
var multiText = 'Text   Motion\nNuvvu chala\r\nbaga!';
var wordSeg = segmentation.segment(multiText, 'word');
assert.strictEqual(wordSeg.tokens.map(function (t) { return t.text; }).join(''), multiText, 'Word tokens must preserve spaces & CRLF byte-for-byte');
assert.strictEqual(wordSeg.units.length, 5, 'Expected 5 words across Romanized Telugu + English');
assert.strictEqual(wordSeg.units[2].lineIndex, 1);
assert.strictEqual(wordSeg.units[4].lineIndex, 2);

// Line scope distinguishes explicit newlines vs unknown visual wrap
var lineSeg = segmentation.segment(multiText, 'line');
assert.strictEqual(lineSeg.hasVisualWrapInfo, false);
assert.strictEqual(lineSeg.units.length, 3);
assert.strictEqual(lineSeg.units[0].visualLineIndex, null, 'Must NOT claim visual line wrap index without layout metrics');
assert.strictEqual(lineSeg.units[0].lineBreakKind, 'explicit');

// Sentence, Paragraph, Char Range, and Specific Keyword Scopes
var sentSeg = segmentation.segment('First line. Second line!', 'sentence');
assert.strictEqual(sentSeg.units.length, 2);
var paraSeg = segmentation.segment('Para one\nPara two', 'paragraph');
assert.strictEqual(paraSeg.units.length, 2);
var rngSeg = segmentation.segment('abcdef', 'range', { rangeStart: 2, rangeEnd: 5 });
assert.strictEqual(rngSeg.units.map(function (u) { return u.text; }).join(''), 'cde');
var kwSeg = segmentation.segment('Build kinetic text with kinetic energy', 'keyword', { keyword: 'kinetic' });
assert.strictEqual(kwSeg.units.length, 2);
assert.strictEqual(kwSeg.tokens.map(function (t) { return t.text; }).join(''), 'Build kinetic text with kinetic energy');
console.log('PASS: Grapheme-aware Segmentation Engine (English, Telugu, Romanized Telugu, Emoji, Multiline, All 8 Scopes)');

// 2. Stagger Orders & Duration & Short-Clip Auto-Fit
var fwRanks = evaluator.computeOrderRanks(5, 'forward');
assert.deepStrictEqual(fwRanks, [0, 1, 2, 3, 4]);
var revRanks = evaluator.computeOrderRanks(5, 'reverse');
assert.deepStrictEqual(revRanks, [4, 3, 2, 1, 0]);
var coRanks = evaluator.computeOrderRanks(5, 'center-out');
assert.strictEqual(coRanks[2], 0, 'Center index 2 must fire first (rank 0) in 5-unit center-out');
assert(coRanks[0] > coRanks[1] && coRanks[4] > coRanks[3]);
var oiRanks = evaluator.computeOrderRanks(5, 'outside-in');
assert(oiRanks[0] < oiRanks[1] && oiRanks[4] < oiRanks[3] && oiRanks[2] === 4);
var rndA = evaluator.computeOrderRanks(12, 'random', 4242);
var rndB = evaluator.computeOrderRanks(12, 'random', 4242);
var rndC = evaluator.computeOrderRanks(12, 'random', 9999);
assert.deepStrictEqual(rndA, rndB, 'Random stagger order must be deterministic for same seed');
assert.notDeepStrictEqual(rndA, rndC, 'Different seeds must produce different shuffle orders');

registry.init();
var btw = registry.getById('blue-to-white-blur-reveal');
// 10 visible chars in "Text Motion" @ 40 ms stagger, 350 ms duration => 0.35 + 9 * 0.04 = 0.71 s
var tmCharPlan = evaluator.buildGranularPlan(registry.getById('letter-wave'), 'Text Motion', 'character', { duration: 0.35, staggerMs: 40 });
assert.strictEqual(tmCharPlan.segmentation.unitCount, 10);
near(tmCharPlan.totalDuration, 0.71, 0.005, 'Character total span calculation');
// Word mode @ 120 ms stagger -> 2 words: 0.35 + 1*0.12 = 0.47 s
var tmWordPlan = evaluator.buildGranularPlan(registry.getById('word-cascade'), 'Text Motion', 'word', { duration: 0.35, staggerMs: 120 });
assert.strictEqual(tmWordPlan.segmentation.unitCount, 2);
near(tmWordPlan.totalDuration, 0.47, 0.005);
// Short clip auto-scale warning protection
var shortPlan = evaluator.buildGranularPlan(btw, 'Very Long Headline Text Example', 'character', { duration: 0.6, staggerMs: 45 }, 1.0);
assert.strictEqual(shortPlan.totalDuration, 1.0);
assert(shortPlan.schedules[shortPlan.schedules.length - 1].endSec <= 1.01, 'All staggered units must finish inside short clip duration');
assert(shortPlan.warnings.some(function (w) { return w.indexOf('exceeded clip duration') !== -1; }), 'Short-clip auto-fit must emit explicit warning');
console.log('PASS: Stagger Engine (Orders, Determinism, Span Calculation & Short-Clip Protection)');

// 3. Caption Timing Integration (SRT vs JSON Word Timings, Romanized Telugu)
var sampleSrt = '1\n00:00:01,000 --> 00:00:02,500\nNuvvu chala baga';
var srtNoEst = captionTiming.parseSRT(sampleSrt, { allowEstimatedWords: false });
assert.strictEqual(srtNoEst.hasWordTimings, false, 'SRT must NEVER fabricate word timings unless explicitly opted in');
assert.strictEqual(srtNoEst.cues[0].text, 'Nuvvu chala baga', 'Must preserve Romanized Telugu verbatim');
var srtEst = captionTiming.parseSRT(sampleSrt, { allowEstimatedWords: true });
assert.strictEqual(srtEst.hasWordTimings, true);
assert.strictEqual(srtEst.words.length, 3);
assert.strictEqual(srtEst.words[0].estimated, true, 'Estimated SRT words must be explicitly flagged');

var jsonCap = captionTiming.parseWordTranscriptJSON(JSON.stringify({
  segments: [{
    id: 'c1',
    speaker: 'Host',
    words: [
      { word: 'Nuvvu', start: 0.2, end: 0.55, confidence: 0.96 },
      { word: 'Super', start: 0.6, end: 1.05, confidence: 0.99 }
    ]
  }]
}), 'Nuvvu Super');
assert.strictEqual(jsonCap.hasWordTimings, true);
assert.strictEqual(jsonCap.estimated, false);
assert.strictEqual(jsonCap.words[0].speaker, 'Host');
assert.strictEqual(jsonCap.words[1].startTime, 0.6);

var hormozi = registry.getById('hormozi-pop');
var hPlan = evaluator.buildGranularPlan(hormozi, 'Nuvvu Super', 'word', { captionTimings: jsonCap });
assert.strictEqual(hPlan.usingWordTimestamps, true);
var hMidW1 = evaluator.evaluateUnitAtTime(hPlan, 0, 0.35, hPlan.segmentation.units[0]);
var hMidW2Inactive = evaluator.evaluateUnitAtTime(hPlan, 1, 0.35, hPlan.segmentation.units[1]);
assert.strictEqual(hMidW1.color, '#FFD400', 'Active word must highlight #FFD400 during its timestamp');
assert.strictEqual(hMidW2Inactive.color, '#FFFFFF', 'Inactive word stays base color');

var karaoke = registry.getById('karaoke-glow');
var kPlanFallback = evaluator.buildGranularPlan(karaoke, 'Hello World', 'word', {});
assert(kPlanFallback.warnings.some(function (w) { return w.indexOf('No word-level caption timestamps') !== -1; }), 'Karaoke Glow must warn rather than faking speech sync');
console.log('PASS: Caption Timing Model (SRT non-fabrication, JSON timestamps, Hormozi Pop & Karaoke Glow)');

// 4. Phase 3 Procedural Accuracy: Scramble Determinism, Typewriter Speed, Wave Flow, Blue-to-White Char Color Transition
for (var p3i = 0; p3i < registry.PHASE3_IDS.length; p3i++) {
  var p3 = registry.getById(registry.PHASE3_IDS[p3i]);
  assert(p3 && schema.validate(p3).valid, 'Invalid Phase 3 preset: ' + registry.PHASE3_IDS[p3i]);
}
// Scramble decode preserves whitespace/punctuation & resolves identically per seed
var scr = registry.getById('scramble-decode');
var scrPlan1 = evaluator.buildGranularPlan(scr, 'Hi, UI!', 'character', { seed: 777, staggerMs: 45, duration: 0.35 });
var scrPlan2 = evaluator.buildGranularPlan(scr, 'Hi, UI!', 'character', { seed: 777, staggerMs: 45, duration: 0.35 });
var midS1 = evaluator.evaluateUnitAtTime(scrPlan1, 0, 0.1, scrPlan1.segmentation.units[0]);
var midS2 = evaluator.evaluateUnitAtTime(scrPlan2, 0, 0.1, scrPlan2.segmentation.units[0]);
assert.strictEqual(midS1.displayText, midS2.displayText, 'Scramble characters must be deterministic for same seed & time');
var punctMid = evaluator.evaluateUnitAtTime(scrPlan1, 2, 0.05, scrPlan1.segmentation.units[2]);
assert.strictEqual(punctMid.displayText, ',', 'Scramble Decode must preserve punctuation verbatim');
var endChar = evaluator.evaluateUnitAtTime(scrPlan1, 0, 1.5, scrPlan1.segmentation.units[0]);
assert.strictEqual(endChar.displayText, 'H', 'Scramble Decode must settle cleanly to original character');

// Typewriter 18 cps speed check
var tw = registry.getById('typewriter-erase');
var twPlan = evaluator.buildGranularPlan(tw, 'Text', 'character', { typingSpeed: 18 });
near(twPlan.staggerSec, 1 / 18, 0.002, '18 cps stagger step');
assert.strictEqual(evaluator.evaluateUnitAtTime(twPlan, 0, 0.0, twPlan.segmentation.units[0]).visible, true);
assert.strictEqual(evaluator.evaluateUnitAtTime(twPlan, 3, 0.05, twPlan.segmentation.units[3]).visible, false);
assert.strictEqual(evaluator.evaluateUnitAtTime(twPlan, 3, 0.30, twPlan.segmentation.units[3]).visible, true);

// Wave Flow sinusoidal formula check
var wf = registry.getById('wave-flow');
var wfPlan = evaluator.buildGranularPlan(wf, 'Wave', 'character', { amplitude: 20, frequency: 1.0, phaseOffset: 0.5 });
near(evaluator.evaluateUnitAtTime(wfPlan, 0, 0.25, wfPlan.segmentation.units[0]).posY, 20, 0.05, 'sin(pi/2) * 20 = +20');

// Blue-to-White Blur Reveal independent per-char transition
var btwCharPlan = evaluator.buildGranularPlan(btw, 'AB', 'character', { duration: 0.6, staggerMs: 45 });
var c0Start = evaluator.evaluateUnitAtTime(btwCharPlan, 0, 0.0, btwCharPlan.segmentation.units[0]);
var c1Start = evaluator.evaluateUnitAtTime(btwCharPlan, 1, 0.045, btwCharPlan.segmentation.units[1]);
assert.strictEqual(c0Start.color, '#2563EB');
assert.strictEqual(c1Start.color, '#2563EB', 'Char 2 starts blue cleanly at its stagger offset (45 ms)');
var c0End = evaluator.evaluateUnitAtTime(btwCharPlan, 0, 0.6, btwCharPlan.segmentation.units[0]);
assert.strictEqual(c0End.color, '#FFFFFF');
assert.strictEqual(c0End.blur, 0);
console.log('PASS: All 9 Phase 3 presets + Upgraded Phase 1/2 multi-unit evaluation');

// 5. After Effects Native Text Animator & Selector VM Tests (Preserving Existing Animators + Rollback)
function makeAeMockProp(name, matchName, initVal, opts) {
  opts = opts || {};
  var keys = [];
  var curVal = Array.isArray(initVal) ? initVal.slice() : initVal;
  return {
    name: name,
    matchName: matchName,
    canVaryOverTime: opts.kf !== false,
    dimensionsSeparated: false,
    propertyValueType: 1,
    expression: '',
    get value() { return Array.isArray(curVal) ? curVal.slice() : curVal; },
    set value(v) { curVal = Array.isArray(v) ? v.slice() : v; },
    get numKeys() { return keys.length; },
    setValue: function (v) { curVal = Array.isArray(v) ? v.slice() : v; },
    addKey: function (t) {
      if (opts.throwOnAddKey) throw new Error('Simulated AE keyframe write failure');
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - t) < 1e-6) return i + 1;
      keys.push({ t: t, v: curVal, inT: 0, outT: 0 });
      keys.sort(function (a, b) { return a.t - b.t; });
      for (var j = 0; j < keys.length; j++) if (Math.abs(keys[j].t - t) < 1e-6) return j + 1;
      return keys.length;
    },
    setValueAtKey: function (idx, v) { keys[idx - 1].v = Array.isArray(v) ? v.slice() : v; },
    keyTime: function (idx) { return keys[idx - 1].t; },
    keyValue: function (idx) { return keys[idx - 1].v; },
    keyInInterpolationType: function (idx) { return keys[idx - 1].inT; },
    keyOutInterpolationType: function (idx) { return keys[idx - 1].outT; },
    setInterpolationTypeAtKey: function (idx, a, b) { keys[idx - 1].inT = a; keys[idx - 1].outT = b; },
    removeKey: function (idx) { keys.splice(idx - 1, 1); }
  };
}

function makeAeGroup(name, matchName, initialProps, factoryFn, denyMatchName) {
  var list = (initialProps || []).slice();
  return {
    name: name,
    matchName: matchName,
    get numProperties() { return list.length; },
    property: function (key) {
      if (typeof key === 'number') return list[key - 1] || null;
      for (var i = 0; i < list.length; i++) if (list[i].matchName === key || list[i].name === key) return list[i];
      return null;
    },
    canAddProperty: function (mn) { return mn !== denyMatchName; },
    addProperty: function (mn) {
      if (mn === denyMatchName) throw new Error('canAddProperty false for ' + mn);
      var obj = factoryFn(mn);
      obj.remove = function () {
        var idx = list.indexOf(obj);
        if (idx !== -1) list.splice(idx, 1);
      };
      list.push(obj);
      return obj;
    }
  };
}

function createAePhase3Sandbox(opts) {
  opts = opts || {};
  var aeJsx = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
  function FakeTextLayer() {}
  function FakeCompItem() {}
  function FakeShape() { this.vertices = []; this.closed = false; }

  var userAnimator = makeAeGroup('User Custom Animator', 'ADBE Text Animator', [], function () { return null; });
  var animatorsGroup = makeAeGroup('Animators', 'ADBE Text Animators', opts.withUserAnimator ? [userAnimator] : [], function (mn) {
    if (mn !== 'ADBE Text Animator') return null;
    var animProps = makeAeGroup('Properties', 'ADBE Text Animator Properties', [], function (pMn) {
      return makeAeMockProp(pMn, pMn, [0, 0, 0]);
    }, opts.denyTextPropMatchName);
    var selsGroup = makeAeGroup('Selectors', 'ADBE Text Selectors', [], function (sMn) {
      if (sMn === 'ADBE Text Expressible Selector') {
        return makeAeGroup('Expression Selector', sMn, [
          makeAeMockProp('Based On', 'ADBE Text Expressible Based On', 2, { kf: false }),
          makeAeMockProp('Amount', 'ADBE Text Expressible Amount', 100)
        ]);
      }
      var adv = makeAeGroup('Advanced', 'ADBE Text Range Advanced', [
        makeAeMockProp('Units', 'ADBE Text Range Units', 1, { kf: false }),
        makeAeMockProp('Based On', 'ADBE Text Range Type2', 2, { kf: false }),
        makeAeMockProp('Shape', 'ADBE Text Range Shape', 2, { kf: false }),
        makeAeMockProp('Smoothness', 'ADBE Text Smoothness', 100),
        makeAeMockProp('Randomize Order', 'ADBE Text Randomize Order', 0, { kf: false }),
        makeAeMockProp('Random Seed', 'ADBE Text Random Seed', 0, { kf: false })
      ]);
      return makeAeGroup('Range Selector', sMn, [
        makeAeMockProp('Start', 'ADBE Text Percent Start', 0, { throwOnAddKey: opts.failSelectorKey }),
        makeAeMockProp('End', 'ADBE Text Percent End', 100, { throwOnAddKey: opts.failSelectorKey }),
        makeAeMockProp('Offset', 'ADBE Text Percent Offset', 0, { throwOnAddKey: opts.failSelectorKey }),
        adv
      ]);
    });
    return makeAeGroup('Animator', 'ADBE Text Animator', [animProps, selsGroup]);
  });

  var fxParade = makeAeGroup('Effects', 'ADBE Effect Parade', [], function (mn) {
    if (mn === 'ADBE Gaussian Blur 2') {
      return makeAeGroup('Gaussian Blur', mn, [makeAeMockProp('Blurriness', 'ADBE Gaussian Blur 2-0001', 0), makeAeMockProp('Repeat Edge Pixels', 'ADBE Gaussian Blur 2-0003', 1, { kf: false })]);
    }
    return makeAeGroup(mn, mn, []);
  });
  var maskParade = makeAeGroup('Masks', 'ADBE Mask Parade', [], function () {
    return makeAeGroup('Mask', 'ADBE Mask Atom', [makeAeMockProp('Mask Path', 'ADBE Mask Shape', new FakeShape()), makeAeMockProp('Mask Feather', 'ADBE Mask Feather', [0, 0])]);
  });
  var tfGroup = makeAeGroup('Transform', 'ADBE Transform Group', [
    makeAeMockProp('Anchor Point', 'ADBE Anchor Point', [0, 0, 0]),
    makeAeMockProp('Position', 'ADBE Position', [960, 540, 0]),
    makeAeMockProp('Scale', 'ADBE Scale', [100, 100, 100]),
    makeAeMockProp('Rotation', 'ADBE Rotate Z', 0),
    makeAeMockProp('Opacity', 'ADBE Opacity', 100)
  ]);
  var srcDocProp = makeAeMockProp('Source Text', 'ADBE Text Document', { text: opts.sourceText || 'Text Motion' }, { kf: false });
  if (opts.existingSourceExpr) srcDocProp.expression = opts.existingSourceExpr;
  var textProps = makeAeGroup('Text', 'ADBE Text Properties', [srcDocProp, animatorsGroup]);

  var layer = new FakeTextLayer();
  layer.name = 'AE TextLayer';
  layer.inPoint = 1.0;
  layer.outPoint = 6.0;
  layer.sourceRectAtTime = function () { return { left: -200, top: -40, width: 400, height: 80 }; };
  layer.property = function (mn) {
    if (mn === 'ADBE Transform Group') return tfGroup;
    if (mn === 'ADBE Effect Parade') return fxParade;
    if (mn === 'ADBE Mask Parade') return maskParade;
    if (mn === 'ADBE Text Properties') return textProps;
    return null;
  };
  var comp = new FakeCompItem();
  comp.name = 'AE Comp';
  comp.width = 1920; comp.height = 1080; comp.duration = 10; comp.frameRate = 30;
  comp.selectedLayers = [layer];

  var sandbox = {
    $: {}, TextLayer: FakeTextLayer, CompItem: FakeCompItem, Shape: FakeShape,
    KeyframeInterpolationType: { LINEAR: 1, BEZIER: 2, HOLD: 3 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    ParagraphJustification: { CENTER_JUSTIFY: 1 }, PropertyValueType: { NO_VALUE: 0 },
    Folder: { myDocuments: { fsName: rootDir } }, File: function (p) { this.fsName = p; this.exists = false; },
    app: { version: '23.0', beginUndoGroup: function () {}, endUndoGroup: function () {}, project: { activeItem: comp } },
    JSON: JSON, Math: Math, Number: Number, String: String, Array: Array, Object: Object, Error: Error, isFinite: isFinite, parseInt: parseInt, isNaN: isNaN
  };
  vm.createContext(sandbox);
  vm.runInContext(aeJsx, sandbox);
  return { sandbox: sandbox, animatorsGroup: animatorsGroup, fxParade: fxParade, tfGroup: tfGroup, srcDocProp: srcDocProp };
}

// 5a. Word Cascade with User Animator preservation
var aeCtx = createAePhase3Sandbox({ withUserAnimator: true, sourceText: 'Text Motion' });
var wcGen = keyframeGen.generate(registry.getById('word-cascade'), { scope: 'word', duration: 0.35, staggerMs: 80, order: 'reverse' }, { hostId: 'AEFT', fps: 30, clipDurationSec: 5.0, sourceText: 'Text Motion' });
assert(wcGen.aeAnimatorPlan && wcGen.aeAnimatorPlan.animators.length === 1);
var wcApply = JSON.parse(aeCtx.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: wcGen })));
assert.strictEqual(wcApply.ok, true, 'AE Word Cascade apply failed: ' + JSON.stringify(wcApply));
assert.strictEqual(wcApply.details[0].textPreserved, true);
assert.strictEqual(aeCtx.animatorsGroup.property(1).name, 'User Custom Animator', 'Existing user animator must NEVER be deleted on Replace');
assert.strictEqual(aeCtx.animatorsGroup.numProperties, 2);

// Re-applying in Replace mode replaces TM_ animator while preserving User Custom Animator
var lwGen = keyframeGen.generate(registry.getById('letter-wave'), { scope: 'character', order: 'center-out', staggerMs: 35 }, { hostId: 'AEFT', fps: 30, clipDurationSec: 5.0, sourceText: 'Text Motion' });
var lwApply = JSON.parse(aeCtx.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: lwGen })));
assert.strictEqual(lwApply.ok, true);
assert.strictEqual(lwApply.details[0].animated.indexOf('selector.expressible') !== -1, true, 'Center-out must use Expressible Selector on AE');
assert.strictEqual(aeCtx.animatorsGroup.numProperties, 2, 'Old TM_ animator must be replaced while preserving user animator');

// 5b. Blue-to-White Blur Reveal Character mode with ADBE Text Blur unsupported fallback + Rollback test
var aeBlurFallback = createAePhase3Sandbox({ denyTextPropMatchName: 'ADBE Text Blur', sourceText: 'Hello' });
var btwAeGen = keyframeGen.generate(btw, { scope: 'character', staggerMs: 45 }, { hostId: 'AEFT', fps: 30, clipDurationSec: 4.0, sourceText: 'Hello' });
var btwAeRes = JSON.parse(aeBlurFallback.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: btwAeGen })));
assert.strictEqual(btwAeRes.ok, true);
assert(btwAeRes.details[0].animated.indexOf('animator.fillColor') !== -1);
assert(btwAeRes.details[0].partialNotices.some(function (n) { return n.indexOf('ADBE Gaussian Blur 2 fallback') !== -1; }));
assert.strictEqual(aeBlurFallback.fxParade.numProperties, 1, 'Fallback layer blur effect must be inserted cleanly');

// Failed selector write rolls back newly added TM_ animator cleanly
var aeFail = createAePhase3Sandbox({ withUserAnimator: true, failSelectorKey: true });
var failRes = JSON.parse(aeFail.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: wcGen })));
assert.strictEqual(failRes.ok, false);
assert.strictEqual(aeFail.animatorsGroup.numProperties, 1, 'Rollback must remove failed newly added TM_ animator and preserve User Custom Animator');

// Scramble Decode existing user expression conflict check in combine mode vs replace + rollback
var aeScr = createAePhase3Sandbox({ existingSourceExpr: 'value.toUpperCase()', sourceText: 'Decode' });
var scrGenAe = keyframeGen.generate(scr, { scope: 'character', seed: 1337 }, { hostId: 'AEFT', fps: 30, clipDurationSec: 4.0, sourceText: 'Decode' });
var scrCombineFail = JSON.parse(aeScr.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'combine', plan: scrGenAe })));
assert.strictEqual(scrCombineFail.ok, false);
assert(scrCombineFail.message.indexOf('EXPRESSION_CONFLICT') !== -1, 'Must protect existing Source Text expression in Add mode');
assert.strictEqual(aeScr.srcDocProp.expression, 'value.toUpperCase()', 'Failed scramble must restore existing expression cleanly');
console.log('PASS: After Effects Native Text Animators, Expressible Selectors, Expression Safety & Rollback');

// 6. Premiere Pro Capability Gating + Multi-Clip Inspection / Confirmation / Typography Preservation / Rollback
// Gate tests
var pproTwCap = capabilities.validatePresetForHost(tw, 'character', 'PPRO', { pproStrategy: 'whole-graphic' });
assert.strictEqual(pproTwCap.executable, false, 'PPRO must NOT fake character typewriter via whole-graphic keyframes');
var pproMogrtNoFile = capabilities.validatePresetForHost(tw, 'character', 'PPRO', { pproStrategy: 'mogrt' });
assert.strictEqual(pproMogrtNoFile.executable, false);
var pproMogrtOk = capabilities.validatePresetForHost(registry.getById('word-cascade'), 'word', 'PPRO', { pproStrategy: 'mogrt', mogrtFile: 'word-cascade.mogrt' });
assert.strictEqual(pproMogrtOk.executable, true);
assert.strictEqual(pproMogrtOk.executionIndicator, 'MOGRT');
var pproTwAeOnly = capabilities.validatePresetForHost(tw, 'character', 'PPRO', { pproStrategy: 'mogrt', mogrtFile: 'typewriter.mogrt' });
assert.strictEqual(pproTwAeOnly.executable, false, 'AE-only typewriter-erase must be gated out on Premiere Pro');
var pproMultiOk = capabilities.validatePresetForHost(registry.getById('word-cascade'), 'word', 'PPRO', { pproStrategy: 'multi-clip' });
assert.strictEqual(pproMultiOk.executable, true);
assert.strictEqual(pproMultiOk.executionIndicator, 'Multi-Clip');

// Premiere Multi-Clip Split Sandbox (valid JSON Source Text vs opaque binary refusal)
function makePproSplitSandbox(isBinaryText, failOnUnitIdx) {
  var pproJsx = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  function mkProp(dn, mn, v) {
    var cur = v;
    return { displayName: dn, matchName: mn, areKeyframesSupported: function () { return false; }, isTimeVarying: function () { return false; }, getValue: function () { return cur; }, setValue: function (nv) { cur = nv; } };
  }
  var origClip = {
    name: 'OrigTitle',
    mediaType: 'Video',
    nodeId: 'orig-1',
    start: { seconds: 0 },
    end: { seconds: 4 },
    inPoint: { seconds: 0 },
    outPoint: { seconds: 4 },
    projectItem: { name: 'GraphicProjItem' },
    components: {
      numItems: 1,
      0: {
        displayName: 'Text',
        matchName: 'AE.PR Text',
        properties: {
          numItems: 1,
          0: mkProp('Source Text', 'Source Text', isBinaryText ? '\x00BINARY_BLOB\x01' : JSON.stringify({ textEditValue: 'One Two', font: 'Arial-BoldMT', fontSize: 72 }))
        }
      }
    }
  };

  function makeTrack(idx, initClips) {
    var list = (initClips || []).slice();
    return {
      isLocked: function () { return false; },
      clips: {
        get numItems() { return list.length; }
      },
      _list: list,
      overwriteClip: function (projItem, tSec) {
        if (failOnUnitIdx !== undefined && idx === failOnUnitIdx) return;
        var cloned = {
          name: 'Split_' + idx,
          mediaType: 'Video',
          nodeId: 'split-' + idx + '-' + list.length,
          start: { seconds: tSec },
          end: { seconds: 4 },
          components: {
            numItems: 1,
            0: {
              displayName: 'Text',
              matchName: 'AE.PR Text',
              properties: { numItems: 1, 0: mkProp('Source Text', 'Source Text', origClip.components[0].properties[0].getValue()) }
            }
          },
          remove: function () {
            var pos = list.indexOf(cloned);
            if (pos !== -1) list.splice(pos, 1);
          }
        };
        list.push(cloned);
      }
    };
  }

  var trk0 = makeTrack(0, [origClip]);
  trk0.clips[0] = origClip;
  var trk1 = makeTrack(1, []);
  var trk2 = makeTrack(2, []);
  var trk3 = makeTrack(3, []);
  // Keep indexed accessor synced dynamically via Proxy on clips
  [trk0, trk1, trk2, trk3].forEach(function (trk) {
    var raw = trk._list;
    trk.clips = new Proxy(raw, {
      get: function (target, prop) {
        if (prop === 'numItems') return target.length;
        return target[prop];
      }
    });
  });

  var sandbox = {
    $: {}, Time: function () { this.seconds = 0; }, Folder: { myDocuments: { fsName: rootDir } }, File: function (p) { this.fsName = p; this.exists = false; },
    app: {
      version: '23.6.0', enableQE: function () {},
      project: {
        activeSequence: {
          name: 'Seq', frameSizeHorizontal: 1920, frameSizeVertical: 1080,
          getSettings: function () { return { videoFrameRate: { seconds: 1 / 30 } }; },
          getSelection: function () { return [origClip]; },
          videoTracks: { numTracks: 4, 0: trk0, 1: trk1, 2: trk2, 3: trk3 }
        }
      }
    },
    JSON: JSON, Math: Math, Number: Number, String: String, Array: Array, Object: Object, Error: Error, isFinite: isFinite, parseInt: parseInt, decodeURI: decodeURI
  };
  vm.createContext(sandbox);
  vm.runInContext(pproJsx, sandbox);
  return { sandbox: sandbox, origClip: origClip, trk1: trk1, trk2: trk2 };
}

// Binary Source Text refuses multi-clip split cleanly
var binSplit = makePproSplitSandbox(true);
var binInsp = JSON.parse(binSplit.sandbox.$._TMN_.inspectSplitCapability(JSON.stringify({ expectedClipCount: 2 })));
assert.strictEqual(binInsp.supported, false);
assert(binInsp.limitation.indexOf('binary') !== -1);

// JSON Source Text enforces confirmation, then splits cleanly preserving orig typography & clip
var jsonSplit = makePproSplitSandbox(false);
var splitNoConfirm = JSON.parse(jsonSplit.sandbox.$._TMN_.executeMultiClipSplit(JSON.stringify({ units: [{ text: 'One', delaySec: 0 }, { text: 'Two', delaySec: 0.08 }], confirmed: false })));
assert.strictEqual(splitNoConfirm.ok, false);
assert.strictEqual(splitNoConfirm.code, 'CONFIRMATION_REQUIRED');

var splitOk = JSON.parse(jsonSplit.sandbox.$._TMN_.executeMultiClipSplit(JSON.stringify({ units: [{ text: 'One', delaySec: 0 }, { text: 'Two', delaySec: 0.08 }], confirmed: true })));
assert.strictEqual(splitOk.ok, true);
assert.strictEqual(splitOk.createdCount, 2);
var firstCloneJson = JSON.parse(jsonSplit.trk1.clips[0].components[0].properties[0].getValue());
assert.strictEqual(firstCloneJson.textEditValue, 'One');
assert.strictEqual(firstCloneJson.font, 'Arial-BoldMT', 'Original font metadata must be preserved on split clips');
assert.strictEqual(firstCloneJson.fontSize, 72, 'Original font size must be preserved on split clips');
assert.strictEqual(JSON.parse(jsonSplit.origClip.components[0].properties[0].getValue()).textEditValue, 'One Two', 'Original graphic clip text must remain untouched');

// Rollback removes partial created clips when unit 2 insert fails
var failSplit = makePproSplitSandbox(false, 2);
var failSplitRes = JSON.parse(failSplit.sandbox.$._TMN_.executeMultiClipSplit(JSON.stringify({ units: [{ text: 'One', delaySec: 0 }, { text: 'Two', delaySec: 0.08 }], confirmed: true })));
assert.strictEqual(failSplitRes.ok, false);
assert.strictEqual(failSplit.trk1._list.length, 0, 'Multi-clip rollback must remove created clip #1 when clip #2 fails');
console.log('PASS: Premiere Multi-Clip Split Confirmation, Binary Guard, Typography Preservation & Rollback');

// 7. DOM Unit Preview Parity + Controller Transactional Flow
function makeFakeEl(tag) {
  var ch = [];
  var el = {
    tagName: tag || 'DIV', style: {}, className: '', hidden: false, textContent: '', value: '', parentNode: null,
    children: ch,
    classList: { toggle: function () {}, add: function () {}, remove: function () {} },
    addEventListener: function () {}, setAttribute: function () {},
    appendChild: function (c) { c.parentNode = el; ch.push(c); return c; },
    insertBefore: function (n) { n.parentNode = el; ch.push(n); return n; },
    querySelectorAll: function () { return []; }
  };
  return el;
}
var domMap = {
  'tm-stage': makeFakeEl('DIV'), 'tm-preview-copy': makeFakeEl('SPAN'),
  'tm-stage-progress-bar': makeFakeEl('DIV'), 'tm-preview-mode': makeFakeEl('SPAN'),
  'tm-preview-play': makeFakeEl('BUTTON'), 'tm-preview-restart': makeFakeEl('BUTTON')
};
domMap['tm-stage'].appendChild(domMap['tm-preview-copy']);
global.document = { hidden: false, getElementById: function (id) { return domMap[id] || null; }, createElement: makeFakeEl, addEventListener: function () {} };
global.performance = { now: function () { return 1000; } };
var rafFn = null;
global.requestAnimationFrame = function (fn) { rafFn = fn; return 1; };
global.cancelAnimationFrame = function () { rafFn = null; };
require(path.join(extDir, 'js', 'services', 'preview-renderer.js'));

global.TM.preview.init();
global.TM.preview.setText('తెలుగు Ok');
global.TM.preview.playPreset(btw, { scope: 'character', phase: 'in', duration: 0.6, staggerMs: 45 });
assert(rafFn);
rafFn(1000);
var spanChildren = domMap['tm-preview-copy'].children.filter(function (c) { return c.className === 'tm-unit'; });
assert.strictEqual(spanChildren.length, 5, 'Telugu+English preview must create 5 reusable unit spans without tearing Telugu clusters');
assert.strictEqual(spanChildren[0].textContent, 'తె');
assert.strictEqual(spanChildren[0].style.color, '#2563EB', 'First Telugu cluster span starts #2563EB');

// Reuse check: playing next frame does NOT recreate spans
var firstSpanRef = spanChildren[0];
rafFn(1600);
assert.strictEqual(domMap['tm-preview-copy'].children[0], firstSpanRef, 'Preview must reuse unit spans on rAF ticks without DOM churn');
console.log('PASS: Preview Renderer (Telugu grapheme spans, color/transform parity, zero per-frame DOM churn)');

// 8. Performance Benchmarks (Section 3.11: 10, 50, 100, 250, 500 characters)
var lengths = [10, 50, 100, 250, 500];
var perfRows = [];
for (var bi = 0; bi < lengths.length; bi++) {
  var L = lengths[bi];
  var txt = '';
  while (txt.length < L) txt += 'TextMotion ';
  txt = txt.slice(0, L);
  segmentation.clearCache();

  var t0 = process.hrtime.bigint();
  var gPlan = evaluator.buildGranularPlan(btw, txt, 'character', { duration: 0.6, staggerMs: 25 });
  var evalSum = 0;
  // Simulate 30 frames of unit evaluation across all animatable units
  for (var f = 0; f < 30; f++) {
    var tf = (f / 29) * gPlan.totalDuration;
    for (var u = 0; u < gPlan.schedules.length; u++) {
      evalSum += evaluator.evaluateUnitAtTime(gPlan, u, tf, gPlan.segmentation.units[u]).opacity;
    }
  }
  var aePlan = keyframeGen.generate(btw, { scope: 'character', duration: 0.6, staggerMs: 25 }, { hostId: 'AEFT', fps: 30, sourceText: txt });
  var elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
  assert(evalSum >= 0 && aePlan.aeAnimatorPlan, 'Benchmark validation failed at ' + L);
  assert(elapsedMs < 250, 'Performance regression for ' + L + ' chars: ' + elapsedMs.toFixed(2) + 'ms');
  perfRows.push(L + ' chars (' + gPlan.segmentation.unitCount + ' units, 30 frames + plan): ' + elapsedMs.toFixed(2) + ' ms');
}
console.log('BENCHMARKS (3.11):\n  ' + perfRows.join('\n  '));
console.log('ALL PHASE 3 TEXT ANIMATION TESTS PASSED');
