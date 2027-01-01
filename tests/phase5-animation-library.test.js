'use strict';

var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');
var { performance } = require('perf_hooks');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

// Boot core Phase 1-5 modules in shared global.TM context (measuring init time for Section 5.13)
global.window = global;
var tInitStart = performance.now();
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
global.TM_INVENTORY = require(path.join(rootDir, 'tests', 'fixtures', 'mock-inventory.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var effectRegistry = require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var segmentation = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
var captionTiming = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
var pluginDiscovery = require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
var pluginAdapters = require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
var phase5Lib = require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var catalogValidator = require(path.join(extDir, 'js', 'core', 'catalog-validator.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));
var tInitMs = performance.now() - tInitStart;

console.log('--- Running Phase 5 Complete Animation Library Tests ---');

// ---------------------------------------------------------------------------
// 1. Original 60-Animation Spec Coverage, 10 Signature Variants & Zero Duplicates
// ---------------------------------------------------------------------------
pluginDiscovery.resetForTest();
pluginDiscovery.loadDiskInventory(global.TM_INVENTORY);

var auditReport = catalogValidator.audit({
  registry: registry,
  schema: schema,
  evaluator: evaluator,
  pluginDiscovery: pluginDiscovery,
  pluginAdapters: pluginAdapters
});

assert.strictEqual(auditReport.summary.spec60Total, 60, 'SPEC_60_MAPPING must contain all 60 numbered animations');
assert.strictEqual(auditReport.summary.spec60Covered, 60, 'Every animation #1..#60 must be present in registry');
assert.strictEqual(auditReport.summary.missingFromSpec60Count, 0, 'Missing from 60-spec: ' + JSON.stringify(auditReport.missingFromSpec60));
assert.strictEqual(auditReport.summary.totalValidationErrors, 0, 'Catalog validation issues found: ' + JSON.stringify(auditReport.issues));
assert.strictEqual(auditReport.summary.totalUniquePresets, 108, 'Expected 108 unique validated presets (56 existing + 36 Phase 5 + 5 trend + Kinetic Flash + 5 Task 1 + 5 Task 2, 4 upgraded in place)');

// Verify Blue-to-White Blur Reveal remains intact + all 10 Section 5.2 Signature Variants exist
assert(registry.getById('blue-to-white-blur-reveal'), 'Blue-to-White Blur Reveal signature preset must be preserved');
var sec52Ids = [
  'apple-blur', 'bullet-train', 'spring-up', 'rgb-glitch', 'feather-wipe',
  'podcast-split', 'squash-pop', 'ink-bleed', 'chatgpt-color-flow', 'liquid-text-reveal'
];
for (var s52 = 0; s52 < sec52Ids.length; s52++) {
  var sp = registry.getById(sec52Ids[s52]);
  assert(sp, 'Missing Section 5.2 signature preset: ' + sec52Ids[s52]);
  assert.strictEqual(sp.schemaVersion, 5, 'Section 5.2 signature preset should be upgraded to schemaVersion 5: ' + sec52Ids[s52]);
}

// Verify Apple Blur defaults per Section 5.2 & ChatGPT Color Flow 5-stop palette
var appleBlur = registry.getById('apple-blur');
assert.strictEqual(appleBlur.defaultDuration, 0.65);
assert.strictEqual(appleBlur.defaultStagger, 0.035);
assert.strictEqual(appleBlur.defaultWordStagger, 0.09);

var cgFlow = registry.getById('chatgpt-color-flow');
assert(cgFlow.keyframes['in'].color && cgFlow.keyframes['in'].color.length === 5, 'ChatGPT Color Flow must use 5-stop palette');
assert.strictEqual(cgFlow.keyframes['in'].color[0].v, '#2563EB');
assert.strictEqual(cgFlow.keyframes['in'].color[1].v, '#38BDF8');
assert.strictEqual(cgFlow.keyframes['in'].color[2].v, '#A78BFA');
assert.strictEqual(cgFlow.keyframes['in'].color[3].v, '#E0E7FF');
assert.strictEqual(cgFlow.keyframes['in'].color[4].v, '#FFFFFF');

// Preserved legacy presets remain accessible
assert(registry.getById('slide-up'), 'Legacy preset slide-up must be preserved');
assert(registry.getById('pop-in'), 'Legacy preset pop-in must be preserved');
assert(registry.getById('heartbeat'), 'Legacy preset heartbeat must be preserved');

console.log('PASS: 60-Spec Coverage (60/60), 10 Signature Variants, Zero Duplicates/Errors (92 unique presets)');

// ---------------------------------------------------------------------------
// 2. All 16 Section 5.8 Channels, Resting Values, Exit & Loop Continuity
// ---------------------------------------------------------------------------
var expectedChannels = [
  'position', 'scale', 'rotation', 'opacity', 'tracking', 'skew',
  'perspective', 'blur', 'glow', 'color', 'stroke', 'shadow',
  'mask', 'distortion', 'shake', 'rgbSeparation'
];
for (var ec = 0; ec < expectedChannels.length; ec++) {
  assert(schema.VALID_CHANNELS[expectedChannels[ec]], 'Schema missing Section 5.8 channel: ' + expectedChannels[ec]);
}

// Verify every non-looping entrance preset lands cleanly on neutral resting state at t=1 (except exit category & intentional film-title-drift / karaoke-glow)
var validCats = { reels: 1, cinematic: 1, glitch: 1, aesthetic: 1, corporate: 1, kinetic: 1, typography: 1, captions: 1, loop: 1, bounce: 1, slide: 1, viral: 1, exit: 1, blur: 1, entrance: 1 };
var allPresets = registry.getAll();
for (var pi = 0; pi < allPresets.length; pi++) {
  var pr = allPresets[pi];
  assert(pr.category && validCats[pr.category], 'Invalid category for ' + pr.id + ': ' + pr.category);
  var inTracks = pr.keyframes && pr.keyframes['in'];
  if (inTracks && pr.category !== 'exit') {
    var inPlan = evaluator.buildPhasePlan(pr, { phase: 'in' });
    var rest = evaluator.evaluateAtTime(inPlan, inPlan.totalDuration);
    if (inTracks.posX && pr.id !== 'paper-trail' && pr.id !== 'ticker-tape') {
      assert(Math.abs(rest.posX) <= 1.5, pr.id + ' posX did not settle near 0: ' + rest.posX);
    }
    if (inTracks.posY && pr.id !== 'film-title-drift') {
      assert(Math.abs(rest.posY) <= 1.5, pr.id + ' posY did not settle near 0: ' + rest.posY);
    }
    if (inTracks.opacity && pr.id !== 'karaoke-glow') {
      assert(rest.opacity >= 95, pr.id + ' opacity did not settle to ~100%: ' + rest.opacity);
    }
    if (inTracks.blur) {
      assert(rest.blur <= 0.5, pr.id + ' blur did not settle near 0: ' + rest.blur);
    }
    if (inTracks.tilt3d) assert(Math.abs(rest.tilt3d) <= 0.5, pr.id + ' tilt3d resting != 0');
    if (inTracks.swivel3d) assert(Math.abs(rest.swivel3d) <= 0.5, pr.id + ' swivel3d resting != 0');
    if (inTracks.distortionAmount) assert(Math.abs(rest.distortionAmount) <= 0.5, pr.id + ' distortion resting != 0');
  }
}

// Verify Exit tracks (Pop & Drop moves downward on exit; Snap Zoom exits toward 160%; Chapter Title Wipe reverses)
var popDrop = registry.getById('pop-and-drop');
var popOutPlan = evaluator.buildPhasePlan(popDrop, { phase: 'out' });
var popOutEnd = evaluator.evaluateAtTime(popOutPlan, popOutPlan.totalDuration);
assert(popOutEnd.posY > 50 && popOutEnd.opacity === 0, 'Pop & Drop exit must drop downward while fading out');

var snapZoom = registry.getById('snap-zoom');
var snapOutPlan = evaluator.buildPhasePlan(snapZoom, { phase: 'out' });
var snapOutEnd = evaluator.evaluateAtTime(snapOutPlan, snapOutPlan.totalDuration);
assert(snapOutEnd.scaleX >= 150 && snapOutEnd.opacity === 0, 'Snap Zoom exit must zoom toward 160% and fade out');

// Verify Loop continuity (start === end on periodic loops, spin-idle 0->360)
var breath = registry.getById('breathing-pulse');
var breathPlan = evaluator.buildPhasePlan(breath, { phase: 'loop', loopCount: 2 });
var b0 = evaluator.evaluateAtTime(breathPlan, 0);
var bMid = evaluator.evaluateAtTime(breathPlan, breathPlan.windows[0].cycleDur * 0.5);
var bEnd = evaluator.evaluateAtTime(breathPlan, breathPlan.totalDuration);
assert(Math.abs(b0.scaleX - 100) < 0.2 && Math.abs(bEnd.scaleX - 100) < 0.2, 'Breathing Pulse loop must start/end smoothly at 100%');
assert(bMid.scaleX > 103, 'Breathing Pulse mid-cycle must reach ~104%, got ' + bMid.scaleX);

var spinIdle = registry.getById('spin-idle');
var spinPlan = evaluator.buildPhasePlan(spinIdle, { phase: 'loop', loopCount: 1 });
var spinMid = evaluator.evaluateAtTime(spinPlan, spinPlan.totalDuration * 0.5);
var spinNearEnd = evaluator.evaluateAtTime(spinPlan, spinPlan.totalDuration - 0.01);
var spinWrap = evaluator.evaluateAtTime(spinPlan, spinPlan.totalDuration);
assert(Math.abs(spinMid.rotation - 180) < 5 && spinNearEnd.rotation > 350 && Math.abs(spinWrap.rotation) < 1, 'Spin Idle must rotate 0->360 and wrap cleanly, got mid=' + spinMid.rotation + ' nearEnd=' + spinNearEnd.rotation + ' wrap=' + spinWrap.rotation);

console.log('PASS: All 16 Channels, Resting State Guarantees, Exit Phases & Loop Continuity');

// ---------------------------------------------------------------------------
// 3. Combined Animation Phases (5.5), Boundary Safety & Short-Clip Protection
// ---------------------------------------------------------------------------
var featherWipe = registry.getById('feather-wipe');
var comboPlan = evaluator.buildPhasePlan(appleBlur, {
  phase: 'in-out',
  outPreset: featherWipe,
  loopPreset: breath,
  delay: 0.1
}, 3.5);

assert.strictEqual(comboPlan.windows.length, 3, 'Combined In + Hold Loop + Out must produce 3 non-overlapping windows');
assert.strictEqual(comboPlan.windows[0].kind, 'in');
assert(comboPlan.windows[0].tracks.blur, 'In window must use Apple Blur tracks');
assert.strictEqual(comboPlan.windows[1].kind, 'loop');
assert(comboPlan.windows[1].tracks.scale, 'Mid Loop window must use Breathing Pulse scale tracks');
assert.strictEqual(comboPlan.windows[2].kind, 'out');
assert(comboPlan.windows[2].tracks.wipeCompletion, 'Out window must use Feather Wipe wipeCompletion tracks');
assert(comboPlan.windows[0].endSec <= comboPlan.windows[1].startSec + 1e-6, 'In and Loop windows must not overlap');
assert(comboPlan.windows[1].endSec <= comboPlan.windows[2].startSec + 1e-6, 'Loop and Out windows must not overlap');
assert.strictEqual(comboPlan.warnings.length, 0, 'Valid combined In+Loop+Out should produce zero phase warnings');

// Passing a non-loop preset as Hold Loop must emit explicit phase warning (Section 5.5)
var nonLoopCombo = evaluator.buildPhasePlan(appleBlur, {
  phase: 'in-out',
  outPreset: featherWipe,
  loopPreset: popDrop
}, 3.5);
assert(nonLoopCombo.warnings.some(function (w) { return /not marked loop-capable/i.test(w); }), 'Non-loop preset in Hold Loop must emit compatibility warning');

// Short clip compression prevents exceeding clip duration
var shortCombo = evaluator.buildPhasePlan(appleBlur, { phase: 'in-out', outPreset: featherWipe }, 0.45);
assert(shortCombo.warnings.some(function (w) { return /Short clip auto-fit/i.test(w); }), 'Short 0.45s clip must emit auto-fit warning and scale durations');
assert(shortCombo.totalDuration <= 0.451, 'Total phase duration must not exceed 0.45s clip');
assert(shortCombo.windows[0].endSec <= shortCombo.windows[1].startSec + 1e-6, 'Compressed In and Out must never overlap');

console.log('PASS: Combined Animation Phases (In + Loop + Out), Continuity Guard & Short-Clip Protection');

// ---------------------------------------------------------------------------
// 4. Granular Stagger, Determinism, Color Flow, Tracking & Plugin Fallback Gating
// ---------------------------------------------------------------------------
var wordCascade = registry.getById('word-cascade');
var segWords = segmentation.segment('One Two Three Four', 'word');
assert.strictEqual(segWords.unitCount, 4);
var wcGpSame1 = evaluator.buildGranularPlan(wordCascade, 'One Two Three Four', 'word', { phase: 'in', stagger: 0.08, order: 'random', seed: 99 }, 4.0);
var wcGpSame2 = evaluator.buildGranularPlan(wordCascade, 'One Two Three Four', 'word', { phase: 'in', stagger: 0.08, order: 'random', seed: 99 }, 4.0);
var wcGpDiff = evaluator.buildGranularPlan(wordCascade, 'One Two Three Four', 'word', { phase: 'in', stagger: 0.08, order: 'random', seed: 777 }, 4.0);
assert.deepStrictEqual(
  wcGpSame1.schedules.map(function (u) { return u.rank; }),
  wcGpSame2.schedules.map(function (u) { return u.rank; }),
  'Deterministic seed must yield identical random stagger order'
);
assert.notDeepStrictEqual(
  wcGpSame1.schedules.map(function (u) { return u.rank; }),
  wcGpDiff.schedules.map(function (u) { return u.rank; }),
  'Distinct seeds should permute random order'
);

// Scramble Decode determinism (evaluator.scrambleCharAt)
var scrA1 = evaluator.scrambleCharAt('H', 0.35, 0, 42, 18);
var scrA2 = evaluator.scrambleCharAt('H', 0.35, 0, 42, 18);
assert.strictEqual(scrA1, scrA2, 'Scramble Decode must be deterministic for same seed & progress');
assert.strictEqual(evaluator.scrambleCharAt(' ', 0.25, 0, 42, 18), ' ', 'Scramble Decode must preserve spaces');

// Tracking Fade: AE uses Animator Tracking property; PPRO emits honest Scale approximation warning
var trFade = registry.getById('tracking-fade');
var trAeGen = keyframeGen.generate(trFade, { phase: 'in', scope: 'full', tracking: 45 }, { hostId: 'AEFT', sourceText: 'CINE', fps: 30, clipDurationSec: 3.0 });
assert(trAeGen.aeAnimatorPlan && trAeGen.aeAnimatorPlan.animators.length && trAeGen.aeAnimatorPlan.animators[0].properties.tracking !== undefined, 'AE Tracking Fade must emit native Text Animator tracking property');
var trPproGen = keyframeGen.generate(trFade, { phase: 'in', scope: 'full', tracking: 45 }, { hostId: 'PPRO', sourceText: 'CINE', fps: 30, clipDurationSec: 3.0 });
assert(trPproGen.warnings.some(function (w) { return /approximation in Premiere Pro/i.test(w); }), 'PPRO Tracking Fade must label Scale approximation honestly');

// RGB Glitch honest native fallback & disabled-fallback gating
var rgbGlitch = registry.getById('rgb-glitch');
pluginDiscovery.resetForTest();
pluginDiscovery.loadDiskInventory(global.TM_INVENTORY);
// Simulate runtime probe returning no plugins loaded (disk binary present, runtime absent)
pluginDiscovery.recordRuntimeDiscovery('PPRO', { plugins: [] });
var rgNative = keyframeGen.generate(rgbGlitch, { phase: 'in', backendPreference: 'auto', allowFallback: true }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
assert.strictEqual(rgNative.backend.selectedBackend, 'native');
assert.strictEqual(rgNative.backend.fallbackQuality, 'Partial Approximation');
assert(/NO RGB split/i.test(rgNative.backend.fallbackReason || '') && /disables simulated RGB split/i.test(rgNative.warnings.join(' ')), 'Native RGB Glitch fallback MUST honestly disclose NO RGB split');

var rgDisabled = pluginAdapters.selectBackend(rgbGlitch, { backendPreference: 'continuum', allowFallback: false }, 'PPRO');
assert.strictEqual(rgDisabled.executable, false, 'Runtime-unavailable plugin with allowFallback=false must block cleanly');

// ChatGPT Color Flow PPRO whole-graphic vs AE Text Animator honesty
var cgPproSupport = capabilities.validatePresetForHost(cgFlow, 'character', 'PPRO');
assert(!cgPproSupport.executable || /Whole Graphic|MOGRT/i.test(cgPproSupport.executionIndicator + ' ' + cgPproSupport.statusLabel), 'PPRO ChatGPT Color Flow must disclose whole-graphic/MOGRT limitation on character scope');
var cgAeGen = keyframeGen.generate(cgFlow, { phase: 'in', scope: 'character' }, { hostId: 'AEFT', sourceText: 'Hello', fps: 30, clipDurationSec: 3.0 });
assert(cgAeGen.tracks.color && cgAeGen.tracks.color.length >= 5, 'AE ChatGPT Color Flow must generate 5-stop color transition');
assert(cgAeGen.aeAnimatorPlan && cgAeGen.aeAnimatorPlan.animators[0].properties.fillColor, 'AE ChatGPT Color Flow must emit Text Animator fillColor');

// Unsupported host test (AE-only preset filtered on PPRO or flagged unsupported)
var aeOnly = schema.normalize({ id: 'test-ae-only', name: 'AE Only', category: 'kinetic', hosts: ['AEFT'], scopes: ['character'], keyframes: { 'in': { posY: [{ t: 0, v: 20 }, { t: 1, v: 0 }] } } });
var pproSupport = capabilities.validatePresetForHost(aeOnly, 'character', 'PPRO');
assert.strictEqual(pproSupport.executable, false, 'AE-only preset must report unsupported on PPRO');

console.log('PASS: Determinism, Tracking, Honest Fallbacks, Disabled-Fallback Block & Host Gating');

// ---------------------------------------------------------------------------
// 5. Premiere Pro VM: Phase 5 Native Effects (Basic 3D, Linear Wipe, Turb Displace, Drop Shadow),
//    Effect Preservation, Rollback, and File-Based User Preset Storage
// ---------------------------------------------------------------------------
function toSec(t) { return (t && typeof t === 'object' && t.seconds !== undefined) ? t.seconds : Number(t || 0); }
function makePproProp(dn, mn, initVal, failWrite) {
  var keys = [];
  var val = initVal;
  var interp = {};
  var tv = false;
  return {
    displayName: dn, matchName: mn,
    setTimeVarying: function (b) { tv = !!b; if (!b) keys = []; },
    isTimeVarying: function () { return tv || keys.length > 0; },
    getValue: function () { return val; },
    setValue: function (v) { if (failWrite) throw new Error('Simulated param write error'); val = v; },
    setColorValue: function (r, g, b, a) { if (failWrite) throw new Error('Simulated param write error'); val = [r, g, b, a]; },
    getValueAtKey: function (tm) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return Array.isArray(keys[i].v) ? keys[i].v.slice() : keys[i].v;
      return val;
    },
    getValueAtTime: function (tm) {
      if (keys.length) return this.getValueAtKey(tm);
      return val;
    },
    addKey: function (tm) {
      tv = true;
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return;
      keys.push({ t: ts, v: Array.isArray(val) ? val.slice() : val });
    },
    setValueAtKey: function (tm, v) {
      if (failWrite) throw new Error('Simulated param write error');
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) {
        if (Math.abs(keys[i].t - ts) < 0.002) { keys[i].v = v; return; }
      }
      keys.push({ t: ts, v: v });
    },
    setInterpolationTypeAtKey: function (tm, m) { interp[String(toSec(tm))] = m; },
    removeKey: function (tm) { var ts = toSec(tm); keys = keys.filter(function (k) { return Math.abs(k.t - ts) > 0.002; }); },
    removeKeyRange: function (a, b) { var sa = toSec(a), sb = toSec(b); keys = keys.filter(function (k) { return k.t < sa - 0.001 || k.t > sb + 0.001; }); },
    getKeys: function () { return keys.map(function (k) { return { seconds: k.t }; }); },
    _entries: keys
  };
}

function makeCompCollection(raw) {
  var c = {
    get numItems() { return raw.length; }
  };
  for (var i = 0; i < 16; i++) {
    (function (idx) {
      Object.defineProperty(c, idx, { get: function () { return raw[idx]; }, enumerable: true, configurable: true });
    }(i));
  }
  return c;
}

function createPproPhase5VM(opts) {
  opts = opts || {};
  var pproJsx = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  var userOrigBlur = makePproProp('Blurriness', 'AE.ADBE Gaussian Blur 2-0001', 12.5);
  var rawComps = [
    {
      displayName: 'Vector Motion', matchName: 'AE.ADBE Vector Motion',
      properties: makeCompCollection([
        makePproProp('Position', 'ADBE Position', [0.5, 0.5]),
        makePproProp('Scale', 'ADBE Scale', 100),
        makePproProp('Scale Width', 'ADBE Scale Width', 100),
        makePproProp('Uniform Scale', 'ADBE Uniform Scale', true),
        makePproProp('Rotation', 'ADBE Rotation', 0),
        makePproProp('Anchor Point', 'ADBE Anchor', [0.5, 0.5])
      ])
    },
    {
      displayName: 'Opacity', matchName: 'AE.ADBE Opacity',
      properties: makeCompCollection([makePproProp('Opacity', 'ADBE Opacity', 100)])
    },
    {
      displayName: 'Gaussian Blur', matchName: 'AE.ADBE Gaussian Blur 2',
      properties: makeCompCollection([userOrigBlur])
    }
  ];

  var clip = {
    name: 'Title Clip',
    start: { seconds: 0 }, end: { seconds: 4 }, inPoint: { seconds: 0 }, outPoint: { seconds: 4 }, duration: { seconds: 4 },
    components: makeCompCollection(rawComps),
    isMGT: function () { return true; },
    _rawComps: rawComps,
    _userBlur: userOrigBlur
  };

  function buildCompByEffectName(nm) {
    if (nm === 'Basic 3D') {
      return {
        displayName: 'Basic 3D', matchName: 'AE.ADBE Basic 3D',
        properties: makeCompCollection([
          makePproProp('Swivel', 'AE.ADBE Basic 3D-0001', 0, !!opts.failBasic3d),
          makePproProp('Tilt', 'AE.ADBE Basic 3D-0002', 0, !!opts.failBasic3d),
          makePproProp('Distance to Image', 'AE.ADBE Basic 3D-0003', 0)
        ])
      };
    }
    if (nm === 'Linear Wipe') {
      return {
        displayName: 'Linear Wipe', matchName: 'AE.ADBE Linear Wipe',
        properties: makeCompCollection([
          makePproProp('Transition Completion', 'AE.ADBE Linear Wipe-0001', 0),
          makePproProp('Wipe Angle', 'AE.ADBE Linear Wipe-0002', 90),
          makePproProp('Feather', 'AE.ADBE Linear Wipe-0003', 0)
        ])
      };
    }
    if (nm === 'Turbulent Displace') {
      return {
        displayName: 'Turbulent Displace', matchName: 'AE.ADBE Turbulent Displace',
        properties: makeCompCollection([
          makePproProp('Amount', 'AE.ADBE Turbulent Displace-0002', 0),
          makePproProp('Size', 'AE.ADBE Turbulent Displace-0003', 30)
        ])
      };
    }
    if (nm === 'Drop Shadow') {
      return {
        displayName: 'Drop Shadow', matchName: 'AE.ADBE Drop Shadow',
        properties: makeCompCollection([
          makePproProp('Shadow Color', 'AE.ADBE Drop Shadow-0001', [0, 0, 0, 255]),
          makePproProp('Opacity', 'AE.ADBE Drop Shadow-0002', 50),
          makePproProp('Direction', 'AE.ADBE Drop Shadow-0003', 135),
          makePproProp('Distance', 'AE.ADBE Drop Shadow-0004', 5),
          makePproProp('Softness', 'AE.ADBE Drop Shadow-0005', 10)
        ])
      };
    }
    return null;
  }

  var qeClip = {
    name: clip.name, start: { secs: 0 },
    addVideoEffect: function (fx) {
      var c = buildCompByEffectName(fx._name);
      if (!c) return false;
      rawComps.push(c);
      return true;
    },
    removeVideoEffectAt: function (idx) {
      rawComps.splice(idx, 1);
      return true;
    }
  };

  var tempDocs = opts.docsDir || os.tmpdir();
  var sandbox = {
    $: {},
    Time: function () { this.seconds = 0; },
    Folder: function (p) {
      this.fsName = p;
      this.exists = fs.existsSync(p);
      this.create = function () { fs.mkdirSync(p, { recursive: true }); this.exists = true; return true; };
    },
    File: function (p) {
      this.fsName = p;
      this.exists = fs.existsSync(p);
      this.encoding = 'UTF-8';
      var content = '';
      this.open = function (mode) {
        if (mode === 'r' && fs.existsSync(p)) { content = fs.readFileSync(p, 'utf8'); return true; }
        return mode === 'w';
      };
      this.read = function () { return content; };
      this.write = function (s) { content += s; return true; };
      this.close = function () { if (content && !this._ro) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content, 'utf8'); this.exists = true; } return true; };
    },
    app: {
      version: '23.6.0',
      enableQE: function () {},
      project: {
        activeSequence: {
          name: 'Seq', frameSizeHorizontal: 1920, frameSizeVertical: 1080,
          getSettings: function () { return { videoFrameRate: { seconds: 1 / 30 } }; },
          getSelection: function () { return [clip]; }
        }
      }
    },
    qe: {
      project: {
        getVideoEffectList: function () { return ['Basic 3D', 'Linear Wipe', 'Turbulent Displace', 'Drop Shadow']; },
        getVideoEffectByName: function (nm) { return { _name: nm }; },
        getActiveSequence: function () {
          return { numVideoTracks: 1, getVideoTrackAt: function () { return { numItems: 1, getItemAt: function () { return qeClip; } }; } };
        }
      }
    }
  };
  sandbox.Folder.myDocuments = { fsName: tempDocs };

  vm.createContext(sandbox);
  vm.runInContext(pproJsx, sandbox);
  return { vm: sandbox, clip: clip };
}

var tmpPresetRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tmn-p5-'));
var p5Ppro = createPproPhase5VM({ docsDir: tmpPresetRoot });

// Apply Flip Up (Basic 3D)
var flipPlan = keyframeGen.generate(registry.getById('flip-up'), { phase: 'in', duration: 0.55 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
var flipRes = JSON.parse(p5Ppro.vm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: flipPlan })));
assert.strictEqual(flipRes.ok, true, 'PPRO Flip Up apply failed: ' + JSON.stringify(flipRes));
assert(flipRes.details[0].effectsApplied.indexOf('basic3d') !== -1, 'Basic 3D effect must be verified');
assert.strictEqual(p5Ppro.clip._userBlur.getValue(), 12.5, 'Unrelated user Gaussian Blur value must remain untouched');

// Apply Feather Wipe (Linear Wipe) + Ink Bleed (Turbulent Displace) + Sticker Peel (Drop Shadow)
var fwPlan = keyframeGen.generate(featherWipe, { phase: 'in' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
assert.strictEqual(JSON.parse(p5Ppro.vm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: fwPlan }))).ok, true);

var inkPlan = keyframeGen.generate(registry.getById('ink-bleed'), { phase: 'in' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
assert.strictEqual(JSON.parse(p5Ppro.vm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: inkPlan }))).ok, true);

var peelPlan = keyframeGen.generate(registry.getById('sticker-peel'), { phase: 'in' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
assert.strictEqual(JSON.parse(p5Ppro.vm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: peelPlan }))).ok, true);

// Rollback test when Basic 3D write fails: opacity/scale keys rolled back and inserted Basic 3D removed
var p5Fail = createPproPhase5VM({ failBasic3d: true, docsDir: tmpPresetRoot });
var failCountBefore = p5Fail.clip._rawComps.length;
var failRes = JSON.parse(p5Fail.vm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: flipPlan })));
assert.strictEqual(failRes.ok, false, 'Simulated Basic 3D write error must fail apply');
assert.strictEqual(p5Fail.clip._rawComps.length, failCountBefore, 'Inserted Basic 3D component must be removed on rollback');

console.log('PASS: Premiere Pro VM (Basic 3D, Linear Wipe, Turbulent Displace, Drop Shadow, Preservation & Rollback)');

// ---------------------------------------------------------------------------
// 6. After Effects VM: Tracking Animator, Box Highlight Builder, Basic 3D & Rollback
// ---------------------------------------------------------------------------
function makeAeProp(dn, mn, initVal, opts) {
  opts = opts || {};
  var keys = [], val = initVal, props = [];
  return {
    name: dn, matchName: mn, value: val,
    propertyValueType: opts.pvt || (Array.isArray(initVal) ? (initVal.length === 4 ? 6418 : (initVal.length === 3 ? 6414 : 6415)) : 6417),
    canVaryOverTime: opts.kf !== false, numKeys: 0, numProperties: 0,
    setValue: function (v) { if (opts.failWrite) throw new Error('AE write error'); val = v; this.value = v; },
    valueAtTime: function () { return keys.length ? keys[0].v : val; },
    addKey: function (t) { keys.push({ t: t, v: val }); keys.sort(function (a, b) { return a.t - b.t; }); this.numKeys = keys.length; return keys.findIndex(function (k) { return Math.abs(k.t - t) < 1e-4; }) + 1; },
    keyTime: function (idx) { return keys[idx - 1].t; },
    keyValue: function (idx) { return keys[idx - 1].v; },
    setValueAtKey: function (idx, v) { if (opts.failWrite) throw new Error('AE write error'); keys[idx - 1].v = v; val = v; },
    setValueAtTime: function (t, v) { if (opts.failWrite) throw new Error('AE write error'); keys.push({ t: t, v: v }); this.numKeys = keys.length; },
    setInterpolationTypeAtKey: function () {}, setTemporalEaseAtKey: function () {},
    removeKey: function (idx) { keys.splice(idx - 1, 1); this.numKeys = keys.length; },
    property: function (k) {
      if (typeof k === 'number') return props[k - 1] || null;
      for (var i = 0; i < props.length; i++) if (props[i].matchName === k || props[i].name === k) return props[i];
      return null;
    }
  };
}

function makeAeGrp(dn, mn, initChildren, factory) {
  var list = (initChildren || []).slice();
  return {
    name: dn, matchName: mn,
    get numProperties() { return list.length; },
    property: function (k) {
      if (typeof k === 'number') return list[k - 1] || null;
      for (var i = 0; i < list.length; i++) if (list[i].matchName === k || list[i].name === k) return list[i];
      return null;
    },
    canAddProperty: function (nm) { return !factory || !!factory(nm); },
    addProperty: function (nm) {
      var c = factory ? factory(nm) : makeAeProp(nm, nm, 0);
      if (!c) return null;
      c.remove = function () { var idx = list.indexOf(c); if (idx !== -1) list.splice(idx, 1); };
      list.push(c);
      return c;
    },
    _list: list
  };
}

function createAePhase5VM(opts) {
  opts = opts || {};
  var aeJsx = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
  function FakeTextLayer() {}
  function FakeCompItem() {}
  function FakeShape() { this.vertices = []; this.closed = false; }

  var fxParade = makeAeGrp('Effects', 'ADBE Effect Parade', [], function (mn) {
    if (mn === 'ADBE Basic 3D') return makeAeGrp('Basic 3D', 'ADBE Basic 3D', [
      makeAeProp('Swivel', 'ADBE Basic 3D-0001', 0, { failWrite: !!opts.failBasic3d }),
      makeAeProp('Tilt', 'ADBE Basic 3D-0002', 0, { failWrite: !!opts.failBasic3d })
    ]);
    if (mn === 'ADBE Linear Wipe') return makeAeGrp('Linear Wipe', 'ADBE Linear Wipe', [
      makeAeProp('Transition Completion', 'ADBE Linear Wipe-0001', 0),
      makeAeProp('Wipe Angle', 'ADBE Linear Wipe-0002', 90),
      makeAeProp('Feather', 'ADBE Linear Wipe-0003', 0)
    ]);
    if (mn === 'ADBE Turbulent Displace') return makeAeGrp('Turbulent Displace', 'ADBE Turbulent Displace', [
      makeAeProp('Amount', 'ADBE Turbulent Displace-0002', 0),
      makeAeProp('Size', 'ADBE Turbulent Displace-0003', 30)
    ]);
    if (mn === 'ADBE Drop Shadow') return makeAeGrp('Drop Shadow', 'ADBE Drop Shadow', [
      makeAeProp('Shadow Color', 'ADBE Drop Shadow-0001', [0, 0, 0, 1]),
      makeAeProp('Opacity', 'ADBE Drop Shadow-0002', 50),
      makeAeProp('Distance', 'ADBE Drop Shadow-0004', 5),
      makeAeProp('Softness', 'ADBE Drop Shadow-0005', 10)
    ]);
    return null;
  });

  function makeAnimatorNode(nm) {
    var apGrp = makeAeGrp('Animator Properties', 'ADBE Text Animator Properties', [], function (propMn) {
      return makeAeProp(propMn, propMn, propMn === 'ADBE Text Fill Color' ? [1, 1, 1, 1] : (propMn === 'ADBE Text Position 3D' ? [0, 0, 0] : 0));
    });
    var selGrp = makeAeGrp('Selectors', 'ADBE Text Selectors', [], function (selMn) {
      return makeAeGrp('Range Selector', selMn, [
        makeAeProp('Start', 'ADBE Text Percent Start', 0),
        makeAeProp('End', 'ADBE Text Percent End', 100),
        makeAeProp('Offset', 'ADBE Text Percent Offset', 0),
        makeAeGrp('Advanced', 'ADBE Text Range Advanced', [
          makeAeProp('Units', 'ADBE Text Range Units', 1),
          makeAeProp('Based On', 'ADBE Text Selector Based On', 1),
          makeAeProp('Mode', 'ADBE Text Selector Mode', 1),
          makeAeProp('Shape', 'ADBE Text Range Shape', 1),
          makeAeProp('Smoothness', 'ADBE Text Selector Smoothness', 100),
          makeAeProp('Randomize Order', 'ADBE Text Randomize Order', 0),
          makeAeProp('Random Seed', 'ADBE Text Random Seed', 1)
        ])
      ]);
    });
    return makeAeGrp(nm || 'Animator', 'ADBE Text Animator', [selGrp, apGrp]);
  }

  var existingUserAnimator = makeAnimatorNode('User Existing Animator');
  var animatorsGrp = makeAeGrp('Animators', 'ADBE Text Animators', [existingUserAnimator], function (nm) { return makeAnimatorNode(nm); });
  var srcDoc = makeAeProp('Source Text', 'ADBE Text Document', { text: 'Hello World' }, { kf: false });
  var textProps = makeAeGrp('Text', 'ADBE Text Properties', [srcDoc, animatorsGrp]);
  var tfGroup = makeAeGrp('Transform', 'ADBE Transform Group', [
    makeAeProp('Position', 'ADBE Position', [960, 540, 0]),
    makeAeProp('Scale', 'ADBE Scale', [100, 100, 100]),
    makeAeProp('Rotation', 'ADBE Rotate Z', 0),
    makeAeProp('Opacity', 'ADBE Opacity', 100)
  ]);

  var layer = new FakeTextLayer();
  layer.name = 'AE Text'; layer.inPoint = 0; layer.outPoint = 5;
  layer.sourceRectAtTime = function () { return { left: -120, top: -30, width: 240, height: 60 }; };
  layer.property = function (k) {
    if (k === 'ADBE Transform Group') return tfGroup;
    if (k === 'ADBE Effect Parade') return fxParade;
    if (k === 'ADBE Text Properties') return textProps;
    return null;
  };
  var layers = [layer];
  var comp = new FakeCompItem();
  comp.name = 'Comp'; comp.width = 1920; comp.height = 1080; comp.frameRate = 30;
  comp.selectedLayers = [layer];
  comp.numLayers = 1;
  comp.layer = function (i) { return layers[i - 1]; };
  comp.layers = {
    addShape: function () {
      var shapeLayer = {
        name: 'Shape', inPoint: 0, outPoint: 5,
        property: function () { return makeAeGrp('Empty', 'Empty', []); },
        moveAfter: function () {}
      };
      layers.push(shapeLayer);
      return shapeLayer;
    }
  };

  var sandbox = {
    $: {}, TextLayer: FakeTextLayer, CompItem: FakeCompItem, Shape: FakeShape,
    KeyframeInterpolationType: { LINEAR: 1, BEZIER: 2, HOLD: 3 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    PropertyValueType: { ThreeD_SPATIAL: 6414, ThreeD: 6414, TwoD_SPATIAL: 6415, TwoD: 6415, OneD: 6417, COLOR: 6418 },
    Folder: { myDocuments: { fsName: tmpPresetRoot } },
    File: function (p) {
      this.fsName = p; this.exists = fs.existsSync(p); this.encoding = 'UTF-8';
      var content = '';
      this.open = function (m) { if (m === 'r' && fs.existsSync(p)) { content = fs.readFileSync(p, 'utf8'); return true; } return m === 'w'; };
      this.read = function () { return content; };
      this.write = function (s) { content += s; return true; };
      this.close = function () { if (content) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content, 'utf8'); this.exists = true; } return true; };
    },
    app: {
      version: '23.0', activeViewer: null, project: { activeItem: comp },
      beginUndoGroup: function () {}, endUndoGroup: function () {}
    }
  };
  sandbox.Folder = function (p) {
    this.fsName = p; this.exists = fs.existsSync(p);
    this.create = function () { fs.mkdirSync(p, { recursive: true }); this.exists = true; return true; };
  };
  sandbox.Folder.myDocuments = { fsName: tmpPresetRoot };

  vm.createContext(sandbox);
  vm.runInContext(aeJsx, sandbox);
  return { vm: sandbox, animatorsGrp: animatorsGrp, fxParade: fxParade, tfGroup: tfGroup };
}

var ae5 = createAePhase5VM();
var aeTrackApply = JSON.parse(ae5.vm.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: trAeGen })));
assert.strictEqual(aeTrackApply.ok, true, 'AE Tracking Fade apply failed: ' + JSON.stringify(aeTrackApply));
assert(ae5.animatorsGrp._list[0].name === 'User Existing Animator', 'Existing user Text Animator must remain preserved');
assert(ae5.animatorsGrp._list.length >= 2, 'Native Text Animator for Tracking must have been added');

var cubeAePlan = keyframeGen.generate(registry.getById('cube-turn'), { phase: 'in' }, { hostId: 'AEFT', fps: 30, clipDurationSec: 4.0 });
var aeCubeApply = JSON.parse(ae5.vm.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: cubeAePlan })));
assert.strictEqual(aeCubeApply.ok, true, 'AE Cube Turn apply failed: ' + JSON.stringify(aeCubeApply));
assert(aeCubeApply.details[0].effectsApplied.indexOf('basic3d') !== -1, 'AE Cube Turn must verify Basic 3D');

// AE Rollback when Basic 3D param write fails
var aeFail = createAePhase5VM({ failBasic3d: true });
var aeFailRes = JSON.parse(aeFail.vm.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: cubeAePlan })));
assert.strictEqual(aeFailRes.ok, false, 'AE write error must fail apply');
assert.strictEqual(aeFail.fxParade._list.length, 0, 'AE rollback must remove inserted Basic 3D group');

console.log('PASS: After Effects VM (Tracking Animator, Preservation, Basic 3D & Rollback)');

// ---------------------------------------------------------------------------
// 7. File-Based Custom Preset Persistence (No localStorage dependency) & Live Preview Parity
// ---------------------------------------------------------------------------
var fileStoreMem = [];
var uiCtx = {
  window: null, console: console, Math: Math, Date: Date, JSON: JSON,
  localStorage: {
    getItem: function () { throw new Error('localStorage MUST NOT be used for permanent preset persistence'); },
    setItem: function () { throw new Error('localStorage MUST NOT be used for permanent preset persistence'); }
  },
  document: { getElementById: function () { return null; } },
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  requestAnimationFrame: function () { return 1; }, cancelAnimationFrame: function () {}
};
uiCtx.window = uiCtx;
vm.createContext(uiCtx);
[
  'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/effect-registry.js',
  'js/core/plugin-discovery.js', 'js/core/plugin-adapters.js', 'js/core/phase5-library.js',
  'js/core/animation-registry.js', 'js/core/evaluator.js', 'js/core/capabilities.js',
  'js/services/preset-manager.js', 'js/services/preview-renderer.js'
].forEach(function (rel) {
  vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), uiCtx, { filename: rel });
});

uiCtx.TM.presets.setFileStorageDriver({
  load: function () { return fileStoreMem.slice(); },
  save: function (arr) { fileStoreMem = arr.slice(); }
});

uiCtx.TM.presets.saveExtensionPreset({
  id: 'custom-brand-opener',
  name: 'Brand Opener Custom',
  category: 'reels',
  defaultDuration: 0.72,
  savedConfig: { phase: 'in-out', outPreset: 'feather-wipe', loopPreset: 'breathing-pulse', tracking: 18 }
});
assert.strictEqual(fileStoreMem.length, 1, 'Custom preset must persist via file driver, not localStorage');
assert.strictEqual(uiCtx.TM.presets.getExtensionSaved()[0].savedConfig.outPreset, 'feather-wipe');
assert(uiCtx.TM.presets.exportSavedPresetsJSON().indexOf('custom-brand-opener') !== -1);
assert(/\.ffx/i.test(uiCtx.TM.presets.getNativePresetSaveGuide('AEFT')));
uiCtx.TM.presets.deleteExtensionPreset('custom-brand-opener');
assert.strictEqual(fileStoreMem.length, 0);

// Also verify real ExtendScript Documents/TextMotion/user-presets.json round-trip
var jsxSaveRes = JSON.parse(p5Ppro.vm.$._TMN_.saveUserPreset(JSON.stringify({ preset: { id: 'host-saved-1', name: 'Host File Preset', category: 'cinematic' } })));
assert.strictEqual(jsxSaveRes.ok, true);
assert(fs.existsSync(jsxSaveRes.path), 'ExtendScript must write user-presets.json on disk');
var jsxLoadRes = JSON.parse(p5Ppro.vm.$._TMN_.loadUserPresets());
assert.strictEqual(jsxLoadRes.ok, true);
assert.strictEqual(jsxLoadRes.presets[0].id, 'host-saved-1');

// Built-in AE list must NOT duplicate 'box-pop' ID (uses 'ae-box-highlight')
var aeBuiltins = uiCtx.TM.presets.getBuiltInAnimations('AEFT');
var boxCount = aeBuiltins.filter(function (x) { return x.id === 'box-pop'; }).length;
assert.strictEqual(boxCount, 1, 'Box Pop must appear exactly once without AE builder ID collision');
assert(aeBuiltins.some(function (x) { return x.id === 'ae-box-highlight'; }), 'AE box builder must use ae-box-highlight ID');

// Preview renderer parity check for Tracking + Perspective 3D + Linear Wipe clipPath
var stageNode = { id: 'tm-stage', style: {}, className: 'tm-stage' };
var copyNode = { id: 'tm-preview-copy', style: {}, innerHTML: '', textContent: 'Hello World', appendChild: function () {} };
var clipNode = { id: 'tm-preview-clip', style: {} };
var nowPreview = 0;
var uiRafCb = null;
var previewCtx = {
  window: null, console: console, Math: Math, Date: Date, JSON: JSON,
  performance: { now: function () { return nowPreview; } },
  localStorage: uiCtx.localStorage,
  document: {
    hidden: false,
    addEventListener: function () {},
    getElementById: function (id) {
      if (id === 'tm-stage') return stageNode;
      if (id === 'tm-preview-copy') return copyNode;
      if (id === 'tm-preview-clip') return clipNode;
      return null;
    }
  },
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  requestAnimationFrame: function (cb) { uiRafCb = cb; return 1; },
  cancelAnimationFrame: function () { uiRafCb = null; }
};
previewCtx.window = previewCtx;
vm.createContext(previewCtx);
[
  'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/effect-registry.js',
  'js/core/text-segmentation.js', 'js/core/caption-timing.js', 'js/core/plugin-discovery.js',
  'js/core/plugin-adapters.js', 'js/core/phase5-library.js', 'js/core/animation-registry.js',
  'js/core/evaluator.js', 'js/services/preview-renderer.js'
].forEach(function (rel) {
  vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), previewCtx, { filename: rel });
});
previewCtx.TM.preview.init();
nowPreview = 100;
previewCtx.TM.preview.playPreset(registry.getById('flip-up'), { duration: 0.6, phase: 'in' });
uiRafCb(180);
assert(/perspective\(/i.test(copyNode.style.transform) && /rotateX\(/i.test(copyNode.style.transform), 'Flip Up preview must apply perspective + rotateX, got: ' + copyNode.style.transform);

nowPreview = 300;
previewCtx.TM.preview.playPreset(featherWipe, { duration: 0.5, phase: 'in' });
uiRafCb(380);
assert(clipNode.style.clipPath && clipNode.style.clipPath !== 'none', 'Feather Wipe preview must render directional clipPath, got: ' + clipNode.style.clipPath);

nowPreview = 500;
previewCtx.TM.preview.playPreset(trFade, { duration: 0.6, phase: 'in', tracking: 45 });
uiRafCb(540);
assert(copyNode.style.letterSpacing && parseFloat(copyNode.style.letterSpacing) > 2, 'Tracking Fade preview must animate letterSpacing, got: ' + copyNode.style.letterSpacing);

// Cleanup temp directory
try { fs.rmSync(tmpPresetRoot, { recursive: true, force: true }); } catch (eRm) {}

console.log('PASS: File-Based Custom Preset Storage (No localStorage), Duplicate Removal & Preview Parity');

// ---------------------------------------------------------------------------
// 8. Section 5.13 Performance Benchmarks (Catalog Init, Preset Switch, 10..500 Chars)
// ---------------------------------------------------------------------------
var switchStart = performance.now();
for (var sw = 0; sw < allPresets.length; sw++) {
  evaluator.buildPhasePlan(allPresets[sw], { phase: allPresets[sw].phases.indexOf('in') !== -1 ? 'in' : allPresets[sw].phases[0] });
}
var switchAllMs = performance.now() - switchStart;

var lengths = [10, 50, 100, 250, 500];
var perfRows = [];
for (var li = 0; li < lengths.length; li++) {
  var n = lengths[li];
  var txt = '';
  for (var c = 0; c < n; c++) txt += (c % 6 === 5) ? ' ' : String.fromCharCode(65 + (c % 26));
  var ts = performance.now();
  var gen = keyframeGen.generate(cgFlow, { phase: 'in', duration: 0.65, stagger: 0.02 }, {
    hostId: 'AEFT', sourceText: txt, scope: 'character', fps: 30, clipDurationSec: 12.0
  });
  var dt = performance.now() - ts;
  perfRows.push({ chars: n, units: gen.granularMeta.unitCount, ms: Number(dt.toFixed(2)) });
  assert(gen.granularMeta.unitCount > 0 && dt < 2000, 'Evaluator generation exceeded threshold for ' + n + ' chars');
}

console.log('PHASE 5 BENCHMARKS (5.13 Node Evaluator/Generator - NOT Live Host UI FPS):');
console.log('  Catalog Boot + 92-Preset Registration: ' + tInitMs.toFixed(2) + ' ms');
console.log('  Evaluate All 92 Presets Switch Sweep: ' + switchAllMs.toFixed(2) + ' ms (' + (switchAllMs / allPresets.length).toFixed(3) + ' ms/preset)');
for (var prIdx = 0; prIdx < perfRows.length; prIdx++) {
  console.log('  ' + perfRows[prIdx].chars + ' chars (' + perfRows[prIdx].units + ' units): ' + perfRows[prIdx].ms.toFixed(2) + ' ms');
}

// ---------------------------------------------------------------------------
// 9. Minimal Wireframe Gallery UI Verification (HTML, CSS, Settings Sheet, Controls)
// ---------------------------------------------------------------------------
var htmlDoc = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
var cssDoc = fs.readFileSync(path.join(extDir, 'css', 'studio.css'), 'utf8');
assert(htmlDoc.indexOf('>Tyvani<') !== -1, 'Header must show Tyvani title');
assert(htmlDoc.indexOf('id="tm-btn-settings"') !== -1 && htmlDoc.indexOf('id="tm-conn-dot"') !== -1, 'Header must expose dot and settings button');
assert(htmlDoc.indexOf('id="tm-stage-top-left"') === -1, 'Top-left preview badge must stay removed');
assert(/>\s*Create\s*</.test(htmlDoc) && />\s*Apply to clip\s*</.test(htmlDoc) && />\s*Remove\s*</.test(htmlDoc), 'Footer must expose Remove, Create, and Apply to clip');
assert(/\.tm-card-grid[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/.test(cssDoc) && /\.tm-card-thumb[\s\S]*aspect-ratio:\s*16\s*\/\s*9;/.test(cssDoc), 'Preset gallery must use a 2-column grid with 16:9 card stages');
assert(/\.tm-transport \.tm-stage-circle-btn[\s\S]*border-radius:\s*6px;/.test(cssDoc), 'Transport Play/Replay buttons must sit beside timeline with 6px radius');

var domNodes = {};
function mkUiEl(tag, id) {
  var listeners = {};
  var classes = {};
  var node = {
    tagName: (tag || 'DIV').toUpperCase(), id: id || '', style: {}, children: [], value: '', checked: true, hidden: false,
    textContent: '', title: '', disabled: false, attributes: {},
    classList: {
      add: function (c) { classes[c] = true; }, remove: function (c) { delete classes[c]; },
      toggle: function (c, force) { if (force !== undefined) { if (force) classes[c] = true; else delete classes[c]; } else classes[c] = !classes[c]; },
      contains: function (c) { return !!classes[c]; }
    },
    setAttribute: function (k, v) { node.attributes[k] = String(v); },
    getAttribute: function (k) { return node.attributes[k] || null; },
    appendChild: function (c) { node.children.push(c); return c; },
    addEventListener: function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener: function () {},
    _trigger: function (ev) { (listeners[ev] || []).forEach(function (fn) { fn({ target: node, stopPropagation: function () {}, preventDefault: function () {} }); }); },
    querySelector: function (sel) {
      if (sel === '.tm-card-glyph') return mkUiEl('SPAN');
      if (sel === '.tm-card-thumb') return mkUiEl('DIV');
      return mkUiEl('DIV');
    },
    querySelectorAll: function () { return []; }
  };
  Object.defineProperty(node, 'className', { get: function () { return Object.keys(classes).join(' '); }, set: function (s) { classes = {}; String(s || '').split(/\s+/).forEach(function (c) { if (c) classes[c] = true; }); } });
  Object.defineProperty(node, 'innerHTML', {
    get: function () { return ''; },
    set: function (h) {
      node.children = [];
      var re = /id="([^"]+)"/g, m;
      while ((m = re.exec(String(h))) !== null) { if (!domNodes[m[1]]) domNodes[m[1]] = mkUiEl('DIV', m[1]); }
    }
  });
  if (id) domNodes[id] = node;
  return node;
}
var mIdRe = /id="([^"]+)"/g, mm;
while ((mm = mIdRe.exec(htmlDoc)) !== null) mkUiEl('DIV', mm[1]);
domNodes['tm-diag-drawer'].hidden = true;
domNodes['tm-preview-text'].value = 'Fuck you';
if (domNodes['tm-preview-color']) domNodes['tm-preview-color'].value = '#ffffff';

var wfCtx = {
  TM: {}, console: console, Math: Math, Date: Date, JSON: JSON,
  localStorage: { getItem: function () { return null; }, setItem: function () {} },
  performance: { now: function () { return 0; } },
  requestAnimationFrame: function () { return 1; }, cancelAnimationFrame: function () {},
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  location: { search: '' }, SystemPath: { EXTENSION: 'ext' },
  document: {
    readyState: 'complete', hidden: false,
    body: mkUiEl('BODY'), head: mkUiEl('HEAD'),
    getElementById: function (id) { return domNodes[id] || null; },
    createElement: function (t) { return mkUiEl(t); },
    querySelectorAll: function () { return []; },
    addEventListener: function () {}
  }
};
wfCtx.window = wfCtx;
vm.createContext(wfCtx);
[
  'js/presets.js', 'js/presets.user.js', 'js/inventory-data.js',
  'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/effect-registry.js',
  'js/core/text-segmentation.js', 'js/core/caption-timing.js', 'js/core/plugin-discovery.js',
  'js/core/plugin-adapters.js', 'js/core/phase5-library.js', 'js/core/animation-registry.js',
  'js/core/evaluator.js', 'js/core/keyframe-generator.js', 'js/core/capabilities.js',
  'js/core/host-bridge.js', 'js/core/selection.js', 'js/core/navigation.js',
  'js/services/preview-renderer.js', 'js/services/application-controller.js',
  'js/services/parameter-inspector.js', 'js/services/effect-stack.js',
  'js/services/preset-manager.js', 'js/services/diagnostics.js',
  'js/ui/tab-animations.js', 'js/panel.js'
].forEach(function (rel) { vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), wfCtx, { filename: rel }); });

assert.strictEqual(domNodes['tm-selected-title'].textContent, 'Soft Blur', 'Initial selected preset title must be Soft Blur');
assert.strictEqual(domNodes['tm-ctrl-dur-readout'].value, '0.65 s', 'Soft Blur Duration readout must read 0.65 s');
assert.strictEqual(domNodes['tm-ctrl-stagger-readout'].value, '0.035 s', 'Soft Blur Stagger readout must read 0.035 s');
assert.strictEqual(domNodes['tm-ctrl-blur-readout'].value, '20', 'Soft Blur Blur readout must read 20');
assert.strictEqual(domNodes['tm-ctrl-ease'].value, 'expoOut', 'Soft Blur Easing must be expoOut (Exponential Out)');
var first6Ids = domNodes['tm-anim-grid'].children.slice(0, 6).map(function (c) { return c.getAttribute('data-id'); });
assert.deepStrictEqual(first6Ids, ['apple-blur', 'spring-up', 'blur-reveal', 'glitch-hit', 'snap-zoom', 'word-cascade'], 'First 6 featured cards must match wireframe grid order');

// Gear toggles Settings sheet and hides Animations cleanly; Done restores Animations
domNodes['tm-btn-settings']._trigger('click');
assert.strictEqual(domNodes['tm-diag-drawer'].hidden, false, 'Clicking Settings gear must open Settings sheet');
assert.strictEqual(domNodes['tab-animations'].hidden, true, 'Opening Settings sheet must hide Animations view cleanly');
domNodes['tm-btn-settings-close']._trigger('click');
assert.strictEqual(domNodes['tm-diag-drawer'].hidden, true, 'Done button must close Settings sheet');
assert.strictEqual(domNodes['tab-animations'].hidden, false, 'Closing Settings sheet must restore Animations view');

console.log('PASS: Tyvani Row UI Layout, Soft Blur Defaults (650ms/35ms/20), 6-Row Order & Settings Sheet Toggle');
console.log('ALL PHASE 5 ANIMATION LIBRARY TESTS PASSED.');
