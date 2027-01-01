'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var segmentation = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

function near(actual, expected, tol, msg) {
  assert(Math.abs(actual - expected) <= tol, (msg || 'Value mismatch') + ': got ' + actual + ', expected ' + expected + ' (+/-' + tol + ')');
}

console.log('--- Running Phase 11 Kinetic Flash Preset Tests ---');

// ---------------------------------------------------------------------------
// 1. Preset registration, schema validation, defaults & honest capabilities
// ---------------------------------------------------------------------------
var preset = registry.getById('kinetic-flash');
assert(preset, 'kinetic-flash must be registered in TM.registry');
assert.strictEqual(schema.validate(preset).valid, true, 'kinetic-flash schema must be valid');
assert.strictEqual(preset.defaultScope, 'word', 'kinetic-flash must default to word scope');
assert.strictEqual(preset.proceduralMode, 'kinetic-flash');
assert.strictEqual(preset.defaultDuration, 0.2, 'Default reveal duration must be 0.2s (6 frames @ 30 FPS)');
assert.strictEqual(preset.performanceCost, 'lightweight', 'Must be marked lightweight for Core i3 / 8 GB');
assert(preset.scopes.indexOf('character') !== -1 && preset.scopes.indexOf('word') !== -1 && preset.scopes.indexOf('line') !== -1 && preset.scopes.indexOf('full') !== -1, 'Must support Character/Word/Line/Full scopes');

var pproCap = capabilities.validatePresetForHost(preset, 'full', 'PPRO');
assert.strictEqual(pproCap.executable, true);
assert(pproCap.statusLabel.indexOf('Partially Supported') !== -1, 'PPRO must report honest partial support');
assert(pproCap.warnings.some(function (w) { return /no Drop Shadow/i.test(w); }), 'PPRO must explain no silent Drop Shadow substitution');

var aeCap = capabilities.validatePresetForHost(preset, 'word', 'AEFT');
assert.strictEqual(aeCap.executable, true);
assert(aeCap.warnings.some(function (w) { return /layer-level/i.test(w); }), 'AE must honestly note ADBE Glo2 is layer-level');
console.log('PASS: Preset registration, schema, defaults & honest AE/PPRO capabilities');

// ---------------------------------------------------------------------------
// 2. Frame-by-frame timing verification at 24, 25, 30, and 60 FPS
// ---------------------------------------------------------------------------
var gp30 = evaluator.buildGranularPlan(preset, 'Go big now', 'word', {
  phase: 'in-out',
  duration: 0.2,
  staggerMs: 180,
  holdDuration: 0.5,
  outDuration: 0.1,
  flashColor: '#FFFFFF',
  flashIntensity: 90,
  glowRadius: 18,
  blurIntensity: 5,
  baseColor: '#E5E7EB',
  highlightColor: '#F2B33D',
  emphasisWords: 'big',
  keywordScalePct: 165
});

assert.strictEqual(gp30.schedules.length, 3);
assert.strictEqual(gp30.schedules[0].isEmphasized, false);
assert.strictEqual(gp30.schedules[1].isEmphasized, true, 'Word "big" must be emphasized');
assert.strictEqual(gp30.schedules[2].isEmphasized, false);
assert.strictEqual(gp30.schedules[0].outStartSec, gp30.schedules[2].outStartSec, 'All revealed words must exit together on phrase end');

// Word 0 at 30 FPS: Frame 0, 2, 4, 6
var f0 = evaluator.evaluateUnitAtTime(gp30, 0, 0 / 30, gp30.segmentation.units[0]);
var f2 = evaluator.evaluateUnitAtTime(gp30, 0, 2 / 30, gp30.segmentation.units[0]);
var f4 = evaluator.evaluateUnitAtTime(gp30, 0, 4 / 30, gp30.segmentation.units[0]);
var f6 = evaluator.evaluateUnitAtTime(gp30, 0, 6 / 30, gp30.segmentation.units[0]);

near(f0.opacity, 0, 0.01, 'Frame 0 opacity');
near(f0.scaleX, 94, 0.01, 'Frame 0 scale');
near(f0.blur, 5, 0.01, 'Frame 0 blur');
near(f0.glowIntensity, 0, 0.01, 'Frame 0 glow');

near(f2.opacity, 100, 0.01, 'Frame 2 opacity');
near(f2.scaleX, 105, 0.01, 'Frame 2 overshoot scale');
assert.strictEqual(f2.color, '#FFFFFF', 'Frame 2 flash color');
near(f2.glowIntensity, 90, 0.5, 'Frame 2 glow peak');
near(f2.glowRadius, 18, 0.5, 'Frame 2 glow radius peak');

near(f4.opacity, 100, 0.01, 'Frame 4 opacity');
near(f4.scaleX, 100, 0.01, 'Frame 4 settled scale');
near(f4.blur, 0, 0.01, 'Frame 4 sharp blur');
assert(f4.glowIntensity > 0 && f4.glowIntensity < 50, 'Frame 4 glow fading');

near(f6.opacity, 100, 0.01, 'Frame 6 opacity');
near(f6.scaleX, 100, 0.01, 'Frame 6 scale');
near(f6.blur, 0, 0.01, 'Frame 6 blur');
near(f6.glowIntensity, 0, 0.01, 'Frame 6 glow off');
assert.strictEqual(f6.color, '#E5E7EB', 'Frame 6 final base color');

// Emphasized word ("big", startSec = 0.18s) reaches peak accent color & larger scale
var emphPeak = evaluator.evaluateUnitAtTime(gp30, 1, 0.18 + 2 / 30, gp30.segmentation.units[1]);
var emphSettle = evaluator.evaluateUnitAtTime(gp30, 1, 0.18 + 6 / 30, gp30.segmentation.units[1]);
assert.strictEqual(emphSettle.color, '#F2B33D', 'Emphasized word must settle to keyword accent color');
assert(emphPeak.scaleX >= 107, 'Emphasized word must have punchier overshoot scale');

// Hold stays completely sharp (zero flickering) & already revealed words remain visible
var holdA = evaluator.evaluateUnitAtTime(gp30, 0, 0.70, gp30.segmentation.units[0]);
var holdB = evaluator.evaluateUnitAtTime(gp30, 0, 0.90, gp30.segmentation.units[0]);
assert.strictEqual(holdA.opacity, 100);
assert.strictEqual(holdB.opacity, 100);
assert.strictEqual(holdA.glowIntensity, 0);
assert.strictEqual(holdB.glowIntensity, 0);

// Phrase exits over 3 frames (0.10s)
var outStart = gp30.schedules[0].outStartSec;
var outMid = evaluator.evaluateUnitAtTime(gp30, 0, outStart + 0.05, gp30.segmentation.units[0]);
var outEnd = evaluator.evaluateUnitAtTime(gp30, 0, outStart + 0.10, gp30.segmentation.units[0]);
near(outMid.opacity, 50, 2, 'Exit midpoint opacity');
near(outEnd.opacity, 0, 0.01, 'Exit end opacity');

// Cut exit (outDuration = 0)
var gpCut = evaluator.buildGranularPlan(preset, 'Cut now', 'word', { phase: 'in-out', duration: 0.2, staggerMs: 100, holdDuration: 0.2, outDuration: 0 });
var cutAt = gpCut.schedules[0].outStartSec;
assert.strictEqual(evaluator.evaluateUnitAtTime(gpCut, 0, cutAt - 0.01, gpCut.segmentation.units[0]).opacity, 100);
assert.strictEqual(evaluator.evaluateUnitAtTime(gpCut, 0, cutAt + 0.001, gpCut.segmentation.units[0]).opacity, 0);

// Frame-by-frame keyframe quantization across 24, 25, 30, 60 FPS
[24, 25, 30, 60].forEach(function (fps) {
  var gen = keyframeGen.generate(preset, {
    phase: 'in',
    scope: 'word',
    duration: 0.2,
    staggerMs: 180,
    sourceText: 'Go big now',
    emphasisWords: 'big',
    keywordScalePct: 170,
    bgWord: 'FOCUS',
    bgWordOpacity: 10,
    bgWordScale: 280
  }, { hostId: 'AEFT', fps: fps, clipDurationSec: 3.0, sourceText: 'Go big now' });
  assert.strictEqual(gen.fps, fps);
  assert(gen.aeAnimatorPlan && gen.aeAnimatorPlan.animators.length >= 4, 'AE must generate Reveal, Flash, Overshoot, Emphasis animators at ' + fps + ' fps');
  assert(gen.backgroundWord && gen.backgroundWord.text === 'FOCUS', 'backgroundWord metadata must be attached');
  gen.tracks.opacity.forEach(function (k) {
    var framePos = k.tSec * fps;
    assert(Math.abs(framePos - Math.round(framePos)) < 1e-3, 'Opacity keyframe must sit on exact frame boundary at ' + fps + ' fps (got ' + framePos + ')');
  });
});

// Spoken-word captionTimings sync
var gpSync = evaluator.buildGranularPlan(preset, 'One two three', 'word', {
  phase: 'in',
  captionTimings: {
    words: [
      { word: 'One', startTime: 0.25, endTime: 0.45 },
      { word: 'two', startTime: 0.90, endTime: 1.15 },
      { word: 'three', startTime: 1.50, endTime: 1.75 }
    ]
  }
});
assert.strictEqual(gpSync.usingWordTimestamps, true);
assert.strictEqual(gpSync.schedules[1].startSec, 0.9);
assert.strictEqual(gpSync.schedules[2].startSec, 1.5);
console.log('PASS: Frame-by-frame timing (24/25/30/60 FPS), emphasis, hold, exit fade/cut & word-timing sync');

// ---------------------------------------------------------------------------
// 3. Multiline text & Telugu / English grapheme-safe segmentation
// ---------------------------------------------------------------------------
var multiText = 'తెలుగు text\nGo big!';
var segWord = segmentation.segment(multiText, 'word', {});
assert(segWord.units.length >= 4, 'Multiline Telugu/English must segment cleanly into words');
var segChar = segmentation.segment('తెలుగు', 'character', {});
assert(segChar.units.length <= 4, 'Telugu conjuncts must stay intact as grapheme clusters (got ' + segChar.units.length + ')');
var gpMulti = evaluator.buildGranularPlan(preset, multiText, 'word', { emphasisWords: 'తెలుగు, big!' });
assert.strictEqual(gpMulti.schedules[0].isEmphasized, true, 'Telugu emphasized word must match');
assert.strictEqual(gpMulti.schedules[3].isEmphasized, true, 'Punctuated English emphasized word "big!" must match');
console.log('PASS: Multiline & Telugu/English grapheme-safe emphasis matching');

// ---------------------------------------------------------------------------
// 4. Premiere Pro VM honesty check (NO silent Drop Shadow substitution)
// ---------------------------------------------------------------------------
function toSec(t) { return (t && typeof t === 'object' && t.seconds !== undefined) ? t.seconds : Number(t || 0); }
function makeProp(dn, mn, initVal) {
  var keys = [], val = initVal, tv = false;
  return {
    displayName: dn, matchName: mn,
    areKeyframesSupported: function () { return true; },
    setTimeVarying: function (b) { tv = !!b; if (!b) keys = []; },
    isTimeVarying: function () { return tv || keys.length > 0; },
    getValue: function () { return val; },
    setValue: function (v) { val = v; },
    getValueAtKey: function (tm) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return keys[i].v;
      return val;
    },
    getValueAtTime: function (tm) { return keys.length ? this.getValueAtKey(tm) : val; },
    addKey: function (tm) { tv = true; var ts = toSec(tm); keys.push({ t: ts, v: val }); },
    setValueAtKey: function (tm, v) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) { keys[i].v = v; return; }
      keys.push({ t: ts, v: v });
    },
    setInterpolationTypeAtKey: function () {},
    removeKey: function (tm) { var ts = toSec(tm); keys = keys.filter(function (k) { return Math.abs(k.t - ts) > 0.002; }); },
    getKeys: function () { return keys.map(function (k) { return { seconds: k.t }; }); }
  };
}
function mkColl(arr) {
  var o = { get numItems() { return arr.length; } };
  for (var i = 0; i < 20; i++) (function (k) { Object.defineProperty(o, k, { get: function () { return arr[k]; }, enumerable: true, configurable: true }); }(i));
  return o;
}

var pproJsx = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
var addedEffects = [];
var rawComps = [
  { displayName: 'Vector Motion', matchName: 'AE.ADBE Vector Motion', properties: mkColl([makeProp('Position', 'Pos', [0.5, 0.5]), makeProp('Scale', 'Sc', 100)]) },
  { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: mkColl([makeProp('Opacity', 'Op', 100)]) }
];
var clip = { name: 'Title', start: { seconds: 0 }, end: { seconds: 3 }, inPoint: { seconds: 0 }, outPoint: { seconds: 3 }, components: mkColl(rawComps) };
var qeItem = {
  name: 'Title', start: { secs: 0 },
  addVideoEffect: function (fx) {
    addedEffects.push(fx._name);
    if (fx._name === 'Gaussian Blur' || fx._name === 'AE.ADBE Gaussian Blur 2') {
      rawComps.push({ displayName: 'Gaussian Blur', matchName: 'AE.ADBE Gaussian Blur 2', properties: mkColl([makeProp('Blurriness', 'AE.ADBE Gaussian Blur 2-0001', 0), makeProp('Repeat Edge Pixels', 'AE.ADBE Gaussian Blur 2-0003', 1)]) });
      return true;
    }
    return false;
  },
  removeVideoEffectAt: function (idx) { rawComps.splice(idx, 1); return true; }
};
var pproSb = {
  $: {}, Time: function () { this.seconds = 0; }, Folder: { myDocuments: { fsName: rootDir } },
  app: {
    version: '23.6.0', enableQE: function () {},
    project: { activeSequence: { name: 'Seq', frameSizeHorizontal: 1920, frameSizeVertical: 1080, getSettings: function () { return { videoFrameRate: { seconds: 1 / 30 } }; }, getSelection: function () { return [clip]; } } }
  },
  qe: {
    project: {
      getVideoEffectByName: function (nm) { return { _name: nm }; },
      getVideoEffectList: function () { return ['Gaussian Blur', 'Drop Shadow']; },
      getActiveSequence: function () { return { numVideoTracks: 1, getVideoTrackAt: function () { return { numItems: 1, getItemAt: function () { return qeItem; } }; } }; }
    }
  }
};
vm.createContext(pproSb);
vm.runInContext(pproJsx, pproSb);

var pproPlan = keyframeGen.generate(preset, { phase: 'in', duration: 0.2, bgWord: 'HERO' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
var pproRes = JSON.parse(pproSb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: pproPlan })));
assert.strictEqual(pproRes.ok, true, 'PPRO apply failed: ' + JSON.stringify(pproRes));
assert(addedEffects.indexOf('Drop Shadow') === -1 && addedEffects.indexOf('AE.ADBE Drop Shadow') === -1, 'PPRO must NOT silently substitute Drop Shadow for Kinetic Flash glow');
assert(pproRes.details[0].partialNotices.some(function (n) { return /without substituting Drop Shadow/i.test(n); }), 'PPRO must surface honest partial notice');
assert(pproRes.details[0].partialNotices.some(function (n) { return /Background typography layer/i.test(n); }), 'PPRO must warn when bgWord is supplied');
console.log('PASS: Premiere Pro honest partial apply (zero silent Drop Shadow substitution)');

// ---------------------------------------------------------------------------
// 5. After Effects VM (optional TM_BG_Word creation + clean undo/clear)
// ---------------------------------------------------------------------------
var aeJsx = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
var layersArr = [];
var undoGroups = [];
function mkAeLayer(name, isText) {
  var fxList = [];
  var animList = [];
  var tgMap = {
    'ADBE Position': { matchName: 'ADBE Position', value: [960, 540, 0], numKeys: 0, setValue: function (v) { this.value = v; } },
    'ADBE Scale': { matchName: 'ADBE Scale', value: [100, 100], numKeys: 0, setValue: function (v) { this.value = v; } },
    'ADBE Rotate Z': { matchName: 'ADBE Rotate Z', value: 0, numKeys: 0, setValue: function (v) { this.value = v; } },
    'ADBE Opacity': { matchName: 'ADBE Opacity', value: 100, numKeys: 0, setValue: function (v) { this.value = v; } }
  };
  var lyr = {
    name: name, inPoint: 0, outPoint: 3, threeDLayer: false,
    moveAfter: function () {},
    remove: function () { var idx = layersArr.indexOf(this); if (idx !== -1) layersArr.splice(idx, 1); },
    property: function (mn) {
      if (mn === 'ADBE Transform Group') return { property: function (k) { return tgMap[k] || null; } };
      if (mn === 'ADBE Effect Parade') return { get numProperties() { return fxList.length; }, property: function (i) { return fxList[i - 1]; }, addProperty: function (m) {
        var propsMap = {};
        function getFxProp(pk) {
          if (!propsMap[pk]) {
            var ks = [];
            propsMap[pk] = {
              matchName: pk, value: 0,
              get numKeys() { return ks.length; },
              addKey: function (t) { ks.push({ t: t, v: this.value }); return ks.length; },
              setValueAtKey: function (idx, v) { if (ks[idx - 1]) ks[idx - 1].v = v; },
              keyTime: function (idx) { return ks[idx - 1] ? ks[idx - 1].t : 0; },
              keyValue: function (idx) { return ks[idx - 1] ? ks[idx - 1].v : this.value; },
              removeKey: function (idx) { ks.splice(idx - 1, 1); },
              setValue: function (v) { this.value = v; },
              setValueAtTime: function (t, v) { ks.push({ t: t, v: v }); },
              valueAtTime: function () { return ks.length ? ks[0].v : this.value; },
              setInterpolationTypeAtKey: function () {},
              setTemporalEaseAtKey: function () {}
            };
          }
          return propsMap[pk];
        }
        var e = { name: m, matchName: m, numProperties: 4, property: getFxProp, remove: function () { fxList.splice(fxList.indexOf(this), 1); } };
        fxList.push(e);
        return e;
      } };
      if (mn === 'ADBE Text Properties' && isText) return {
        property: function (k) {
          if (k === 'ADBE Text Document') return { value: { text: 'Go big now', font: 'Inter-Bold', fontSize: 64 } };
          if (k === 'ADBE Text Animators') return {
            get numProperties() { return animList.length; },
            property: function (i) { return animList[i - 1]; },
            addProperty: function () {
              var a = {
                name: '',
                remove: function () { animList.splice(animList.indexOf(this), 1); },
                property: function (sk) {
                  if (sk === 'ADBE Text Animator Properties') return { canAddProperty: function () { return true; }, addProperty: function () { return { setValue: function () {} }; } };
                  if (sk === 'ADBE Text Selectors') return { addProperty: function () { return { property: function (p) { if (p === 'ADBE Text Expressible Amount') return { expression: '' }; return { setValue: function () {} }; } }; } };
                  return null;
                }
              };
              animList.push(a);
              return a;
            }
          };
          return null;
        }
      };
      return null;
    },
    _anims: animList
  };
  return lyr;
}
function TextLayerCtor() {}
var mainLyr = mkAeLayer('Hero', true);
Object.setPrototypeOf(mainLyr, TextLayerCtor.prototype);
layersArr.push(mainLyr);
var aeComp = {
  duration: 3, frameRate: 30, width: 1920, height: 1080,
  get numLayers() { return layersArr.length; },
  layer: function (i) { return layersArr[i - 1]; },
  selectedLayers: [mainLyr],
  layers: {
    addText: function (txt) {
      var nl = mkAeLayer(txt, true);
      Object.setPrototypeOf(nl, TextLayerCtor.prototype);
      layersArr.push(nl);
      return nl;
    }
  }
};
function CompItemCtor() {}
Object.setPrototypeOf(aeComp, CompItemCtor.prototype);
var aeSb = {
  $: {}, CompItem: CompItemCtor, TextLayer: TextLayerCtor,
  console: console, Math: Math, String: String, Number: Number, Boolean: Boolean, Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
  Folder: { myDocuments: { fsName: '/tmp' } }, File: function (p) { this.fsName = p; this.exists = false; },
  app: { version: '23.6.0', project: { activeItem: aeComp }, beginUndoGroup: function (n) { undoGroups.push(n); }, endUndoGroup: function () {} }
};
vm.createContext(aeSb);
vm.runInContext(aeJsx, aeSb);

// Without bgWord -> touches ONLY selected layer
var aePlanNoBg = keyframeGen.generate(preset, { phase: 'in', scope: 'word', duration: 0.2, staggerMs: 180, emphasisWords: 'big' }, { hostId: 'AEFT', fps: 30, clipDurationSec: 3.0, sourceText: 'Go big now' });
var aeResNoBg = JSON.parse(aeSb.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aePlanNoBg })));
assert.strictEqual(aeResNoBg.ok, true, 'AE apply (no bg) failed: ' + JSON.stringify(aeResNoBg));
assert.strictEqual(layersArr.length, 1, 'Without bgWord, must NOT add extra layers');
assert(mainLyr._anims.length >= 4, 'AE must install Kinetic Flash Text Animators');

// With bgWord -> creates TM_BG_Word_Hero, and clearAnimation removes it cleanly
var aePlanBg = keyframeGen.generate(preset, { phase: 'in', scope: 'word', duration: 0.2, staggerMs: 180, bgWord: 'MOTION', bgWordOpacity: 12, bgWordScale: 260 }, { hostId: 'AEFT', fps: 30, clipDurationSec: 3.0, sourceText: 'Go big now' });
var aeResBg = JSON.parse(aeSb.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aePlanBg })));
assert.strictEqual(aeResBg.ok, true, 'AE apply (with bg) failed: ' + JSON.stringify(aeResBg));
assert.strictEqual(layersArr.length, 2, 'With bgWord, AE must create TM_BG_Word_Hero');
assert.strictEqual(layersArr[1].name, 'TM_BG_Word_Hero');
var clrOut = JSON.parse(aeSb.$._TMN_.clearAnimation());
assert.strictEqual(clrOut.ok, true);
assert.strictEqual(layersArr.length, 1, 'clearAnimation must remove TM_BG_Word_Hero cleanly');
assert(undoGroups.length >= 2, 'AE operations must wrap in undo groups');
console.log('PASS: After Effects Text Animators, optional TM_BG_Word lifecycle & undo groups');

// ---------------------------------------------------------------------------
// 6. Preset persistence round-trip
// ---------------------------------------------------------------------------
var persisted = schema.normalize(JSON.parse(JSON.stringify(preset)));
assert.strictEqual(persisted.id, 'kinetic-flash');
assert.strictEqual(persisted.proceduralMode, 'kinetic-flash');
assert.strictEqual(persisted.defaultScope, 'word');
assert.strictEqual(persisted.proceduralDefaults.keywordScalePct, 165);
console.log('PASS: Preset schema persistence round-trip');

console.log('ALL PHASE 11 KINETIC FLASH TESTS PASSED.');
