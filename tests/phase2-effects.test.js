'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

// Load Core Engine Modules
global.window = global;
require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var effectRegistry = require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

function near(a, b, tol, msg) {
  tol = tol || 1e-4;
  assert(Math.abs(a - b) <= tol, (msg || '') + ' expected ~' + b + ', got ' + a);
}

console.log('--- Running Phase 2 Native Effects Tests ---');

// 1. Effect Registry Validation (all 13 required native effect/capability entries)
var expectedFxIds = [
  'gaussianBlur', 'directionalBlur', 'radialBlur', 'transform', 'crop',
  'linearWipe', 'dropShadow', 'basic3d', 'turbulentDisplace', 'lumetriColor',
  'tint', 'nativeMask', 'textAnimator'
];
for (var i = 0; i < expectedFxIds.length; i++) {
  var fx = effectRegistry.getById(expectedFxIds[i]);
  assert(fx, 'Missing native effect registry entry: ' + expectedFxIds[i]);
  assert(fx.displayName && fx.hosts && fx.hosts.PPRO && fx.hosts.AEFT, 'Incomplete host metadata on ' + expectedFxIds[i]);
  assert(fx.hosts.PPRO.insertionStrategy && fx.hosts.PPRO.verificationStrategy && fx.hosts.PPRO.rollbackStrategy, 'Missing strategy strings on PPRO ' + expectedFxIds[i]);
  assert(fx.hosts.AEFT.insertionStrategy && fx.hosts.AEFT.verificationStrategy && fx.hosts.AEFT.rollbackStrategy, 'Missing strategy strings on AEFT ' + expectedFxIds[i]);
  assert(fx.performanceCost === 'lightweight' || fx.performanceCost === 'moderate' || fx.performanceCost === 'heavy', 'Invalid performanceCost on ' + expectedFxIds[i]);
}
console.log('PASS: Native Effect Registry (13 definitions validated)');

// 2. Scalar vs Vector Property Type Validation
assert.strictEqual(effectRegistry.validatePropertyWrite('gaussianBlur', 'blurriness', 40, 'PPRO').valid, true);
assert.strictEqual(effectRegistry.validatePropertyWrite('gaussianBlur', 'blurriness', [40, 40], 'PPRO').valid, false, 'Must reject vector into scalar');
assert.strictEqual(effectRegistry.validatePropertyWrite('transform', 'position', 960, 'PPRO').valid, false, 'Must reject scalar into 2D point');
assert.strictEqual(effectRegistry.validatePropertyWrite('transform', 'position', [960, 540], 'PPRO').valid, true);
assert.strictEqual(effectRegistry.validatePropertyWrite('tint', 'mapWhiteTo', '#2563EB', 'PPRO').valid, true);
assert.strictEqual(effectRegistry.validatePropertyWrite('tint', 'mapWhiteTo', 123, 'PPRO').valid, false);
assert.strictEqual(effectRegistry.validatePropertyWrite('crop', 'top', 150, 'PPRO').value, 100, 'Must clamp out-of-range crop %');
console.log('PASS: Scalar/Vector property type validation and range clamping');

// 3. Preset Registry & Schema v2 for all 7 Phase 2 Presets
registry.init();
assert.strictEqual(registry.PHASE2_IDS.length, 7, 'Must have 7 Phase 2 presets');
for (i = 0; i < registry.PHASE2_IDS.length; i++) {
  var pid = registry.PHASE2_IDS[i];
  var preset = registry.getById(pid);
  assert(preset, 'Missing Phase 2 preset: ' + pid);
  var vr = schema.validate(preset);
  assert(vr.valid, 'Invalid Phase 2 preset ' + pid + ': ' + vr.errors.join(', '));
  var pproCap = capabilities.validatePresetForHost(preset, 'full', 'PPRO');
  var aeCap = capabilities.validatePresetForHost(preset, 'full', 'AEFT');
  assert(pproCap.executable, pid + ' should be executable on PPRO');
  assert(aeCap.executable, pid + ' should be executable on AEFT');
}
var btwPproCap = capabilities.validatePresetForHost(registry.getById('blue-to-white-blur-reveal'), 'full', 'PPRO');
assert.strictEqual(btwPproCap.statusKind, 'warn', 'Premiere Blue-to-White must warn about partial color support');
console.log('PASS: 7 Phase 2 presets schema & capability checks');

// 4. Blue-to-White Blur Reveal Table Parity + Multi-Channel Easing + Color Interpolation
var btw = registry.getById('blue-to-white-blur-reveal');
var btwPlan = evaluator.buildPhasePlan(btw, { phase: 'in', duration: 0.6 }, 3.0);
var tableExpect = [
  { t: 0.00, posY: 40, blur: 24, opacity: 0, color: '#2563EB' },
  { t: 0.25, posY: 20, blur: 16, opacity: 45, color: '#3B82F6' },
  { t: 0.50, posY: 7, blur: 6, opacity: 85, color: '#93C5FD' },
  { t: 0.75, posY: 1, blur: 1, opacity: 100, color: '#E0F2FE' },
  { t: 1.00, posY: 0, blur: 0, opacity: 100, color: '#FFFFFF' }
];
for (i = 0; i < tableExpect.length; i++) {
  var row = tableExpect[i];
  var st = evaluator.evaluateAtTime(btwPlan, row.t * 0.6);
  near(st.posY, row.posY, 0.2, 'BTW posY @ ' + row.t);
  near(st.blur, row.blur, 0.2, 'BTW blur @ ' + row.t);
  near(st.opacity, row.opacity, 0.5, 'BTW opacity @ ' + row.t);
  assert.strictEqual(st.color, row.color, 'BTW color @ ' + row.t);
}
// Independent channel completion timing check on Whip Swipe (opacity finishes at 45% before pos & blur)
var whip = registry.getById('whip-swipe');
var whipPlan = evaluator.buildPhasePlan(whip, { phase: 'in', duration: 0.25 }, 2.0);
var whipHalf = evaluator.evaluateAtTime(whipPlan, 0.125); // 50% time -> opacity sub-window (0..0.45) is already 100%
assert.strictEqual(whipHalf.opacity, 100, 'Whip Swipe opacity completes early at 45%');
assert(whipHalf.dirBlurLength > 0, 'Whip Swipe blur remains active at 50%');
console.log('PASS: Blue-to-White table parity, color hex interpolation & independent channel timing');

// 5. Keyframe Generation on 1920x1080 & 1080x1920 + Bounds-Aware Origin + Frame Dedup
var resolutions = [[1920, 1080], [1080, 1920]];
for (var r = 0; r < resolutions.length; r++) {
  var W = resolutions[r][0], H = resolutions[r][1];
  var whipGen = keyframeGen.generate(whip, { phase: 'in', duration: 0.25 }, { hostId: 'PPRO', fps: 29.97, clipDurationSec: 2.0, frameWidth: W, frameHeight: H });
  assert(Math.abs(whipGen.tracks.posX[0].value) >= W * 0.5, 'Whip Swipe must start offscreen for ' + W + 'x' + H);
  assert.strictEqual(whipGen.tracks.posX[whipGen.tracks.posX.length - 1].value, 0, 'Whip Swipe must rest at 0 delta');
  assert.strictEqual(whipGen.tracks.dirBlurLength[0].value, 120);
  assert.strictEqual(whipGen.tracks.dirBlurLength[whipGen.tracks.dirBlurLength.length - 1].value, 0);

  // Off-center alignment-aware Curtain Reveal (e.g. left-aligned at cx=0.22)
  var curtain = registry.getById('curtain-reveal');
  var curtGen = keyframeGen.generate(curtain, { phase: 'in', duration: 0.5, maskDirection: 'center' }, {
    hostId: 'PPRO', fps: 30, clipDurationSec: 3.0, frameWidth: W, frameHeight: H, textAnchorNorm: [0.22, 0.78]
  });
  near(curtGen.tracks.cropLeft[0].value, 22, 0.1, 'Left-aligned Curtain Left start');
  near(curtGen.tracks.cropRight[0].value, 78, 0.1, 'Left-aligned Curtain Right start');
  near(curtGen.tracks.cropLeft[curtGen.tracks.cropLeft.length - 1].value, 0, 0.1);
  near(curtGen.tracks.cropRight[curtGen.tracks.cropRight.length - 1].value, 0, 0.1);

  // Letterbox Wipe centered at cy=0.78
  var letterbox = registry.getById('letterbox-wipe');
  var lbGen = keyframeGen.generate(letterbox, { phase: 'in-out', duration: 0.5 }, {
    hostId: 'PPRO', fps: 23.976, clipDurationSec: 2.5, frameWidth: W, frameHeight: H, textAnchorNorm: [0.22, 0.78]
  });
  near(lbGen.tracks.cropTop[0].value, 78, 0.1, 'Letterbox Top start calibrated to anchor Y');
  near(lbGen.tracks.cropBottom[0].value, 22, 0.1, 'Letterbox Bottom start calibrated to anchor Y');
  // In-out resting zero holds in middle
  var midKeys = lbGen.tracks.cropTop.filter(function (k) { return k.value === 0; });
  assert(midKeys.length >= 2, 'In+Out must preserve non-overlapping hold at 0%');
}
console.log('PASS: 1920x1080 & 1080x1920 generation, offscreen Whip Swipe & alignment-aware Letterbox/Curtain');

// 6. Premiere Pro ExtendScript Host VM Harness (Discovery, Insertion, Reuse, Localized Names, Order Conflict, Failure & Rollback)
function makePproMockProp(displayName, matchName, initVal, kfSupported) {
  var keys = [];
  var tv = false;
  var curVal = Array.isArray(initVal) ? initVal.slice() : initVal;
  return {
    displayName: displayName,
    matchName: matchName,
    areKeyframesSupported: function () { return kfSupported !== false; },
    isTimeVarying: function () { return tv; },
    setTimeVarying: function (v) { tv = !!v; if (!tv) keys = []; },
    getValue: function () { return Array.isArray(curVal) ? curVal.slice() : curVal; },
    setValue: function (v) {
      if (typeof v === 'object' && v !== null && !Array.isArray(curVal)) throw new Error('Vector written into scalar!');
      if (typeof v === 'number' && Array.isArray(curVal)) throw new Error('Scalar written into vector!');
      curVal = Array.isArray(v) ? v.slice() : v;
    },
    setColorValue: function (a, r, g, b) { curVal = [a, r, g, b]; },
    addKey: function (tm) {
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - tm.seconds) < 1e-6) return;
      keys.push({ t: tm.seconds, val: Array.isArray(curVal) ? curVal.slice() : curVal, interp: 0 });
      keys.sort(function (a, b) { return a.t - b.t; });
    },
    setValueAtKey: function (tm, v) {
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - tm.seconds) < 1e-6) { keys[i].val = Array.isArray(v) ? v.slice() : v; return; }
      keys.push({ t: tm.seconds, val: Array.isArray(v) ? v.slice() : v, interp: 0 });
    },
    setInterpolationTypeAtKey: function (tm, code) {
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - tm.seconds) < 1e-6) keys[i].interp = code;
    },
    removeKey: function (tm) {
      keys = keys.filter(function (k) { return Math.abs(k.t - tm.seconds) > 1e-6; });
    },
    getKeys: function () { return keys.map(function (k) { return { seconds: k.t }; }); },
    getValueAtKey: function (tm) {
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - tm.seconds) < 1e-6) return Array.isArray(keys[i].val) ? keys[i].val.slice() : keys[i].val;
      return null;
    }
  };
}

function makePproMockClip(name, startSec, endSec, inSec, isGraphic, existingFxComps) {
  var comps = [];
  if (isGraphic) {
    comps.push({
      displayName: 'Text',
      matchName: 'AE.PR Text',
      properties: { numItems: 2, 0: makePproMockProp('Source Text', 'Source Text', JSON.stringify({ textEditValue: 'Hello PPRO' }), false), 1: makePproMockProp('Position', 'TextPos', [0.5, 0.5], true) }
    });
    comps.push({
      displayName: 'Vector Motion',
      matchName: 'AE.ADBE VectorMotion',
      properties: {
        numItems: 4,
        0: makePproMockProp('Position', 'Pos', [0.5, 0.5]),
        1: makePproMockProp('Scale', 'Scale', 100),
        2: makePproMockProp('Rotation', 'Rot', 0),
        3: makePproMockProp('Anchor Point', 'Anchor', [0.5, 0.5])
      }
    });
  }
  comps.push({
    displayName: 'Motion',
    matchName: 'AE.ADBE Motion',
    properties: { numItems: 1, 0: makePproMockProp('Position', 'MotionPos', [960, 540]) }
  });
  comps.push({
    displayName: 'Opacity',
    matchName: 'AE.ADBE Opacity',
    properties: { numItems: 1, 0: makePproMockProp('Opacity', 'Op', 100) }
  });
  if (existingFxComps) {
    for (var e = 0; e < existingFxComps.length; e++) comps.push(existingFxComps[e]);
  }
  function makeList() {
    var obj = { numItems: comps.length };
    for (var i = 0; i < comps.length; i++) obj[i] = comps[i];
    return obj;
  }
  return {
    name: name,
    mediaType: 'Video',
    start: { seconds: startSec },
    end: { seconds: endSec },
    inPoint: { seconds: inSec },
    outPoint: { seconds: inSec + (endSec - startSec) },
    components: makeList(),
    _rawComps: comps,
    _syncComps: function () {
      this.components.numItems = comps.length;
      for (var i = 0; i < comps.length; i++) this.components[i] = comps[i];
    }
  };
}

function makeEffectComponentFactory(fxDisplayName) {
  if (fxDisplayName === 'Gaussian Blur') {
    var gb0 = makePproMockProp('Blurriness', 'AE.ADBE Gaussian Blur 2-0001', 0);
    var gb1 = makePproMockProp('Repeat Edge Pixels', 'AE.ADBE Gaussian Blur 2-0003', 1, false);
    return { displayName: 'Gaussian Blur', matchName: 'AE.ADBE Gaussian Blur 2', properties: { numItems: 2, 0: gb0, 1: gb1 } };
  }
  if (fxDisplayName === 'Directional Blur') {
    var db0 = makePproMockProp('Direction', 'AE.ADBE Motion Blur-0001', 90);
    var db1 = makePproMockProp('Blur Length', 'AE.ADBE Motion Blur-0002', 0);
    return { displayName: 'Directional Blur', matchName: 'AE.ADBE Motion Blur', properties: { numItems: 2, 0: db0, 1: db1 } };
  }
  if (fxDisplayName === 'Crop') {
    var c0 = makePproMockProp('Left', 'AE.ADBE Crop-0001', 0);
    var c1 = makePproMockProp('Top', 'AE.ADBE Crop-0002', 0);
    var c2 = makePproMockProp('Right', 'AE.ADBE Crop-0003', 0);
    var c3 = makePproMockProp('Bottom', 'AE.ADBE Crop-0004', 0);
    var c4 = makePproMockProp('Edge Feather', 'AE.ADBE Crop-0005', 0);
    return { displayName: 'Crop', matchName: 'AE.ADBE Crop', properties: { numItems: 5, 0: c0, 1: c1, 2: c2, 3: c3, 4: c4 } };
  }
  if (fxDisplayName === 'Transform') {
    var t0 = makePproMockProp('Anchor Point', 'AE.ADBE Geometry2-0001', [960, 540]);
    var t1 = makePproMockProp('Position', 'AE.ADBE Geometry2-0002', [960, 540]);
    var t2 = makePproMockProp('Scale Height', 'AE.ADBE Geometry2-0004', 100);
    return { displayName: 'Transform', matchName: 'AE.ADBE Geometry2', properties: { numItems: 3, 0: t0, 1: t1, 2: t2 } };
  }
  if (fxDisplayName === 'Tint') {
    var n0 = makePproMockProp('Map Black To', 'AE.ADBE Tint-0001', [255, 0, 0, 0]);
    var n1 = makePproMockProp('Map White To', 'AE.ADBE Tint-0002', [255, 255, 255, 255]);
    var n2 = makePproMockProp('Amount to Tint', 'AE.ADBE Tint-0003', 0);
    return { displayName: 'Tint', matchName: 'AE.ADBE Tint', properties: { numItems: 3, 0: n0, 1: n1, 2: n2 } };
  }
  return null;
}

function createPproSandbox(clips, opts) {
  opts = opts || {};
  var availableEffects = opts.availableEffects || ['Gaussian Blur', 'Directional Blur', 'Crop', 'Transform', 'Tint'];
  var failWriteOn = opts.failWriteOn || null;
  var pproJsx = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  var sandbox = {
    $: {},
    Time: function () { this.seconds = 0; },
    Folder: { myDocuments: { fsName: rootDir } },
    File: function (p) { this.fsName = p; this.exists = false; },
    JSON: JSON,
    Math: Math,
    Number: Number,
    String: String,
    Array: Array,
    Object: Object,
    Error: Error,
    isFinite: isFinite,
    parseInt: parseInt,
    decodeURI: decodeURI
  };

  function makeQeClip(backingClip) {
    return {
      name: backingClip.name,
      start: { secs: backingClip.start.seconds },
      addVideoEffect: function (fxObj) {
        if (opts.silentDropInsert) return true; // test verification catches dropped QE inserts
        var comp = makeEffectComponentFactory(fxObj._name);
        if (!comp) return false;
        if (failWriteOn && fxObj._name === failWriteOn) {
          comp.properties[0].setValueAtKey = function () { throw new Error('Simulated property write failure'); };
        }
        backingClip._rawComps.push(comp);
        backingClip._syncComps();
        return true;
      },
      removeVideoEffectAt: opts.allowQeRemove ? function (idx) {
        if (idx >= 0 && idx < backingClip._rawComps.length) {
          backingClip._rawComps.splice(idx, 1);
          backingClip._syncComps();
          return true;
        }
        return false;
      } : undefined
    };
  }

  sandbox.qe = {
    project: {
      getVideoEffectList: function () { return availableEffects.slice(); },
      getVideoEffectByName: function (nm) {
        if (availableEffects.indexOf(nm) !== -1) return { _name: nm };
        return null;
      },
      getActiveSequence: function () {
        return {
          numVideoTracks: 1,
          getVideoTrackAt: function () {
            return {
              numItems: clips.length,
              getItemAt: function (idx) { return makeQeClip(clips[idx]); }
            };
          }
        };
      }
    }
  };
  sandbox.app = {
    version: '23.6.0',
    enableQE: function () {},
    project: {
      activeSequence: {
        name: 'Test Seq 23.6',
        frameSizeHorizontal: opts.width || 1920,
        frameSizeVertical: opts.height || 1080,
        getSettings: function () { return { videoFrameRate: { seconds: 1 / (opts.fps || 30) } }; },
        getSelection: function () { return clips; }
      }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(pproJsx, sandbox);
  return sandbox;
}

// 6a. PPRO Effect Discovery + Phase 1 Verify + Cache Integration
var c1 = makePproMockClip('Title 1 (Trimmed)', 10, 14, 4.5, true);
var c2 = makePproMockClip('Title 2 (Multi)', 16, 20, 0, true);
var pproVm = createPproSandbox([c1, c2], {});
var p1Verify = JSON.parse(pproVm.$._TMN_.verifyPhase1());
assert.strictEqual(p1Verify.ok, true, 'PPRO verifyPhase1 must succeed');
assert.strictEqual(p1Verify.checks.timing.trimmedStartOffset, true, 'Trimmed clip inPoint must be detected');
assert.strictEqual(p1Verify.checks.keyframeWriteReadbackRollback.rollbackRestoredCleanly, true, 'Verify Phase 1 test must roll back cleanly');

var pproDisc = JSON.parse(pproVm.$._TMN_.discoverEffects());
assert.strictEqual(pproDisc.ok, true);
assert.strictEqual(pproDisc.effects.gaussianBlur.available, true);
assert.strictEqual(pproDisc.effects.crop.available, true);
capabilities.recordProbe('PPRO', pproDisc);
assert.strictEqual(effectRegistry.resolveHostEffectAvailability(['gaussianBlur', 'directionalBlur', 'crop', 'transform'], 'PPRO').allRuntimeVerified, true);

// 6b. Multi-clip Blur Reveal + Existing Effect Reuse
var blurRevealPreset = registry.getById('blur-reveal');
var brPlan = keyframeGen.generate(blurRevealPreset, { phase: 'in', duration: 0.5 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
var brApply1 = JSON.parse(pproVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: brPlan })));
assert.strictEqual(brApply1.ok, true, 'Multi-selection Blur Reveal failed: ' + JSON.stringify(brApply1));
assert.strictEqual(brApply1.applied, 2, 'Expected both selected clips animated');
assert(brApply1.details[0].effectsApplied.indexOf('gaussianBlur') !== -1);
// Second apply must REUSE Gaussian Blur without duplicating it!
var compsBeforeReuse = c1._rawComps.length;
var brApply2 = JSON.parse(pproVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: brPlan })));
assert.strictEqual(brApply2.ok, true);
assert.strictEqual(c1._rawComps.length, compsBeforeReuse, 'Existing Gaussian Blur must be reused, not duplicated');
assert(brApply2.details[0].reusedEffects.indexOf('gaussianBlur') !== -1);

// 6c. Mask Slide Up Effect Processing Order Check (Transform -> Crop) & Order Conflict Protection
var maskSlide = registry.getById('mask-slide-up');
var msClip = makePproMockClip('Mask Slide Clip', 0, 3, 0, true);
var msVm = createPproSandbox([msClip], {});
var msPlan = keyframeGen.generate(maskSlide, { phase: 'in', duration: 0.45 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
var msApply = JSON.parse(msVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: msPlan })));
assert.strictEqual(msApply.ok, true, 'Mask Slide Up failed: ' + JSON.stringify(msApply));
var trIdx = -1, crIdx = -1;
for (i = 0; i < msClip._rawComps.length; i++) {
  if (msClip._rawComps[i].matchName === 'AE.ADBE Geometry2') trIdx = i;
  if (msClip._rawComps[i].matchName === 'AE.ADBE Crop') crIdx = i;
}
assert(trIdx !== -1 && crIdx !== -1 && trIdx < crIdx, 'Transform MUST precede Crop in Effect Controls');
assert(msApply.details[0].animated.indexOf('transform.position') !== -1, 'Mask Slide Up must move Transform.Position so Motion/Crop stay stationary');
assert.strictEqual(msClip._rawComps[1].properties[0].getKeys().length, 0, 'Vector Motion Position must stay untouched for stationary Mask Slide Up');

// Pre-existing Crop above Transform conflict detection
var badOrderClip = makePproMockClip('Bad Order Clip', 0, 3, 0, true, [makeEffectComponentFactory('Crop')]);
var badOrderVm = createPproSandbox([badOrderClip], {});
var badOrderRes = JSON.parse(badOrderVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: msPlan })));
assert.strictEqual(badOrderRes.ok, false, 'Must reject existing Crop before Transform');
assert(badOrderRes.message.indexOf('EFFECT_ORDER_CONFLICT') !== -1);

// 6d. Localized / Non-English DisplayName Property Resolution Fallback
var locGb = {
  displayName: 'Weichzeichner (Gaussian)',
  matchName: 'AE.ADBE Gaussian Blur 2',
  properties: {
    numItems: 1,
    0: makePproMockProp('Weichzeichnung', 'AE.ADBE Gaussian Blur 2-0001', 0)
  }
};
var locClip = makePproMockClip('German Locale Clip', 0, 3, 0, true, [locGb]);
var locVm = createPproSandbox([locClip], {});
var locRes = JSON.parse(locVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: brPlan })));
assert.strictEqual(locRes.ok, true, 'MatchName property resolution must succeed even when localized German display names exist');

// 6e. Silent QE Drop Verification & Incomplete Rollback Reporting
var dropClip = makePproMockClip('Silent Drop', 0, 3, 0, true);
var dropVm = createPproSandbox([dropClip], { silentDropInsert: true });
var dropRes = JSON.parse(dropVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: brPlan })));
assert.strictEqual(dropRes.ok, false);
assert(dropRes.message.indexOf('EFFECT_VERIFICATION_FAILED') !== -1, 'Must verify inserted component in TrackItem.components');

var failWriteClip = makePproMockClip('Fail Write Rollback', 0, 3, 0, true);
var opProp = failWriteClip._rawComps[3].properties[0];
opProp.setTimeVarying(true);
opProp.addKey({ seconds: 1.5 });
opProp.setValueAtKey({ seconds: 1.5 }, 88);
var fwVm = createPproSandbox([failWriteClip], { failWriteOn: 'Gaussian Blur', allowQeRemove: false });
var fwRes = JSON.parse(fwVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'combine', plan: brPlan })));
assert.strictEqual(fwRes.ok, false);
assert(fwRes.message.indexOf('Incomplete rollback') !== -1, 'Must explicitly report when inserted effect cannot be removed programmatically via PPRO DOM');
assert.strictEqual(opProp.getValueAtKey({ seconds: 1.5 }), 88, 'Must restore pre-existing unrelated keyframes on rollback');

// 6f. Blue-to-White on PPRO reports partial support (Tint approx or color unavailable)
var btwClip = makePproMockClip('BTW PPRO', 0, 3, 0, true);
var btwVm = createPproSandbox([btwClip], {});
var btwPproPlan = keyframeGen.generate(btw, { phase: 'in', duration: 0.6 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
var btwPproRes = JSON.parse(btwVm.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: btwPproPlan })));
assert.strictEqual(btwPproRes.ok, true, 'BTW PPRO failed: ' + JSON.stringify(btwPproRes));
assert(btwPproRes.details[0].partialNotices.length > 0, 'Premiere must attach honest partialNotice for color transition');
console.log('PASS: Premiere Pro VM (Discovery, Insertion, Reuse, Order, Locale, Rollback & Partial Support)');

// 7. After Effects ExtendScript VM Harness (Effects, Native Mask Shape via sourceRectAtTime, Text Animator Fill Color, Rollback Deleting Added Effects)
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
  var list = initialProps.slice();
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

function createAeSandbox(opts) {
  opts = opts || {};
  var aeJsx = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');

  function FakeTextLayer() {}
  function FakeCompItem() {}
  function FakeShape() { this.vertices = []; this.closed = false; }

  var fxParade = makeAeGroup('Effects', 'ADBE Effect Parade', [], function (mn) {
    if (mn === 'ADBE Gaussian Blur 2') {
      var blurProp = makeAeGroup('Gaussian Blur', mn, [
        makeAeMockProp('Blurriness', 'ADBE Gaussian Blur 2-0001', 0, { throwOnAddKey: opts.failBlurWrite }),
        makeAeMockProp('Repeat Edge Pixels', 'ADBE Gaussian Blur 2-0003', 1, { kf: false })
      ]);
      return blurProp;
    }
    if (mn === 'ADBE Motion Blur') {
      return makeAeGroup('Directional Blur', mn, [
        makeAeMockProp('Direction', 'ADBE Motion Blur-0001', 90),
        makeAeMockProp('Blur Length', 'ADBE Motion Blur-0002', 0)
      ]);
    }
    return makeAeGroup(mn, mn, []);
  }, opts.denyMatchName);

  var maskParade = makeAeGroup('Masks', 'ADBE Mask Parade', [], function () {
    return makeAeGroup('Mask', 'ADBE Mask Atom', [
      makeAeMockProp('Mask Path', 'ADBE Mask Shape', new FakeShape()),
      makeAeMockProp('Mask Feather', 'ADBE Mask Feather', [0, 0]),
      makeAeMockProp('Mask Opacity', 'ADBE Mask Opacity', 100)
    ]);
  });

  var animatorsGroup = makeAeGroup('Animators', 'ADBE Text Animators', [], function () {
    var animProps = makeAeGroup('Properties', 'ADBE Text Animator Properties', [], function (pMn) {
      return makeAeMockProp(pMn, pMn, pMn === 'ADBE Text Fill Color' ? [1, 1, 1, 1] : [0, 0, 0]);
    });
    return makeAeGroup('Animator', 'ADBE Text Animator', [animProps]);
  });

  var tfGroup = makeAeGroup('Transform', 'ADBE Transform Group', [
    makeAeMockProp('Anchor Point', 'ADBE Anchor Point', [0, 0, 0]),
    makeAeMockProp('Position', 'ADBE Position', [960, 540, 0]),
    makeAeMockProp('Scale', 'ADBE Scale', [100, 100, 100]),
    makeAeMockProp('Rotation', 'ADBE Rotate Z', 0),
    makeAeMockProp('Opacity', 'ADBE Opacity', 100)
  ]);

  var textProps = makeAeGroup('Text', 'ADBE Text Properties', [
    makeAeMockProp('Source Text', 'ADBE Text Document', { text: 'AE Kinetic' }, { kf: false }),
    animatorsGroup
  ]);

  var layer = new FakeTextLayer();
  layer.name = 'AE Title Layer';
  layer.inPoint = 2.0;
  layer.outPoint = 6.0;
  layer.threeDLayer = false;
  layer.sourceRectAtTime = function () { return { left: -120, top: -40, width: 320, height: 80 }; };
  layer.property = function (mn) {
    if (mn === 'ADBE Transform Group') return tfGroup;
    if (mn === 'ADBE Effect Parade') return fxParade;
    if (mn === 'ADBE Mask Parade') return maskParade;
    if (mn === 'ADBE Text Properties') return textProps;
    return null;
  };

  var comp = new FakeCompItem();
  comp.name = 'AE Comp';
  comp.width = 1920;
  comp.height = 1080;
  comp.duration = 10;
  comp.frameRate = 29.97;
  comp.selectedLayers = [layer];

  var sandbox = {
    $: {},
    TextLayer: FakeTextLayer,
    CompItem: FakeCompItem,
    Shape: FakeShape,
    KeyframeInterpolationType: { LINEAR: 1, BEZIER: 2, HOLD: 3 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    ParagraphJustification: { CENTER_JUSTIFY: 1 },
    PropertyValueType: { NO_VALUE: 0 },
    Folder: { myDocuments: { fsName: rootDir } },
    File: function (p) { this.fsName = p; this.exists = false; },
    app: { version: '23.0', beginUndoGroup: function () {}, endUndoGroup: function () {}, project: { activeItem: comp } },
    JSON: JSON, Math: Math, Number: Number, String: String, Array: Array, Object: Object, Error: Error, isFinite: isFinite, parseInt: parseInt, isNaN: isNaN
  };
  vm.createContext(sandbox);
  vm.runInContext(aeJsx, sandbox);
  return { sandbox: sandbox, layer: layer, fxParade: fxParade, maskParade: maskParade, animatorsGroup: animatorsGroup, tfGroup: tfGroup };
}

var ae1 = createAeSandbox({});
var aeP1 = JSON.parse(ae1.sandbox.$._TMN_.ae_verifyPhase1());
assert.strictEqual(aeP1.ok, true, 'AE verifyPhase1 must succeed');
assert.strictEqual(aeP1.checks.keyframeWriteReadbackRollback.rollbackRestoredCleanly, true);

var aeDisc = JSON.parse(ae1.sandbox.$._TMN_.ae_discoverEffects());
assert.strictEqual(aeDisc.ok, true);
assert.strictEqual(aeDisc.effects.gaussianBlur.available, true);
assert.strictEqual(aeDisc.effects.nativeMask.available, true);
assert.strictEqual(aeDisc.effects.textAnimator.available, true);

// AE Blue-to-White native fill color + Gaussian Blur + Pos + Opacity
var aeBtwPlan = keyframeGen.generate(btw, { phase: 'in', duration: 0.6 }, { hostId: 'AEFT', fps: 29.97, clipDurationSec: 4.0 });
var aeBtwRes = JSON.parse(ae1.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aeBtwPlan })));
assert.strictEqual(aeBtwRes.ok, true, 'AE Blue-to-White failed: ' + JSON.stringify(aeBtwRes));
assert(aeBtwRes.details[0].animated.indexOf('textAnimator.fillColor') !== -1, 'AE must apply native ADBE Text Fill Color animator');
assert(aeBtwRes.details[0].animated.indexOf('gaussianBlur.blurriness') !== -1, 'AE must apply ADBE Gaussian Blur 2');

// AE Mask Slide Up uses stationary ADBE Mask Atom + Text Animator Position 3D (Layer Position untouched!)
var aeMs = createAeSandbox({});
var aeMsPlan = keyframeGen.generate(maskSlide, { phase: 'in', duration: 0.45 }, { hostId: 'AEFT', fps: 30, clipDurationSec: 4.0 });
var aeMsRes = JSON.parse(aeMs.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aeMsPlan })));
assert.strictEqual(aeMsRes.ok, true);
assert(aeMsRes.details[0].animated.indexOf('mask.stationary') !== -1);
assert(aeMsRes.details[0].animated.indexOf('textAnimator.position3D') !== -1);
assert.strictEqual(aeMs.tfGroup.property('ADBE Position').numKeys, 0, 'AE Transform Position must remain static so mask clips text inside textAnimator');

// AE Failed Insertion & Partial Rollback removes newly added Mask / Animator / Effects cleanly!
var aeFail = createAeSandbox({ failBlurWrite: true });
var posBeforeFail = aeFail.tfGroup.property('ADBE Position');
posBeforeFail.setValue([500, 300, 0]);
var aeFailRes = JSON.parse(aeFail.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aeBtwPlan })));
assert.strictEqual(aeFailRes.ok, false);
assert.strictEqual(aeFail.fxParade.numProperties, 0, 'AE rollback must delete newly inserted Gaussian Blur on failure');
assert.strictEqual(aeFail.tfGroup.property('ADBE Position').numKeys, 0, 'AE rollback must restore pre-apply Transform keys');
assert.strictEqual(aeFail.tfGroup.property('ADBE Position').value[0], 500, 'AE rollback must restore exact pre-apply resting value');
console.log('PASS: After Effects VM (Discovery, Masks via sourceRectAtTime, Text Animator Color, Full Rollback)');

// 8. Unsupported Host Capability Gating After Negative Discovery Probe
var negCapCheck = capabilities.validatePresetForHost(registry.getById('blur-reveal'), 'full', 'PPRO');
capabilities.recordProbe('PPRO', { effects: { gaussianBlur: { available: false, reason: 'Missing plugin' } } });
var blockedRes = capabilities.validatePresetForHost(registry.getById('blur-reveal'), 'full', 'PPRO');
assert.strictEqual(blockedRes.executable, false);
assert.strictEqual(blockedRes.statusLabel, 'Effect Missing');
// Reset discovery to valid so module state stays clean
capabilities.recordProbe('PPRO', pproDisc);
assert(negCapCheck);
console.log('PASS: Capability gating after negative host effect discovery');

// 9. DOM Integration Test: Preview Parity + Application Controller
function makeFakeEl(tag) {
  var children = [];
  var el = {
    tagName: tag || 'DIV',
    style: {},
    className: '',
    hidden: false,
    textContent: '',
    value: '',
    parentNode: null,
    classList: {
      toggle: function () {},
      add: function () {},
      remove: function () {}
    },
    addEventListener: function () {},
    setAttribute: function () {},
    appendChild: function (c) { c.parentNode = el; children.push(c); return c; },
    insertBefore: function (n, ref) { n.parentNode = el; children.push(n); return n; },
    querySelectorAll: function () { return []; }
  };
  return el;
}

var domMap = {
  'tm-stage': makeFakeEl('DIV'),
  'tm-preview-copy': makeFakeEl('SPAN'),
  'tm-stage-progress-bar': makeFakeEl('DIV'),
  'tm-preview-mode': makeFakeEl('SPAN'),
  'tm-preview-play': makeFakeEl('BUTTON'),
  'tm-preview-restart': makeFakeEl('BUTTON')
};
domMap['tm-stage'].appendChild(domMap['tm-preview-copy']);

global.document = {
  hidden: false,
  getElementById: function (id) { return domMap[id] || null; },
  createElement: makeFakeEl,
  addEventListener: function () {}
};
global.performance = { now: function () { return 1000; } };
var rafCb = null;
global.requestAnimationFrame = function (fn) { rafCb = fn; return 1; };
global.cancelAnimationFrame = function () { rafCb = null; };

global.TM.host = {
  getHostId: function () { return 'PPRO'; },
  isCEP: function () { return true; },
  callHost: function (fn, payload, cb) {
    if (fn === 'tmApplyAnimationPlan') {
      cb(JSON.parse(pproVm.$._TMN_.applyAnimationPlan(JSON.stringify(payload))));
    }
  }
};
global.TM.selection = {
  getState: function () {
    return {
      hasSelection: true,
      selectedCount: 2,
      fps: 30,
      clipDurationSec: 4.0,
      frame: [1920, 1080],
      textAnchorNorm: [0.5, 0.5]
    };
  }
};

require(path.join(extDir, 'js', 'services', 'preview-renderer.js'));
require(path.join(extDir, 'js', 'services', 'application-controller.js'));

global.TM.preview.init();
global.TM.preview.playPreset(btw, { phase: 'in', duration: 0.6 });
assert(rafCb, 'Preview renderer must schedule rAF frame');
rafCb(1000); // exact t=0 -> #2563EB + heavy blur
assert(domMap['tm-preview-copy'].style.filter.indexOf('blur(') !== -1, 'Preview must render CSS Gaussian blur');
assert.strictEqual(domMap['tm-preview-copy'].style.color, '#2563EB', 'Preview must render start color #2563EB');
rafCb(1600); // t=0.6s -> resting white #FFFFFF + zero blur
assert.strictEqual(domMap['tm-preview-copy'].style.color, '#FFFFFF', 'Preview must resolve end color #FFFFFF at t=0.6s');
assert.strictEqual(domMap['tm-preview-copy'].style.filter, '', 'Preview blur must reach zero at t=0.6s');

var letterboxPreset = registry.getById('letterbox-wipe');
global.TM.preview.playPreset(letterboxPreset, { phase: 'in', duration: 0.5 });
rafCb(1000);
assert(domMap['tm-preview-copy'].parentNode.style.clipPath.indexOf('inset(50.00% 0.00% 50.00% 0.00%)') !== -1, 'Preview must render exact center inset clipPath for Letterbox Wipe at t=0');

var ctrlDone = false;
global.TM.controller.apply(blurRevealPreset, { phase: 'in', duration: 0.5 }, { scope: 'full', mode: 'replace' }, function (res) {
  ctrlDone = true;
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.verified, true);
  assert.strictEqual(res.statusClassification, 'Verified Native');
});
assert.strictEqual(ctrlDone, true, 'Controller apply pipeline must complete');

// Controller on Blue-to-White in Premiere reports Partially Supported
var btwCtrlDone = false;
global.TM.controller.apply(btw, { phase: 'in', duration: 0.6 }, { scope: 'full', mode: 'replace' }, function (res) {
  btwCtrlDone = true;
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.statusClassification, 'Partially Supported');
  assert(res.warnings.length > 0);
});
assert.strictEqual(btwCtrlDone, true);

console.log('PASS: Preview Renderer (blur + color + clipPath) & Application Controller End-to-End');
console.log('ALL PHASE 2 TESTS PASSED');
