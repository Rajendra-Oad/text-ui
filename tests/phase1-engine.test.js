'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

// 1. Load Phase 1 JS Engine Modules into shared global context
global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

function near(a, b, tol, msg) {
  tol = tol || 1e-6;
  assert(Math.abs(a - b) <= tol, (msg || '') + ' expected ~' + b + ', got ' + a);
}

console.log('--- Running Phase 1 Engine Tests ---');

// Test 1: All 16 easing curves boundary & shape invariants
var curveCases = [
  'linear', 'easeIn', 'easeOut', 'easeInOut',
  'sineIn', 'sineOut', 'sineInOut',
  'quadIn', 'quadOut', 'quadInOut',
  'cubicIn', 'cubicOut', 'cubicInOut',
  'quartIn', 'quartOut', 'quartInOut',
  'quintIn', 'quintOut', 'quintInOut',
  'expoIn', 'expoOut', 'expoInOut',
  'circIn', 'circOut', 'circInOut',
  'backIn', 'backOut', 'backInOut',
  'elasticIn', 'elasticOut', 'elasticInOut',
  'bounceIn', 'bounceOut', 'bounceInOut',
  'spring',
  { type: 'cubicBezier', bezier: [0.42, 0, 0.58, 1] }
];
for (var i = 0; i < curveCases.length; i++) {
  var c = curveCases[i];
  assert.strictEqual(easing.evaluate(c, 0), 0, 'f(0) must be 0 for ' + JSON.stringify(c));
  assert.strictEqual(easing.evaluate(c, 1), 1, 'f(1) must be 1 for ' + JSON.stringify(c));
  var mid = easing.evaluate(c, 0.5);
  assert(isFinite(mid), 'f(0.5) must be finite for ' + JSON.stringify(c));
}
assert(easing.evaluate('backOut', 0.6) > 1.0, 'backOut must overshoot > 1.0');
near(easing.evaluate({ type: 'cubicBezier', bezier: [0.42, 0, 0.58, 1] }, 0.5), 0.5, 1e-4, 'symmetric ease-in-out at 0.5');
assert.notStrictEqual(
  easing.evaluate({ type: 'spring', springStrength: 320, damping: 8 }, 0.35),
  easing.evaluate({ type: 'spring', springStrength: 100, damping: 20 }, 0.35),
  'spring parameters must affect curve'
);

// Test 2: Adaptive sampling invariants
var linSamples = easing.sampleAdaptive('linear', function (x) { return x * 100; }, 0.6, 30, { simpleLinear: true });
assert.strictEqual(linSamples.length, 2, 'simple linear should emit exactly 2 keyframes');
var springSamples = easing.sampleAdaptive('spring', function (x) { return x * 100; }, 0.8, 29.97, {});
assert(springSamples.length >= 6 && springSamples.length <= 32, 'spring adaptive sample count bounded: ' + springSamples.length);
assert.strictEqual(springSamples[0].t, 0);
assert.strictEqual(springSamples[0].v, 0);
assert.strictEqual(springSamples[springSamples.length - 1].t, 1);
assert.strictEqual(springSamples[springSamples.length - 1].v, 100);
console.log('PASS: Easing engine (16 families + adaptive sampling)');

// Test 3: Schema & Registry validation for all 7 Phase 1 presets + legacy presets
registry.init();
var allPresets = registry.getAll('PPRO');
assert(allPresets.length >= 30, 'Expected Phase 1 + legacy presets registered, got ' + allPresets.length);
for (i = 0; i < registry.PHASE1_IDS.length; i++) {
  var pid = registry.PHASE1_IDS[i];
  var p = registry.getById(pid);
  assert(p, 'Missing Phase 1 preset: ' + pid);
  var valRes = schema.validate(p);
  assert(valRes.valid, 'Invalid preset ' + pid + ': ' + valRes.errors.join(', '));
  var cap = capabilities.validatePresetForHost(p, 'full', 'PPRO');
  assert(cap.executable, 'Phase 1 preset must be executable on PPRO: ' + pid);
}
for (i = 0; i < allPresets.length; i++) {
  var vr = schema.validate(allPresets[i]);
  assert(vr.valid, 'Invalid registered preset ' + allPresets[i].id + ': ' + vr.errors.join(', '));
}
console.log('PASS: Preset schema & Animation Registry (' + allPresets.length + ' presets validated)');

// Test 4: Keyframe generation across all 8 frame rates & short-clip phase protection
var fpsList = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
var popPreset = registry.getById('pop-and-drop');
for (i = 0; i < fpsList.length; i++) {
  var gen = keyframeGen.generate(popPreset, { phase: 'in-out', duration: 0.45, intensity: 100 }, {
    hostId: 'PPRO',
    fps: fpsList[i],
    clipDurationSec: 3.0,
    frameWidth: 1920,
    frameHeight: 1080
  });
  assert(gen.tracks.scale && gen.tracks.scale.length >= 3, 'Pop & Drop scale keys generated at ' + fpsList[i]);
  assert(gen.tracks.posY && gen.tracks.posY.length >= 2, 'Pop & Drop out posY keys generated at ' + fpsList[i]);
  assert(gen.tracks.opacity && gen.tracks.opacity.length >= 4, 'Pop & Drop in-out opacity keys generated at ' + fpsList[i]);
  near(gen.tracks.scale[0].value, 0, 1e-3, 'Pop & Drop starts at scale 0');
  near(gen.tracks.opacity[0].value, 0, 1e-3, 'Pop & Drop starts at opacity 0');
  near(gen.tracks.opacity[gen.tracks.opacity.length - 1].value, 0, 1e-3, 'Pop & Drop ends at opacity 0 in out phase');
}

// Short clip protection test (0.5s clip with 0.45s In + 0.45s Out -> must warn & never overlap!)
var shortGen = keyframeGen.generate(popPreset, { phase: 'in-out', duration: 0.45, delay: 0.2 }, {
  hostId: 'PPRO',
  fps: 30,
  clipDurationSec: 0.5,
  frameWidth: 1920,
  frameHeight: 1080
});
assert(shortGen.warnings.length > 0, 'Short clip must emit timing warning');
assert(shortGen.plan.windows.length === 2, 'In-Out must keep 2 windows');
assert(shortGen.plan.windows[0].endSec <= shortGen.plan.windows[1].startSec, 'In and Out phases must never overlap');

// AE native Bezier test
var slowRise = registry.getById('slow-rise');
var aeGen = keyframeGen.generate(slowRise, { phase: 'in', duration: 0.9 }, {
  hostId: 'AEFT',
  fps: 23.976,
  clipDurationSec: 4.0,
  frameWidth: 1920,
  frameHeight: 1080
});
assert.strictEqual(aeGen.tracks.posY.length, 2, 'AE 2-stop Bezier curve should emit 2 native Bezier keys');
assert.strictEqual(aeGen.tracks.posY[0].interpolation, 'bezier');
assert(aeGen.tracks.posY[0].bezier.length === 4);
console.log('PASS: Keyframe Generator (8 framerates, short-clip non-overlap, AE Bezier)');

// Test 5: Shared Evaluator matches Keyframe Generator boundary values
var evalStart = evaluator.evaluateAtTime(shortGen.plan, 0);
var evalEnd = evaluator.evaluateAtTime(shortGen.plan, shortGen.totalDuration);
near(evalStart.scaleX, 0, 1e-3);
near(evalEnd.opacity, 0, 1e-3);
console.log('PASS: Shared Animation Evaluator parity');

// Test 6: Mocked ExtendScript VM tests for Premiere Pro & After Effects adapters
function createMockPProProp(initialVal, supportsKf, failOnCallCount) {
  var timeVarying = false;
  var value = Array.isArray(initialVal) ? initialVal.slice() : initialVal;
  var keys = [];
  var writeCalls = 0;

  return {
    displayName: '',
    matchName: '',
    areKeyframesSupported: function () { return supportsKf !== false; },
    isTimeVarying: function () { return timeVarying; },
    setTimeVarying: function (v) { timeVarying = !!v; if (!timeVarying) keys = []; },
    getValue: function () { return Array.isArray(value) ? value.slice() : value; },
    setValue: function (v) { value = Array.isArray(v) ? v.slice() : v; },
    getKeys: function () { return keys.map(function (k) { return { seconds: k.sec }; }); },
    addKey: function (t) {
      var sec = typeof t === 'number' ? t : t.seconds;
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].sec - sec) < 1e-6) return;
      }
      keys.push({ sec: sec, val: value, interp: 0 });
      keys.sort(function (a, b) { return a.sec - b.sec; });
    },
    setValueAtKey: function (t, v) {
      writeCalls++;
      if (failOnCallCount && writeCalls >= failOnCallCount) {
        throw new Error('Simulated Premiere key write failure');
      }
      var sec = typeof t === 'number' ? t : t.seconds;
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].sec - sec) < 1e-6) {
          keys[i].val = Array.isArray(v) ? v.slice() : v;
          return;
        }
      }
    },
    getValueAtKey: function (t) {
      var sec = typeof t === 'number' ? t : t.seconds;
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].sec - sec) < 1e-6) return Array.isArray(keys[i].val) ? keys[i].val.slice() : keys[i].val;
      }
      return undefined;
    },
    removeKey: function (t) {
      var sec = typeof t === 'number' ? t : t.seconds;
      keys = keys.filter(function (k) { return Math.abs(k.sec - sec) >= 1e-6; });
    },
    setInterpolationTypeAtKey: function (t, code) {
      var sec = typeof t === 'number' ? t : t.seconds;
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].sec - sec) < 1e-6) keys[i].interp = code;
      }
    }
  };
}

function makeMockPProClip(failOpacityWrite) {
  var motionPos = createMockPProProp([0.5, 0.5]); motionPos.displayName = 'Position';
  var motionScale = createMockPProProp(100); motionScale.displayName = 'Scale';
  var motionRot = createMockPProProp(0); motionRot.displayName = 'Rotation';
  var vecPos = createMockPProProp([0.5, 0.8]); vecPos.displayName = 'Position';
  var vecScale = createMockPProProp(100); vecScale.displayName = 'Scale';
  var vecRot = createMockPProProp(0); vecRot.displayName = 'Rotation';
  var vecUniform = createMockPProProp(true); vecUniform.displayName = 'Uniform Scale';
  var vecScaleW = createMockPProProp(100); vecScaleW.displayName = 'Scale Width';
  var opProp = createMockPProProp(100, true, failOpacityWrite ? 1 : 0); opProp.displayName = 'Opacity';
  var srcTextProp = createMockPProProp(JSON.stringify({ textEditValue: 'Hello Text Motion' })); srcTextProp.displayName = 'Source Text';

  var comps = [
    { displayName: 'Text', matchName: 'AE.ADBE GraphicText', properties: Object.assign([srcTextProp], { numItems: 1 }) },
    { displayName: 'Vector Motion', matchName: 'AE.ADBE VectorMotion', properties: Object.assign([vecPos, vecScale, vecScaleW, vecUniform, vecRot], { numItems: 5 }) },
    { displayName: 'Motion', matchName: 'AE.ADBE Motion', properties: Object.assign([motionPos, motionScale, motionRot], { numItems: 3 }) },
    { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: Object.assign([opProp], { numItems: 1 }) }
  ];
  comps.numItems = comps.length;

  return {
    name: 'Title Graphic 01',
    mediaType: 'Video',
    inPoint: { seconds: 0 },
    outPoint: { seconds: 4 },
    start: { seconds: 10 },
    end: { seconds: 14 },
    components: comps,
    _refs: { motionPos: motionPos, vecPos: vecPos, vecScale: vecScale, opProp: opProp }
  };
}

function runPProInMock(clip) {
  var pproSrc = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  var sandbox = {
    $: {},
    Time: function () { this.seconds = 0; },
    Folder: function (p) { this.fsName = p; this.exists = true; this.create = function () {}; this.getFiles = function () { return []; }; },
    File: function (p) { this.fsName = p; this.exists = false; },
    app: {
      version: '23.6.0',
      project: {
        activeSequence: {
          name: 'Seq 1080p',
          frameSizeHorizontal: 1920,
          frameSizeVertical: 1080,
          getSettings: function () { return { videoFrameRate: { seconds: 1001 / 30000 } }; },
          getSelection: function () { return clip ? [clip] : []; }
        }
      }
    }
  };
  sandbox.Folder.myDocuments = { fsName: 'C:/Users/Test/Documents' };
  vm.createContext(sandbox);
  vm.runInContext(pproSrc, sandbox);
  return sandbox;
}

var graphicClip = makeMockPProClip(false);
var pproVm = runPProInMock(graphicClip);
var selRes = JSON.parse(pproVm.$._TMN_.getSelection());
assert.strictEqual(selRes.ok, true);
assert.strictEqual(selRes.clipType, 'graphic');
assert.strictEqual(selRes.hasVectorMotion, true);
assert.strictEqual(selRes.text.text, 'Hello Text Motion');
near(selRes.fps, 29.97, 0.01);

// Apply all 7 Phase 1 presets in Premiere mock VM
for (i = 0; i < registry.PHASE1_IDS.length; i++) {
  var pObj = registry.getById(registry.PHASE1_IDS[i]);
  var gPlan = keyframeGen.generate(pObj, { phase: pObj.defaultPhase, duration: pObj.defaultDuration }, {
    hostId: 'PPRO', fps: 29.97, clipDurationSec: 4.0, frameWidth: 1920, frameHeight: 1080
  });
  var appRes = JSON.parse(pproVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: gPlan })));
  assert.strictEqual(appRes.ok, true, 'PPRO apply failed for ' + pObj.id + ': ' + appRes.message);
  assert.strictEqual(appRes.verified, true);
  assert.strictEqual(appRes.details[0].transformComponent, 'Vector Motion', 'Must prefer Vector Motion on Graphic clips');
}
assert.strictEqual(graphicClip._refs.motionPos.getKeys().length, 0, 'Intrinsic Motion should stay untouched when Vector Motion is used');

// Rollback test in Premiere mock VM
var failClip = makeMockPProClip(true);
// Pre-seed a key on Scale to prove rollback restores pre-existing animation intact!
failClip._refs.vecScale.setTimeVarying(true);
failClip._refs.vecScale.addKey(1.5);
failClip._refs.vecScale.setValueAtKey(1.5, 123);

var pproFailVm = runPProInMock(failClip);
var popPlan = keyframeGen.generate(registry.getById('pop-and-drop'), { phase: 'in', duration: 0.45 }, {
  hostId: 'PPRO', fps: 30, clipDurationSec: 4.0, frameWidth: 1920, frameHeight: 1080
});
var failRes = JSON.parse(pproFailVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: popPlan })));
assert.strictEqual(failRes.ok, false, 'Simulated Opacity failure must fail apply');
assert.strictEqual(failClip._refs.vecScale.getKeys().length, 1, 'Rollback must restore pre-existing Scale key');
assert.strictEqual(failClip._refs.vecScale.getValueAtKey(1.5), 123, 'Rollback must restore pre-existing Scale value');

// Inspect clip contract check
var inspRes = JSON.parse(pproVm.$._TMN_.inspectClip());
assert.strictEqual(inspRes.ok, true);
assert(inspRes.components[0].displayName && inspRes.components[0].properties, 'InspectClip must return displayName & properties');
console.log('PASS: Premiere Pro mock adapter (Vector Motion, 7 Phase 1 presets, readback verify, rollback, inspect)');

// Mock After Effects VM test
function makeMockAEProp(initialVal, failWrite) {
  var val = Array.isArray(initialVal) ? initialVal.slice() : initialVal;
  var keys = [];
  var writeCalls = 0;
  return {
    name: '',
    matchName: '',
    canVaryOverTime: true,
    propertyValueType: 1,
    get numKeys() { return keys.length; },
    get value() { return Array.isArray(val) ? val.slice() : val; },
    setValue: function (v) { val = Array.isArray(v) ? v.slice() : v; },
    addKey: function (t) {
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].t - t) < 1e-6) return i + 1;
      }
      keys.push({ t: t, v: Array.isArray(val) ? val.slice() : val, inT: 1, outT: 1 });
      keys.sort(function (a, b) { return a.t - b.t; });
      for (var j = 0; j < keys.length; j++) {
        if (Math.abs(keys[j].t - t) < 1e-6) return j + 1;
      }
      return keys.length;
    },
    setValueAtKey: function (idx, v) {
      writeCalls++;
      if (failWrite && writeCalls >= 1) throw new Error('Simulated AE key write error');
      keys[idx - 1].v = Array.isArray(v) ? v.slice() : v;
    },
    keyTime: function (idx) { return keys[idx - 1].t; },
    keyValue: function (idx) { var x = keys[idx - 1].v; return Array.isArray(x) ? x.slice() : x; },
    keyInInterpolationType: function (idx) { return keys[idx - 1].inT; },
    keyOutInterpolationType: function (idx) { return keys[idx - 1].outT; },
    setInterpolationTypeAtKey: function (idx, inT, outT) { keys[idx - 1].inT = inT; keys[idx - 1].outT = outT; },
    setTemporalEaseAtKey: function () {},
    removeKey: function (idx) { keys.splice(idx - 1, 1); }
  };
}

function runAEInMock(failOpacity) {
  var aeSrc = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
  function TextLayer() {}
  function CompItem() {}

  var posP = makeMockAEProp([960, 540]); posP.name = 'Position'; posP.matchName = 'ADBE Position';
  var scP = makeMockAEProp([100, 100]); scP.name = 'Scale'; scP.matchName = 'ADBE Scale';
  var rotP = makeMockAEProp(0); rotP.name = 'Rotation'; rotP.matchName = 'ADBE Rotate Z';
  var opP = makeMockAEProp(100, failOpacity); opP.name = 'Opacity'; opP.matchName = 'ADBE Opacity';

  var tfGrp = {
    matchName: 'ADBE Transform Group',
    numProperties: 4,
    property: function (k) {
      if (k === 1 || k === 'ADBE Position') return posP;
      if (k === 2 || k === 'ADBE Scale') return scP;
      if (k === 3 || k === 'ADBE Rotate Z') return rotP;
      if (k === 4 || k === 'ADBE Opacity') return opP;
      return null;
    }
  };
  var fxGrp = { numProperties: 0, property: function () { return null; } };
  var animGrp = { numProperties: 0, property: function () { return null; } };
  var txtDocProp = { value: { text: 'AE Headline' } };
  var txtPropsGrp = {
    property: function (k) {
      if (k === 'ADBE Text Document') return txtDocProp;
      if (k === 'ADBE Text Animators') return animGrp;
      return null;
    }
  };

  var layer = new TextLayer();
  layer.name = 'AE Headline';
  layer.inPoint = 1.0;
  layer.outPoint = 5.0;
  layer.threeDLayer = false;
  layer.property = function (k) {
    if (k === 'ADBE Transform Group') return tfGrp;
    if (k === 'ADBE Effect Parade') return fxGrp;
    if (k === 'ADBE Text Properties') return txtPropsGrp;
    return null;
  };

  var comp = new CompItem();
  comp.name = 'Main Comp';
  comp.width = 1920;
  comp.height = 1080;
  comp.duration = 10;
  comp.frameRate = 23.976;
  comp.selectedLayers = [layer];

  var sandbox = {
    $: {},
    CompItem: CompItem,
    TextLayer: TextLayer,
    KeyframeInterpolationType: { LINEAR: 6612, BEZIER: 6613, HOLD: 6614 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    ParagraphJustification: { CENTER_JUSTIFY: 1 },
    Folder: function (p) { this.fsName = p; this.exists = true; this.create = function () {}; },
    File: function (p) { this.fsName = p; this.exists = false; },
    app: {
      version: '23.6.0',
      project: { activeItem: comp },
      beginUndoGroup: function () {},
      endUndoGroup: function () {}
    },
    _refs: { posP: posP, scP: scP, opP: opP }
  };
  sandbox.Folder.myDocuments = { fsName: 'C:/Users/Test/Documents' };
  vm.createContext(sandbox);
  vm.runInContext(aeSrc, sandbox);
  return sandbox;
}

var aeVm = runAEInMock(false);
var aeCompInfo = JSON.parse(aeVm.$._TMN_.ae_readComp());
assert.strictEqual(aeCompInfo.ok, true);
assert.strictEqual(aeCompInfo.sourceText, 'AE Headline');

for (i = 0; i < registry.PHASE1_IDS.length; i++) {
  var pAe = registry.getById(registry.PHASE1_IDS[i]);
  var gAe = keyframeGen.generate(pAe, { phase: pAe.defaultPhase, duration: pAe.defaultDuration }, {
    hostId: 'AEFT', fps: 23.976, clipDurationSec: 4.0, frameWidth: 1920, frameHeight: 1080
  });
  var rAe = JSON.parse(aeVm.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: gAe })));
  assert.strictEqual(rAe.ok, true, 'AE apply failed for ' + pAe.id + ': ' + rAe.message);
  assert.strictEqual(rAe.verified, true);
}

var aeInsp = JSON.parse(aeVm.$._TMN_.ae_inspectLayer());
assert.strictEqual(aeInsp.ok, true);
assert.strictEqual(aeInsp.components[0].displayName, 'Transform');

// AE rollback test
var aeFailVm = runAEInMock(true);
aeFailVm._refs.scP.addKey(2.0);
aeFailVm._refs.scP.setValueAtKey(1, [145, 145]);
var aePopPlan = keyframeGen.generate(registry.getById('pop-and-drop'), { phase: 'in', duration: 0.45 }, {
  hostId: 'AEFT', fps: 23.976, clipDurationSec: 4.0, frameWidth: 1920, frameHeight: 1080
});
var aeFailRes = JSON.parse(aeFailVm.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aePopPlan })));
assert.strictEqual(aeFailRes.ok, false, 'Simulated AE Opacity failure must fail apply');
assert.strictEqual(aeFailVm._refs.scP.numKeys, 1, 'AE rollback must restore original Scale key');
assert.strictEqual(aeFailVm._refs.scP.keyValue(1)[0], 145, 'AE rollback must restore original Scale value');
console.log('PASS: After Effects mock adapter (7 Phase 1 presets, Bezier ease, readback verify, rollback, inspect)');

// Test 7: Full browser-UI & Application Controller wiring check (controller -> host-bridge -> host VM)
(function testUIAndControllerIntegration() {
  var idIndex = {};
  function makeMockEl(tag, id) {
    var el = {
      tagName: String(tag || 'DIV').toUpperCase(),
      id: id || '',
      style: {},
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      title: '',
      className: '',
      attributes: {},
      children: [],
      listeners: {},
      classList: {
        _set: {},
        add: function (c) { this._set[c] = true; },
        remove: function (c) { delete this._set[c]; },
        toggle: function (c, force) { if (force === undefined) force = !this._set[c]; if (force) this._set[c] = true; else delete this._set[c]; },
        contains: function (c) { return !!this._set[c]; }
      },
      setAttribute: function (k, v) { this.attributes[k] = String(v); if (k === 'id') idIndex[v] = this; },
      getAttribute: function (k) { return this.attributes[k] !== undefined ? this.attributes[k] : null; },
      appendChild: function (ch) { this.children.push(ch); return ch; },
      addEventListener: function (ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
      removeEventListener: function () {},
      querySelectorAll: function () { return []; },
      querySelector: function () { return makeMockEl('SPAN'); },
      getBoundingClientRect: function () { return { height: 92 }; }
    };
    Object.defineProperty(el, 'innerHTML', {
      get: function () { return ''; },
      set: function (html) {
        this.children = [];
        var re = /id="([^"]+)"/g, m;
        while ((m = re.exec(String(html))) !== null) {
          if (!idIndex[m[1]]) idIndex[m[1]] = makeMockEl('DIV', m[1]);
        }
      }
    });
    if (id) idIndex[id] = el;
    return el;
  }

  var htmlSrc = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
  var idRe = /id="([^"]+)"/g, mId;
  while ((mId = idRe.exec(htmlSrc)) !== null) {
    makeMockEl('DIV', mId[1]);
  }
  if (idIndex['tm-preview-text']) idIndex['tm-preview-text'].value = 'Fuck you';
  if (idIndex['tm-preview-color']) idIndex['tm-preview-color'].value = '#ffffff';

  var winCtx = {
    TM: {},
    localStorage: { _d: {}, getItem: function (k) { return this._d[k] || null; }, setItem: function (k, v) { this._d[k] = String(v); } },
    performance: { now: function () { return Date.now(); } },
    requestAnimationFrame: function () { return 1; },
    cancelAnimationFrame: function () {},
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    location: { search: '?host=PPRO' },
    __adobe_cep__: {},
    SystemPath: { EXTENSION: 'extension' },
    CSInterface: function () {
      this.getHostEnvironment = function () { return { appName: 'PPRO' }; };
      this.getSystemPath = function () { return extDir; };
      this.evalScript = function (script, cb) {
        if (script.indexOf("typeof $._TMN_") === 0) { cb('OK|HOST_LOADED'); return; }
        if (script.indexOf('$._TMN_.applyAnimationPlan(') === 0) {
          var arg = script.slice("$._TMN_.applyAnimationPlan('".length, -2)
            .replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\'/g, "'").replace(/\\\\/g, '\\');
          cb(pproVm.$._TMN_.applyAnimationPlan(arg));
          return;
        }
        if (script.indexOf('$._TMN_.getRuntimeInfo') === 0) { cb(pproVm.$._TMN_.getRuntimeInfo()); return; }
        if (script.indexOf('$._TMN_.getSelection') === 0) { cb(pproVm.$._TMN_.getSelection()); return; }
        cb(JSON.stringify({ ok: true }));
      };
    },
    document: {
      readyState: 'complete',
      hidden: false,
      body: makeMockEl('BODY'),
      head: makeMockEl('HEAD'),
      getElementById: function (id) { return idIndex[id] || null; },
      createElement: function (tag) { return makeMockEl(tag); },
      querySelectorAll: function () { return []; },
      addEventListener: function () {}
    }
  };
  winCtx.window = winCtx;
  vm.createContext(winCtx);

  var scripts = [
    'js/presets.js', 'js/presets.user.js',
    'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/animation-registry.js',
    'js/core/evaluator.js', 'js/core/keyframe-generator.js', 'js/core/capabilities.js',
    'js/core/host-bridge.js', 'js/core/selection.js', 'js/core/navigation.js',
    'js/services/preview-renderer.js', 'js/services/application-controller.js',
    'js/services/parameter-inspector.js', 'js/services/effect-stack.js',
    'js/services/preset-manager.js', 'js/services/diagnostics.js',
    'js/ui/tab-animations.js', 'js/panel.js'
  ];
  for (var sIdx = 0; sIdx < scripts.length; sIdx++) {
    vm.runInContext(fs.readFileSync(path.join(extDir, scripts[sIdx]), 'utf8'), winCtx, { filename: scripts[sIdx] });
  }

  // Verify panel booted, selection synced from host, and contextual controls adapted
  assert.strictEqual(idIndex['tm-preview-text'].value, 'Hello Text Motion', 'Panel must sync readable Source Text into preview');
  assert.strictEqual(idIndex['tm-btn-apply'].disabled, false, 'Apply button must enable when graphic clip is selected');

  // Switch to Breathing Pulse -> Delay & Rotation rows must hide, Loop Count must show
  winCtx.TM.ui.animations.selectById('breathing-pulse');
  assert.strictEqual(idIndex['tm-row-delay'].hidden, true, 'Loop preset should hide Delay');
  assert.strictEqual(idIndex['tm-row-rotation'].hidden, true, 'Breathing Pulse should hide Rotation');
  assert.strictEqual(idIndex['tm-row-loop'].hidden, false, 'Breathing Pulse should show Loop Count');

  // Switch to Pop & Drop and trigger full Apply through Controller -> HostBridge -> Premiere VM
  winCtx.TM.ui.animations.selectById('pop-and-drop');
  assert.strictEqual(idIndex['tm-row-scale'].hidden, false);
  var controllerOutcome = null;
  winCtx.TM.controller.apply(
    winCtx.TM.registry.getById('pop-and-drop'),
    { phase: 'in-out', duration: 0.45, intensity: 100, easing: 'cubicOut' },
    { scope: 'full', mode: 'replace' },
    function (res) { controllerOutcome = res; }
  );
  assert(controllerOutcome && controllerOutcome.ok && controllerOutcome.verified, 'End-to-end controller apply must verify');
  assert.strictEqual(controllerOutcome.details[0].transformComponent, 'Vector Motion');
  console.log('PASS: Browser UI boot, contextual controls, Source Text sync, and Controller->HostBridge->VM pipeline');
}());

console.log('ALL PHASE 1 ENGINE TESTS PASSED.');
