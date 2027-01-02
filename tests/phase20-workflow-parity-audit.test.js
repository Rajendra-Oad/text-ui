'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

function readExt(rel) {
  return fs.readFileSync(path.join(extDir, rel), 'utf8');
}

// ---------------------------------------------------------------------------
// 1. Structural & contract regression assertions for workflow/UX fixes
// ---------------------------------------------------------------------------
var prevSrc = readExt('js/services/preview-renderer.js');
var tabAnimSrc = readExt('js/ui/tab-animations.js');
var panelSrc = readExt('js/panel.js');
var cssSrc = readExt('css/studio.css');

assert(/playPreset:\s*function\s*\(\s*preset,\s*paramsOrDur,\s*easeName,\s*opts\s*\)/.test(prevSrc), 'playPreset must accept opts');
assert(/shouldResetClock\s*=\s*!\(opts\s*&&\s*opts\.resetClock\s*===\s*false\)/.test(prevSrc), 'playPreset must respect opts.resetClock === false');
assert(/TM\.preview\.playPreset\(p,\s*currentParams\(\),\s*undefined,\s*\{\s*resetClock:\s*false\s*\}\)/.test(tabAnimSrc), 'updateStage must keep playback clock running when dragging sliders');
assert(/aeBaseDur\s*\/\s*aeSpd/.test(prevSrc), 'AE builder preview duration must honor speed');

assert(/savedGalleryScrollTop/.test(tabAnimSrc) && !/if\s*\(gr\s*&&\s*!state\.inspectorOpen\)\s*gr\.scrollTop\s*=\s*0;/.test(tabAnimSrc), 'Navigating back from Edit must preserve gallery scrollTop');
assert(/hasOpenedInspectorOnce/.test(tabAnimSrc), 'Inspector must preserve last active tab across Back -> Edit');
assert(/var\s+isApplying\s*=\s*false;/.test(tabAnimSrc) && /setApplyBusy\(true\)/.test(tabAnimSrc) && /setApplyBusy\(false\)/.test(tabAnimSrc), 'applySelected must guard double submissions and toggle busy state');
assert(/aria-busy/.test(tabAnimSrc) && /Applying\\u2026/.test(tabAnimSrc), 'Apply button must expose aria-busy and Applying... label while running');
assert(/tm-footer-apply\.is-applying/.test(cssSrc), 'studio.css must style .tm-footer-apply.is-applying loading indicator');
assert(/TM\.ui\.animations\.isApplying/.test(panelSrc), 'panel.js selection sync must not overwrite Apply button while applying');
assert(/TM\.host\.callHost\("tmRestorePrevious"/.test(tabAnimSrc), 'replace_props Undo toast must invoke tmRestorePrevious on PPRO');
assert(/>Approx<\/span>/.test(tabAnimSrc), 'Cards must display clear Approx badge instead of ambiguous ~');
assert(/if\s*\(ev\.ctrlKey\s*\|\|\s*ev\.metaKey\)\s*\{[\s\S]*?applyBtn\.click\(\)/.test(tabAnimSrc), 'Card Enter must only trigger Apply with Ctrl/Cmd modifier, never accidentally on plain Enter');

// ---------------------------------------------------------------------------
// 2. Premiere Pro VM test: Remove affects ONLY Tyvani-managed properties & saves undo snapshot
// ---------------------------------------------------------------------------
(function testPproScopedRemoveAndRestore() {
  function mkProp(name, matchName, initVal, keys) {
    var tv = !!(keys && keys.length);
    var val = initVal;
    var ks = (keys || []).map(function (k) { return { t: { seconds: k.t }, v: k.v }; });
    return {
      displayName: name,
      matchName: matchName,
      isTimeVarying: function () { return tv; },
      setTimeVarying: function (b) { tv = !!b; if (!tv) ks = []; },
      getValue: function () { return Array.isArray(val) ? val.slice() : val; },
      setValue: function (v) { val = Array.isArray(v) ? v.slice() : v; },
      getKeys: function () { return ks.map(function (k) { return k.t; }); },
      addKey: function (t) { ks.push({ t: { seconds: t.seconds }, v: val }); },
      removeKey: function (t) {
        ks = ks.filter(function (k) { return Math.abs(k.t.seconds - t.seconds) >= 1e-4; });
      },
      setValueAtKey: function (t, v) {
        var hit = ks.filter(function (k) { return Math.abs(k.t.seconds - t.seconds) < 1e-4; })[0];
        if (hit) hit.v = Array.isArray(v) ? v.slice() : v;
      },
      getValueAtKey: function (t) {
        var hit = ks.filter(function (k) { return Math.abs(k.t.seconds - t.seconds) < 1e-4; })[0];
        return hit ? (Array.isArray(hit.v) ? hit.v.slice() : hit.v) : val;
      },
      getValueAtTime: function () { return Array.isArray(val) ? val.slice() : val; },
      _dump: function () { return { tv: tv, val: val, keys: ks }; }
    };
  }

  var posProp = mkProp('Position', 'ADBE Position', [0.5, 0.5], []);
  var scaleProp = mkProp('Scale', 'ADBE Scale', 100, []);
  var rotProp = mkProp('Rotation', 'ADBE Rotation', 0, []);
  // User manually keyframed Opacity before Tyvani ever touched the clip!
  var opProp = mkProp('Opacity', 'ADBE Opacity', 80, [{ t: 0, v: 0 }, { t: 1.5, v: 80 }]);

  var motionComp = {
    displayName: 'Motion',
    matchName: 'AE.ADBE Motion',
    properties: { numItems: 4, 0: posProp, 1: scaleProp, 2: rotProp, 3: opProp }
  };
  var opComp = {
    displayName: 'Opacity',
    matchName: 'AE.ADBE Opacity',
    properties: { numItems: 1, 0: opProp }
  };
  var clip = {
    name: 'HeroTitle',
    nodeId: 'clip-p20-1',
    mediaType: 'Video',
    start: { seconds: 0 },
    end: { seconds: 4 },
    inPoint: { seconds: 0 },
    outPoint: { seconds: 4 },
    components: { numItems: 2, 0: motionComp, 1: opComp }
  };
  var seq = {
    frameSizeHorizontal: 1920,
    frameSizeVertical: 1080,
    timebase: '8467200000',
    getSelection: function () { return [clip]; },
    videoTracks: { numTracks: 1, 0: { clips: { numItems: 1, 0: clip } } }
  };

  var pproSb = {
    $: {}, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean,
    Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date,
    parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    Folder: { myDocuments: { fsName: '/tmp' } },
    File: function (p) { this.fsName = p; this.exists = false; },
    Time: function () { this.seconds = 0; this.ticks = '0'; },
    app: { version: '23.6.0', project: { activeSequence: seq, rootItem: { children: { numItems: 0 } } }, enableQE: function () {} }
  };
  vm.createContext(pproSb);
  vm.runInContext(readExt('host/ppro/index.jsx'), pproSb);

  // Apply a position-only plan (never touches Opacity)
  var posOnlyPlan = {
    presetId: 'slide-up-test',
    phase: 'in',
    tracks: { posY: [{ tSec: 0, value: 60, interpolation: 'linear' }, { tSec: 0.5, value: 0, interpolation: 'linear' }] },
    plan: { windows: [{ startSec: 0, endSec: 0.5 }] }
  };
  var ap = JSON.parse(pproSb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace_props', plan: posOnlyPlan })));
  assert.strictEqual(ap.ok, true, 'PPRO pos-only apply failed: ' + JSON.stringify(ap));
  assert(pproSb.TM.managedPropsByClip['clip-p20-1'] && pproSb.TM.managedPropsByClip['clip-p20-1'].pos, 'managedPropsByClip must record pos');
  assert(!pproSb.TM.managedPropsByClip['clip-p20-1'].opacity, 'managedPropsByClip must NOT record untouched opacity');

  // Remove animation -> clears ONLY pos, preserves user's Opacity keyframes, saves snapshot!
  var clr = JSON.parse(pproSb.$._TMN_.clearAnimation());
  assert.strictEqual(clr.ok, true);
  assert.strictEqual(clr.snapshotSaved, true, 'clearAnimation must save snapshot for Restore Previous');
  assert.strictEqual(clr.propertiesCleared, 1, 'clearAnimation must clear only the 1 Tyvani-managed property');
  assert.strictEqual(posProp._dump().keys.length, 0, 'Managed pos keyframes must be cleared');
  assert.strictEqual(opProp._dump().keys.length, 2, 'User-created Opacity keyframes MUST be preserved');

  // Restore Previous brings pos keyframes back
  var rst = JSON.parse(pproSb.$._TMN_.restorePrevious());
  assert.strictEqual(rst.ok, true);
  assert.strictEqual(posProp._dump().keys.length, 2, 'Restore Previous must restore cleared pos keyframes');
  console.log('PASS: PPRO Remove affects only Tyvani-managed props, preserves user keyframes, saves undo snapshot');
})();

// ---------------------------------------------------------------------------
// 3. After Effects VM test: Remove preserves user keyframes, user effects & custom resting Scale
// ---------------------------------------------------------------------------
(function testAeScopedRemoveAndRestingValues() {
  var removedNames = [];
  function mkAeProp(mn, initVal, keys) {
    var ks = (keys || []).map(function (k) { return { t: k.t, v: Array.isArray(k.v) ? k.v.slice() : k.v }; });
    return {
      matchName: mn, name: mn,
      value: Array.isArray(initVal) ? initVal.slice() : initVal,
      get numKeys() { return ks.length; },
      keyTime: function (k) { return ks[k - 1].t; },
      keyValue: function (k) { return ks[k - 1].v; },
      valueAtTime: function () { return Array.isArray(this.value) ? this.value.slice() : this.value; },
      setValue: function (v) { this.value = Array.isArray(v) ? v.slice() : v; },
      setValueAtTime: function (t, v) {
        var hit = ks.filter(function (k) { return Math.abs(k.t - t) < 1e-4; })[0];
        if (hit) hit.v = Array.isArray(v) ? v.slice() : v;
        else ks.push({ t: t, v: Array.isArray(v) ? v.slice() : v });
      },
      addKey: function (t) {
        ks.push({ t: t, v: Array.isArray(this.value) ? this.value.slice() : this.value });
        ks.sort(function (a, b) { return a.t - b.t; });
        return ks.findIndex(function (k) { return Math.abs(k.t - t) < 1e-4; }) + 1;
      },
      setValueAtKey: function (k, v) {
        if (ks[k - 1]) ks[k - 1].v = Array.isArray(v) ? v.slice() : v;
      },
      nearestKeyIndex: function (t) {
        var best = 1, bestD = Infinity;
        for (var i = 0; i < ks.length; i++) {
          var d = Math.abs(ks[i].t - t);
          if (d < bestD) { bestD = d; best = i + 1; }
        }
        return best;
      },
      setInterpolationTypeAtKey: function () {},
      setTemporalEaseAtKey: function () {},
      removeKey: function (k) { ks.splice(k - 1, 1); },
      isTimeVarying: true,
      canVaryOverTime: true
    };
  }

  var fxList = [
    { name: 'TM_gaussianBlur', matchName: 'ADBE Gaussian Blur 2', numProperties: 1, property: function () { return mkAeProp('ADBE Gaussian Blur 2-0001', 20, [{ t: 0, v: 20 }]); }, remove: function () { removedNames.push(this.name); fxList.splice(fxList.indexOf(this), 1); } },
    // User's own keyframed effect (NOT prefixed TM_)
    { name: 'My Custom Blur', matchName: 'ADBE Gaussian Blur 2', numProperties: 1, property: function () { return mkAeProp('ADBE Gaussian Blur 2-0001', 8, [{ t: 0, v: 0 }, { t: 1, v: 8 }]); }, remove: function () { removedNames.push(this.name); fxList.splice(fxList.indexOf(this), 1); } }
  ];
  var scaleProp = mkAeProp('ADBE Scale', [60, 60], []);
  var opProp = mkAeProp('ADBE Opacity', 50, [{ t: 0, v: 0 }, { t: 1, v: 50 }]);
  var tg = {
    property: function (mn) {
      if (mn === 'ADBE Scale') return scaleProp;
      if (mn === 'ADBE Opacity') return opProp;
      return null;
    }
  };
  var fxParade = { get numProperties() { return fxList.length; }, property: function (i) { return fxList[i - 1]; } };
  var layer = {
    id: 99, index: 1, name: 'ScaledTitle', inPoint: 0, outPoint: 4, threeDLayer: false,
    property: function (mn) {
      if (mn === 'ADBE Transform Group') return tg;
      if (mn === 'ADBE Effect Parade') return fxParade;
      return null;
    }
  };
  var aeSb = {
    $: {}, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean,
    Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date,
    parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    Folder: { myDocuments: { fsName: '/tmp' } },
    File: function (p) { this.fsName = p; this.exists = false; },
    TextLayer: function () {},
    KeyframeInterpolationType: { LINEAR: 1, BEZIER: 2, HOLD: 3 },
    KeyframeEase: function (s, inf) { this.speed = s; this.influence = inf; },
    app: { version: '23.6.0', project: { activeItem: { duration: 4, frameRate: 30, width: 1920, height: 1080, selectedLayers: [layer] } }, beginUndoGroup: function () {}, endUndoGroup: function () {} }
  };
  aeSb.CompItem = function () {};
  Object.setPrototypeOf(aeSb.app.project.activeItem, aeSb.CompItem.prototype);
  vm.createContext(aeSb);
  vm.runInContext(readExt('host/ae/index.jsx'), aeSb);

  // Apply scale-only animation to layer whose resting Scale is [60, 60]
  var scalePlan = {
    presetId: 'pop-scale',
    phase: 'in',
    tracks: { scale: [{ tSec: 0, value: 80, interpolation: 'linear' }, { tSec: 0.4, value: 100, interpolation: 'linear' }] },
    plan: { windows: [{ startSec: 0, endSec: 0.4 }] }
  };
  var aeAp = JSON.parse(aeSb.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace_props', plan: scalePlan })));
  assert.strictEqual(aeAp.ok, true, 'AE scale apply failed: ' + JSON.stringify(aeAp));

  // Remove animation -> removes TM_gaussianBlur, keeps My Custom Blur, clears Scale back to [60,60], keeps user's Opacity keyframes!
  var aeClr = JSON.parse(aeSb.$._TMN_.clearAnimation());
  assert.strictEqual(aeClr.ok, true, 'AE clearAnimation failed: ' + JSON.stringify(aeClr));
  assert.strictEqual(removedNames.length, 1, 'AE must remove ONLY TM_-owned effect, never unowned keyframed effect');
  assert.strictEqual(removedNames[0], 'TM_gaussianBlur', 'Removed effect must be TM_gaussianBlur');
  assert.strictEqual(aeClr.propertiesCleared, 1, 'AE must clear only Tyvani-touched Scale');
  assert.strictEqual(scaleProp.numKeys, 0, 'Scale keyframes must be removed');
  assert.strictEqual(scaleProp.value[0], 60, 'Scale X must restore exact pre-apply resting 60, NOT hardcoded 100');
  assert.strictEqual(scaleProp.value[1], 60, 'Scale Y must restore exact pre-apply resting 60, NOT hardcoded 100');
  assert.strictEqual(opProp.numKeys, 2, 'User-created Opacity keyframes MUST remain untouched');
  console.log('PASS: AE Remove preserves user keyframes, unowned keyframed effects, and custom resting Scale');
})();

// ---------------------------------------------------------------------------
// 4. Representative Presets Parity Matrix (Preview evaluator vs Native keyframeGen across PPRO & AEFT)
// ---------------------------------------------------------------------------
(function testRepresentativePresetsParity() {
  global.window = global;
  require(path.join(extDir, 'js', 'presets.js'));
  require(path.join(extDir, 'js', 'presets.user.js'));
  require(path.join(extDir, 'js', 'inventory-data.js'));
  require(path.join(extDir, 'js', 'core', 'easing.js'));
  require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
  require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
  require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
  require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
  require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
  require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
  require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
  var evalr = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
  var reg = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
  var kg = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
  var caps = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

  var cases = [
    { id: 'kinetic-flash', scope: 'word', phase: 'in', speed: 1, fps: 30, expectPproWarn: /Per-word flash fill color and Glow are unsupported/i },
    { id: 'apple-blur', scope: 'full', phase: 'in', speed: 1.5, fps: 30 },
    { id: 'blur-reveal', scope: 'full', phase: 'in-out', speed: 1, fps: 30 },
    { id: 'word-cascade', scope: 'word', phase: 'in', speed: 1, fps: 30 },
    { id: 'spring-up', scope: 'full', phase: 'in-out', speed: 1, fps: 24 },
    { id: 'gentle-sway', scope: 'full', phase: 'loop', speed: 1, fps: 30 },
    { id: 'handmade-jitter', scope: 'full', phase: 'loop', speed: 1, fps: 60 }
  ];

  var results = [];
  cases.forEach(function (c) {
    var preset = reg.getById(c.id);
    assert(preset, 'Missing representative preset: ' + c.id);
    var params = {
      phase: c.phase,
      speed: c.speed,
      scope: c.scope,
      duration: preset.defaultDuration || 0.6,
      staggerMs: 80
    };
    ['PPRO', 'AEFT'].forEach(function (hostId) {
      var cap = caps.validatePresetForHost(preset, c.scope, hostId, {});
      var gen = kg.generate(preset, params, {
        hostId: hostId,
        scope: c.scope,
        fps: c.fps,
        clipDurationSec: 4,
        sourceText: 'Go big now'
      });
      var previewPlan = (c.scope !== 'full' || preset.proceduralMode)
        ? evalr.buildGranularPlan(preset, 'Go big now', c.scope, params, 4)
        : evalr.buildPhasePlan(preset, params, 4);

      assert(Math.abs(gen.totalDuration - previewPlan.totalDuration) < 0.001,
        c.id + ' (' + hostId + ') duration mismatch: gen=' + gen.totalDuration + ' preview=' + previewPlan.totalDuration);

      if (c.phase === 'in-out') {
        assert(gen.plan.windows.length >= 2 && gen.plan.windows[0].endSec <= gen.plan.windows[1].startSec + 1e-4,
          c.id + ' (' + hostId + ') In/Out windows must not overlap');
      }
      if (c.expectPproWarn && hostId === 'PPRO') {
        assert(gen.warnings.some(function (w) { return c.expectPproWarn.test(w); }),
          c.id + ' must emit honest PPRO warning, got: ' + JSON.stringify(gen.warnings));
      }
      results.push({
        preset: c.id,
        host: hostId,
        scope: c.scope,
        phase: c.phase,
        fps: c.fps,
        executable: cap.executable,
        indicator: cap.executionIndicator,
        status: cap.statusLabel,
        keys: gen.keyframeCount,
        totalDur: Number(gen.totalDuration.toFixed(3)),
        warnings: gen.warnings.length
      });
    });
  });

  // Also check speed scaling parity on apple-blur (Soft Blur, 1x vs 1.5x)
  var sbPreset = reg.getById('apple-blur');
  var g1 = kg.generate(sbPreset, { phase: 'in', speed: 1, duration: 0.6 }, { hostId: 'PPRO', fps: 30 });
  var g15 = kg.generate(sbPreset, { phase: 'in', speed: 1.5, duration: 0.6 }, { hostId: 'PPRO', fps: 30 });
  var p15 = evalr.buildPhasePlan(sbPreset, { phase: 'in', speed: 1.5, duration: 0.6 });
  assert(Math.abs(g15.totalDuration - p15.totalDuration) < 0.001, 'Speed 1.5x duration must match preview & native');
  assert(g15.totalDuration < g1.totalDuration, 'Speed 1.5x must shorten duration vs 1x');

  // Kinetic Flash timing parity at 24 / 30 / 60 fps
  var kfPreset = reg.getById('kinetic-flash');
  [24, 30, 60].forEach(function (fps) {
    var kgf = kg.generate(kfPreset, { phase: 'in', scope: 'word', fps: fps }, { hostId: 'AEFT', scope: 'word', fps: fps, sourceText: 'Go big now' });
    assert(kgf.aeAnimatorPlan && kgf.aeAnimatorPlan.animators.length > 0, 'Kinetic Flash AE must generate native Text Animators at ' + fps + 'fps');
  });

  console.log('PASS: Representative Presets Parity Matrix (' + results.length + ' host checks):');
  results.forEach(function (r) {
    console.log('  ' + r.preset + ' [' + r.host + ' ' + r.scope + ' ' + r.phase + ' @' + r.fps + 'fps] -> ' + r.indicator + ' | ' + r.status + ' | keys=' + r.keys + ' dur=' + r.totalDur + 's warnings=' + r.warnings);
  });
})();
