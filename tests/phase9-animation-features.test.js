'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

console.log('--- Running Phase 9 Animation Features (Phase 2) Tests ---');

// 1. Premiere: snapshot + Restore previous + clipStaggerSec + tmGetMarkers
var pproSrc = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
function makeFakeProp(initVal, initKeys) {
  var tv = !!(initKeys && initKeys.length);
  var val = initVal;
  var keys = (initKeys || []).map(function (k) { return { t: k.t, v: k.v }; });
  return {
    isTimeVarying: function () { return tv; },
    setTimeVarying: function (b) { tv = !!b; if (!tv) keys = []; },
    getValue: function () { return val; },
    setValue: function (v) { val = v; },
    getKeys: function () { return keys.map(function (k) { return k.t; }); },
    addKey: function (t) {
      if (!keys.some(function (k) { return k.t.seconds === t.seconds; })) {
        keys.push({ t: t, v: val });
      }
    },
    getValueAtKey: function (t) {
      var found = keys.find(function (k) { return k.t.seconds === t.seconds; });
      return found ? found.v : val;
    },
    setValueAtKey: function (t, v) {
      var found = keys.find(function (k) { return k.t.seconds === t.seconds; });
      if (found) found.v = v; else keys.push({ t: t, v: v });
    },
    _dump: function () { return { tv: tv, val: val, keys: keys.slice() }; }
  };
}
var pproSb = {
  File: function (p) { this.fsName = p; this.exists = true; },
  Folder: function () { this.exists = true; this.getFiles = function () { return []; }; },
  app: { project: {} },
  JSON: JSON, $: {}, Number: Number, String: String, Math: Math, decodeURI: decodeURI
};
vm.createContext(pproSb);
vm.runInContext(pproSrc, pproSb, { filename: 'ppro/index.jsx' });

var c1Props = {
  pos: makeFakeProp([0.5, 0.5], [{ t: { seconds: 0 }, v: [0.4, 0.5] }, { t: { seconds: 1 }, v: [0.6, 0.5] }]),
  scale: makeFakeProp(100, []),
  scaleWidth: null,
  rotation: makeFakeProp(0, []),
  anchor: makeFakeProp([0.5, 0.5], []),
  opacity: makeFakeProp(85, [])
};
var c1 = { name: 'Clip 1', mediaType: 'Video', start: { seconds: 2 }, end: { seconds: 6 }, inPoint: { seconds: 0 } };
var c2 = { name: 'Clip 2', mediaType: 'Video', start: { seconds: 4 }, end: { seconds: 8 }, inPoint: { seconds: 0 } };
var appliedPlans = [];
var markerArr = [{ start: { seconds: 5.5 }, name: 'Beat 2' }, { start: { seconds: 3.0 }, name: 'Beat 1' }];
var mIdx = 0;
pproSb.TM.getProps = function (clip) { return clip === c1 ? c1Props : { pos: makeFakeProp([0.5, 0.5], []), opacity: makeFakeProp(100, []) }; };
pproSb.TM.selection = function () {
  return {
    sel: [c1, c2],
    seq: {
      frameSizeHorizontal: 1920,
      frameSizeVertical: 1080,
      getPlayerPosition: function () { return { seconds: 2 }; },
      markers: {
        getFirstMarker: function () { mIdx = 0; return markerArr[0] || null; },
        getNextMarker: function () { mIdx++; return markerArr[mIdx] || null; }
      }
    }
  };
};
pproSb.TM.applyPlanToClip = function (clip, clipPlan) {
  appliedPlans.push({ clip: clip.name, firstT: clipPlan.tracks.opacity[0].tSec, lastT: clipPlan.tracks.opacity[1].tSec });
  // Mutate clip props to verify Restore Previous puts originals back
  if (clip === c1) {
    c1Props.opacity.setValue(0);
    c1Props.pos.setTimeVarying(false);
    c1Props.pos.setValue([0.1, 0.9]);
  }
  return { ok: true, clip: clip.name };
};

var srcPlan = {
  presetId: 'test',
  tracks: { opacity: [{ tSec: 0, value: 0 }, { tSec: 0.5, value: 100 }] },
  plan: { windows: [{ startSec: 0, endSec: 0.5 }] }
};
var apRes = JSON.parse(pproSb.$._TMN_.applyAnimationPlan(JSON.stringify({
  mode: 'replace',
  plan: srcPlan,
  clipStaggerSec: 0.25
})));
assert.strictEqual(apRes.ok, true);
assert.strictEqual(apRes.snapshotSaved, true);
assert.strictEqual(appliedPlans.length, 2);
assert.strictEqual(appliedPlans[0].firstT, 0, 'Clip 1 must start at 0');
assert.strictEqual(appliedPlans[1].firstT, 0.25, 'Clip 2 must be staggered +0.25s');
assert.strictEqual(appliedPlans[1].lastT, 0.75, 'Clip 2 end must be staggered +0.25s');
assert.strictEqual(srcPlan.tracks.opacity[0].tSec, 0, 'Source plan must not be mutated');

// Restore Previous must restore opacity=85 and pos keyframes [0.4,0.5]->[0.6,0.5]
var restRes = JSON.parse(pproSb.$._TMN_.restorePrevious());
assert.strictEqual(restRes.ok, true);
assert.strictEqual(restRes.restoredClips, 2);
assert.strictEqual(c1Props.opacity._dump().val, 85, 'Opacity must be restored to 85');
assert.strictEqual(c1Props.pos._dump().tv, true, 'Position keyframes must be restored');
assert.strictEqual(c1Props.pos._dump().keys.length, 2, 'Both position keyframes must be restored');
var restRes2 = JSON.parse(pproSb.$._TMN_.restorePrevious());
assert.strictEqual(restRes2.ok, false);
assert.strictEqual(restRes2.code, 'NO_SNAPSHOT');

// Premiere Markers sorted
var mkRes = JSON.parse(pproSb.$._TMN_.getMarkers());
assert.strictEqual(mkRes.ok, true);
assert.strictEqual(mkRes.count, 2);
assert.strictEqual(mkRes.markers[0].timeSec, 3.0);
assert.strictEqual(mkRes.markers[1].timeSec, 5.5);
assert.strictEqual(mkRes.clipStartSec, 2);

// 2. After Effects: alignClips (frame + distribute + reset), getMarkers, clipStaggerSec
var aeSrc = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
function makeAeLayer(name, x, y) {
  var pos = {
    numKeys: 0,
    value: [x, y],
    setValue: function (v) { this.value = v; },
    valueAtTime: function () { return this.value; }
  };
  return {
    name: name,
    inPoint: 1.5,
    property: function (grp) {
      if (grp === 'ADBE Transform Group') {
        return { property: function (mn) { return mn === 'ADBE Position' ? pos : null; } };
      }
      return null;
    },
    _pos: pos
  };
}
var l1 = makeAeLayer('L1', 100, 500);
var l2 = makeAeLayer('L2', 200, 500);
var l3 = makeAeLayer('L3', 700, 500);
var aeComp = {
  width: 1920,
  height: 1080,
  time: 2,
  selectedLayers: [l1, l2, l3],
  markerProperty: {
    numKeys: 2,
    keyTime: function (k) { return k === 1 ? 4.2 : 1.8; },
    keyValue: function (k) { return { comment: 'M' + k }; }
  }
};
var aeSb = {
  CompItem: function () {},
  File: function (p) { this.fsName = p; this.exists = true; },
  Folder: function () { this.exists = true; this.getFiles = function () { return []; }; },
  app: { beginUndoGroup: function () {}, endUndoGroup: function () {}, project: { activeItem: aeComp } },
  JSON: JSON, $: {}, Number: Number, String: String, Math: Math, decodeURI: decodeURI
};
aeComp.constructor = aeSb.CompItem;
Object.setPrototypeOf(aeComp, aeSb.CompItem.prototype);
vm.createContext(aeSb);
vm.runInContext(aeSrc, aeSb, { filename: 'ae/index.jsx' });

// Distribute H: L1=100, L2=200, L3=700 -> L2 should become 400
var aeDist = JSON.parse(aeSb.$._TMN_.alignClips(JSON.stringify({ distribute: 'h' })));
assert.strictEqual(aeDist.ok, true);
assert.strictEqual(l2._pos.value[0], 400, 'Middle layer must distribute evenly to 400');

// Frame align top-left with margin=0.1
var aeAlign = JSON.parse(aeSb.$._TMN_.alignClips(JSON.stringify({ h: 'left', v: 'top', target: 'frame', margin: 0.1 })));
assert.strictEqual(aeAlign.ok, true);
assert.strictEqual(l1._pos.value[0], 192);
assert.strictEqual(l1._pos.value[1], 108);

// Reset to center
var aeReset = JSON.parse(aeSb.$._TMN_.alignClips(JSON.stringify({ reset: true })));
assert.strictEqual(aeReset.ok, true);
assert.strictEqual(l1._pos.value[0], 960);
assert.strictEqual(l1._pos.value[1], 540);

// AE Markers sorted
var aeMk = JSON.parse(aeSb.$._TMN_.getMarkers());
assert.strictEqual(aeMk.ok, true);
assert.strictEqual(aeMk.count, 2);
assert.strictEqual(aeMk.markers[0].timeSec, 1.8);
assert.strictEqual(aeMk.markers[1].timeSec, 4.2);

// AE clipStaggerSec
var aeApplied = [];
aeSb.TMAE.applyPlanToLayer = function (lyr, lPlan) {
  aeApplied.push({ name: lyr.name, t0: lPlan.tracks.opacity[0].tSec });
  return { ok: true };
};
var aeAp = JSON.parse(aeSb.$._TMN_.ae_applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: srcPlan, clipStaggerSec: 0.3 })));
assert.strictEqual(aeAp.ok, true);
assert.strictEqual(aeApplied[0].t0, 0);
assert.strictEqual(aeApplied[1].t0, 0.3);
assert.strictEqual(aeApplied[2].t0, 0.6);

// 3. Capabilities: AEFT supportsPositionAlign = true
global.window = global;
global.TM = {};
require(path.join(extDir, 'js', 'core', 'capabilities.js'));
assert.strictEqual(global.TM.capabilities.get('AEFT').supportsPositionAlign, true);

// 4. Host bridge exposes new commands
var hbSrc = fs.readFileSync(path.join(extDir, 'js', 'core', 'host-bridge.js'), 'utf8');
assert(hbSrc.indexOf("tmRestorePrevious: '$._TMN_.restorePrevious'") !== -1);
assert(hbSrc.indexOf("tmGetMarkers: '$._TMN_.getMarkers'") !== -1);

// 5. Two-click in-panel Clear Keys confirm gate (no blocking global.confirm)
var panelSrc = fs.readFileSync(path.join(extDir, 'js', 'panel.js'), 'utf8');
assert(panelSrc.indexOf('global.confirm(') === -1, 'panel.js must not use blocking global.confirm()');
assert(panelSrc.indexOf('CLEAR_CONFIRM_MS') !== -1 && panelSrc.indexOf('data-confirming') !== -1 && panelSrc.indexOf('is-confirming') !== -1, 'panel.js must implement two-click in-panel confirm state');
assert(panelSrc.indexOf('tm-btn-restore-prev') !== -1);

// Behavior check: 1st click arms "Confirm?" without calling host; 2nd click calls tmClearAnimation; Escape cancels
(function () {
  var clearCalls = 0;
  var timers = [];
  var docListeners = {};
  var makeBtn = function (text, title) {
    var attrs = {};
    var classes = [];
    var listeners = {};
    return {
      tagName: 'BUTTON',
      textContent: text,
      title: title,
      disabled: false,
      hidden: false,
      classList: {
        add: function (c) { if (classes.indexOf(c) === -1) classes.push(c); },
        remove: function (c) { var i = classes.indexOf(c); if (i !== -1) classes.splice(i, 1); },
        contains: function (c) { return classes.indexOf(c) !== -1; }
      },
      setAttribute: function (k, v) { attrs[k] = String(v); },
      getAttribute: function (k) { return attrs[k] !== undefined ? attrs[k] : null; },
      removeAttribute: function (k) { delete attrs[k]; },
      addEventListener: function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
      _trigger: function (ev, arg) { (listeners[ev] || []).forEach(function (fn) { fn(arg || { currentTarget: this }); }, this); }
    };
  };
  var rmBtn = makeBtn('Remove', 'Remove Tyvani effects');
  var nodes = { 'tm-btn-remove-anim': rmBtn };
  var fakeDoc = {
    getElementById: function (id) { return nodes[id] || null; },
    querySelector: function () { return null; },
    addEventListener: function (ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); }
  };
  var fakeWin = {
    TM: {
      host: {
        getHostId: function () { return 'PPRO'; },
        isCEP: function () { return true; },
        callHost: function (fn, args, cb) {
          if (fn === 'tmClearAnimation') {
            clearCalls++;
            if (cb) cb({ ok: true, effectsRemoved: 1, propertiesCleared: 2 });
          }
        }
      },
      selection: {
        getState: function () { return { hasSelection: true, clipName: 'Title 1' }; },
        onChange: function () {}
      }
    },
    document: fakeDoc,
    setTimeout: function (fn) { timers.push(fn); return timers.length; },
    clearTimeout: function () {}
  };
  // Extract just the clear-confirm functions and test them directly
  var startIdx = panelSrc.indexOf('var CLEAR_CONFIRM_MS');
  var endIdx = panelSrc.indexOf('function pullTextFromClip()');
  assert(startIdx !== -1 && endIdx > startIdx, 'Could not locate clearClipKeys block in panel.js');
  var fnBody = 'var el = function (id) { return document.getElementById(id); };\n' +
    'var showToast = function () {};\n' +
    'var refreshHostState = function () {};\n' +
    panelSrc.slice(startIdx, endIdx) +
    '\nreturn { clearClipKeys: clearClipKeys, resetClearConfirm: resetClearConfirm };';
  var api = (new Function('global', 'document', 'TM', fnBody))(fakeWin, fakeDoc, fakeWin.TM);

  // First click: arms without calling host
  api.clearClipKeys({ currentTarget: rmBtn });
  assert.strictEqual(clearCalls, 0, 'First click must NEVER call tmClearAnimation');
  assert.strictEqual(rmBtn.textContent, 'Confirm?');
  assert.strictEqual(rmBtn.getAttribute('data-confirming'), '1');
  assert(rmBtn.classList.contains('is-confirming'));

  // Timeout resets without calling host
  timers[timers.length - 1]();
  assert.strictEqual(clearCalls, 0);
  assert.strictEqual(rmBtn.textContent, 'Remove');
  assert.strictEqual(rmBtn.getAttribute('data-confirming'), null);
  assert(!rmBtn.classList.contains('is-confirming'));

  // Two clicks in a row delete once and reset
  api.clearClipKeys({ currentTarget: rmBtn });
  assert.strictEqual(clearCalls, 0);
  api.clearClipKeys({ currentTarget: rmBtn });
  assert.strictEqual(clearCalls, 1, 'Second click must call tmClearAnimation once');
  assert.strictEqual(rmBtn.textContent, 'Remove');
  assert(!rmBtn.classList.contains('is-confirming'));

  // Arming a different button disarms the first and requires a 2nd click on the new button
  var otherBtn = makeBtn('Remove animation', 'Remove');
  api.clearClipKeys({ currentTarget: rmBtn });
  api.clearClipKeys({ currentTarget: otherBtn });
  assert.strictEqual(clearCalls, 1, 'Switching buttons must not confirm deletion');
  assert.strictEqual(rmBtn.textContent, 'Remove');
  assert.strictEqual(otherBtn.textContent, 'Confirm?');
  api.clearClipKeys({ currentTarget: otherBtn });
  assert.strictEqual(clearCalls, 2);
  assert.strictEqual(otherBtn.textContent, 'Remove animation');
})();

// 6. Preset-linked SFX & independent pitch control
var sfx = require(path.join(extDir, 'js', 'services', 'sfx-engine.js'));
assert(sfx.PRESET_SOUND_LINKS && sfx.PRESET_SOUND_LINKS['pop-in'] === 'pop');
assert(sfx.PRESET_SOUND_LINKS['side-slam'] === 'impact');
assert.strictEqual(sfx.DEFAULTS.pitchSemitones, 0);
assert.strictEqual(sfx.mergeParams({ pitchSemitones: 24 }).pitchSemitones, 12);
assert.strictEqual(sfx.mergeParams({ pitchSemitones: -24 }).pitchSemitones, -12);

// Pitch shift preserves duration and shifts frequency up at +12 semitones (ratio 2.0)
var sr = 48000, len = 4800;
var tone = new Float32Array(len);
for (var n = 0; n < len; n++) tone[n] = Math.sin(2 * Math.PI * 220 * n / sr);
function zeroCrossings(arr) {
  var c = 0;
  for (var i = 1; i < arr.length; i++) if ((arr[i - 1] < 0 && arr[i] >= 0) || (arr[i - 1] >= 0 && arr[i] < 0)) c++;
  return c;
}
var shiftedUp = sfx.pitchShiftChannel(tone, 2.0);
assert.strictEqual(shiftedUp.length, len, 'Pitch shift must preserve exact sample length');
assert(zeroCrossings(shiftedUp) > zeroCrossings(tone) * 1.5, 'Pitch +12st must substantially increase zero crossings');

var tabSfxSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-sfx.js'), 'utf8');
assert(tabSfxSrc.indexOf('tm-sfx-pitch') !== -1);
assert(tabSfxSrc.indexOf('tm-sfx-link-preset') !== -1);
assert(tabSfxSrc.indexOf('tm-sfx-trigger-trigger') !== -1 && tabSfxSrc.indexOf('value: "markers"') !== -1);

console.log('PASS: PPRO snapshot/restore, clip stagger, markers');
console.log('PASS: AE alignClips (frame/distribute/reset), markers, clip stagger, capabilities');
console.log('PASS: Clear Keys confirm gate, host-bridge, Restore Previous button');
console.log('PASS: Preset-linked SFX (off by default) & independent OLA pitch shift');
console.log('ALL PHASE 9 ANIMATION FEATURES TESTS PASSED.');
