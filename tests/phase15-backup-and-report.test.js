'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

console.log('--- Running Phase 15 Preset Backup & Redacted Error Report Tests ---');

var extDir = path.join(__dirname, '..', 'extension');

function makeStorage() {
  var map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; },
    _dump: function () { return Object.assign({}, map); }
  };
}

function makePresetCtx(storage) {
  var ctx = {
    window: null,
    globalThis: null,
    console: console,
    localStorage: storage,
    Date: Date,
    JSON: JSON,
    Object: Object,
    Array: Array,
    Math: Math,
    Number: Number,
    String: String,
    isFinite: isFinite,
    TM: { BUILD_VERSION: '1.1.1', host: { isCEP: function () { return false; }, getHostId: function () { return 'BROWSER'; } } },
    document: { createElement: function () { return { click: function () {}, setAttribute: function () {}, style: {} }; }, body: null },
    setTimeout: function (fn) { fn(); }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'preset-manager.js'), 'utf8'), ctx);
  ctx.TM.presets.setFileStorageDriver({
    load: function () { return []; },
    save: function () {}
  });
  return ctx;
}

// 1. Export includes presets, favorites, effectFavorites, and settings; imports cleanly onto a second "computer"
var stA = makeStorage();
stA.setItem('tmPhase2Favorites', JSON.stringify({ 'pop-in': true, 'spring-up': true }));
stA.setItem('tmPhase2EffectFavs', JSON.stringify({ 'gaussian-blur': true }));
stA.setItem('tmAnimBrowsePrefs', JSON.stringify({ category: 'bounce', targeting: 'word', direction: 'up' }));
stA.setItem('tmStageHeight', '210');
stA.setItem('tmPreviewText', 'Ship fast');
stA.setItem('tmSfxLinkEnabled', '1');
stA.setItem('tmSfxPresets', JSON.stringify([{ name: 'Snappy', source: 'pop', params: { gainDb: -3 } }]));

var ctxA = makePresetCtx(stA);
var seedRes = ctxA.TM.presets.importPresetsFromJSON([
  { id: 'custom-one', name: 'Custom One', duration: 0.5 }
]);
assert.strictEqual(seedRes.ok, true);
assert.strictEqual(seedRes.imported, 1);

var backupJson = ctxA.TM.presets.exportSavedPresetsJSON();
var backupObj = JSON.parse(backupJson);
assert.strictEqual(backupObj.schema, 'tyvani-backup');
assert.strictEqual(backupObj.schemaVersion, 1);
assert.strictEqual(backupObj.presets.length, 1);
assert.strictEqual(backupObj.favorites['pop-in'], true);
assert.strictEqual(backupObj.effectFavorites['gaussian-blur'], true);
assert.strictEqual(backupObj.settings.browsePrefs.category, 'bounce');
assert.strictEqual(backupObj.settings.stageHeight, 210);
assert.strictEqual(backupObj.settings.previewText, 'Ship fast');
assert.strictEqual(backupObj.settings.sfxLinkPreset, true);
assert.strictEqual(backupObj.settings.sfxPresets.length, 1);

var stB = makeStorage();
var ctxB = makePresetCtx(stB);
var impRes = ctxB.TM.presets.importPresetsFromJSON(backupJson);
assert.strictEqual(impRes.ok, true);
assert.strictEqual(impRes.imported, 1);
assert.strictEqual(impRes.favoritesImported, 3);
assert.strictEqual(impRes.settingsImported, 5);
assert.strictEqual(ctxB.TM.presets.isFavorite('pop-in'), true);
assert.strictEqual(ctxB.TM.presets.isFavorite('spring-up'), true);
assert.strictEqual(JSON.parse(stB.getItem('tmPhase2EffectFavs'))['gaussian-blur'], true);
assert.strictEqual(JSON.parse(stB.getItem('tmAnimBrowsePrefs')).direction, 'up');
assert.strictEqual(stB.getItem('tmStageHeight'), '210');
assert.strictEqual(stB.getItem('tmPreviewText'), 'Ship fast');
assert.strictEqual(stB.getItem('tmSfxLinkEnabled'), '1');
assert.strictEqual(JSON.parse(stB.getItem('tmSfxPresets'))[0].name, 'Snappy');

// 2. Settings-only / favorites-only backup succeeds with 0 presets; stageHeight clamps cleanly
var stC = makeStorage();
var ctxC = makePresetCtx(stC);
var favOnly = ctxC.TM.presets.importPresetsFromJSON({
  schema: 'tyvani-backup',
  presets: [],
  favorites: { 'fade-out': true },
  settings: { stageHeight: 9999 }
});
assert.strictEqual(favOnly.ok, true);
assert.strictEqual(favOnly.imported, 0);
assert.strictEqual(favOnly.favoritesImported, 1);
assert.strictEqual(stC.getItem('tmStageHeight'), '500');

// 3. Invalid / empty JSON rejected cleanly
assert.strictEqual(ctxC.TM.presets.importPresetsFromJSON({}).ok, false);
assert.strictEqual(ctxC.TM.presets.importPresetsFromJSON('{bad json').ok, false);

// 4. Diagnostics error report redacts Windows, UNC, file://, Unix paths, and path-named keys while keeping versions & URLs
var copiedText = '';
var diagCtx = {
  window: null,
  globalThis: null,
  console: console,
  Date: Date,
  JSON: JSON,
  Object: Object,
  Array: Array,
  navigator: {
    platform: 'Win32',
    clipboard: {
      writeText: function (t) { copiedText = t; return Promise.resolve(); }
    }
  },
  document: { getElementById: function () { return null; } },
  TM: {
    BUILD_VERSION: '1.1.1',
    host: { getHostId: function () { return 'PPRO'; }, isCEP: function () { return true; }, getExtensionPath: function () { return 'C:\\Users\\Jane Doe\\AppData\\Roaming\\Adobe\\CEP\\extensions\\com.rajendraoad.textui'; } },
    selection: { getState: function () { return { connected: true, hostVersion: '23.6.0', hasSelection: true, clipType: 'graphic', fps: 29.97 }; } }
  }
};
diagCtx.window = diagCtx;
diagCtx.globalThis = diagCtx;
vm.createContext(diagCtx);
vm.runInContext(fs.readFileSync(path.join(extDir, 'js', 'services', 'diagnostics.js'), 'utf8'), diagCtx);

diagCtx.TM.diagnostics.recordPipelineTrace(
  { hostLatencyMs: 42, mediaPath: 'D:\\Client Work\\Secret\\clip.mov', note: 'See https://github.com/Rajendra-Oad/text-ui' },
  { ok: false, message: 'Failed loading C:\\Users\\Jane Doe\\Documents\\TextMotion\\user-presets.json and /Users/jane/Desktop/test.aep and \\\\fileserver\\share\\proj.prproj and file:///C:/temp/a.wav' }
);
var repStr = diagCtx.TM.diagnostics.exportReport();
var repObj = JSON.parse(repStr);
assert.strictEqual(repObj.buildVersion, '1.1.1');
assert.strictEqual(repObj.hostId, 'PPRO');
assert.strictEqual(repObj.hostVersion, '23.6.0');
assert.strictEqual(repObj.lastPipelineTrace.mediaPath, '[PATH]');
assert(repObj.lastPipelineTrace.note.indexOf('https://github.com/Rajendra-Oad/text-ui') !== -1, 'Public URL must not be redacted');
assert(repStr.indexOf('Jane Doe') === -1 && repStr.indexOf('/Users/jane') === -1 && repStr.indexOf('fileserver') === -1 && repStr.indexOf('file:///') === -1 && repStr.indexOf('Secret') === -1, 'All file paths must be redacted: ' + repStr);

var md = diagCtx.TM.diagnostics.formatIssueReport();
assert(md.indexOf('### Tyvani Error Report') !== -1);
assert(md.indexOf('1.1.1') !== -1 && md.indexOf('23.6.0') !== -1);
assert(md.indexOf('Jane Doe') === -1);

diagCtx.TM.diagnostics.copyIssueReport();
setTimeout(function () {
  assert(copiedText.indexOf('### Tyvani Error Report') !== -1, 'Clipboard copy must contain issue markdown');
  console.log('PASS: Backup JSON round-trips presets, favorites, effectFavorites, and settings');
  console.log('PASS: Legacy array/object imports & empty/invalid JSON guards');
  console.log('PASS: Diagnostics JSON & GitHub issue Markdown redact paths and keep URLs/versions');
  console.log('ALL PHASE 15 BACKUP & REPORT TESTS PASSED.');
}, 10);
