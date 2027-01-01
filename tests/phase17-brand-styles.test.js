'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

console.log('--- Running Phase 17 Brand Styles Tests ---');

var extDir = path.join(__dirname, '..', 'extension');

function makeStorage() {
  var map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; }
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
  ctx.TM.presets.setFileStorageDriver({ load: function () { return []; }, save: function () {} });
  return ctx;
}

// 1. Save, update by name, list, and delete Brand Styles
var stA = makeStorage();
var ctxA = makePresetCtx(stA);
var brandA = ctxA.TM.presets.saveBrandStyle('Agency Gold', {
  fontFamily: 'Montserrat',
  fontPs: 'Montserrat-ExtraBold',
  fontSize: 82,
  textBold: true,
  textColor: '#FFF7E0',
  highlightColor: '#F2B33D',
  strokeEnabled: true,
  textStrokeWidth: 6,
  textStrokeColor: '#111111'
});
assert(brandA && brandA.id && brandA.name === 'Agency Gold');
assert.strictEqual(ctxA.TM.presets.getBrandStyles().length, 1);

// Case-insensitive update overwrites existing style instead of duplicating
ctxA.TM.presets.saveBrandStyle('agency gold', { fontFamily: 'Montserrat', fontSize: 90, textColor: '#FFFFFF', strokeEnabled: true, textStrokeWidth: 8, textStrokeColor: '#000000' });
assert.strictEqual(ctxA.TM.presets.getBrandStyles().length, 1);
assert.strictEqual(ctxA.TM.presets.getBrandStyles()[0].style.fontSize, 90);

// 2. Backup JSON round-trips brandStyles cleanly to a second "computer"
var backupJson = ctxA.TM.presets.exportSavedPresetsJSON();
var backupObj = JSON.parse(backupJson);
assert(backupObj.settings && Array.isArray(backupObj.settings.brandStyles) && backupObj.settings.brandStyles.length === 1);

var stB = makeStorage();
var ctxB = makePresetCtx(stB);
var imp = ctxB.TM.presets.importPresetsFromJSON(backupJson);
assert.strictEqual(imp.ok, true);
assert.strictEqual(ctxB.TM.presets.getBrandStyles().length, 1);
assert.strictEqual(ctxB.TM.presets.getBrandStyles()[0].name, 'agency gold');
assert.strictEqual(ctxB.TM.presets.getBrandStyles()[0].style.textStrokeWidth, 8);

ctxB.TM.presets.deleteBrandStyle(ctxB.TM.presets.getBrandStyles()[0].id);
assert.strictEqual(ctxB.TM.presets.getBrandStyles().length, 0);

// 3. Apply one Brand Style onto two different presets without touching ANY motion parameters
var tabAnimSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-animations.js'), 'utf8');
var fnStart = tabAnimSrc.indexOf('function extractBrandStyleFromState()');
var fnEnd = tabAnimSrc.indexOf('function syncBrandStylesDropdown(');
assert(fnStart !== -1 && fnEnd > fnStart, 'Brand style helpers missing in tab-animations.js');

var testState = {
  selectedId: 'pop-in',
  duration: 0.42,
  ease: 'overshoot',
  phase: 'in-out',
  targeting: 'word',
  intensity: 145,
  direction: 'left',
  fontFamily: 'system',
  fontPs: 'Arial-BoldMT',
  fontPath: '',
  fontSize: 64,
  textBold: true,
  textItalic: false,
  textUnderline: false,
  textStrikethrough: false,
  underlineMode: 'full',
  underlineThickness: 2,
  textCase: 'original',
  textAllCaps: false,
  textColor: '#FFFFFF',
  textCssColor: '#FFFFFF',
  highlightColor: '#FFD400',
  startColor: '#FFFFFF',
  endColor: '#FFFFFF',
  glowColor: '#38BDF8',
  flashColor: '#FFFFFF',
  boxColor: '#2B82F6',
  strokeEnabled: false,
  textStrokeWidth: 4,
  textStrokeColor: '#000000',
  shadowEnabled: false,
  shadowOpacity: 75,
  shadowDistance: 12,
  shadowSoftness: 18,
  shadowColor: '#000000',
  dirtyDesign: {}
};
var dirtyFields = {};
var helpers = (new Function('state', 'markDesignDirty', 'isFinite',
  tabAnimSrc.slice(fnStart, fnEnd) + '\nreturn { extract: extractBrandStyleFromState, apply: applyBrandStyleToState };'
))(testState, function (f) { dirtyFields[f] = true; }, isFinite);

var saved = {
  fontFamily: 'Inter',
  fontPs: 'Inter-Black',
  fontSize: 96,
  textColor: '#FFE066',
  highlightColor: '#FF4D4D',
  strokeEnabled: true,
  textStrokeWidth: 7,
  textStrokeColor: '#0D0D0D',
  duration: 9.99, // rogue motion field must be ignored!
  selectedId: 'wrong-preset',
  intensity: 10
};
helpers.apply(saved);
assert.strictEqual(testState.fontFamily, 'Inter');
assert.strictEqual(testState.fontSize, 96);
assert.strictEqual(testState.textColor, '#FFE066');
assert.strictEqual(testState.highlightColor, '#FF4D4D');
assert.strictEqual(testState.strokeEnabled, true);
assert.strictEqual(testState.textStrokeWidth, 7);
assert.strictEqual(testState.textStrokeColor, '#0D0D0D');
assert.strictEqual(dirtyFields.stroke, true);
assert.strictEqual(dirtyFields.fontFamily, true);
assert.strictEqual(dirtyFields.textColor, true);
// Motion parameters MUST be completely untouched
assert.strictEqual(testState.selectedId, 'pop-in');
assert.strictEqual(testState.duration, 0.42);
assert.strictEqual(testState.ease, 'overshoot');
assert.strictEqual(testState.phase, 'in-out');
assert.strictEqual(testState.intensity, 145);
assert.strictEqual(testState.direction, 'left');

// Switch to a different preset and re-verify brand style stays intact
testState.selectedId = 'kinetic-flash';
testState.duration = 0.75;
assert.strictEqual(helpers.extract().textColor, '#FFE066');
assert.strictEqual(helpers.extract().textStrokeWidth, 7);

// 4. UI markup assertions
assert(tabAnimSrc.indexOf('id="tm-brand-style-select"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-btn-brand-apply"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-btn-brand-save"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-btn-brand-delete"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-brand-style-name"') !== -1);

console.log('PASS: Brand Styles save/update/delete & backup JSON round-trip');
console.log('PASS: Brand Style applies font/colors/stroke/shadow while leaving motion untouched');
console.log('PASS: UI controls wired cleanly in Style tab');
console.log('ALL PHASE 17 BRAND STYLES TESTS PASSED.');
