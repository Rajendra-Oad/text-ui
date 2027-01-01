'use strict';

var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

console.log('--- Running Phase 8 SFX Studio Tests ---');

// 1. Load sfx-engine.js
global.window = global;
var sfx = require(path.join(extDir, 'js', 'services', 'sfx-engine.js'));

assert(sfx && sfx.DEFAULTS && sfx.SYNTH, 'sfx-engine must expose DEFAULTS and SYNTH');
['pop', 'click', 'impact', 'whoosh', 'riser'].forEach(function (k) {
  assert(sfx.SYNTH[k] && sfx.SYNTH[k].dur > 0 && typeof sfx.SYNTH[k].f === 'function', 'Missing synth: ' + k);
  var prev = sfx.getSynthSamples(k, 256);
  assert(prev.samples.length === 256, k + ' preview sample count');
  var peak = 0;
  for (var i = 0; i < prev.samples.length; i++) {
    var v = prev.samples[i];
    assert(isFinite(v) && v >= -1 && v <= 1, k + ' sample out of range: ' + v);
    if (Math.abs(v) > peak) peak = Math.abs(v);
  }
  assert(peak > 0.05, k + ' preview samples should not be silent');
  var peaks = sfx.computePeaks(k, 64);
  assert.strictEqual(peaks.length, 64);
});

// 2. WAV encoding: header, length, sample rate, channels, volume scaling & clamp
function makeMockBuffer(samplesLeft, samplesRight, sampleRate) {
  var len = samplesLeft.length;
  var ch = samplesRight ? 2 : 1;
  return {
    numberOfChannels: ch,
    length: len,
    sampleRate: sampleRate || 48000,
    duration: len / (sampleRate || 48000),
    getChannelData: function (c) { return c === 0 ? Float32Array.from(samplesLeft) : Float32Array.from(samplesRight); }
  };
}
function readAscii(bytes, start, len) {
  var s = '';
  for (var i = 0; i < len; i++) s += String.fromCharCode(bytes[start + i]);
  return s;
}
function wavRms(bytes) {
  var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  var samples = (bytes.length - 44) / 2;
  var sum = 0;
  for (var i = 0; i < samples; i++) {
    var val = view.getInt16(44 + i * 2, true) / 32768;
    sum += val * val;
  }
  return Math.sqrt(sum / Math.max(1, samples));
}

var quietL = new Float32Array(4800);
var quietR = new Float32Array(4800);
var loudL = new Float32Array(4800);
var loudR = new Float32Array(4800);
for (var n = 0; n < 4800; n++) {
  var w = Math.sin(2 * Math.PI * 440 * n / 48000);
  quietL[n] = quietR[n] = w * 0.2;
  loudL[n] = loudR[n] = w * 0.8;
}
var quietWav = sfx.toWav(makeMockBuffer(quietL, quietR, 48000));
var loudWav = sfx.toWav(makeMockBuffer(loudL, loudR, 48000));
var qView = new DataView(quietWav.buffer, quietWav.byteOffset, quietWav.byteLength);

assert.strictEqual(readAscii(quietWav, 0, 4), 'RIFF', 'RIFF header');
assert.strictEqual(readAscii(quietWav, 8, 8), 'WAVEfmt ', 'WAVEfmt header');
assert.strictEqual(qView.getUint32(4, true), quietWav.length - 8, 'RIFF chunk size');
assert.strictEqual(qView.getUint32(16, true), 16, 'PCM subchunk size');
assert.strictEqual(qView.getUint16(20, true), 1, 'PCM format');
assert.strictEqual(qView.getUint16(22, true), 2, 'Stereo channels');
assert.strictEqual(qView.getUint32(24, true), 48000, 'Sample rate 48000');
assert.strictEqual(qView.getUint32(28, true), 48000 * 4, 'Byte rate');
assert.strictEqual(qView.getUint16(32, true), 4, 'Block align');
assert.strictEqual(qView.getUint16(34, true), 16, 'Bits per sample');
assert.strictEqual(readAscii(quietWav, 36, 4), 'data', 'data chunk id');
assert.strictEqual(qView.getUint32(40, true), 4800 * 4, 'data byte size');
assert.strictEqual(quietWav.length, 44 + 4800 * 4, 'Total WAV byte length');

var qRms = wavRms(quietWav);
var lRms = wavRms(loudWav);
assert(lRms > qRms * 3.5 && lRms < qRms * 4.5, 'Expected ~4x RMS ratio, got ' + (lRms / qRms));

// Clamping test (values beyond [-1, 1] must not wrap around int16)
var clipWav = sfx.toWav(makeMockBuffer(Float32Array.from([2.5, -2.5]), null, 48000));
var cView = new DataView(clipWav.buffer, clipWav.byteOffset, clipWav.byteLength);
assert.strictEqual(cView.getInt16(44, true), 32767, 'Positive clip clamp');
assert.strictEqual(cView.getInt16(46, true), -32768, 'Negative clip clamp');

// 3. saveWav writes into <folder>/rendered/ and sanitizes filename
var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-sfx-test-'));
try {
  var savedPath = sfx.saveWav(tmpDir, 'My Pop!! / Test', quietWav);
  assert(savedPath.indexOf('/rendered/My_Pop_Test_') !== -1 && /\.wav$/.test(savedPath), 'Sanitized rendered path: ' + savedPath);
  assert(fs.existsSync(savedPath), 'WAV file must exist on disk');
  assert.strictEqual(fs.statSync(savedPath).size, quietWav.length, 'WAV size on disk must match');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// 4. index.html loads sfx-engine.js & tab-sfx.js before panel.js
var html = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
var iEng = html.indexOf('js/services/sfx-engine.js');
var iTab = html.indexOf('js/ui/tab-sfx.js');
var iPan = html.indexOf('js/panel.js');
assert(iEng > 0 && iTab > iEng && iPan > iTab, 'index.html must load sfx-engine.js and tab-sfx.js before panel.js');

// 5. Phase 0 Premiere tmPlaceSFX full-duration overwrite protection + bin reuse
function runPproSfxTest(audioTracks, opts) {
  opts = opts || {};
  var imports = 0;
  var overwrites = [];
  var binItems = (opts.preloaded || []).map(function (p, idx) {
    return {
      nodeId: 'pre-' + idx,
      name: 'existing',
      getMediaPath: function () { return p; },
      getOutPoint: function () { return { seconds: opts.mediaDur || 3 }; },
      getInPoint: function () { return { seconds: 0 }; }
    };
  });
  var fakeBin = {
    name: 'Text Motion SFX',
    children: {
      get numItems() { return binItems.length; },
      get 0() { return binItems[0]; },
      get 1() { return binItems[1]; }
    }
  };
  var fakeSeq = {
    getPlayerPosition: function () { return { seconds: opts.playhead !== undefined ? opts.playhead : 5 }; },
    audioTracks: {
      numTracks: audioTracks.length
    }
  };
  audioTracks.forEach(function (clips, ti) {
    fakeSeq.audioTracks[ti] = {
      isLocked: function () { return false; },
      clips: Object.assign({ numItems: clips.length }, clips.map(function (c) {
        return { start: { seconds: c[0] }, end: { seconds: c[1] } };
      })),
      overwriteClip: function (item, start) {
        overwrites.push({ track: 'A' + (ti + 1), start: start, item: item });
      }
    };
  });
  // Patch fakeBin.children index access dynamically
  var binProxy = new Proxy(binItems, {
    get: function (target, prop) {
      if (prop === 'numItems') return target.length;
      return target[prop];
    }
  });
  fakeBin.children = binProxy;

  var pproSrc = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
  var sb = {
    File: function (p) {
      this.fsName = p;
      this.exists = true;
      this.name = path.basename(p);
    },
    Folder: function () { this.exists = true; this.getFiles = function () { return []; }; },
    app: {
      project: {
        importFiles: function (arr) {
          imports++;
          binItems.push({
            nodeId: 'imp-' + imports,
            name: '',
            getMediaPath: function () { return arr[0]; },
            getOutPoint: function () { return { seconds: opts.mediaDur !== undefined ? opts.mediaDur : 3 }; },
            getInPoint: function () { return { seconds: 0 }; }
          });
        }
      }
    },
    JSON: JSON,
    $: {},
    Number: Number,
    String: String,
    Math: Math,
    decodeURI: decodeURI
  };
  vm.createContext(sb);
  vm.runInContext(pproSrc, sb, { filename: 'ppro/index.jsx' });
  sb.TM.selection = function () {
    return { seq: fakeSeq, sel: opts.sel || [] };
  };
  sb.TM.findBin = function () { return fakeBin; };
  var res = JSON.parse(sb.$._TMN_.placeSFX(JSON.stringify(opts.payload || { path: 'C:/sfx/test.wav', name: 'Test', duration: 3 })));
  return { res: res, imports: imports, overwrites: overwrites };
}

// Music on A1 starting 1s after playhead (6s..10s); 3s SFX at 5s would collide with A1 -> must move to A2
var r1 = runPproSfxTest([[[6, 10]], []], { playhead: 5, payload: { path: 'C:/sfx/hit.wav', name: 'Hit', duration: 3 } });
assert.strictEqual(r1.res.ok, true);
assert.strictEqual(r1.res.track, 'A2', 'Must skip A1 when 3s SFX overlaps music at +1s');
assert.strictEqual(r1.overwrites.length, 1);
assert.strictEqual(r1.overwrites[0].track, 'A2');

// Only A1 exists and has music at +1s -> must refuse with NO_AUDIO_TRACK
var r2 = runPproSfxTest([[[6, 10]]], { playhead: 5, payload: { path: 'C:/sfx/hit.wav', name: 'Hit', duration: 3 } });
assert.strictEqual(r2.res.ok, false);
assert.strictEqual(r2.res.code, 'NO_AUDIO_TRACK');
assert.strictEqual(r2.overwrites.length, 0);

// Reuse existing bin item -> 0 new imports
var r3 = runPproSfxTest([[]], { playhead: 2, preloaded: ['C:\\sfx\\reuse.wav'], payload: { path: 'C:/sfx/reuse.wav', name: 'Reuse', duration: 1 } });
assert.strictEqual(r3.res.ok, true);
assert.strictEqual(r3.imports, 0, 'Must reuse matching project item without duplicate import');

// Unreadable duration -> refuse with SFX_NO_LENGTH
var r4 = runPproSfxTest([[]], { playhead: 2, mediaDur: 0, payload: { path: 'C:/sfx/nolength.wav', name: 'Bad' } });
assert.strictEqual(r4.res.ok, false);
assert.strictEqual(r4.res.code, 'SFX_NO_LENGTH');
assert.strictEqual(r4.overwrites.length, 0);

// Clip start anchor + offset
var r5 = runPproSfxTest([[]], {
  playhead: 10,
  sel: [{ start: { seconds: 4 } }],
  payload: { path: 'C:/sfx/hit.wav', name: 'Hit', duration: 0.5, anchor: 'clipStart', offset: -0.5 }
});
assert.strictEqual(r5.res.ok, true);
assert.strictEqual(r5.res.startSec, 3.5);

// 6. After Effects tmAEPlaceSFX anchor + offset read before layers.add
var aeAdded = [];
var aeComp = {
  time: 5,
  selectedLayers: [{ inPoint: 2.5 }],
  layers: {
    add: function (item) {
      // Simulate AE changing selection when adding a layer
      aeComp.selectedLayers = [{ inPoint: 99 }];
      var lyr = { index: 1, startTime: 0, item: item };
      aeAdded.push(lyr);
      return lyr;
    }
  }
};
var aeSrc = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
var aeSb = {
  CompItem: function () {},
  ImportOptions: function (f) { this.file = f; },
  File: function (p) { this.fsName = p; this.exists = true; this.name = path.basename(p); },
  Folder: function () { this.exists = true; this.getFiles = function () { return []; }; },
  app: {
    beginUndoGroup: function () {},
    endUndoGroup: function () {},
    project: {
      activeItem: aeComp,
      importFile: function (opts) { return { name: '', file: opts.file }; }
    }
  },
  JSON: JSON,
  $: {},
  Number: Number,
  String: String,
  Math: Math,
  decodeURI: decodeURI
};
aeComp.constructor = aeSb.CompItem;
Object.setPrototypeOf(aeComp, aeSb.CompItem.prototype);
vm.createContext(aeSb);
vm.runInContext(aeSrc, aeSb, { filename: 'ae/index.jsx' });
var aeRes = JSON.parse(aeSb.$._TMN_.placeSFX(JSON.stringify({ path: 'C:/sfx/pop.wav', name: 'Pop', anchor: 'clipStart', offset: 0.25 })));
assert.strictEqual(aeRes.ok, true, 'AE placeSFX failed: ' + JSON.stringify(aeRes));
assert.strictEqual(aeRes.startSec, 2.75, 'AE must read selected layer inPoint before layers.add and apply offset');
assert.strictEqual(aeAdded[0].startTime, 2.75);

// 7. TM.preview.getHitTimes(mode) smoke test (caps at 200, sorted)
var prSb = {
  window: null,
  document: {
    getElementById: function () { return null; },
    addEventListener: function () {},
    hidden: false
  },
  performance: { now: function () { return 0; } },
  requestAnimationFrame: function () { return 1; },
  cancelAnimationFrame: function () {},
  TM: {
    evaluator: {
      buildGranularPlan: function (preset, text, scope) {
        var count = scope === 'character' ? 250 : 3;
        var sched = [];
        for (var i = count - 1; i >= 0; i--) sched.push({ startSec: i * 0.05 });
        return { phase: 'in', totalDuration: 5, segmentation: { scope: scope, tokens: [], units: [] }, schedules: sched };
      },
      buildPhasePlan: function () { return { phase: 'in', totalDuration: 1 }; }
    }
  }
};
prSb.window = prSb;
vm.createContext(prSb);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'preview-renderer.js'), 'utf8'), prSb);
prSb.TM.preview.playPreset({ id: 'test', defaultDuration: 1 }, { speed: 1.5 });
assert.deepStrictEqual(Array.from(prSb.TM.preview.getHitTimes('once')), [0]);
assert.deepStrictEqual(Array.from(prSb.TM.preview.getHitTimes('word')), [0, 0.05, 0.1]);
var letterHits = prSb.TM.preview.getHitTimes('letter');
assert.strictEqual(letterHits.length, 200, 'Must cap hit times at 200');
assert(letterHits[0] === 0 && letterHits[199] >= letterHits[0], 'Hit times must be sorted ascending');
assert.strictEqual(prSb.TM.preview.getSpeed(), 1.5);

console.log('PASS: Synth formulas, WAV header/length/volume/clamp, saveWav, script load order');
console.log('PASS: Phase 0 PPRO full-duration overwrite protection, bin reuse, SFX_NO_LENGTH, anchor/offset');
console.log('PASS: AE tmAEPlaceSFX reads anchor before layers.add and applies offset');
console.log('PASS: TM.preview.getHitTimes(once/word/letter) cap=200 & getSpeed()');
console.log('ALL PHASE 8 SFX STUDIO TESTS PASSED.');
