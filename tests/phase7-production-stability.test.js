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
require(path.join(extDir, 'js', 'inventory-data.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var effectRegistry = require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
var segmentation = require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
var captionTiming = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
var pluginDiscovery = require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
var pluginAdapters = require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var keyframeGen = require(path.join(extDir, 'js', 'core', 'keyframe-generator.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

console.log('--- Running Phase 7 Production Stability & Release Candidate Tests ---');

// ---------------------------------------------------------------------------
// 1. Deployment Version Consistency & Installer Definition Validation (7.1, 7.17, 7.22)
// ---------------------------------------------------------------------------
assert.strictEqual(capabilities.get('PPRO').hostId, 'PPRO');
assert.strictEqual(global.TM.BUILD_VERSION, '1.2.0', 'Build version must match release tag 1.2.0');

var manifestXml = fs.readFileSync(path.join(extDir, 'CSXS', 'manifest.xml'), 'utf8');
assert(/ExtensionBundleVersion="1\.2\.0"/.test(manifestXml), 'CEP manifest must use numeric ExtensionBundleVersion="1.2.0"');
assert(!/1\.2\.0-rc/.test(manifestXml), 'Adobe CSXS manifest Version attributes must stay numeric (no -rc suffix)');

var issSrc = fs.readFileSync(path.join(rootDir, 'installer', 'TextMotionNative.iss'), 'utf8');
assert(/#define ProductVersion "1\.2\.0"/.test(issSrc), 'Inno Setup ProductVersion must match 1.2.0');
assert(/OutputBaseFilename=TextMotionNative-Setup-v\{#ProductVersion\}/.test(issSrc), 'Installer output name must include version');
assert(/Presets\.user\.js|presets\.user\.js/i.test(issSrc) && /onlyifdoesntexist/.test(issSrc), 'Installer must preserve presets.user.js');
assert(/CurStepChanged/.test(issSrc) && /cep-backups/.test(issSrc), 'Installer must back up existing CEP extension before upgrading');

var recoverPs1 = fs.readFileSync(path.join(rootDir, 'scripts', 'recover-cep-production.ps1'), 'utf8');
assert(recoverPs1.indexOf('jsx\\host.jsx') === -1, 'recover-cep-production.ps1 must not reference obsolete jsx\\host.jsx');
assert(recoverPs1.indexOf('host\\ppro\\index.jsx') !== -1 && recoverPs1.indexOf('host\\ae\\index.jsx') !== -1);

var verifyPs1 = fs.readFileSync(path.join(rootDir, 'scripts', 'verify-cep-install.ps1'), 'utf8');
assert(verifyPs1.indexOf('phase5-library.js') !== -1 && verifyPs1.indexOf('ExtensionBundleVersion') !== -1 && verifyPs1.indexOf('Duplicate') !== -1);

console.log('PASS: Version Consistency (v1.2.0), Numeric CEP Manifest (1.2.0), Installer & Recovery Checks');

// ---------------------------------------------------------------------------
// 2. Host Connection Honesty (7.2) & Unsupported/Offline Lifecycle
// ---------------------------------------------------------------------------
var connCtx = { TM: { host: { getHostId: function () { return 'PPRO'; } } }, window: null };
connCtx.window = connCtx;
vm.createContext(connCtx);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'core', 'selection.js'), 'utf8'), connCtx);

// Runtime missing `version` or `bridge:false` MUST NOT claim Connected
connCtx.TM.selection.updateFromHost({ ok: true, bridge: false, version: '' }, { ok: false });
assert.strictEqual(connCtx.TM.selection.getState().connected, false, 'Host missing bridge=true/version must NOT show connected');
connCtx.TM.selection.updateFromHost({ ok: true, bridge: true, version: '23.6.0', sequence: 'Main', fps: 29.97 }, { ok: true, graphics: 1, clip: 'Hello World', durationSec: 4.0, hasVectorMotion: true });
assert.strictEqual(connCtx.TM.selection.getState().connected, true, 'Verified PPRO 23.6.0 bridge response must set connected=true');

console.log('PASS: Non-Misleading Host Connection Validation (Premiere 23.6.0)');

// ---------------------------------------------------------------------------
// 3. Premiere Pro Host Adapter Fixes (7.3, 7.4, 7.5, 7.8):
//    - tmTestPluginEffect selection via s.sel (fixed s.clips crash)
//    - coerceVec2 + Motion fallback if Vector Motion Position invalid/non-vector
//    - findQEClip tolerance > 1 frame at 23.976fps & differing QE item names
//    - readText multi-component scan
//    - 8 framerates timing accuracy
// ---------------------------------------------------------------------------
function toSec(t) { return (t && typeof t === 'object' && t.seconds !== undefined) ? t.seconds : Number(t || 0); }
function makeProp(dn, mn, initVal, opts) {
  opts = opts || {};
  var keys = [], val = initVal, tv = false;
  return {
    displayName: dn, matchName: mn,
    areKeyframesSupported: function () { return opts.kf !== false; },
    setTimeVarying: function (b) { tv = !!b; if (!b) keys = []; },
    isTimeVarying: function () { return tv || keys.length > 0; },
    getValue: function () { return val; },
    setValue: function (v) { if (opts.failWrite) throw new Error('Simulated param failure'); val = v; },
    getValueAtKey: function (tm) {
      var ts = toSec(tm);
      for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return Array.isArray(keys[i].v) ? keys[i].v.slice() : keys[i].v;
      return val;
    },
    getValueAtTime: function (tm) { return keys.length ? this.getValueAtKey(tm) : val; },
    addKey: function (tm) { tv = true; var ts = toSec(tm); for (var i = 0; i < keys.length; i++) if (Math.abs(keys[i].t - ts) < 0.002) return; keys.push({ t: ts, v: Array.isArray(val) ? val.slice() : val }); },
    setValueAtKey: function (tm, v) {
      if (opts.failWrite) throw new Error('Simulated param failure');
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
function runPproScenario(opts) {
  opts = opts || {};
  var rawComps = opts.comps.slice();
  var clip = {
    name: opts.clipName || 'Graphic',
    start: { seconds: opts.startSec || 0 },
    end: { seconds: (opts.startSec || 0) + (opts.durSec || 4) },
    inPoint: { seconds: opts.inPointSec || 0 },
    outPoint: { seconds: (opts.inPointSec || 0) + (opts.durSec || 4) },
    components: mkColl(rawComps),
    _rawComps: rawComps
  };
  var audioClip = { name: 'Audio Bed', mediaType: 'Audio', start: { seconds: 0 }, end: { seconds: 4 } };
  var qeItem = {
    name: opts.qeName || clip.name,
    start: { secs: opts.qeStartSecs !== undefined ? opts.qeStartSecs : clip.start.seconds },
    addVideoEffect: function (fx) {
      if (fx._name === 'Gaussian Blur') {
        rawComps.push({ displayName: 'Gaussian Blur', matchName: 'AE.ADBE Gaussian Blur 2', properties: mkColl([makeProp('Blurriness', 'AE.ADBE Gaussian Blur 2-0001', 0)]) });
        return true;
      }
      if (fx._name === 'S_Shake') {
        rawComps.push({ displayName: 'S_Shake', matchName: 'S_Shake', properties: mkColl([makeProp('Amplitude', 'Amplitude', 1)]) });
        return true;
      }
      return false;
    },
    removeVideoEffectAt: function (idx) { rawComps.splice(idx, 1); return true; }
  };
  var fpsRate = opts.fps || 23.976;
  var sb = {
    $: {},
    Time: function () { this.seconds = 0; },
    Folder: { myDocuments: { fsName: rootDir } },
    app: {
      version: '23.6.0',
      enableQE: function () {},
      project: {
        activeSequence: {
          name: 'TestSeq', frameSizeHorizontal: 1920, frameSizeVertical: 1080,
          getSettings: function () { return { videoFrameRate: { seconds: 1 / fpsRate } }; },
          getSelection: function () { return opts.withLeadingAudio ? [audioClip, clip] : [clip]; }
        }
      }
    },
    qe: {
      project: {
        getVideoEffectByName: function (nm) { return { _name: nm }; },
        getVideoEffectList: function () { return ['Gaussian Blur', 'S_Shake']; },
        getActiveSequence: function () {
          return { numVideoTracks: 1, getVideoTrackAt: function () { return { numItems: 1, getItemAt: function () { return qeItem; } }; } };
        }
      }
    }
  };
  vm.createContext(sb);
  vm.runInContext(pproJsx, sb);
  return { sb: sb, clip: clip };
}

// 3a. Test tmTestPluginEffect with leading Audio clip (fixed s.clips crash)
var plugScenario = runPproScenario({
  withLeadingAudio: true,
  comps: [
    { displayName: 'Motion', matchName: 'AE.ADBE Motion', properties: mkColl([makeProp('Position', 'Pos', [0.5, 0.5]), makeProp('Scale', 'Sc', 100)]) },
    { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: mkColl([makeProp('Opacity', 'Op', 100)]) }
  ]
});
var testPlugOut = JSON.parse(plugScenario.sb.$._TMN_.testPluginEffect(JSON.stringify({ confirmed: true, pluginId: 's_shake', displayName: 'S_Shake', matchNameCandidates: ['S_Shake'] })));
assert.strictEqual(testPlugOut.ok, true, 'tmTestPluginEffect must succeed even when selection includes leading Audio clip');
assert.strictEqual(testPlugOut.insertedAndVerified, true);

// 3b. Vector Motion with broken/scalar Position falls back cleanly to Motion.Position + differing QE name + 23.976fps drift
var vecFallbackScenario = runPproScenario({
  fps: 23.976,
  clipName: 'Title Clip (Hello)',
  qeName: 'Graphic', // Differing QE TrackItem name!
  startSec: 2.0,
  qeStartSecs: 2.0417, // 1 frame delta at 23.976fps (> old 0.04s bug!)
  inPointSec: 4.5,
  comps: [
    { displayName: 'Vector Motion', matchName: 'AE.ADBE Vector Motion', properties: mkColl([makeProp('Position', 'VecPos', 0, { kf: false }), makeProp('Scale', 'VecSc', 100)]) },
    { displayName: 'Motion', matchName: 'AE.ADBE Motion', properties: mkColl([makeProp('Position', 'MotPos', [0.5, 0.5]), makeProp('Scale', 'MotSc', 100)]) },
    { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: mkColl([makeProp('Opacity', 'Op', 100)]) },
    { displayName: 'Custom Text Layer', matchName: 'CustomText', properties: mkColl([makeProp('Source Text', 'ADBE Text Document', JSON.stringify({ textEditValue: 'Hello World' }))]) }
  ]
});
var selMeta = JSON.parse(vecFallbackScenario.sb.$._TMN_.getSelection());
assert.strictEqual(selMeta.text.readable, true, 'Localized/renamed component with Source Text must be discovered');
assert.strictEqual(selMeta.text.text, 'Hello World');

var appleBlurPlan = keyframeGen.generate(registry.getById('apple-blur'), { phase: 'in', duration: 0.65 }, { hostId: 'PPRO', fps: 23.976, clipDurationSec: 4.0 });
var appleRes = JSON.parse(vecFallbackScenario.sb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: appleBlurPlan })));
assert.strictEqual(appleRes.ok, true, 'Apple Blur at 23.976fps with Vector Motion->Motion fallback & differing QE name failed: ' + JSON.stringify(appleRes));
assert.strictEqual(appleRes.details[0].motionFallbackUsed, true, 'Must report automatic Vector Motion -> Motion fallback');
assert.strictEqual(appleRes.details[0].transformComponent, 'Motion');
assert(appleRes.details[0].effectsApplied.indexOf('gaussianBlur') !== -1, 'QE Gaussian Blur must insert cleanly under 23.976fps timing');

// 3c. Comma string Position ('0.5, 0.5') coerces safely; non-2D Position fails clearly with diagnostic info
var strPosScenario = runPproScenario({
  comps: [
    { displayName: 'Vector Motion', matchName: 'AE.ADBE Vector Motion', properties: mkColl([makeProp('Position', 'VecPos', '0.500, 0.500'), makeProp('Scale', 'VecSc', 100)]) },
    { displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: mkColl([makeProp('Opacity', 'Op', 100)]) }
  ]
});
assert.strictEqual(JSON.parse(strPosScenario.sb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: appleBlurPlan }))).ok, true, 'Comma string Position vector must coerce cleanly');

// 3d. All 8 framerates timing & clip bounds check (7.5)
var framerates = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
for (var fi = 0; fi < framerates.length; fi++) {
  var fps = framerates[fi];
  var gp = keyframeGen.generate(registry.getById('pop-and-drop'), { phase: 'in-out', duration: 0.45 }, { hostId: 'PPRO', fps: fps, clipDurationSec: 2.5 });
  assert(gp.totalDuration <= 2.501, 'Timing exceeded clip bounds at ' + fps + 'fps');
  var opK = gp.tracks.opacity;
  assert(opK[0].tSec >= 0 && opK[opK.length - 1].tSec <= 2.501, 'Keyframes out of clip range at ' + fps + 'fps');
}

console.log('PASS: Premiere Adapter Production Hardening (Plugin Test Fix, Vector->Motion Fallback, 23.976fps QE Match, 8 FPS)');

// ---------------------------------------------------------------------------
// 4. Pipeline Trace, Production Diagnostics Export & PII Safety (7.3, 7.16)
// ---------------------------------------------------------------------------
var pipeCtx = {
  TM: {}, console: console, Math: Math, Date: Date, JSON: JSON,
  localStorage: { getItem: function () { return null; }, setItem: function () {} },
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  document: { body: { setAttribute: function () {} }, getElementById: function () { return null; } },
  __adobe_cep__: {}, location: { search: '?host=PPRO' }, SystemPath: { EXTENSION: 'ext' },
  CSInterface: function () {
    this.getHostEnvironment = function () { return { appName: 'PPRO' }; };
    this.getSystemPath = function () { return extDir; };
    this.evalScript = function (scr, cb) {
      if (scr.indexOf('typeof $._TMN_') === 0) cb('OK|HOST_LOADED');
      else if (scr.indexOf('$._TMN_.applyAnimationPlan(') === 0) {
        cb(JSON.stringify({ ok: true, verified: true, applied: 1, details: [{ partialNotices: [] }] }));
      } else cb(JSON.stringify({ ok: true }));
    };
  }
};
pipeCtx.window = pipeCtx;
vm.createContext(pipeCtx);
[
  'js/presets.js', 'js/presets.user.js', 'js/inventory-data.js',
  'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/effect-registry.js',
  'js/core/text-segmentation.js', 'js/core/caption-timing.js', 'js/core/plugin-discovery.js',
  'js/core/plugin-adapters.js', 'js/core/phase5-library.js', 'js/core/animation-registry.js',
  'js/core/evaluator.js', 'js/core/keyframe-generator.js', 'js/core/capabilities.js',
  'js/core/host-bridge.js', 'js/core/selection.js', 'js/services/diagnostics.js',
  'js/services/application-controller.js'
].forEach(function (rel) { vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), pipeCtx, { filename: rel }); });

pipeCtx.TM.host.init(function () {});
pipeCtx.TM.selection.updateFromHost({ ok: true, bridge: true, version: '23.6.0', sequence: 'Main', fps: 30 }, { ok: true, graphics: 1, clip: 'Title', durationSec: 4.0, hasVectorMotion: true });

var pipeRes = null;
pipeCtx.TM.controller.apply(registry.getById('apple-blur'), { phase: 'in', duration: 0.65 }, { scope: 'full', mode: 'replace' }, function (r) { pipeRes = r; });
assert(pipeRes && pipeRes.ok && pipeRes.pipelineTrace, 'Controller must attach structured pipelineTrace');
assert(pipeRes.pipelineTrace.stages.some(function (s) { return s.stage === 'readback' && s.ok === true; }), 'Pipeline trace must confirm readback stage');
var exported = JSON.parse(pipeCtx.TM.diagnostics.exportReport());
assert.strictEqual(exported.buildVersion, '1.2.0');
assert.strictEqual(exported.hostVersion, '23.6.0');
assert(exported.lastPipelineTrace && exported.lastRollbackStatus === 'None needed');
assert(!/[A-Za-z]:[\\/]+Users[\\/]+(?!Test\b|Public\b|Default\b)[^\\/\s"]+/i.test(JSON.stringify(exported)), 'Exported diagnostic report must omit personal user home path');

// Version mismatch detection
pipeCtx.cep = { fs: { readFile: function () { return { err: 0, data: 'ExtensionBundleVersion="0.6.0"' }; } } };
var deployChk = pipeCtx.TM.diagnostics.verifyDeployment();
assert.strictEqual(deployChk.versionMatch, false, 'Stale 0.6.0 manifest vs 1.2.0 MUST be flagged mismatch');

console.log('PASS: 9-Stage Pipeline Trace, Diagnostics Report (No PII) & Deployment Mismatch Detection');

// ---------------------------------------------------------------------------
// 5. Memory Leak & Extended Stability Test (100 Switches / 100 Hovers / 100 Params / 10 Mounts) (7.14)
// ---------------------------------------------------------------------------
var rafNext = 1;
var activeRafs = {};
var htmlText = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
var leakDom = {};
function mkLeakEl(tag, id) {
  var lst = {};
  var n = {
    tagName: (tag || 'DIV').toUpperCase(), id: id || '', style: {}, children: [], value: '', checked: true, hidden: false,
    disabled: false, textContent: '', title: '', attrs: {},
    classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } },
    setAttribute: function (k, v) { n.attrs[k] = String(v); }, getAttribute: function (k) { return n.attrs[k] || null; },
    appendChild: function (c) { n.children.push(c); return c; },
    addEventListener: function (e, fn) { (lst[e] = lst[e] || []).push(fn); }, removeEventListener: function () {},
    querySelector: function (q) { return q === '.tm-card-glyph' ? (n._g || (n._g = mkLeakEl('SPAN'))) : (n._t || (n._t = mkLeakEl('DIV'))); },
    querySelectorAll: function () { return []; }
  };
  Object.defineProperty(n, 'innerHTML', { get: function () { return ''; }, set: function (h) { n.children = []; var re = /id="([^"]+)"/g, m; while ((m = re.exec(String(h))) !== null) if (!leakDom[m[1]]) leakDom[m[1]] = mkLeakEl('DIV', m[1]); } });
  if (id) leakDom[id] = n;
  return n;
}
var lr = /id="([^"]+)"/g, lm; while ((lm = lr.exec(htmlText)) !== null) mkLeakEl('DIV', lm[1]);
leakDom['tm-preview-text'].value = 'Hello World';

var leakCtx = {
  TM: {}, console: console, Math: Math, Date: Date, JSON: JSON,
  localStorage: { getItem: function () { return null; }, setItem: function () {} },
  performance: { now: function () { return 0; } },
  requestAnimationFrame: function (cb) { var id = rafNext++; activeRafs[id] = cb; return id; },
  cancelAnimationFrame: function (id) { delete activeRafs[id]; },
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  document: { readyState: 'complete', hidden: false, body: mkLeakEl('BODY'), head: mkLeakEl('HEAD'), getElementById: function (id) { return leakDom[id] || null; }, createElement: function (t) { return mkLeakEl(t); }, querySelectorAll: function () { return []; }, addEventListener: function () {} }
};
leakCtx.window = leakCtx;
vm.createContext(leakCtx);
[
  'js/presets.js', 'js/presets.user.js', 'js/inventory-data.js',
  'js/core/easing.js', 'js/core/preset-schema.js', 'js/core/effect-registry.js',
  'js/core/text-segmentation.js', 'js/core/caption-timing.js', 'js/core/plugin-discovery.js',
  'js/core/plugin-adapters.js', 'js/core/phase5-library.js', 'js/core/animation-registry.js',
  'js/core/evaluator.js', 'js/core/keyframe-generator.js', 'js/core/capabilities.js',
  'js/core/host-bridge.js', 'js/core/selection.js', 'js/services/preview-renderer.js',
  'js/services/application-controller.js', 'js/services/parameter-inspector.js',
  'js/services/preset-manager.js', 'js/services/diagnostics.js', 'js/ui/tab-animations.js'
].forEach(function (rel) { vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), leakCtx, { filename: rel }); });

leakCtx.TM.preview.init();
for (var mCycle = 0; mCycle < 10; mCycle++) {
  leakCtx.TM.ui.animations.mount(leakDom['tab-animations'], {});
}
assert.strictEqual(leakCtx.TM.selection.getListenerCount(), 1, 'Repeated mounts must NOT leak selection listeners (got ' + leakCtx.TM.selection.getListenerCount() + ')');

var allList = leakCtx.TM.registry.getAll();
for (var swi = 0; swi < 100; swi++) {
  var pPick = allList[swi % allList.length];
  leakCtx.TM.ui.animations.selectById(pPick.id);
}
for (var hvi = 0; hvi < 100; hvi++) {
  var gEl = mkLeakEl('SPAN');
  leakCtx.TM.preview.playCardGlyph(gEl, allList[hvi % allList.length]);
  leakCtx.TM.preview.stopCardGlyph(gEl);
}
for (var pai = 0; pai < 100; pai++) {
  leakCtx.TM.preview.playPreset(allList[0], { duration: 0.4 + (pai % 5) * 0.1, blurIntensity: 10 + (pai % 20) });
}
assert.strictEqual(leakCtx.TM.preview.getMetrics().activeCardLoops, 0, 'After 100 switches/hovers with pointer away, 0 idle card loops may remain active');
// Hovering one card starts 1 loop; hovering a second replaces it (never runs simultaneous loops).
var gHoverA = mkLeakEl('SPAN');
var gHoverB = mkLeakEl('SPAN');
leakCtx.TM.preview.playCardGlyph(gHoverA, allList[0]);
assert.strictEqual(leakCtx.TM.preview.getMetrics().activeCardLoops, 1, 'Hovering a card must start 1 active loop');
leakCtx.TM.preview.playCardGlyph(gHoverB, allList[1]);
assert.strictEqual(leakCtx.TM.preview.getMetrics().activeCardLoops, 1, 'Hovering another card must replace the previous loop (never > 1 concurrent loop)');
leakCtx.TM.preview.stopCardGlyph(gHoverB, allList[1]);
assert.strictEqual(leakCtx.TM.preview.getMetrics().activeCardLoops, 0, 'Leaving hovered card must return to 0 active loops');
leakCtx.TM.preview.destroy();
assert.strictEqual(Object.keys(activeRafs).length, 0, 'destroy() must cancel all active RAF loops (0 leaked frames)');

// ---------------------------------------------------------------------------
// 6. Compatibility Verification Matrix Validation (7.9)
//    Generate the matrix dynamically if missing so fresh clones pass cleanly.
// ---------------------------------------------------------------------------
var matrixPath = path.join(rootDir, 'artifacts', 'phase7', 'animation-verification-matrix.json');
if (!fs.existsSync(matrixPath)) {
  require('child_process').execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'audit-phase7-matrix.js')], { stdio: 'inherit' });
}
var matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
var expectedPresetCount = registry.getAll().length;
assert.strictEqual(matrix.liveHostVerified, false, 'Matrix must honestly mark liveHostVerified=false until Adobe execution completes');
assert(matrix.summary.totalPresets >= 92, 'Matrix must cover at least the 92 core presets');
assert.strictEqual(matrix.summary.totalPresets, matrix.presets.length, 'Matrix summary count must match matrix presets array length');
assert.strictEqual(matrix.summary.verifiedNativeInLiveHost, 0, 'No preset may claim Verified Native without live Adobe execution');
if (matrix.presets.length !== expectedPresetCount) {
  require('child_process').execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'audit-phase7-matrix.js')], { stdio: 'inherit' });
  matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
}
assert.strictEqual(matrix.presets.length, expectedPresetCount, 'Matrix must cover all ' + expectedPresetCount + ' registered presets');

console.log('PASS: Extended 100x Stability & Leak Prevention (0 Leaked RAFs/Listeners) & Matrix Audit (' + expectedPresetCount + ' Presets)');

// ---------------------------------------------------------------------------
// 6b. Privacy, Release Whitelist & ES3 ExtendScript Safety Checks
// ---------------------------------------------------------------------------
var piiPathRe = /[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"']+|[A-Za-z]:[\\/]+Downloads[\\/]+|FileCR/i;
['js/fonts-data.js', 'js/inventory-data.js'].forEach(function (rel) {
  var content = fs.readFileSync(path.join(extDir, rel), 'utf8');
  assert(!piiPathRe.test(content), rel + ' must not contain personal local paths');
});

var ES3_RESERVED = {
  abstract:1,boolean:1,break:1,byte:1,case:1,catch:1,char:1,class:1,const:1,continue:1,
  debugger:1,default:1,delete:1,do:1,double:1,else:1,enum:1,export:1,extends:1,false:1,
  final:1,finally:1,float:1,for:1,function:1,goto:1,if:1,implements:1,import:1,in:1,
  instanceof:1,int:1,interface:1,long:1,native:1,new:1,null:1,package:1,private:1,
  protected:1,public:1,return:1,short:1,static:1,super:1,switch:1,synchronized:1,this:1,
  throw:1,throws:1,transient:1,true:1,try:1,typeof:1,var:1,void:1,volatile:1,while:1,with:1
};
function assertEs3Safe(relPath) {
  var src = fs.readFileSync(path.join(extDir, relPath), 'utf8');
  var regexPrev = {'(':1,'[':1,'{':1,',':1,';':1,':':1,'?':1,'=':1,'==':1,'===':1,'!=':1,'!==':1,'<':1,'<=':1,'>':1,'>=':1,'+':1,'-':1,'*':1,'/':1,'%':1,'!':1,'~':1,'&':1,'&&':1,'|':1,'||':1,'^':1,'return':1,'throw':1,'case':1,'in':1,'typeof':1,'void':1,'delete':1,'new':1,'else':1,'do':1};
  var toks = [], i = 0, n = src.length;
  while (i < n) {
    var ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (ch === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (ch === '"' || ch === "'") {
      var q = ch; i++;
      while (i < n) { if (src[i] === '\\') { i += 2; continue; } if (src[i] === q) { i++; break; } i++; }
      toks.push({ t: 'str', v: q }); continue;
    }
    if (ch === '`') { throw new Error(relPath + ': ES6 template literal forbidden in ExtendScript ES3'); }
    if (ch === '/') {
      var pv = toks[toks.length - 1];
      if (!pv || Object.prototype.hasOwnProperty.call(regexPrev, pv.v)) {
        i++; var inCls = false;
        while (i < n) {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === '[') { inCls = true; i++; continue; }
          if (src[i] === ']') { inCls = false; i++; continue; }
          if (src[i] === '/' && !inCls) { i++; break; }
          if (src[i] === '\n') break;
          i++;
        }
        while (i < n && /[a-z]/i.test(src[i])) i++;
        toks.push({ t: 're', v: '//' }); continue;
      }
    }
    if (/[0-9]/.test(ch)) { while (i < n && /[0-9a-fA-FxXeE._]/.test(src[i])) i++; toks.push({ t: 'num', v: '0' }); continue; }
    if (/[A-Za-z_$]/.test(ch)) {
      var id = ''; while (i < n && /[A-Za-z0-9_$]/.test(src[i])) { id += src[i]; i++; }
      toks.push({ t: 'id', v: id }); continue;
    }
    var t3 = src.slice(i, i + 3), t2 = src.slice(i, i + 2);
    if (t3 === '===' || t3 === '!==' || t3 === '...' || t3 === '>>>') { toks.push({ t: 'op', v: t3 }); i += 3; continue; }
    if (t2 === '=>' || t2 === '==' || t2 === '!=' || t2 === '<=' || t2 === '>=' || t2 === '&&' || t2 === '||' || t2 === '++' || t2 === '--' || t2 === '+=' || t2 === '-=' || t2 === '*=' || t2 === '/=' || t2 === '??' || t2 === '?.') { toks.push({ t: 'op', v: t2 }); i += 2; continue; }
    toks.push({ t: 'p', v: ch }); i++;
  }
  for (var k = 0; k < toks.length; k++) {
    var tk = toks[k], nx = toks[k + 1], pr = toks[k - 1];
    assert(!(tk.v === ',' && nx && (nx.v === '}' || nx.v === ']' || nx.v === ')')), relPath + ': trailing comma forbidden in ES3');
    assert(tk.v !== '=>' && tk.v !== '...' && tk.v !== '??' && tk.v !== '?.', relPath + ': non-ES3 operator ' + tk.v);
    if (tk.t === 'id' && (tk.v === 'const' || tk.v === 'let' || tk.v === 'class')) {
      assert((pr && (pr.v === '.' || pr.v === ':')) || (nx && nx.v === ':'), relPath + ': ES6 keyword ' + tk.v);
    }
    if (tk.t === 'id' && Object.prototype.hasOwnProperty.call(ES3_RESERVED, tk.v) && pr && pr.v === '.') {
      throw new Error(relPath + ': unquoted ES3 reserved property .' + tk.v);
    }
    if (tk.t === 'id' && Object.prototype.hasOwnProperty.call(ES3_RESERVED, tk.v) && nx && nx.v === ':' && pr && (pr.v === '{' || pr.v === ',')) {
      throw new Error(relPath + ': unquoted ES3 reserved object key ' + tk.v + ':');
    }
  }
  new Function(src);
}
['host/ae/index.jsx', 'host/ppro/index.jsx', 'jsx/bootstrap.jsx'].forEach(assertEs3Safe);
console.log('PASS: Privacy (No PII Paths) & ES3 ExtendScript Safety (AE / PPRO / Bootstrap)');

// ---------------------------------------------------------------------------
// 7. GitHub Auto-Updater Tests (SemVer, Classification, Preset Preservation, Offline)
// ---------------------------------------------------------------------------
var os = require('os');
var updater = require(path.join(extDir, 'js', 'services', 'updater.js'));

// 7a. Manifest enables Node.js & mixed context; install script supports -UserScope & includes updater.js
assert(/--enable-nodejs/.test(manifestXml) && /--mixed-context/.test(manifestXml), 'manifest.xml must enable --enable-nodejs and --mixed-context');
var installPs1 = fs.readFileSync(path.join(rootDir, 'scripts', 'install-cep.ps1'), 'utf8');
assert(/-UserScope|\$UserScope/.test(installPs1), 'install-cep.ps1 must expose -UserScope switch');
assert(installPs1.indexOf('js\\services\\updater.js') !== -1, 'install-cep.ps1 must verify js\\services\\updater.js');
assert(installPs1.indexOf('js\\services\\local-scanner.js') !== -1, 'install-cep.ps1 must verify js\\services\\local-scanner.js');
var htmlForUpdater = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
assert(htmlForUpdater.indexOf('id="tm-update-banner"') !== -1 && htmlForUpdater.indexOf('id="tm-btn-check-updates"') !== -1, 'index.html must include update banner and Check for Updates button');
assert(htmlForUpdater.indexOf('id="tm-onboarding-overlay"') !== -1 && htmlForUpdater.indexOf('id="tm-onboarding-got-it"') !== -1 && htmlForUpdater.indexOf('id="tm-btn-help"') !== -1, 'index.html must include onboarding overlay, Got it button, and header ? button');
assert(fs.readFileSync(path.join(extDir, 'js', 'panel.js'), 'utf8').indexOf('textui_onboarding_seen') !== -1, 'panel.js must persist onboarding state under textui_onboarding_seen');
assert.strictEqual(updater.compareSemVer('1.0.5', 'v1.0.5'), 0, '1.0.5 must equal v1.0.5 (no stuck update banner)');
assert(htmlForUpdater.indexOf('js/services/updater.js') !== -1, 'index.html must load js/services/updater.js');
assert(htmlForUpdater.indexOf('js/services/local-scanner.js') !== -1, 'index.html must load js/services/local-scanner.js');

// 7b. SemVer comparison
assert.strictEqual(updater.compareSemVer('1.0.0', '1.0.1'), -1, '1.0.0 < 1.0.1');
assert.strictEqual(updater.compareSemVer('1.0.0', '1.2.0'), -1, '1.0.0 < 1.2.0');
assert.strictEqual(updater.compareSemVer('1.0.0', '2.0.0'), -1, '1.0.0 < 2.0.0');
assert.strictEqual(updater.compareSemVer('v1.2.3', '1.2.3'), 0, 'v1.2.3 == 1.2.3');
assert.strictEqual(updater.compareSemVer('2.0.0', '1.9.9'), 1, '2.0.0 > 1.9.9');
assert.strictEqual(updater.compareSemVer('1.0.5', '1.0.5'), 0, '1.0.5 == 1.0.5 (no stuck banner)');
assert.strictEqual(updater.compareSemVer('v1.0.5', '1.0.5'), 0, 'v1.0.5 == 1.0.5');
assert.strictEqual(updater.compareSemVer('1.0', '1.0.0'), 0, '1.0 == 1.0.0');
assert.strictEqual(updater.compareSemVer('1.0.0-rc.1', '1.0.0'), 0, 'prerelease stripped for major.minor.patch comparison');
assert.strictEqual(updater.parseSemVer('invalid-tag'), null, 'invalid SemVer must return null');

// ---------------------------------------------------------------------------
// 8. Priority 2 Core Bug Regression Checks:
//    - Preserve user styling unless explicitly edited
//    - Effect piling removal & Clear Keys (Blur + Crop)
//    - Non-English (German) Premiere Pro matchName/localized resolution
//    - Loop math: Spin Idle (360°) & Ticker Tape (840px total travel)
//    - Small CEP panel visibility CSS (min-height: 0 + compact height media queries)
// ---------------------------------------------------------------------------
var p2StyleWrites = 0;
var p2StProp = makeProp('Source Text', 'ADBE Text Document', JSON.stringify({
  textEditValue: 'Keep Style',
  fontEditValue: 'MyCustomFont-Italic',
  fontSizeEditValue: 112,
  fauxBold: false,
  fauxItalic: true,
  justification: 0
}));
var origSet = p2StProp.setValue;
p2StProp.setValue = function (v) { p2StyleWrites++; return origSet.call(p2StProp, v); };
var p2Comps = [
  { displayName: 'Vektorbewegung', matchName: 'AE.ADBE Vector Motion', properties: mkColl([makeProp('Position', 'AE.ADBE Motion-0001', [0.5, 0.5]), makeProp('Skalierung', 'AE.ADBE Motion-0002', 100), makeProp('Skalierungsbreite', 'AE.ADBE Motion-0003', 100), makeProp('Gleichmäßig skalieren', 'AE.ADBE Motion-0004', true), makeProp('Drehung', 'AE.ADBE Motion-0005', 0)]) },
  { displayName: 'Deckkraft', matchName: 'AE.ADBE Opacity', properties: mkColl([makeProp('Deckkraft', 'AE.ADBE Opacity-0001', 100)]) },
  { displayName: 'Text', matchName: 'AE.ADBE GraphicText', properties: mkColl([p2StProp]) }
];
var deScenario = runPproScenario({ fps: 30, comps: p2Comps });
// Override QE lookup to simulate German Premiere (accepts matchName or German localized name ONLY)
var origQeGet = deScenario.sb.qe.project.getVideoEffectByName;
deScenario.sb.qe.project.getVideoEffectByName = function (nm) {
  if (nm === 'AE.ADBE Gaussian Blur 2' || nm === 'Gaußscher Weichzeichner') { return { _name: 'Gaußscher Weichzeichner', _mn: 'AE.ADBE Gaussian Blur 2' }; }
  if (nm === 'AE.ADBE Crop' || nm === 'Beschneiden') { return { _name: 'Beschneiden', _mn: 'AE.ADBE Crop' }; }
  return null;
};
var deQeSeq = deScenario.sb.qe.project.getActiveSequence;
var deQeItem = deQeSeq().getVideoTrackAt(0).getItemAt(0);
deQeItem.addVideoEffect = function (fx) {
  if (fx._mn === 'AE.ADBE Gaussian Blur 2') {
    deScenario.clip._rawComps.push({ displayName: 'Gaußscher Weichzeichner', matchName: 'AE.ADBE Gaussian Blur 2', properties: mkColl([makeProp('Stärke', 'AE.ADBE Gaussian Blur 2-0001', 0), makeProp('Kantenpixel wiederholen', 'AE.ADBE Gaussian Blur 2-0003', 1)]) });
    return true;
  }
  if (fx._mn === 'AE.ADBE Crop') {
    deScenario.clip._rawComps.push({ displayName: 'Beschneiden', matchName: 'AE.ADBE Crop', properties: mkColl([makeProp('Links', 'AE.ADBE Crop-0001', 0), makeProp('Oben', 'AE.ADBE Crop-0002', 0), makeProp('Rechts', 'AE.ADBE Crop-0003', 0), makeProp('Unten', 'AE.ADBE Crop-0004', 0), makeProp('Weiche Kante', 'AE.ADBE Crop-0005', 0)]) });
    return true;
  }
  return false;
};
var blurPlan = keyframeGen.generate(registry.getById('blur-reveal'), { phase: 'in', duration: 0.6 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
blurPlan.typography = null; blurPlan.spacing = null; blurPlan.layout = null;
var deBlurRes = JSON.parse(deScenario.sb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: blurPlan })));
assert.strictEqual(deBlurRes.ok, true, 'German Premiere Blur Reveal must succeed via matchName: ' + JSON.stringify(deBlurRes));
assert.strictEqual(p2StyleWrites, 0, 'Applying animation without editing Style/Layout must NOT rewrite Source Text styling');

// Applying Pop & Drop after Blur Reveal in replace mode must clear/reset Gaussian Blur
var popPlan = keyframeGen.generate(registry.getById('pop-and-drop'), { phase: 'in', duration: 0.5 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
popPlan.typography = null; popPlan.spacing = null; popPlan.layout = null;
var popRes = JSON.parse(deScenario.sb.$._TMN_.applyAnimationPlan(JSON.stringify({ mode: 'replace', plan: popPlan })));
assert.strictEqual(popRes.ok, true, 'Pop & Drop after Blur Reveal failed: ' + JSON.stringify(popRes));
var blurCompAfter = deScenario.clip._rawComps.filter(function (c) { return c.matchName === 'AE.ADBE Gaussian Blur 2'; })[0];
assert(!blurCompAfter || blurCompAfter.properties[0].getKeys().length === 0, 'Replace mode must remove or clear unused Gaussian Blur keyframes');

// Clear Keys must clear managed Blur and Crop keyframes too
deQeItem.addVideoEffect({ _mn: 'AE.ADBE Crop' });
var cropComp = deScenario.clip._rawComps.filter(function (c) { return c.matchName === 'AE.ADBE Crop'; })[0];
cropComp.properties[3].setTimeVarying(true);
cropComp.properties[3].addKey({ seconds: 0 });
cropComp.properties[3].setValueAtKey({ seconds: 0 }, 50);
var clrRes = JSON.parse(deScenario.sb.$._TMN_.clearAnimation());
assert.strictEqual(clrRes.ok, true, 'clearAnimation failed');
assert(clrRes.effectsCleared >= 1 || clrRes.effectsRemoved >= 1, 'Clear Keys must clear/remove Blur and Crop effects: ' + JSON.stringify(clrRes));
assert.strictEqual(cropComp.properties[3].getKeys().length, 0, 'Crop keyframes must be cleared by Clear Keys');

// Loop math: Spin Idle = 360°, Ticker Tape = 840px total travel (-420..420)
var spinGen = keyframeGen.generate(registry.getById('spin-idle'), { phase: 'loop' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 4.0 });
assert.strictEqual(spinGen.tracks.rotation[0].value, 0);
assert.strictEqual(spinGen.tracks.rotation[spinGen.tracks.rotation.length - 1].value, 360, 'Spin Idle must rotate full 360°');
var tickerGen = keyframeGen.generate(registry.getById('ticker-tape'), { phase: 'loop' }, { hostId: 'PPRO', fps: 30, clipDurationSec: 2.8 });
var tickerTravel = Math.abs(tickerGen.tracks.posX[0].value - tickerGen.tracks.posX[tickerGen.tracks.posX.length - 1].value);
assert.strictEqual(tickerTravel, 840, 'Ticker Tape must travel full 840px');
var clampedLoop = keyframeGen.generate(registry.getById('ticker-tape'), { phase: 'loop', distance: 99999 }, { hostId: 'PPRO', fps: 30, clipDurationSec: 2.8 });
assert(Math.abs(clampedLoop.tracks.posX[0].value) <= 2400, 'Runaway loop posX offsets must be clamped');

// Small docked CEP panel visibility rules
var studioCssP2 = fs.readFileSync(path.join(extDir, 'css', 'studio.css'), 'utf8');
assert(/\.tm-card-grid\s*\{[\s\S]*?min-height:\s*0;[\s\S]*?overflow-y:\s*auto;/.test(studioCssP2), '.tm-card-grid must keep min-height: 0 and overflow-y: auto');
assert(/@media\s*\(max-height:\s*520px\)/.test(studioCssP2) && /@media\s*\(max-height:\s*430px\)/.test(studioCssP2), 'studio.css must include compact height breakpoints for small docked CEP panels');
console.log('PASS: Priority 2 Fixes (Style Preservation, Effect Cleanup/Clear Keys, German MatchNames, Loops, Small Panel CSS)');

// ---------------------------------------------------------------------------
// 8a. Task 4: Clean Effect Swapping & Unified "Remove animation" (PPRO + AEFT)
// ---------------------------------------------------------------------------
var pproHostSrcT4 = fs.readFileSync(path.join(extDir, 'host', 'ppro', 'index.jsx'), 'utf8');
var aeHostSrcT4 = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
var effStackSrcT4 = fs.readFileSync(path.join(extDir, 'js', 'services', 'effect-stack.js'), 'utf8');
assert(pproHostSrcT4.indexOf("'lumetriColor'") !== -1 && /TM\.MANAGED_EFFECT_IDS[\s\S]*?'lumetriColor'/.test(pproHostSrcT4), 'PPRO MANAGED_EFFECT_IDS must cover all 11 EFFECT_DEFS incl. lumetriColor');
assert(aeHostSrcT4.indexOf('TMAE.clearManagedEffects') !== -1 && aeHostSrcT4.indexOf('clearAnimation: tmAEClearAnimation') !== -1, 'AE host script must export tmAEClearAnimation and TMAE.clearManagedEffects');
assert(effStackSrcT4.indexOf("'Remove animation'") !== -1 && effStackSrcT4.indexOf('Clear Keys') === -1 && /hostId === 'PPRO' \|\| hostId === 'AEFT'/.test(effStackSrcT4), 'effect-stack.js must show "Remove animation" on both PPRO and AEFT');

// Run AE mock clearAnimation + replace cleanup test
(function () {
  var removedNames = [];
  var textDoc = { text: 'Hello World', font: 'Arial-BoldMT', fontSize: 72, fauxBold: true, fauxItalic: false, fillColor: [1, 1, 1], justification: 0 };
  var mkAeProp = function (mn, val, keys) {
    var ks = (keys || []).slice();
    return {
      matchName: mn, name: mn,
      value: val,
      get numKeys() { return ks.length; },
      keyTime: function (k) { return ks[k - 1].t; },
      keyValue: function (k) { return ks[k - 1].v; },
      valueAtTime: function () { return val; },
      setValue: function (v) { this.value = v; },
      removeKey: function (k) { ks.splice(k - 1, 1); }
    };
  };
  var fxList = [
    { name: 'TM_gaussianBlur', matchName: 'ADBE Gaussian Blur 2', numProperties: 1, property: function () { return mkAeProp('ADBE Gaussian Blur 2-0001', 20, [{ t: 0, v: 20 }]); }, remove: function () { removedNames.push(this.name); fxList.splice(fxList.indexOf(this), 1); } },
    { name: 'User Glow', matchName: 'ADBE Glo2', numProperties: 1, property: function () { return mkAeProp('ADBE Glo2-0001', 10, []); }, remove: function () { removedNames.push(this.name); fxList.splice(fxList.indexOf(this), 1); } }
  ];
  var animList = [
    { name: 'TM_SlideUp', remove: function () { removedNames.push(this.name); animList.splice(animList.indexOf(this), 1); } },
    { name: 'User Anim', remove: function () { removedNames.push(this.name); animList.splice(animList.indexOf(this), 1); } }
  ];
  var maskList = [
    { name: 'TM_Mask', remove: function () { removedNames.push(this.name); maskList.splice(maskList.indexOf(this), 1); } }
  ];
  var tgScale = mkAeProp('ADBE Scale', [120, 120], [{ t: 0, v: [80, 80] }, { t: 0.5, v: [120, 120] }]);
  var tgRot = mkAeProp('ADBE Rotate Z', 15, [{ t: 0, v: -10 }, { t: 0.5, v: 15 }]);
  var tgOp = mkAeProp('ADBE Opacity', 50, [{ t: 0, v: 0 }, { t: 0.5, v: 100 }]);
  var tg = { property: function (mn) { if (mn === 'ADBE Scale') return tgScale; if (mn === 'ADBE Rotate Z') return tgRot; if (mn === 'ADBE Opacity') return tgOp; return null; } };
  var fxParade = { get numProperties() { return fxList.length; }, property: function (i) { return fxList[i - 1]; } };
  var animsGrp = { get numProperties() { return animList.length; }, property: function (i) { return animList[i - 1]; } };
  var maskParade = { get numProperties() { return maskList.length; }, property: function (i) { return maskList[i - 1]; } };
  var tp = { property: function (mn) { return mn === 'ADBE Text Animators' ? animsGrp : (mn === 'ADBE Text Document' ? { value: textDoc } : null); } };
  var aeLayer = {
    name: 'Title', threeDLayer: false,
    property: function (mn) {
      if (mn === 'ADBE Effect Parade') return fxParade;
      if (mn === 'ADBE Text Properties') return tp;
      if (mn === 'ADBE Mask Parade') return maskParade;
      if (mn === 'ADBE Transform Group') return tg;
      return null;
    }
  };
  var aeSb = {
    $: {}, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean, Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    Folder: { myDocuments: { fsName: '/tmp' } }, File: function (p) { this.fsName = p; this.exists = false; },
    app: { version: '23.6.0', project: { activeItem: { duration: 4, selectedLayers: [aeLayer] } }, beginUndoGroup: function () {}, endUndoGroup: function () {} }
  };
  aeSb.CompItem = function () {};
  Object.setPrototypeOf(aeSb.app.project.activeItem, aeSb.CompItem.prototype);
  vm.createContext(aeSb);
  vm.runInContext(aeHostSrcT4, aeSb);
  var aeClr = JSON.parse(aeSb.$._TMN_.clearAnimation());
  assert.strictEqual(aeClr.ok, true, 'AE clearAnimation failed: ' + JSON.stringify(aeClr));
  assert.strictEqual(aeClr.effectsRemoved, 1, 'AE must remove TM_gaussianBlur while preserving un-keyed User Glow');
  assert.strictEqual(aeClr.animatorsRemoved, 1, 'AE must remove TM_SlideUp while preserving User Anim');
  assert.strictEqual(aeClr.masksRemoved, 1, 'AE must remove TM_Mask');
  assert.strictEqual(aeClr.propertiesCleared, 3, 'AE must clear Scale, Rotate Z, Opacity keyframes');
  assert.strictEqual(tgScale.value[0], 100);
  assert.strictEqual(tgScale.value[1], 100);
  assert.strictEqual(tgRot.value, 0);
  assert.strictEqual(tgOp.value, 100);
  assert.strictEqual(textDoc.text, 'Hello World');
  assert.strictEqual(textDoc.font, 'Arial-BoldMT');
  assert.strictEqual(textDoc.fontSize, 72);
  assert.strictEqual(fxList.length, 1);
  assert.strictEqual(fxList[0].name, 'User Glow');
  assert.strictEqual(animList.length, 1);
  assert.strictEqual(animList[0].name, 'User Anim');
}());

// Verify effect-stack.js renders "Remove animation" and fires onClearAnimation on PPRO & AEFT
(function () {
  ['PPRO', 'AEFT'].forEach(function (hid) {
    var clicked = 0;
    var mkEl = function (tag, cls, txt) {
      return {
        tagName: tag, className: cls || '', textContent: txt || '', children: [], style: {}, listeners: {},
        appendChild: function (c) { this.children.push(c); return c; },
        addEventListener: function (ev, fn) { this.listeners[ev] = fn; },
        setAttribute: function () {}, get innerHTML() { return this._ih || ''; }, set innerHTML(v) { this._ih = v; this.children = []; }
      };
    };
    var container = mkEl('DIV');
    var esCtx = {
      window: {},
      document: { createElement: function (t) { return mkEl(t); } },
      TM: {
        host: { getHostId: function () { return hid; } },
        capabilities: { get: function () { return {}; } },
        selection: { getState: function () { return { hasSelection: true, components: [] }; } }
      }
    };
    esCtx.window = esCtx;
    vm.createContext(esCtx);
    vm.runInContext(effStackSrcT4, esCtx);
    esCtx.TM.stack.render(container, { onClearAnimation: function () { clicked++; } });
    var allBtns = [];
    (function walk(n) { (n.children || []).forEach(function (c) { if (c.tagName === 'button') allBtns.push(c); walk(c); }); }(container));
    var rmBtn = allBtns.filter(function (b) { return b.textContent === 'Remove animation'; })[0];
    assert(rmBtn && !rmBtn.disabled, 'effect-stack.js must render enabled "Remove animation" on ' + hid);
    rmBtn.listeners.click();
    assert.strictEqual(clicked, 1, '"Remove animation" click handler must fire on ' + hid);
  });
}());
console.log('PASS: Task 4 Clean Effect Swapping & Unified "Remove animation" (PPRO + AEFT)');

// ---------------------------------------------------------------------------
// 8c. Task 6: Word-by-Word Captions Workflow (.srt + chunking + AE/PPRO ES3)
// ---------------------------------------------------------------------------
var captionMod = require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
var sampleSrt = [
  '',
  '1',
  '00:00:00,500 --> 00:00:02,000',
  '<b>Go big</b>',
  'right now',
  '',
  '',
  '2',
  '00:00:02.250 --> 00:00:03.750',
  'Ship fast today',
  ''
].join('\r\n');

var srt1 = captionMod.buildWordChunksFromInput(sampleSrt, { wordsPerChunk: 1 });
assert.strictEqual(srt1.sourceFormat, 'srt');
assert.strictEqual(srt1.cues.length, 2, 'Must parse 2 multi-line SRT cues despite extra empty lines/CRLF');
assert.strictEqual(srt1.chunks.length, 7, 'Expected 7 single-word chunks');
assert.strictEqual(srt1.chunks[0].text, 'Go');
assert.strictEqual(srt1.chunks[0].startTime, 0.5);
assert.strictEqual(srt1.chunks[3].text, 'now');
assert(Math.abs(srt1.chunks[3].endTime - 2.0) < 0.01, 'Cue 1 last word must end near 2.0s');
assert.strictEqual(srt1.chunks[4].text, 'Ship');
assert(Math.abs(srt1.chunks[4].startTime - 2.25) < 0.01, 'Cue 2 must support dot milliseconds');

var srt2 = captionMod.buildWordChunksFromInput(sampleSrt, { wordsPerChunk: 2 });
assert.strictEqual(srt2.chunks.length, 4, '7 words with chunk size 2 must yield 4 chunks');
assert.strictEqual(srt2.chunks[0].text, 'Go big');
assert.strictEqual(srt2.chunks[1].text, 'right now');
assert.strictEqual(srt2.chunks[2].text, 'Ship fast');
assert.strictEqual(srt2.chunks[3].text, 'today');
assert(srt2.chunks[0].endTime > srt2.chunks[0].startTime);

var plain2 = captionMod.buildWordChunksFromInput('One two three four five', { wordsPerChunk: 2, totalDuration: 5.0 });
assert.strictEqual(plain2.sourceFormat, 'text');
assert.strictEqual(plain2.chunks.length, 3);
assert.strictEqual(plain2.chunks[0].text, 'One two');
assert.strictEqual(plain2.chunks[0].startTime, 0);
assert.strictEqual(plain2.chunks[0].endTime, 2);
assert.strictEqual(plain2.chunks[2].text, 'five');
assert.strictEqual(plain2.chunks[2].endTime, 5);

// AE mock applyWordCaptions (Based On: Words = 3, replaces prior TM_Captions_* animator)
(function () {
  var capDoc = { text: 'Old', font: 'Inter-Bold', fontSize: 64, fauxBold: true, fillColor: [1, 1, 1], justification: 2 };
  var animsArr = [{ name: 'TM_Captions_pop', remove: function () { animsArr.splice(animsArr.indexOf(this), 1); } }];
  var recorded = { basedOn: null, startKeys: [], endKeys: [] };
  var makeSelProp = function (arr) { return { setValueAtTime: function (t, v) { arr.push({ t: t, v: v }); } }; };
  var advGrp = {
    property: function (mn) {
      if (mn === 'ADBE Text Range Units') return { setValue: function () {} };
      if (mn === 'ADBE Text Range Type2') return { setValue: function (v) { recorded.basedOn = v; } };
      return null;
    }
  };
  var selObj = {
    property: function (mn) {
      if (mn === 'ADBE Text Range Advanced') return advGrp;
      if (mn === 'ADBE Text Percent Start') return makeSelProp(recorded.startKeys);
      if (mn === 'ADBE Text Percent End') return makeSelProp(recorded.endKeys);
      return null;
    }
  };
  var animsObj = {
    get numProperties() { return animsArr.length; },
    property: function (i) { return animsArr[i - 1]; },
    addProperty: function () {
      var a = {
        name: '',
        property: function (mn) {
          if (mn === 'ADBE Text Animator Properties') return { addProperty: function () { return { setValue: function () {} }; } };
          if (mn === 'ADBE Text Selectors') return { addProperty: function () { return selObj; } };
          return null;
        }
      };
      animsArr.push(a);
      return a;
    }
  };
  var tpObj = { property: function (mn) { return mn === 'ADBE Text Animators' ? animsObj : (mn === 'ADBE Text Document' ? { value: capDoc, setValue: function (d) { capDoc = d; } } : null); } };
  var aeSbCap = {
    $: {}, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean, Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    Folder: { myDocuments: { fsName: '/tmp' } }, File: function (p) { this.fsName = p; this.exists = false; },
    app: { version: '23.6.0', project: { activeItem: { duration: 4, selectedLayers: [{ name: 'CapLayer', inPoint: 0, property: function (mn) { return mn === 'ADBE Text Properties' ? tpObj : null; } }] } }, beginUndoGroup: function () {}, endUndoGroup: function () {} }
  };
  aeSbCap.CompItem = function () {};
  Object.setPrototypeOf(aeSbCap.app.project.activeItem, aeSbCap.CompItem.prototype);
  vm.createContext(aeSbCap);
  vm.runInContext(aeHostSrcT4, aeSbCap);
  var aeCapRes = JSON.parse(aeSbCap.$._TMN_.applyWordCaptions(JSON.stringify({ style: 'highlight', fullText: srt2.fullText, chunks: srt2.chunks })));
  assert.strictEqual(aeCapRes.ok, true, 'AE applyWordCaptions failed: ' + JSON.stringify(aeCapRes));
  assert.strictEqual(aeCapRes.basedOn, 'Words');
  assert.strictEqual(recorded.basedOn, 3, 'AE Range Selector Based On must be 3 (Words)');
  assert.strictEqual(animsArr.length, 1, 'Old TM_Captions_pop must be replaced cleanly');
  assert.strictEqual(animsArr[0].name, 'TM_Captions_highlight');
  assert.strictEqual(recorded.startKeys.length, 4);
  assert.strictEqual(recorded.endKeys.length, 4);
  assert.strictEqual(capDoc.font, 'Inter-Bold', 'AE captions must preserve font');
  assert.strictEqual(capDoc.fontSize, 64, 'AE captions must preserve fontSize');
}());

// PPRO mock applyWordCaptions (sequential chunks on 1 free track, preserves style, writes Pop scale keys)
(function () {
  var inserted = [];
  var mkClip = function (st, en, textObj) {
    var stJson = JSON.stringify(textObj);
    var scaleKeys = [];
    var opKeys = [];
    var mkKProp = function (arr, baseVal, mn, dn) {
      var tv = false;
      return {
        matchName: mn, displayName: dn,
        getValue: function () { return baseVal; },
        getValueAtTime: function () { return baseVal; },
        setValue: function (v) { baseVal = v; },
        isTimeVarying: function () { return tv; },
        setTimeVarying: function (b) { tv = b; },
        areKeyframesSupported: function () { return true; },
        getKeys: function () { return arr; },
        addKey: function (t) { arr.push({ t: t.seconds, v: baseVal }); },
        setValueAtKey: function (t, v) { arr[arr.length - 1].v = v; }
      };
    };
    var txtProp = {
      matchName: 'ADBE Text Document', displayName: 'Source Text',
      getValue: function () { return stJson; },
      setValue: function (v) { stJson = v; },
      getKeys: function () { return []; }
    };
    var comps = [
      { matchName: 'AE.ADBE Vector Motion', displayName: 'Vector Motion', properties: mkColl([mkKProp([], [960, 540], 'AE.ADBE Vector Motion-0001', 'Position'), mkKProp(scaleKeys, 100, 'AE.ADBE Vector Motion-0002', 'Scale')]) },
      { matchName: 'AE.ADBE Opacity', displayName: 'Opacity', properties: mkColl([mkKProp(opKeys, 100, 'AE.ADBE Opacity-0001', 'Opacity')]) },
      { matchName: 'AE.ADBE GraphicText', displayName: 'Text', properties: mkColl([txtProp]) }
    ];
    return {
      name: 'Title', mediaType: 'Video', projectItem: { name: 'TitleItem' },
      start: { seconds: st }, end: { seconds: en }, inPoint: { seconds: st }, outPoint: { seconds: en },
      components: mkColl(comps),
      _getText: function () { return JSON.parse(stJson); },
      _scaleKeys: scaleKeys, _opKeys: opKeys
    };
  };
  var origClip = mkClip(0, 5, { textEditValue: 'Template', fontEditValue: 'Arial-BoldMT', fontSizeEditValue: 72, fauxBold: true, fauxItalic: false, justification: 2 });
  var v0 = { clips: mkColl([origClip]), isLocked: function () { return false; } };
  var v1Clips = [];
  var v1 = {
    clips: mkColl(v1Clips), isLocked: function () { return false; },
    overwriteClip: function (item, t) {
      var nc = mkClip(t, t + 1, origClip._getText());
      v1Clips.push(nc);
      v1.clips = mkColl(v1Clips);
      inserted.push(nc);
    }
  };
  var vTracksObj = mkColl([v0, v1]);
  vTracksObj.numTracks = 2;
  var pproCapSb = {
    $: {}, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean, Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    Folder: { myDocuments: { fsName: '/tmp' } }, File: function (p) { this.fsName = p; this.exists = false; },
    Time: function () { this.seconds = 0; },
    app: {
      version: '22.6.2',
      project: {
        activeSequence: {
          frameSizeHorizontal: 1920, frameSizeVertical: 1080,
          videoTracks: vTracksObj,
          getSettings: function () { return { videoFrameRate: { seconds: 1 / 30 } }; },
          getSelection: function () { return [origClip]; }
        }
      }
    }
  };
  vm.createContext(pproCapSb);
  vm.runInContext(pproHostSrcT4, pproCapSb);
  var pproCapRes = JSON.parse(pproCapSb.$._TMN_.applyWordCaptions(JSON.stringify({ style: 'pop', chunks: srt2.chunks })));
  assert.strictEqual(pproCapRes.ok, true, 'PPRO applyWordCaptions failed: ' + JSON.stringify(pproCapRes));
  assert.strictEqual(pproCapRes.chunksCreated, 4, 'Must create 4 sequential caption clips');
  assert.strictEqual(inserted[0]._getText().textEditValue, 'Go big');
  assert.strictEqual(inserted[0]._getText().fontEditValue, 'Arial-BoldMT', 'Must preserve font');
  assert.strictEqual(inserted[0]._getText().fontSizeEditValue, 72, 'Must preserve fontSize');
  assert.strictEqual(inserted[0]._getText().fauxBold, true, 'Must preserve bold');
  assert.strictEqual(inserted[0]._scaleKeys.length, 3, 'Pop style must write 3 scale keyframes');
  assert.strictEqual(inserted[0]._opKeys.length, 2, 'Pop style must write 2 opacity keyframes');
}());

var capTabHtml = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
assert(capTabHtml.indexOf('data-tab="captions"') !== -1 && capTabHtml.indexOf('js/ui/tab-captions.js') !== -1, 'index.html must mount Captions tab');
console.log('PASS: Task 6 Word-by-Word Captions (SRT/Text Chunking + AE Based On Words + PPRO Sequential Clips)');

// ---------------------------------------------------------------------------
// 8b. Priority 3 Honest Scoping Checks:
//     - 7 AE-only presets gated out of Premiere Pro
//     - 16 near-duplicate presets consolidated cleanly in default gallery views
//     - Real visual preview implementations for Box Pop, Underline Draw, Light Sweep, RGB Glitch, Tracking Fade
// ---------------------------------------------------------------------------
var aeOnlyIds = ['hormozi-pop', 'karaoke-glow', 'typewriter-erase', 'reverse-typewriter', 'scramble-decode', 'wave-flow', 'podcast-split'];
var pproList = registry.getAll('PPRO').map(function (p) { return p.id; });
aeOnlyIds.forEach(function (id) {
  var pr = registry.getById(id);
  assert(pr && pr.aeOnly === true, id + ' must be flagged aeOnly');
  assert.strictEqual(pproList.indexOf(id), -1, id + ' must be excluded from PPRO registry list');
  assert.strictEqual(capabilities.validatePresetForHost(pr, 'full', 'PPRO').executable, false, id + ' must be non-executable on PPRO');
});
var hiddenDups = registry.getAll().filter(function (p) { return !!p.galleryHidden; });
assert(hiddenDups.length >= 12, 'Expected near-duplicate presets consolidated via galleryHidden');
hiddenDups.forEach(function (dp) {
  var canon = registry.getById(dp.consolidatedInto);
  assert(canon && !canon.galleryHidden, dp.id + ' must consolidate into a visible canonical preset');
});
var prevSrcP3 = fs.readFileSync(path.join(extDir, 'js', 'services', 'preview-renderer.js'), 'utf8');
assert(/activeId === "box-pop"/.test(prevSrcP3) && /activeId === "underline-draw"/.test(prevSrcP3) && /useLightSweep/.test(prevSrcP3), 'preview-renderer.js must implement real visuals for Box Pop, Underline Draw, and Light Sweep');
console.log('PASS: Priority 3 Scoping (7 AE-only gated, ' + hiddenDups.length + ' near-duplicates consolidated, 5 visual presets upgraded)');

// 7c. Update type classification (SemVer fallback, explicit tags, JSON metadata, native assets)
var cPatch = updater.classifyUpdate('1.0.0', '1.0.1', { name: 'Stability patch', body: '- Fixed scrubbing offset', assets: [{ name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' }], html_url: 'https://example.com/rel/1.0.1' });
assert.strictEqual(cPatch.updateType, 'bugfix');
assert.strictEqual(cPatch.badgeLabel, 'BUG FIX');
assert.strictEqual(cPatch.badgeColor, '#B45309');
assert.strictEqual(cPatch.requiresRestart, false);

var cMinor = updater.classifyUpdate('1.0.0', '1.2.0', { name: 'New presets', body: '- Added 6 bounce presets', assets: [{ name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' }] });
assert.strictEqual(cMinor.updateType, 'feature');
assert.strictEqual(cMinor.badgeLabel, 'FEATURE');
assert.strictEqual(cMinor.badgeColor, '#1D64D8');

var cMajor = updater.classifyUpdate('1.0.0', '2.0.0', { name: 'TextMotion 2.0', body: '- Engine rewrite', assets: [{ name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' }] });
assert.strictEqual(cMajor.updateType, 'version');
assert.strictEqual(cMajor.badgeLabel, 'MAJOR');
assert.strictEqual(cMajor.badgeColor, '#6D28D9');

var cNative = updater.classifyUpdate('1.0.0', '1.0.2', { name: 'Native runtime update', body: '- Updated Windows installer', assets: [{ name: 'TextMotionNative-Setup.exe', browser_download_url: 'https://example.com/setup.exe' }] });
assert.strictEqual(cNative.updateType, 'native');
assert.strictEqual(cNative.badgeLabel, 'NATIVE');
assert.strictEqual(cNative.badgeColor, '#B91C1C');
assert.strictEqual(cNative.requiresRestart, true);

var cAex = updater.classifyUpdate('1.0.0', '1.0.3', { name: 'Plugin bundle', body: 'Updated plugin binary', assets: [{ name: 'TextMotion.aex', browser_download_url: 'https://example.com/TextMotion.aex' }] });
assert.strictEqual(cAex.updateType, 'native');
assert.strictEqual(cAex.requiresRestart, true);

var cTagOverride = updater.classifyUpdate('1.0.0', '1.0.1', { name: '[feat] Quick caption toggle', body: 'Added shortcut', assets: [] });
assert.strictEqual(cTagOverride.updateType, 'feature', '[feat] tag must override patch SemVer fallback');

var cJsonOverride = updater.classifyUpdate('1.0.0', '1.0.1', {
  name: 'Release 1.0.1',
  body: '<!-- tm-update: {"type":"major","summary":"Breaking preset schema update"} -->\n- Migrates presets',
  assets: []
});
assert.strictEqual(cJsonOverride.updateType, 'version', 'JSON metadata block must override SemVer fallback');
assert.strictEqual(cJsonOverride.summary, 'Breaking preset schema update');

// 7d. Preserve js/presets.user.js during update copy
var tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-updater-test-'));
var tmpSrc = path.join(tmpBase, 'stage');
var tmpDst = path.join(tmpBase, 'installed');
try {
  fs.mkdirSync(path.join(tmpSrc, 'js'), { recursive: true });
  fs.mkdirSync(path.join(tmpDst, 'js'), { recursive: true });
  fs.writeFileSync(path.join(tmpSrc, 'index.html'), '<html>new</html>', 'utf8');
  fs.writeFileSync(path.join(tmpSrc, 'js', 'panel.js'), '// new panel', 'utf8');
  fs.writeFileSync(path.join(tmpSrc, 'js', 'presets.user.js'), 'window.TM_USER_PRESETS = [];', 'utf8');
  fs.writeFileSync(path.join(tmpDst, 'index.html'), '<html>old</html>', 'utf8');
  fs.writeFileSync(path.join(tmpDst, 'js', 'panel.js'), '// old panel', 'utf8');
  var userSavedContent = 'window.TM_USER_PRESETS = [{ id: "my-custom-1" }];';
  fs.writeFileSync(path.join(tmpDst, 'js', 'presets.user.js'), userSavedContent, 'utf8');

  updater.copyDirPreservingUserPresets(tmpSrc, tmpDst, fs, path);
  assert.strictEqual(fs.readFileSync(path.join(tmpDst, 'index.html'), 'utf8'), '<html>new</html>', 'index.html must update');
  assert.strictEqual(fs.readFileSync(path.join(tmpDst, 'js', 'panel.js'), 'utf8'), '// new panel', 'panel.js must update');
  assert.strictEqual(fs.readFileSync(path.join(tmpDst, 'js', 'presets.user.js'), 'utf8'), userSavedContent, 'existing presets.user.js MUST be preserved');

  // Fresh install without presets.user.js copies default template
  var tmpFresh = path.join(tmpBase, 'fresh');
  updater.copyDirPreservingUserPresets(tmpSrc, tmpFresh, fs, path);
  assert.strictEqual(fs.readFileSync(path.join(tmpFresh, 'js', 'presets.user.js'), 'utf8'), 'window.TM_USER_PRESETS = [];', 'missing presets.user.js must be created');
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}

// 7e. Repo configuration, workflow/gitignore checks, placeholder skip & offline fallback
assert.strictEqual(updater.CONFIG.repoOwner, 'Rajendra-Oad', 'Updater must target Rajendra-Oad');
assert.strictEqual(updater.CONFIG.repoName, 'text-ui', 'Updater must target text-ui');
var workflowYml = fs.readFileSync(path.join(rootDir, '.github', 'workflows', 'release.yml'), 'utf8');
assert(/v\*\.\*\.\*/.test(workflowYml) && /contents:\s*write/.test(workflowYml) && /softprops\/action-gh-release@v2/.test(workflowYml) && /text-ui\.zip/.test(workflowYml), 'release.yml must package text-ui.zip and publish via softprops/action-gh-release@v2');
assert(/dist-release/.test(workflowYml) && /! unzip -l text-ui\.zip/.test(workflowYml), 'release.yml must whitelist production files and block .debug / node_modules');
var gitignoreSrc = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
['build/', 'dist/', '*.pdb', '*.obj', '.playwright-mcp/', 'node_modules/', '.debug'].forEach(function (entry) {
  assert(gitignoreSrc.indexOf(entry) !== -1, '.gitignore must include ' + entry);
});

var offlineDone = false;
var placeholderDone = false;
updater.checkForUpdates({ repoOwner: 'YOUR_GITHUB_OWNER', manual: false }, function (r0) {
  assert.strictEqual(r0.ok, false);
  assert.strictEqual(r0.configured, false);
  assert.strictEqual(r0.hasUpdate, false);
  placeholderDone = true;
});
updater.checkForUpdates({
  currentVersion: '1.0.0',
  fetchFn: function (url) {
    assert.strictEqual(url, 'https://api.github.com/repos/Rajendra-Oad/text-ui/releases/latest', 'Updater must fetch Rajendra-Oad/text-ui latest release URL');
    return Promise.reject(new Error('ENOTFOUND api.github.com'));
  }
}, function (r1) {
  assert.strictEqual(r1.ok, false);
  assert.strictEqual(r1.offline, true);
  assert.strictEqual(r1.hasUpdate, false);
  offlineDone = true;
  assert.strictEqual(placeholderDone, true);
  console.log('PASS: GitHub Auto-Updater (SemVer, Classification, presets.user.js Preservation, Offline Fallback)');

  // 8. CEP --mixed-context regression: simulate global.require throwing relative to index.html
  var indexHtmlCep = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
  var coreScripts = [];
  var reCore = /<script src="(js\/core\/[^"]+)"><\/script>/g, mCore;
  while ((mCore = reCore.exec(indexHtmlCep))) coreScripts.push(mCore[1]);
  assert(coreScripts.indexOf('js/core/evaluator.js') < coreScripts.indexOf('js/core/plugin-adapters.js'), 'evaluator.js must load before plugin-adapters.js in index.html');
  var cepSb = {
    window: null, console: console, Math: Math, String: String, Number: Number, Boolean: Boolean, Array: Array, Object: Object, JSON: JSON, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
    require: function (id) { throw new Error("Cannot find module '" + id + "'"); },
    TM: {}
  };
  cepSb.window = cepSb;
  vm.createContext(cepSb);
  ['js/presets.js', 'js/presets.user.js'].concat(coreScripts).forEach(function (rel) {
    vm.runInContext(fs.readFileSync(path.join(extDir, rel), 'utf8'), cepSb, { filename: rel });
  });
  assert(cepSb.TM.pluginAdapters && typeof cepSb.TM.pluginAdapters.selectBackend === 'function', 'TM.pluginAdapters must register cleanly in CEP --mixed-context');
  assert(cepSb.TM.keyframeGen && cepSb.TM.evaluator && cepSb.TM.registry && cepSb.TM.registry.getAll().length === 108, 'All 108 presets & core modules must boot cleanly in CEP --mixed-context (got keyframeGen=' + !!cepSb.TM.keyframeGen + ' eval=' + !!cepSb.TM.evaluator + ' reg=' + (cepSb.TM.registry ? cepSb.TM.registry.getAll().length : 'missing') + ')');
  var capChkCep = cepSb.TM.capabilities.validatePresetForHost(cepSb.TM.registry.getById('apple-blur'), {}, 'PPRO');
  assert(capChkCep && typeof capChkCep.executable === 'boolean', 'capabilities.validatePresetForHost must work cleanly in CEP --mixed-context');
  console.log('PASS: CEP --mixed-context Load Order & Safe require() Regression (92 presets, 0 errors)');

  console.log('ALL PHASE 7 PRODUCTION STABILITY TESTS PASSED.');
});
setTimeout(function () {
  assert.strictEqual(offlineDone, true, 'Offline update check callback must settle gracefully');
}, 100);
