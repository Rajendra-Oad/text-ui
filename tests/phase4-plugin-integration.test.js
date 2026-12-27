'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

// Load synthetic mock inventory fixture + Core Engine modules
global.window = global;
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
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

function near(a, b, tol, msg) {
  tol = tol || 1e-4;
  assert(Math.abs(a - b) <= tol, (msg || '') + ' expected ~' + b + ', got ' + a);
}

console.log('--- Running Phase 4 Third-Party Plugin Integration Tests ---');

// ---------------------------------------------------------------------------
// 1. Disk Plugin Discovery, Taxonomy Separation & Version Handling
// ---------------------------------------------------------------------------
pluginDiscovery.resetForTest();
var diskSummary = pluginDiscovery.loadDiskInventory(global.TM_INVENTORY);
assert(diskSummary.lastDiskScanAt, 'Disk scan timestamp missing');
assert.strictEqual(diskSummary.runtimeProbed, false, 'Disk scan must NOT set runtimeProbed=true');

var sShakeRec = pluginDiscovery.getRecord('s_shake');
assert(sShakeRec && sShakeRec.diskDetected === true, 'S_Shake must be Detected on Disk from local TM_INVENTORY');
assert.strictEqual(sShakeRec.version, '16.502', 'Expected Sapphire 2023.52 version 16.502');
assert.strictEqual(sShakeRec.statusByHost.PPRO, pluginDiscovery.STATUS.DETECTED_ON_DISK, 'Disk scan must NOT claim Runtime Detected or Verified Plugin');
assert.strictEqual(sShakeRec.statusByHost.AEFT, pluginDiscovery.STATUS.DETECTED_ON_DISK);

// Sapphire 2023.52 mock fixture does NOT contain S_BlurRadial.aex -> must honestly be Not Installed
var sRadialRec = pluginDiscovery.getRecord('s_blurRadial');
assert(sRadialRec && sRadialRec.diskDetected === false, 'S_BlurRadial is absent from Sapphire 2023.52 on disk');
assert.strictEqual(sRadialRec.statusByHost.PPRO, pluginDiscovery.STATUS.NOT_INSTALLED);

// Boris FX Continuum 2023.5 version + Glitch + Light Sweep + Title Studio proprietary flag
var bccGlitchRec = pluginDiscovery.getRecord('bcc_videoGlitch');
assert(bccGlitchRec && bccGlitchRec.diskDetected === true);
assert.strictEqual(bccGlitchRec.version, '16.5.3', 'Expected Continuum 2023.5 version 16.5.3');
var bccTitleRec = pluginDiscovery.getRecord('bcc_titleStudio');
assert(bccTitleRec && bccTitleRec.proprietaryUI === true, 'BCC Title Studio must be flagged proprietaryUI');
assert.strictEqual(bccTitleRec.statusByHost.PPRO, pluginDiscovery.STATUS.PARTIALLY_SUPPORTED);

// Red Giant Universe runtime-only must be Unsupported / Not automatable
var uniRec = pluginDiscovery.getRecord('rg_universe');
assert(uniRec && uniRec.kind === pluginDiscovery.PLUGIN_KINDS.STANDALONE);
assert.strictEqual(uniRec.statusByHost.PPRO, pluginDiscovery.STATUS.UNSUPPORTED);

// Taxonomy separation check (CEP extensions vs Third-Party plugins vs ScriptUI)
assert(diskSummary.extensions.length > 0);
for (var exi = 0; exi < diskSummary.extensions.length; exi++) {
  assert.strictEqual(diskSummary.extensions[exi].automatableAsEffect, false, 'CEP/ScriptUI item must never be treated as automatable effect');
  assert(
    diskSummary.extensions[exi].kind === pluginDiscovery.PLUGIN_KINDS.CEP_EXTENSION ||
    diskSummary.extensions[exi].kind === pluginDiscovery.PLUGIN_KINDS.SCRIPTUI,
    'Unexpected extension taxonomy kind: ' + diskSummary.extensions[exi].kind
  );
}
console.log('PASS: Disk Discovery, Version Detection (16.502 / 16.5.3), Honest Absence & Taxonomy Separation');

// ---------------------------------------------------------------------------
// 2. Runtime Discovery, Missing Plugin Handling & Discovery Caching
// ---------------------------------------------------------------------------
var sumBefore = pluginDiscovery.getSummary('PPRO');
var sumCached = pluginDiscovery.getSummary('PPRO');
assert.strictEqual(sumBefore, sumCached, 'Cached summary reference must be returned until discovery changes');

pluginDiscovery.recordRuntimeDiscovery('PPRO', {
  plugins: [
    { displayName: 'S_Shake', matchName: 'S_Shake', category: 'Sapphire', version: '16.502' },
    { displayName: 'S_Glow', matchName: 'S_Glow', category: 'Sapphire' },
    { displayName: 'S_BlurDirectional', matchName: 'S_BlurDirectional', category: 'Sapphire' },
    { displayName: 'BCC Video Glitch', matchName: 'BCC Video Glitch', category: 'Boris FX Continuum' },
    { displayName: 'BCC Light Sweep', matchName: 'BCC Light Sweep', category: 'Boris FX Continuum' },
    // Intentionally omit 'S_Rays' so we verify missing-at-runtime marking even though disk binary exists
    // Intentionally include native 'Glow' WITHOUT BCC category to verify it does NOT spoof BCC Glow
    { displayName: 'Glow', matchName: 'AE.ADBE Glo2', category: 'Stylize' }
  ]
});

var sumAfter = pluginDiscovery.getSummary('PPRO');
assert.notStrictEqual(sumBefore, sumAfter, 'Cache must invalidate after recordRuntimeDiscovery');
assert.strictEqual(sumAfter.runtimeProbed, true);
assert.strictEqual(pluginDiscovery.getRecord('s_shake').statusByHost.PPRO, pluginDiscovery.STATUS.RUNTIME_DETECTED);
assert.strictEqual(pluginDiscovery.getRecord('s_rays').statusByHost.PPRO, pluginDiscovery.STATUS.NOT_INSTALLED, 'Disk binary absent from runtime list must report Not Installed');
assert.strictEqual(pluginDiscovery.getRecord('bcc_glow').statusByHost.PPRO, pluginDiscovery.STATUS.NOT_INSTALLED, 'Native Glow must not spoof Continuum BCC Glow');
console.log('PASS: Runtime Discovery, Caching & Anti-Spoof Name Resolution');

// ---------------------------------------------------------------------------
// 3. Dynamic Parameter Resolution, Localized Aliases, Custom/Type Rejections
// ---------------------------------------------------------------------------
// Reorder parameter indexes intentionally to prove NO hardcoded index dependence!
var shiftedSapphireShakeParams = [
  { index: 0, displayName: 'Random Unrelated Slider', matchName: 'Other-0', valueType: 'scalar', keyframeSupport: true },
  { index: 3, displayName: 'Amplitude', matchName: 'S_Shake-Amplitude', valueType: 'scalar', min: 0, max: 16, keyframeSupport: true },
  { index: 7, displayName: 'Frequency', matchName: 'S_Shake-Frequency', valueType: 'scalar', min: 0.1, max: 100, keyframeSupport: true },
  { index: 9, displayName: 'Random Seed', matchName: 'Seed', valueType: 'scalar', min: 0, max: 10000, keyframeSupport: true }
];
var resShake = pluginAdapters.resolveParameters('s_shake', shiftedSapphireShakeParams, ['shakeIntensity', 'shakeFrequency', 'seed']);
assert.strictEqual(resShake.ok, true);
assert.strictEqual(resShake.resolved.shakeIntensity.discoveredIndex, 3);
assert.strictEqual(resShake.resolved.shakeFrequency.discoveredIndex, 7);

// Localized / Display-Name Alias Resolution (non-default matchName, matching alias)
var localizedParams = [
  { index: 4, displayName: 'Glow Brightness', matchName: 'SAP_GLOW_PARAM_99', valueType: 'scalar', min: 0, max: 25, keyframeSupport: true },
  { index: 5, displayName: 'Glow Width', matchName: 'SAP_GLOW_WIDTH', valueType: 'scalar', min: 0, max: 2, keyframeSupport: true },
  { index: 6, displayName: 'Glow Color', matchName: 'SAP_GLOW_COL', valueType: 'color', keyframeSupport: true }
];
var resLocGlow = pluginAdapters.resolveParameters('s_glow', localizedParams, ['glowIntensity', 'glowRadius', 'glowColor']);
assert.strictEqual(resLocGlow.ok, true);
assert.strictEqual(resLocGlow.resolved.glowIntensity.discoveredIndex, 4);

// Reject Unsupported Custom Type & Unkeyframeable Required Parameter & Vector<->Scalar Mismatch
var badCustomParams = [
  { index: 1, displayName: 'Amplitude', matchName: 'Amplitude', valueType: 'custom', keyframeSupport: false }
];
var resCustom = pluginAdapters.resolveParameters('s_shake', badCustomParams, ['shakeIntensity']);
assert.strictEqual(resCustom.ok, false, 'Custom/opaque parameter type must be rejected');

var scalarIntoVec = pluginAdapters.validateParamValue({ displayName: 'Center', valueType: 'point2d' }, 'point2d', 0.5);
assert.strictEqual(scalarIntoVec.valid, false, 'Scalar into 2D vector must fail validation');
var vecIntoScalar = pluginAdapters.validateParamValue({ displayName: 'Amplitude', valueType: 'scalar' }, 'scalar', [1, 2]);
assert.strictEqual(vecIntoScalar.valid, false, 'Vector array into scalar must fail validation');

// Reject proprietary BCC Title Studio automation
var tsCheck = pluginAdapters.resolveParameters('bcc_titleStudio', null, ['glowIntensity']);
assert.strictEqual(tsCheck.ok, false);
console.log('PASS: Dynamic Shifted-Index Resolution, Localized Aliases, Proprietary Rejection & Type Safety');

// ---------------------------------------------------------------------------
// 4. Backend Selection, Native Fallback & User-Disabled Fallback (Sections 4.7, 4.8, 4.9)
// ---------------------------------------------------------------------------
registry.init();
var allPresets = registry.getAll();
assert(allPresets.length >= 56, 'Expected >= 56 presets including Phase 4 library, got ' + allPresets.length);
for (var pi = 0; pi < registry.PHASE4_IDS.length; pi++) {
  var p4 = registry.getById(registry.PHASE4_IDS[pi]);
  assert(p4 && schema.validate(p4).valid, 'Invalid Phase 4 preset: ' + registry.PHASE4_IDS[pi]);
}
// Ensure existing Phase 2 IDs were reused without duplicate preset IDs
var ids = {};
for (var ai = 0; ai < allPresets.length; ai++) {
  assert(!ids[allPresets[ai].id], 'Duplicate preset ID detected: ' + allPresets[ai].id);
  ids[allPresets[ai].id] = true;
}

var slamShake = registry.getById('slam-and-shake');
var glitchHit = registry.getById('glitch-hit');
var zoomBurst = registry.getById('zoom-burst');

// Auto selects runtime-verified Sapphire S_Shake for Slam & Shake on PPRO
var selAuto = pluginAdapters.selectBackend(slamShake, { backendPreference: 'auto', allowFallback: true }, 'PPRO');
assert.strictEqual(selAuto.selectedBackend, 'sapphire');
assert.strictEqual(selAuto.pluginId, 's_shake');

// Forcing Native Fallback generates deterministic seeded posX/posY/rotation shake keyframes
var slamNativePlan = keyframeGen.generate(slamShake, { backendPreference: 'native', seed: 9001, duration: 0.55 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
assert.strictEqual(slamNativePlan.backend.selectedBackend, 'native');
assert.strictEqual(slamNativePlan.pluginOperations.length, 0);
assert(slamNativePlan.tracks.posX && slamNativePlan.tracks.posX.length >= 8, 'Native fallback must synthesize seeded posX shake keyframes');
assert(slamNativePlan.tracks.rotation && slamNativePlan.tracks.rotation.length >= 8);
near(slamNativePlan.tracks.posX[slamNativePlan.tracks.posX.length - 1].value, 0, 0.01, 'Shake must settle cleanly at 0');

// Sapphire Backend generates S_Shake pluginOperation and omits conflicting posX shake keyframes
var slamSapPlan = keyframeGen.generate(slamShake, { backendPreference: 'sapphire', seed: 9001, duration: 0.55 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 3.0 });
assert.strictEqual(slamSapPlan.pluginOperations.length, 1);
assert.strictEqual(slamSapPlan.pluginOperations[0].pluginId, 's_shake');
assert(!slamSapPlan.tracks.posX, 'Sapphire S_Shake plan should not write duplicate native position shake');

// Unavailable effect fallback + Disabled Fallback blocking
// Requesting Continuum on Zoom Burst (bcc_radialBlur was NOT added to runtime list above)
var zbFallback = pluginAdapters.selectBackend(zoomBurst, { backendPreference: 'continuum', allowFallback: true }, 'PPRO');
assert.strictEqual(zbFallback.executable, true);
assert.strictEqual(zbFallback.selectedBackend, 'native');
assert.strictEqual(zbFallback.fallbackUsed, true);

var zbBlocked = pluginAdapters.selectBackend(zoomBurst, { backendPreference: 'continuum', allowFallback: false }, 'PPRO');
assert.strictEqual(zbBlocked.executable, false, 'Disabled fallback MUST block when requested plugin is unavailable at runtime');

// Performance classification check on Heavy/Very Heavy effects
pluginDiscovery.recordRuntimeDiscovery('PPRO', {
  plugins: [
    { displayName: 'BCC Lens Blur', matchName: 'BCC Lens Blur', category: 'Boris FX Continuum' },
    { displayName: 'BCC Video Glitch', matchName: 'BCC Video Glitch', category: 'Boris FX Continuum' },
    { displayName: 'S_Shake', matchName: 'S_Shake', category: 'Sapphire' }
  ]
});
var depthPush = registry.getById('depth-push');
var dpCost = pluginAdapters.selectBackend(depthPush, { backendPreference: 'continuum' }, 'PPRO');
assert.strictEqual(dpCost.performanceCost, 'very-heavy');
assert(dpCost.warnings.some(function (w) { return /VERY-HEAVY|Core i3/i.test(w); }), 'Expected CPU cost warning for Very Heavy plugin');
console.log('PASS: Backend Selection, Native Fallbacks, Disabled-Fallback Gating & Cost Warnings');

// ---------------------------------------------------------------------------
// 5. Premiere Pro VM Tests: Plugin Discovery, Insertion, Ownership Protection,
//    Partial Param Write Failure & Incomplete-Removal Rollback Honest Reporting
// ---------------------------------------------------------------------------
function makePproMockProp(dn, mn, initVal, kf, opts) {
  opts = opts || {};
  var keys = [], val = initVal, tv = false;
  function toSec(t) { return (t && typeof t.seconds === 'number') ? t.seconds : Number(t); }
  return {
    displayName: dn, matchName: mn,
    isTimeVarying: function () { return tv; },
    setTimeVarying: function (b) { tv = !!b; if (!b) keys = []; },
    canVaryOverTime: function () { return kf !== false; },
    getValue: function () { return val; },
    getValueAtKey: function (tm) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return Array.isArray(keys[i].v) ? keys[i].v.slice() : keys[i].v;
      return val;
    },
    getValueAtTime: function (tm) {
      if (keys.length) return this.getValueAtKey(tm);
      return val;
    },
    setValue: function (v) { val = v; },
    setColorValue: function (r, g, b, a) { val = [r, g, b, a]; },
    addKey: function (tm) {
      if (opts.throwAdd) throw new Error('Simulated param key error');
      tv = true;
      var ts = toSec(tm);
      keys.push({ t: ts, v: val, interp: 0 });
    },
    setValueAtKey: function (tm, v) {
      if (opts.throwWrite) throw new Error('Simulated partial write failure');
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) { keys[i].v = v; return; }
      keys.push({ t: ts, v: v, interp: 0 });
    },
    setInterpolationTypeAtKey: function (tm, c) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) { keys[i].interp = c; return; }
    },
    removeKey: function (tm) { var ts = toSec(tm); keys = keys.filter(function (k) { return Math.abs(k.t - ts) > 0.002; }); },
    removeKeyRange: function (a, b) { var sa = toSec(a), sb = toSec(b); keys = keys.filter(function (k) { return k.t < sa - 0.001 || k.t > sb + 0.001; }); },
    getKeys: function () { return keys.map(function (k) { return { seconds: k.t }; }); },
    _keys: keys
  };
}

function makePproClip(name, extraComps) {
  var comps = [
    {
      displayName: 'Motion', matchName: 'AE.ADBE Motion',
      properties: {
        numItems: 4,
        0: makePproMockProp('Position', 'Pos', [0.5, 0.5]),
        1: makePproMockProp('Scale', 'Sc', 100),
        2: makePproMockProp('Rotation', 'Rot', 0),
        3: makePproMockProp('Anchor Point', 'Anc', [0.5, 0.5])
      }
    },
    { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: { numItems: 1, 0: makePproMockProp('Opacity', 'Op', 100) } }
  ];
  if (extraComps) for (var i = 0; i < extraComps.length; i++) comps.push(extraComps[i]);
  var obj = { numItems: comps.length };
  for (var j = 0; j < comps.length; j++) obj[j] = comps[j];
  return {
    name: name, mediaType: 'Video',
    start: { seconds: 1 }, end: { seconds: 5 }, inPoint: { seconds: 0 }, outPoint: { seconds: 4 },
    components: obj, _rawComps: comps,
    _sync: function () { obj.numItems = comps.length; for (var k = 0; k < comps.length; k++) obj[k] = comps[k]; }
  };
}

function createPproPhase4VM(clips, opts) {
  opts = opts || {};
  var available = opts.available || ['S_Shake', 'S_Glow', 'BCC Video Glitch'];
  var pproJsx = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  var sandbox = {
    $: {}, Time: function () { this.seconds = 0; }, Folder: { myDocuments: { fsName: rootDir } },
    File: function (p) { this.fsName = p; this.exists = false; },
    JSON: JSON, Math: Math, Number: Number, String: String, Array: Array, Object: Object, Error: Error, isFinite: isFinite, parseInt: parseInt, decodeURI: decodeURI
  };

  function makeCompFromEffect(name) {
    if (name === 'S_Shake') {
      var sh0 = makePproMockProp('Seed', 'S_Shake-Seed', 0);
      var sh1 = makePproMockProp('Frequency', 'S_Shake-Frequency', 8, true, { throwWrite: !!opts.failSecondParam });
      var sh2 = makePproMockProp('Amplitude', 'S_Shake-Amplitude', 1);
      return { displayName: 'S_Shake', matchName: 'S_Shake', properties: { numItems: 3, 0: sh0, 1: sh1, 2: sh2 } };
    }
    if (name === 'BCC Video Glitch') {
      return {
        displayName: 'BCC Video Glitch', matchName: 'BCC Video Glitch',
        properties: {
          numItems: 4,
          0: makePproMockProp('Random Seed', 'Seed', 1),
          1: makePproMockProp('Horizontal Offset', 'HorizOffset', 0),
          2: makePproMockProp('Color Split', 'ColorSplit', 0),
          3: makePproMockProp('Glitch Amount', 'GlitchAmount', 0)
        }
      };
    }
    return null;
  }

  var qeClip = {
    name: clips[0].name,
    start: { secs: clips[0].start.seconds },
    addVideoEffect: function (fxObj) {
      var c = makeCompFromEffect(fxObj._name);
      if (!c) return false;
      clips[0]._rawComps.push(c);
      clips[0]._sync();
      return true;
    }
  };
  if (opts.allowQeRemove) {
    qeClip.removeVideoEffectAt = function (idx) {
      clips[0]._rawComps.splice(idx, 1);
      clips[0]._sync();
      return true;
    };
  }

  sandbox.app = {
    version: '23.6.0',
    enableQE: function () {},
    project: {
      activeSequence: {
        name: 'Seq', frameSizeHorizontal: 1920, frameSizeVertical: 1080,
        getSettings: function () { return { videoFrameRate: { seconds: 1 / 30 } }; },
        getSelection: function () { return clips; }
      }
    }
  };
  sandbox.qe = {
    project: {
      getVideoEffectList: function () { return available.slice(); },
      getVideoEffectByName: function (nm) { return available.indexOf(nm) !== -1 ? { _name: nm } : null; },
      getActiveSequence: function () {
        return {
          numVideoTracks: 1,
          getVideoTrackAt: function () { return { numItems: 1, getItemAt: function () { return qeClip; } }; }
        };
      }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(pproJsx, sandbox);
  return sandbox;
}

// 5a. Existing user S_Shake component is preserved; Text Motion inserts & animates dedicated component
var userShakeProp = makePproMockProp('Amplitude', 'S_Shake-Amplitude', 4.5);
var userShakeComp = { displayName: 'S_Shake', matchName: 'S_Shake', properties: { numItems: 1, 0: userShakeProp } };
var pproClip = makePproClip('Title Clip', [userShakeComp]);
var pproVM = createPproPhase4VM([pproClip]);

var discPpro = JSON.parse(pproVM.$._TMN_.discoverPlugins());
assert.strictEqual(discPpro.ok, true);
assert(discPpro.candidates.s_shake.available === true);
assert(discPpro.candidates.s_rays.available === false);

// Apply Slam & Shake using Sapphire S_Shake
pluginDiscovery.recordRuntimeDiscovery('PPRO', discPpro);
var sPlan = keyframeGen.generate(slamShake, { backendPreference: 'sapphire', duration: 0.55 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
var pproApply = JSON.parse(pproVM.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: sPlan })));
assert.strictEqual(pproApply.ok, true, 'PPRO S_Shake apply failed: ' + JSON.stringify(pproApply));
assert.strictEqual(pproApply.verified, true);
assert.strictEqual(userShakeProp.getValue(), 4.5, 'User existing S_Shake value MUST remain untouched (4.5)');
assert.strictEqual(userShakeProp.getKeys().length, 0, 'User existing S_Shake must NOT gain keyframes');
assert.strictEqual(pproClip._rawComps.length, 4, 'Text Motion must have inserted a separate verified S_Shake component');

// 5b. Test Effect Confirmation Gate & Partial Write Failure Rollback in Premiere
var unconfirmedTest = JSON.parse(pproVM.$._TMN_.testPluginEffect(JSON.stringify({ confirmed: false, pluginId: 's_shake' })));
assert.strictEqual(unconfirmedTest.ok, false);
assert.strictEqual(unconfirmedTest.code, 'CONFIRMATION_REQUIRED');

var failClip = makePproClip('Fail Clip');
var failVM = createPproPhase4VM([failClip], { allowQeRemove: false, failSecondParam: true });
var failApply = JSON.parse(failVM.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: sPlan })));
assert.strictEqual(failApply.ok, false, 'Partial param write failure MUST fail apply');
assert(/Incomplete rollback|could not be removed/i.test(failApply.message), 'PPRO without QE remove must report incomplete DOM removal honestly: ' + failApply.message);
// Scale keyframes touched before plugin step must be rolled back to 0!
assert.strictEqual(failClip._rawComps[0].properties[1].getKeys().length, 0, 'Scale keys must be rolled back on plugin write failure');
console.log('PASS: Premiere Pro VM (Discovery, Ownership Preservation, Confirmation Gate, Rollback Reporting)');

// ---------------------------------------------------------------------------
// 6. After Effects VM Tests: Plugin Discovery, Dynamic Type Guard, Rollback
// ---------------------------------------------------------------------------
function makeAeMockProp(dn, mn, initVal, opts) {
  opts = opts || {};
  var keys = [], val = initVal, props = [];
  var obj = {
    name: dn, matchName: mn, value: val,
    propertyValueType: opts.pvt !== undefined ? opts.pvt : (Array.isArray(initVal) ? (initVal.length === 4 ? 6418 : (initVal.length === 3 ? 6414 : 6415)) : 6417),
    hasMin: opts.min !== undefined, minValue: opts.min,
    hasMax: opts.max !== undefined, maxValue: opts.max,
    canVaryOverTime: opts.kf !== false,
    numKeys: 0, numProperties: 0,
    get keyTimes() { return keys; },
    valueAtTime: function () { return keys.length ? keys[0].v : val; },
    setValue: function (v) { val = v; this.value = v; },
    addKey: function (t) { keys.push({ t: t, v: val }); keys.sort(function (a, b) { return a.t - b.t; }); this.numKeys = keys.length; return keys.findIndex(function (k) { return Math.abs(k.t - t) < 1e-4; }) + 1; },
    keyTime: function (idx) { return keys[idx - 1].t; },
    keyValue: function (idx) { return keys[idx - 1].v; },
    setValueAtKey: function (idx, v) { if (opts.throwWrite) throw new Error('Simulated AE write error'); keys[idx - 1].v = v; val = v; },
    setInterpolationTypeAtKey: function () {},
    setTemporalEaseAtKey: function () {},
    removeKey: function (idx) { keys.splice(idx - 1, 1); this.numKeys = keys.length; },
    property: function (k) {
      if (typeof k === 'number') return props[k - 1] || null;
      for (var i = 0; i < props.length; i++) if (props[i].matchName === k || props[i].name === k) return props[i];
      return null;
    },
    _props: props
  };
  return obj;
}

function makeAeGroup(dn, mn, children, addFactory, denyList) {
  var list = children.slice();
  var g = {
    name: dn, matchName: mn,
    get numProperties() { return list.length; },
    property: function (k) {
      if (typeof k === 'number') return list[k - 1] || null;
      for (var i = 0; i < list.length; i++) if (list[i].matchName === k || list[i].name === k) return list[i];
      return null;
    },
    canAddProperty: function (name) {
      if (denyList && denyList.indexOf(name) !== -1) return false;
      return !addFactory || !!addFactory(name);
    },
    addProperty: function (name) {
      var c = addFactory ? addFactory(name) : makeAeMockProp(name, name, 0);
      if (!c) return null;
      c.remove = function () { var idx = list.indexOf(c); if (idx !== -1) list.splice(idx, 1); };
      list.push(c);
      return c;
    },
    _list: list
  };
  return g;
}

function createAePhase4VM(opts) {
  opts = opts || {};
  var aeJsx = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
  function FakeTextLayer() {}
  function FakeCompItem() {}
  function FakeShape() { this.vertices = []; this.closed = false; }

  // Pre-existing user S_Glow effect (NOT named 'TM_*') must NEVER be hijacked
  var userGlowBrightness = makeAeMockProp('Brightness', 'Brightness', 2.0);
  var userGlowGroup = makeAeGroup('User Custom Glow', 'S_Glow', [userGlowBrightness]);
  userGlowGroup.remove = function () { var i = fxParade._list.indexOf(userGlowGroup); if (i !== -1) fxParade._list.splice(i, 1); };

  var fxParade = makeAeGroup('Effects', 'ADBE Effect Parade', opts.withUserGlow ? [userGlowGroup] : [], function (mn) {
    if (mn === 'S_Glow') {
      return makeAeGroup('S_Glow', 'S_Glow', [
        makeAeMockProp('Color', 'Color', [1, 1, 1, 1], { pvt: 6418 }),
        makeAeMockProp('Glow Width', 'Glow Width', 0.1, { min: 0, max: 2, pvt: 6417 }),
        makeAeMockProp('Brightness', 'Brightness', 1.0, { min: 0, max: 25, pvt: opts.glowCustomType ? 6412 : 6417, throwWrite: !!opts.failGlowWrite })
      ]);
    }
    if (mn === 'ADBE Glo2') {
      return makeAeGroup('Glow', 'ADBE Glo2', [
        makeAeMockProp('Glow Threshold', 'ADBE Glo2-0001', 60),
        makeAeMockProp('Glow Radius', 'ADBE Glo2-0002', 10),
        makeAeMockProp('Glow Intensity', 'ADBE Glo2-0003', 1)
      ]);
    }
    return null;
  });

  var tfGroup = makeAeGroup('Transform', 'ADBE Transform Group', [
    makeAeMockProp('Position', 'ADBE Position', [960, 540, 0]),
    makeAeMockProp('Scale', 'ADBE Scale', [100, 100, 100]),
    makeAeMockProp('Rotation', 'ADBE Rotate Z', 0),
    makeAeMockProp('Opacity', 'ADBE Opacity', 100)
  ]);
  var srcDoc = makeAeMockProp('Source Text', 'ADBE Text Document', { text: 'Neon Title' }, { kf: false });
  var textProps = makeAeGroup('Text', 'ADBE Text Properties', [srcDoc]);

  var layer = new FakeTextLayer();
  layer.name = 'AE Text'; layer.inPoint = 0; layer.outPoint = 5;
  layer.property = function (k) {
    if (k === 'ADBE Transform Group') return tfGroup;
    if (k === 'ADBE Effect Parade') return fxParade;
    if (k === 'ADBE Text Properties') return textProps;
    return null;
  };
  var comp = new FakeCompItem();
  comp.name = 'Comp'; comp.width = 1920; comp.height = 1080; comp.frameRate = 30;
  comp.selectedLayers = [layer];

  var sandbox = {
    $: {}, TextLayer: FakeTextLayer, CompItem: FakeCompItem, Shape: FakeShape,
    KeyframeInterpolationType: { LINEAR: 1, BEZIER: 2, HOLD: 3 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    PropertyValueType: { NO_VALUE: 6412, CUSTOM_VALUE: 6413, ThreeD_SPATIAL: 6414, ThreeD: 6414, TwoD_SPATIAL: 6415, TwoD: 6415, OneD: 6417, COLOR: 6418 },
    Folder: { myDocuments: { fsName: rootDir } }, File: function (p) { this.fsName = p; this.exists = false; },
    app: {
      version: '23.0',
      effects: [
        { displayName: 'S_Glow', matchName: 'S_Glow', category: 'Sapphire Lighting' },
        { displayName: 'Glow', matchName: 'ADBE Glo2', category: 'Stylize' }
      ],
      beginUndoGroup: function () {}, endUndoGroup: function () {},
      project: { activeItem: comp }
    },
    JSON: JSON, Math: Math, Number: Number, String: String, Array: Array, Object: Object, Error: Error, isFinite: isFinite, parseInt: parseInt, isNaN: isNaN
  };
  vm.createContext(sandbox);
  vm.runInContext(aeJsx, sandbox);
  return { sandbox: sandbox, fxParade: fxParade, userGlowBrightness: userGlowBrightness, tfGroup: tfGroup };
}

var aeCtx = createAePhase4VM({ withUserGlow: true });
var aeDisc = JSON.parse(aeCtx.sandbox.$._TMN_.ae_discoverPlugins());
assert.strictEqual(aeDisc.ok, true);
assert(aeDisc.candidates.s_glow.available === true);
pluginDiscovery.recordRuntimeDiscovery('AEFT', aeDisc);

var neonFlicker = registry.getById('neon-flicker');
var aeNeonPlan = keyframeGen.generate(neonFlicker, { backendPreference: 'sapphire' }, { hostId: 'AEFT', fps: 30, clipDurationSec: 4.0 });
var aeNeonRes = JSON.parse(aeCtx.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aeNeonPlan })));
assert.strictEqual(aeNeonRes.ok, true, 'AE Neon Flicker (S_Glow) failed: ' + JSON.stringify(aeNeonRes));
assert.strictEqual(aeCtx.fxParade.numProperties, 2, 'AE must add separate TM_s_glow without modifying User Custom Glow');
assert.strictEqual(aeCtx.fxParade.property(2).name, 'TM_s_glow');
assert.strictEqual(aeCtx.userGlowBrightness.value, 2.0, 'User S_Glow Brightness MUST stay 2.0');

// AE Rejects custom parameter type & rolls back newly added effect cleanly
var aeBadCtx = createAePhase4VM({ glowCustomType: true });
var aeBadRes = JSON.parse(aeBadCtx.sandbox.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: aeNeonPlan })));
assert.strictEqual(aeBadRes.ok, false, 'AE must reject custom/NO_VALUE parameter type');
assert.strictEqual(aeBadCtx.fxParade.numProperties, 0, 'Failed AE plugin effect MUST be removed by rollback');
assert.strictEqual(aeBadCtx.tfGroup.property('ADBE Opacity').numKeys, 0, 'Prior opacity keys must be rolled back cleanly');
console.log('PASS: After Effects VM (Discovery, Ownership Isolation, Custom Type Reject & Clean Rollback)');

// ---------------------------------------------------------------------------
// 7. Preview Parity & Browser UI Boot Check (Backend Selector & Settings UI)
// ---------------------------------------------------------------------------
var elements = {};
function makeDomNode(tag, id) {
  var node = {
    tagName: tag, id: id || '', className: '', innerHTML: '', textContent: '', hidden: false, disabled: false,
    value: '', checked: true, style: {}, children: [], _attrs: {}, _listeners: {}, options: [{ textContent: 'Auto' }], selectedIndex: 0,
    classList: {
      _set: {},
      add: function (c) { this._set[c] = true; },
      remove: function (c) { delete this._set[c]; },
      toggle: function (c, f) { if (f === undefined) f = !this._set[c]; if (f) this._set[c] = true; else delete this._set[c]; }
    },
    setAttribute: function (k, v) { this._attrs[k] = String(v); },
    getAttribute: function (k) { return this._attrs[k] || null; },
    appendChild: function (c) { c.parentNode = node; this.children.push(c); return c; },
    insertBefore: function (c) { c.parentNode = node; this.children.push(c); return c; },
    querySelector: function () { return makeDomNode('SPAN'); },
    querySelectorAll: function () { return []; },
    addEventListener: function (ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); }
  };
  return node;
}

var copyNode = makeDomNode('SPAN', 'tm-preview-copy');
elements['tm-stage'] = makeDomNode('DIV', 'tm-stage');
elements['tm-preview-copy'] = copyNode;
elements['tm-preview-mode'] = makeDomNode('SPAN', 'tm-preview-mode');
elements['tm-stage-progress-bar'] = makeDomNode('DIV', 'tm-stage-progress-bar');
elements['tm-plug-summary'] = makeDomNode('DIV', 'tm-plug-summary');
elements['tm-plug-last-scan'] = makeDomNode('SPAN', 'tm-plug-last-scan');
elements['tm-diag-log'] = makeDomNode('PRE', 'tm-diag-log');

var nowTick = 0;
var uiSandbox = {
  window: null,
  document: {
    hidden: false,
    head: makeDomNode('HEAD'),
    createElement: function (t) { return makeDomNode(t); },
    getElementById: function (id) { return elements[id] || (elements[id] = makeDomNode('DIV', id)); },
    querySelectorAll: function () { return []; },
    addEventListener: function () {}
  },
  performance: { now: function () { return nowTick; } },
  requestAnimationFrame: function (fn) { uiSandbox._raf = fn; return 1; },
  cancelAnimationFrame: function () {},
  setTimeout: function (fn) { return setTimeout(fn, 0); },
  clearTimeout: clearTimeout,
  TM: {
    host: { getHostId: function () { return 'PPRO'; }, isCEP: function () { return false; }, getExtensionPath: function () { return ''; }, callHost: function () {} },
    capabilities: capabilities,
    easing: easing,
    segmentation: segmentation,
    captionTiming: captionTiming,
    pluginDiscovery: pluginDiscovery,
    pluginAdapters: pluginAdapters,
    evaluator: evaluator,
    keyframeGen: keyframeGen,
    registry: registry,
    inspector: { paintRange: function () {}, renderItemInspection: function () {} },
    presets: {
      getBuiltInAnimations: function (h) { return registry.getAll(h); },
      getExtensionSaved: function () { return []; },
      getRecents: function () { return []; },
      isFavorite: function () { return false; },
      markRecent: function () {},
      toggleFavorite: function () {}
    },
    selection: {
      getState: function () { return { hasSelection: true, clipDurationSec: 4, fps: 30, frame: [1920, 1080] }; },
      onChange: function () {}
    },
    diagnostics: { updatePluginSettingsSummary: function () {} },
    BUILD_VERSION: capabilities.BUILD_VERSION,
    BUILD_DATE: capabilities.BUILD_DATE
  },
  TM_INVENTORY: global.TM_INVENTORY,
  TM_SYSTEM_FONTS: []
};
uiSandbox.window = uiSandbox;
vm.createContext(uiSandbox);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'preview-renderer.js'), 'utf8'), uiSandbox);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'parameter-inspector.js'), 'utf8'), uiSandbox);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'diagnostics.js'), 'utf8'), uiSandbox);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-animations.js'), 'utf8'), uiSandbox);

uiSandbox.TM.preview.init();
uiSandbox.TM.diagnostics.init();
assert(/Sapphire/i.test(elements['tm-plug-summary'].textContent), 'Settings Plugins summary must display installed Sapphire summary');

// Preview RGB chromatic text-shadow ONLY appears when plugin backend (continuum) is selected on Glitch Hit!
nowTick = 40;
uiSandbox.TM.preview.playPreset(glitchHit, { duration: 0.42, resolvedBackend: 'continuum', glitchIntensity: 95, rgbSeparation: 85 });
uiSandbox._raf(40);
assert(copyNode.style.textShadow && copyNode.style.textShadow.indexOf('255,40,80') !== -1, 'Plugin glitch preview should simulate chromatic RGB separation');

nowTick = 40;
uiSandbox.TM.preview.playPreset(glitchHit, { duration: 0.42, resolvedBackend: 'native', glitchIntensity: 95, rgbSeparation: 85 });
uiSandbox._raf(40);
assert(!copyNode.style.textShadow || copyNode.style.textShadow.indexOf('255,40,80') === -1, 'Native glitch fallback preview MUST NOT fake RGB chromatic separation');

var animMount = makeDomNode('DIV', 'tab-animations');
uiSandbox.TM.ui.animations.mount(animMount, {});
assert(animMount.innerHTML.indexOf('tm-ctrl-backend') !== -1, 'Animations panel must expose Effect Engine backend selector');
assert(animMount.innerHTML.indexOf('tm-ctrl-fallback') !== -1, 'Animations panel must expose Native Fallback toggle');
assert(/^(0\.(7|8|9)\.0|1\.0\.\d+)(-rc\.\d+|-p\d+)?$/.test(global.TM.BUILD_VERSION), 'Build version must be >= 0.7.0-p4');
assert(/(0\.(7|8|9)\.0|1\.0\.\d+)/.test(fs.readFileSync(path.join(extDir, 'CSXS', 'manifest.xml'), 'utf8')), 'CSXS/manifest.xml must be valid build version');
assert(/(0\.(7|8|9)\.0|1\.0\.\d+)/.test(fs.readFileSync(path.join(rootDir, 'installer', 'TextMotionNative.iss'), 'utf8')), 'TextMotionNative.iss must be valid build version');
var indexHtmlSrc = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
assert(/v(0\.(7|8|9)\.0-p\d+|1\.0\.\d+(-rc\.\d+)?)/.test(indexHtmlSrc), 'index.html chip must show active build version');
assert(indexHtmlSrc.indexOf('placeholder="Go big now"') !== -1 && indexHtmlSrc.indexOf('>Go big now<') !== -1, 'index.html preview default must be Go big now');
assert(indexHtmlSrc.indexOf('tm-stage-top-left') === -1 && indexHtmlSrc.indexOf('Live Animation Preview') === -1, 'Top-left preview mode chip must be removed from index.html');
assert(elements['tm-anim-grid'] && elements['tm-anim-grid'].children.length > 0 && elements['tm-anim-grid'].children[0].innerHTML.indexOf('tm-card-glyph') !== -1, 'Animation cards must render mini preview glyphs');
var studioCss = fs.readFileSync(path.join(extDir, 'css', 'studio.css'), 'utf8');
assert(studioCss.indexOf('.tm-card-name') !== -1 && /--bg-card-footer:\s*#222224/i.test(studioCss) && /\.tm-card-name[\s\S]*?background:\s*(?:#222224|var\(--bg-card-footer\))/i.test(studioCss), 'Card footer must use dark #222224 / var(--bg-card-footer) background cleanly without border overlap');
console.log('PASS: Preview Parity (RGB vs Honest Native Fallback), Settings Plugins UI & v0.7.0-p4 Metadata');

console.log('ALL PHASE 4 PLUGIN INTEGRATION TESTS PASSED.');
