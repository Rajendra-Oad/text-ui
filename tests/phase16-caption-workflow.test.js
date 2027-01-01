'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

console.log('--- Running Phase 16 Caption Workflow (50-Cue SRT) Tests ---');

var extDir = path.join(__dirname, '..', 'extension');

function pad2(n) { return n < 10 ? '0' + n : String(n); }
function pad3(n) { return n < 10 ? '00' + n : (n < 100 ? '0' + n : String(n)); }
function fmtSrt(sec) {
  var totalMs = Math.round(sec * 1000);
  var h = Math.floor(totalMs / 3600000);
  var m = Math.floor((totalMs % 3600000) / 60000);
  var s = Math.floor((totalMs % 60000) / 1000);
  var ms = totalMs % 1000;
  return pad2(h) + ':' + pad2(m) + ':' + pad2(s) + ',' + pad3(ms);
}

var srtBlocks = [];
for (var i = 0; i < 50; i++) {
  var st = i * 2.0;
  var en = st + 1.8;
  srtBlocks.push((i + 1) + '\n' + fmtSrt(st) + ' --> ' + fmtSrt(en) + '\nCue number ' + (i + 1) + ' text');
}
var fiftyCueSrt = srtBlocks.join('\n\n');

// 1. Parse all 50 SRT cues accurately via caption-timing.js
global.window = global;
var seg = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
var cap = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
global.TM = { segmentation: seg, captionTiming: cap };
var parsed50 = cap.parseSRT(fiftyCueSrt, { allowEstimatedWords: true });
assert.strictEqual(parsed50.cues.length, 50, 'Expected 50 parsed cues');
assert.strictEqual(parsed50.cues[0].startTime, 0);
assert.strictEqual(parsed50.cues[49].startTime, 98);
assert.strictEqual(parsed50.cues[49].endTime, 99.8);

// 2. UI editable cue list renders all 50 cues (no 8-row cap), edits text & timing, and sends all 50 cues on Apply All
var tabCapSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-captions.js'), 'utf8');
var sentPayload = null;
var els = {};
function makeEl(id) {
  var ls = {};
  var e = {
    id: id,
    innerHTML: '',
    value: '',
    textContent: '',
    hidden: false,
    disabled: false,
    classList: {
      toggle: function () {},
      contains: function () { return false; }
    },
    getAttribute: function () { return null; },
    setAttribute: function () {},
    querySelectorAll: function () { return []; },
    addEventListener: function (ev, fn) { (ls[ev] = ls[ev] || []).push(fn); },
    _trigger: function (ev, arg) { (ls[ev] || []).forEach(function (fn) { fn(arg || {}); }); }
  };
  els[id] = e;
  return e;
}
var container = {
  innerHTML: '',
  querySelector: function (sel) {
    if (sel.charAt(0) === '#') {
      var id = sel.slice(1);
      return els[id] || makeEl(id);
    }
    return null;
  }
};
var uiCtx = {
  window: null,
  globalThis: null,
  console: console,
  TM: {
    segmentation: seg,
    captionTiming: cap,
    host: {
      getHostId: function () { return 'PPRO'; },
      callHost: function (fn, payload, cb) {
        if (fn === 'tmApplyWordCaptions') {
          sentPayload = payload;
          cb({ ok: true, chunksCreated: payload.chunks.length });
        }
      }
    }
  }
};
uiCtx.window = uiCtx;
uiCtx.globalThis = uiCtx;
vm.createContext(uiCtx);
vm.runInContext(tabCapSrc, uiCtx);
uiCtx.TM.ui.captions.mount(container, { onToast: function () {} });

els['tm-cap-input'].value = fiftyCueSrt;
els['tm-cap-input']._trigger('input');
assert((els['tm-cap-preview'].innerHTML.match(/class="tm-cap-cue-row"/g) || []).length === 50, 'All 50 editable cue rows must render');
assert.strictEqual(els['tm-cap-apply'].disabled, false, 'Apply All must be enabled');

// Edit cue #3 text and timing (index 2) — overlap cue #4 intentionally (start 5.5, end 7.0)
els['tm-cap-preview']._trigger('input', {
  target: { getAttribute: function () { return '2'; }, value: 'EDITED CUE THREE', classList: { contains: function (c) { return c === 'tm-cap-cue-text'; } } }
});
els['tm-cap-preview']._trigger('input', {
  target: { getAttribute: function () { return '2'; }, value: '4.1', classList: { contains: function (c) { return c === 'tm-cap-cue-start'; } } }
});
els['tm-cap-preview']._trigger('input', {
  target: { getAttribute: function () { return '2'; }, value: '7.0', classList: { contains: function (c) { return c === 'tm-cap-cue-end'; } } }
});

els['tm-cap-apply']._trigger('click');
assert(sentPayload && sentPayload.mode === 'cues', 'Apply All must send mode=cues');
assert.strictEqual(sentPayload.chunks.length, 50, 'All 50 cues must be sent to host');
assert.strictEqual(sentPayload.chunks[2].text, 'EDITED CUE THREE', 'Edited cue text must be sent');
assert.strictEqual(sentPayload.chunks[2].startTime, 4.1, 'Edited start time must be sent');
assert.strictEqual(sentPayload.chunks[2].endTime, 6, 'Overlapping end time must clamp cleanly to next cue start (6.0s)');

// 3. PPRO host mock: 50 cues apply cleanly on a free track AND skip a track blocked at t=40s
var pproSrc = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
var placedOnTrack2 = [];
var makeProp = function (name, val) {
  var v = val, tv = false, keys = [];
  return {
    displayName: name, matchName: name,
    getValue: function () { return v; },
    setValue: function (nv) { v = nv; },
    isTimeVarying: function () { return tv; },
    setTimeVarying: function (b) { tv = b; },
    addKey: function (t) { keys.push({ t: t.seconds !== undefined ? t.seconds : t, v: null }); },
    setValueAtKey: function (t, nv) { var ts = t.seconds !== undefined ? t.seconds : t; for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 1e-4) keys[i].v = nv; },
    getKeys: function () { return keys; }
  };
};
var baseTextJson = JSON.stringify({ textEditValue: 'Template', fontTextRunLength: [8] });
var mkClip = function (st, en, textJson) {
  var stProp = makeProp('ADBE Text Document', textJson || baseTextJson);
  var clip = {
    name: 'Title', mediaType: 'Video',
    start: { seconds: st }, end: { seconds: en }, inPoint: { seconds: st },
    projectItem: { name: 'Template' },
    components: {
      numItems: 2,
      0: { matchName: 'AE.ADBE Motion', displayName: 'Motion', properties: { numItems: 3, 0: makeProp('Position', [0.5, 0.5]), 1: makeProp('Scale', 100), 2: makeProp('Rotation', 0) } },
      1: { matchName: 'AE.ADBE GraphicText', displayName: 'Text', properties: { numItems: 1, 0: stProp } }
    }
  };
  return clip;
};
var origClip = mkClip(0, 3, baseTextJson);
var makeTrack = function (clipsArr) {
  return {
    isLocked: function () { return false; },
    clips: {
      get numItems() { return clipsArr.length; },
      _arr: clipsArr
    },
    overwriteClip: function (_item, tSec) {
      var nc = mkClip(tSec, tSec + 0.5, baseTextJson);
      clipsArr.push(nc);
      if (clipsArr === v2Clips) placedOnTrack2.push(nc);
    }
  };
};
var v0Clips = [origClip];
var v1Clips = [mkClip(40, 42, baseTextJson)]; // blocks track 1 at t=40s (inside 50-cue span!)
var v2Clips = [];
function proxyTrack(arr) {
  var t = makeTrack(arr);
  t.clips = new Proxy({ numItems: 0 }, {
    get: function (_target, prop) {
      if (prop === 'numItems') return arr.length;
      if (!isNaN(Number(prop))) return arr[Number(prop)];
      return undefined;
    }
  });
  return t;
}
var pproSeq = {
  sequenceID: 'seq1',
  getSettings: function () { return { videoFrameWidth: 1920, videoFrameHeight: 1080 }; },
  getPlayerPosition: function () { return { seconds: 0 }; },
  getSelection: function () { return [origClip]; },
  videoTracks: { numTracks: 3, 0: proxyTrack(v0Clips), 1: proxyTrack(v1Clips), 2: proxyTrack(v2Clips) }
};
var pproSb = {
  $: {}, app: { project: { activeSequence: pproSeq } },
  Time: function () { this.seconds = 0; },
  Math: Math, JSON: JSON, Number: Number, String: String, Object: Object, Array: Array, Error: Error, isFinite: isFinite, parseFloat: parseFloat, parseInt: parseInt
};
vm.createContext(pproSb);
vm.runInContext(pproSrc, pproSb);
var pproRes = JSON.parse(pproSb.$._TMN_.applyWordCaptions(JSON.stringify(sentPayload)));
assert.strictEqual(pproRes.ok, true, 'PPRO 50-cue apply failed: ' + JSON.stringify(pproRes));
assert.strictEqual(pproRes.trackIndex, 2, 'PPRO must skip track 1 (blocked at t=40s) and use track 2');
assert.strictEqual(pproRes.chunksCreated, 50, 'PPRO must create all 50 caption clips');
var clip3Text = JSON.parse(placedOnTrack2[2].components[1].properties[0].getValue()).textEditValue;
assert.strictEqual(clip3Text, 'EDITED CUE THREE');

// 4. AE host mock: 50 cues write hold keyframes on ADBE Text Document preserving font/color
var aeSrc = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
var aeKeys = [];
var aeInterp = {};
var srcDoc = {
  value: { text: 'Original', font: 'Arial-BoldMT', fontSize: 64, fillColor: [1, 1, 1] },
  get numKeys() { return aeKeys.length; },
  setValue: function (d) { this.value = Object.assign({}, d); },
  setValueAtTime: function (t, d) { aeKeys.push({ t: t, text: d.text, font: d.font, fillColor: d.fillColor }); },
  removeKey: function (idx) { aeKeys.splice(idx - 1, 1); },
  setInterpolationTypeAtKey: function (idx, inT, outT) { aeInterp[idx] = [inT, outT]; }
};
var aeAnims = { numProperties: 0, property: function () { return null; } };
var aeLayer = {
  inPoint: 1.0, outPoint: 120.0,
  property: function (n) {
    if (n === 'ADBE Text Properties') return {
      property: function (m) {
        if (m === 'ADBE Text Document') return srcDoc;
        if (m === 'ADBE Text Animators') return aeAnims;
        return null;
      }
    };
    return null;
  }
};
var aeSb = {
  $: {},
  KeyframeInterpolationType: { HOLD: 6614 },
  app: {
    version: '23.6',
    beginUndoGroup: function () {},
    endUndoGroup: function () {},
    project: { activeItem: { selectedLayers: [aeLayer], time: 1.0, frameRate: 30, width: 1920, height: 1080 } }
  },
  CompItem: function () {},
  Math: Math, JSON: JSON, Number: Number, String: String, Object: Object, Array: Array, Error: Error, isFinite: isFinite
};
aeSb.app.project.activeItem.__proto__ = aeSb.CompItem.prototype;
vm.createContext(aeSb);
vm.runInContext(aeSrc, aeSb);
var aeRes = JSON.parse(aeSb.$._TMN_.applyWordCaptions(JSON.stringify(sentPayload)));
assert.strictEqual(aeRes.ok, true, 'AE 50-cue apply failed: ' + JSON.stringify(aeRes));
assert.strictEqual(aeRes.mode, 'cues');
assert.strictEqual(aeRes.chunksCreated, 50);
assert(aeKeys.length >= 50, 'AE must add hold keyframes for all 50 cues');
assert(aeKeys.some(function (k) { return k.text === 'EDITED CUE THREE' && k.font === 'Arial-BoldMT' && Math.abs(k.t - 5.1) < 1e-4; }), 'AE cue #3 must preserve font and offset by layer.inPoint');
assert.strictEqual(aeInterp[1][0], 6614, 'AE cue keyframes must use HOLD interpolation');

// 5. host-bridge.js scales timeout for 50-cue caption batches
var hbSrc = fs.readFileSync(path.join(extDir, 'js', 'core', 'host-bridge.js'), 'utf8');
assert(hbSrc.indexOf("fnKey === 'tmApplyWordCaptions'") !== -1 && hbSrc.indexOf('batchLen * 800') !== -1, 'host-bridge.js must extend timeout for multi-cue caption batches');

console.log('PASS: 50-cue SRT parsed, rendered as 50 editable rows, edited & clamped cleanly');
console.log('PASS: PPRO 50-cue apply skips blocked track and places all 50 sequential clips');
console.log('PASS: AE 50-cue apply writes HOLD keyframes preserving font & layer.inPoint');
console.log('PASS: host-bridge scales timeout for large caption batches');
console.log('ALL PHASE 16 CAPTION WORKFLOW TESTS PASSED.');
