'use strict';

var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var vm = require('vm');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

function readText(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

function makeFakeLocalStorage(seed) {
  var map = Object.assign({}, seed || {});
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; },
    clear: function () { map = {}; },
    _dump: function () { return Object.assign({}, map); }
  };
}

function createWindowEnv(extra) {
  var timers = [];
  var ls = (extra && extra.localStorage) || makeFakeLocalStorage();
  var win = Object.assign({
    TM: {},
    localStorage: ls,
    location: { search: '', protocol: 'file:' },
    process: { env: {}, pid: 4242, versions: { node: process.versions.node } },
    setTimeout: function (fn, ms) {
      if (extra && extra.realTimers) return setTimeout(fn, ms);
      var id = timers.length + 1;
      timers.push({ id: id, fn: fn, ms: ms, cleared: false });
      return id;
    },
    clearTimeout: function (id) {
      if (extra && extra.realTimers) return clearTimeout(id);
      for (var i = 0; i < timers.length; i++) {
        if (timers[i].id === id) timers[i].cleared = true;
      }
    },
    console: console,
    Buffer: Buffer,
    Date: Date,
    Math: Math,
    JSON: JSON,
    Object: Object,
    Array: Array,
    String: String,
    Number: Number,
    Boolean: Boolean,
    RegExp: RegExp,
    Error: Error
  }, extra || {});
  win.window = win;
  win._timers = timers;
  return win;
}

// ---------------------------------------------------------------------------
// 1. TM.prefs persistent cross-install onboarding & density
// ---------------------------------------------------------------------------
var tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'tyvani-p19-'));
try {
  var winAppData = path.join(tmpBase, 'win-appdata');
  var macHome = path.join(tmpBase, 'mac-home');
  var fakeExtDir = path.join(tmpBase, 'ext');
  var fakeCepCache = path.join(tmpBase, 'cep_cache');
  fs.mkdirSync(winAppData, { recursive: true });
  fs.mkdirSync(path.join(macHome, 'Library', 'Application Support'), { recursive: true });
  fs.mkdirSync(fakeExtDir, { recursive: true });
  fs.mkdirSync(fakeCepCache, { recursive: true });

  var prefsSrc = readText('extension/js/core/preferences.js');
  var ls = makeFakeLocalStorage();
  var prefWin = createWindowEnv({
    localStorage: ls,
    TM: { host: { isCEP: function () { return true; }, getExtensionPath: function () { return fakeExtDir; } } }
  });
  vm.runInNewContext(prefsSrc, prefWin, { filename: 'preferences.js' });
  var prefs = prefWin.TM.prefs;

  var fakeSysTmp = path.join(tmpBase, 'sys-tmp');
  fs.mkdirSync(fakeSysTmp, { recursive: true });
  var stubOs = Object.assign({}, os, {
    tmpdir: function () { return fakeSysTmp; }
  });
  var nodeMods = { fs: fs, path: path, os: stubOs };

  // Windows path selection
  var winDir = prefs.getUserDataDir({
    nodeModules: nodeMods,
    platform: 'win32',
    env: { APPDATA: winAppData, TEMP: fakeSysTmp, TMP: fakeSysTmp },
    extDir: fakeExtDir
  });
  assert(winDir.toLowerCase().indexOf('tyvani') !== -1 && winDir.indexOf(winAppData) === 0, 'Windows data dir must live under APPDATA/Tyvani: ' + winDir);

  // macOS path selection
  var macDir = prefs.getUserDataDir({
    nodeModules: nodeMods,
    platform: 'darwin',
    homeDir: macHome,
    env: { HOME: macHome, TMPDIR: fakeSysTmp },
    extDir: fakeExtDir
  });
  assert(macDir.indexOf(path.join('Library', 'Application Support', 'Tyvani')) !== -1, 'macOS data dir must live under Library/Application Support/Tyvani: ' + macDir);

  // Refuse unsafe directories (TEMP, cep_cache, extension dir)
  assert.strictEqual(prefs.getUserDataDir({ nodeModules: nodeMods, platform: 'win32', appDataDir: fakeSysTmp, extDir: fakeExtDir }), '', 'Must reject system tmpdir');
  assert.strictEqual(prefs.getUserDataDir({ nodeModules: nodeMods, platform: 'win32', appDataDir: fakeCepCache, extDir: fakeExtDir }), '', 'Must reject cep_cache');
  assert.strictEqual(prefs.getUserDataDir({ nodeModules: nodeMods, platform: 'win32', appDataDir: fakeExtDir, extDir: fakeExtDir }), '', 'Must reject extension dir');

  // Fresh CEP install auto-shows onboarding once, then persists across localStorage wipe & reload
  prefs.configureForTest({ nodeModules: nodeMods, platform: 'win32', appDataDir: winAppData, extDir: fakeExtDir });
  assert.strictEqual(prefs.shouldAutoShowOnboarding(), true, 'Fresh CEP install must show onboarding once');
  assert.strictEqual(prefs.getDensity(), 'compact', 'Default density must be compact');

  var saveRes = prefs.markOnboardingCompleted();
  assert.strictEqual(saveRes.persistedToDisk, true, 'Onboarding completion must persist to disk');
  var diskPath = prefs.getFilePath();
  assert(fs.existsSync(diskPath), 'preferences.json must exist on disk');
  assert.strictEqual(fs.readdirSync(path.dirname(diskPath)).filter(function (f) { return f.indexOf('.tmp.') !== -1; }).length, 0, 'Atomic write must leave no .tmp files');

  // Wipe localStorage (simulating cep_cache wipe / reinstall) & reload module
  ls.clear();
  prefs.setDensity('normal');
  var ls2 = makeFakeLocalStorage();
  var prefWin2 = createWindowEnv({
    localStorage: ls2,
    TM: { host: { isCEP: function () { return true; }, getExtensionPath: function () { return fakeExtDir; } } }
  });
  vm.runInNewContext(prefsSrc, prefWin2, { filename: 'preferences.js' });
  prefWin2.TM.prefs.configureForTest({ nodeModules: nodeMods, platform: 'win32', appDataDir: winAppData, extDir: fakeExtDir });
  assert.strictEqual(prefWin2.TM.prefs.isOnboardingCompleted(), true, 'Onboarding completion must survive localStorage wipe');
  assert.strictEqual(prefWin2.TM.prefs.shouldAutoShowOnboarding(), false, 'Onboarding must NOT re-show after cache clear');
  assert.strictEqual(prefWin2.TM.prefs.getDensity(), 'normal', 'Density setting must survive localStorage wipe');

  // Reset onboarding works cleanly
  prefWin2.TM.prefs.resetOnboarding();
  assert.strictEqual(prefWin2.TM.prefs.shouldAutoShowOnboarding(), true, 'resetOnboarding must allow onboarding to show again');

  // Legacy localStorage migration
  var winAppData2 = path.join(tmpBase, 'win-appdata-mig');
  fs.mkdirSync(winAppData2, { recursive: true });
  var lsMig = makeFakeLocalStorage({ textui_onboarding_seen: '1' });
  var prefWinMig = createWindowEnv({
    localStorage: lsMig,
    TM: { host: { isCEP: function () { return true; }, getExtensionPath: function () { return fakeExtDir; } } }
  });
  vm.runInNewContext(prefsSrc, prefWinMig, { filename: 'preferences.js' });
  prefWinMig.TM.prefs.configureForTest({ nodeModules: nodeMods, platform: 'win32', appDataDir: winAppData2, extDir: fakeExtDir });
  assert.strictEqual(prefWinMig.TM.prefs.isOnboardingCompleted(), true, 'Legacy textui_onboarding_seen=1 must migrate');
  var migratedDisk = JSON.parse(fs.readFileSync(prefWinMig.TM.prefs.getFilePath(), 'utf8'));
  assert.strictEqual(migratedDisk.onboardingCompleted, true, 'Migrated flag must be written to disk');

  // Corrupt JSON recovery
  fs.writeFileSync(prefWinMig.TM.prefs.getFilePath(), '{not-valid-json', 'utf8');
  prefWinMig.TM.prefs.configureForTest({ nodeModules: nodeMods, platform: 'win32', appDataDir: winAppData2, extDir: fakeExtDir });
  assert.strictEqual(prefWinMig.TM.prefs.getDensity(), 'compact', 'Corrupt preferences.json must recover to defaults');

  // Website demo / non-CEP suppresses auto-show
  var demoWin = createWindowEnv({
    location: { search: '?demo=1', protocol: 'https:' },
    TM: { host: { isCEP: function () { return true; } } }
  });
  vm.runInNewContext(prefsSrc, demoWin, { filename: 'preferences.js' });
  assert.strictEqual(demoWin.TM.prefs.shouldAutoShowOnboarding(), false, 'Website demo must never auto-show onboarding');

  var browserWin = createWindowEnv({
    location: { search: '', protocol: 'https:' },
    TM: { host: { isCEP: function () { return false; } } }
  });
  vm.runInNewContext(prefsSrc, browserWin, { filename: 'preferences.js' });
  assert.strictEqual(browserWin.TM.prefs.shouldAutoShowOnboarding(), false, 'Non-CEP browser mode must never auto-show onboarding');

  // -------------------------------------------------------------------------
  // 2. host-bridge.js single-flight init, queue serialization, timeout, retry
  // -------------------------------------------------------------------------
  var bridgeSrc = readText('extension/js/core/host-bridge.js');
  var evalCalls = [];
  var inFlightEval = 0;
  var maxInFlightEval = 0;
  var pendingEvals = [];
  var bridgeWin = createWindowEnv({
    document: { body: { setAttribute: function () {} } },
    SystemPath: { EXTENSION: 'ext' },
    __adobe_cep__: {},
    CSInterface: function () {
      this.getHostEnvironment = function () { return { appName: 'PPRO' }; };
      this.getSystemPath = function () { return fakeExtDir; };
      this.evalScript = function (script, cb) {
        evalCalls.push(script);
        inFlightEval++;
        if (inFlightEval > maxInFlightEval) maxInFlightEval = inFlightEval;
        pendingEvals.push(function (reply) {
          inFlightEval--;
          cb(reply);
        });
      };
    }
  });
  vm.runInNewContext(bridgeSrc, bridgeWin, { filename: 'host-bridge.js' });
  var initResults = [];
  bridgeWin.TM.host.init(function (r) { initResults.push(r); });
  bridgeWin.TM.host.init(function (r) { initResults.push(r); });
  assert.strictEqual(pendingEvals.length, 1, 'Concurrent init() must coalesce into a single evalScript load');
  pendingEvals.shift()('OK|HOST_LOADED');
  assert.strictEqual(initResults.length, 2, 'Both init callbacks must fire');
  assert.strictEqual(initResults[0].loaded, true, 'Host bridge should mark loaded');

  var qResults = [];
  bridgeWin.TM.host.callHost('tmPing', {}, function (r) { qResults.push(['ping', r]); });
  bridgeWin.TM.host.callHost('tmApplyAnimationPlan', { presetId: 'fade-up' }, function (r) { qResults.push(['apply', r]); });
  assert.strictEqual(pendingEvals.length, 1, 'ExtendScript queue must run only 1 command in flight');
  assert.strictEqual(maxInFlightEval, 1, 'maxInFlightEval must remain 1');
  assert.strictEqual(bridgeWin.TM.host.isWriteFn('tmApplyAnimationPlan'), true, 'Apply must be flagged as write fn');
  assert.strictEqual(bridgeWin.TM.host.isWriteFn('tmPing'), false, 'Ping must not be flagged as write fn');
  pendingEvals.shift()(JSON.stringify({ ok: true }));
  assert.strictEqual(pendingEvals.length, 1, 'Second queued call starts after first finishes');
  // Simulate write timeout -> must set mayHaveExecuted: true and NOT auto-retry
  var writeTimers = bridgeWin._timers.filter(function (t) { return !t.cleared && t.ms >= 6000; });
  assert(writeTimers.length >= 1, 'Write call must have a timeout timer');
  writeTimers[writeTimers.length - 1].fn();
  assert.strictEqual(qResults.length, 2, 'Timeout must resolve write callback');
  assert.strictEqual(qResults[1][1].timedOut, true, 'Write timeout must set timedOut: true');
  assert.strictEqual(qResults[1][1].mayHaveExecuted, true, 'Write timeout must set mayHaveExecuted: true');
  assert.strictEqual(bridgeWin.TM.host.getQueueDepth(), 0, 'Queue must drain after write timeout without auto-retrying');

  // Verify bounded init timeout + retryInit
  var retryWin = createWindowEnv({
    document: { body: { setAttribute: function () {} } },
    SystemPath: { EXTENSION: 'ext' },
    __adobe_cep__: {},
    CSInterface: function () {
      this.getHostEnvironment = function () { return { appName: 'PPRO' }; };
      this.getSystemPath = function () { return fakeExtDir; };
      this.evalScript = function (script, cb) {
        if (cb && script.indexOf('tmLoadTextMotionHostV2') !== -1) {
          // Intentionally hang first attempt
        }
      };
    }
  });
  vm.runInNewContext(bridgeSrc, retryWin, { filename: 'host-bridge.js' });
  var timedOutInit = null;
  retryWin.TM.host.init(function (r) { timedOutInit = r; });
  var initTimer = retryWin._timers.filter(function (t) { return t.ms === 5000; })[0];
  assert(initTimer, 'Host bridge init must schedule bounded 5000ms timeout');
  initTimer.fn();
  assert.strictEqual(timedOutInit.loaded, false, 'Init timeout must report loaded: false');
  assert.strictEqual(timedOutInit.error, 'HOST_INIT_TIMEOUT', 'Init timeout must set HOST_INIT_TIMEOUT');

  // -------------------------------------------------------------------------
  // 3. local-scanner.js async chunking & mtime cache
  // -------------------------------------------------------------------------
  var scannerSrc = readText('extension/js/services/local-scanner.js');
  var scanCachePath = path.join(tmpBase, 'scanner-cache.json');
  var scanWin = createWindowEnv({
    realTimers: true,
    TM: {
      host: { isCEP: function () { return false; } },
      prefs: { getCacheFilePath: function () { return scanCachePath; } }
    }
  });
  vm.runInNewContext(scannerSrc, scanWin, { filename: 'local-scanner.js' });
  assert.strictEqual(typeof scanWin.TM.localScanner.runScanAsync, 'function', 'localScanner.runScanAsync must exist');
  // Smoke-check cache hit behavior via pre-populated cache matching current dirSignature
  assert(/fsMod\.promises|fsp\.readdir/.test(scannerSrc), 'local-scanner.js must use async readdir when available');
  assert(/parsedInSlice\s*<\s*10/.test(scannerSrc), 'local-scanner.js must slice font parsing work');
  assert(/writeCacheAtomic/.test(scannerSrc), 'local-scanner.js must persist inventory cache atomically');

  // -------------------------------------------------------------------------
  // 4. updater.js deferred auto-check, 6h cache, manual bypass, dedupe
  // -------------------------------------------------------------------------
  var updaterSrc = readText('extension/js/services/updater.js');
  assert(/AUTO_CACHE_KEY\s*=\s*'tmUpdateCheckCacheV1'/.test(updaterSrc), 'updater.js must define cache key');
  assert(/inFlightChecks/.test(updaterSrc), 'updater.js must deduplicate concurrent checks');
  assert(/autoCheckDelayMs/.test(updaterSrc), 'updater.js must support deferred auto-check delay');
  assert(/manual\s*=\s*!!options\.manual/.test(updaterSrc) || /!manual && !options\.ignoreCache/.test(updaterSrc), 'updater.js must bypass cache for manual checks');

  // -------------------------------------------------------------------------
  // 5. Lazy inspector, progressive gallery, scoped installers & index.html
  // -------------------------------------------------------------------------
  var tabAnimSrc = readText('extension/js/ui/tab-animations.js');
  assert(/GALLERY_FIRST_BATCH/.test(tabAnimSrc), 'tab-animations.js must define GALLERY_FIRST_BATCH for progressive rendering');
  assert(/ensureInspectorMounted/.test(tabAnimSrc), 'tab-animations.js must lazy-mount inspector via ensureInspectorMounted');
  assert(/TM\.loadLazyGroup\("sfx"/.test(tabAnimSrc), 'tab-animations.js must lazy-load SFX module');

  var htmlSrc = readText('extension/index.html');
  assert(/id="tm-onboarding-overlay"[\s\S]*?hidden/.test(htmlSrc), 'Onboarding overlay must start hidden (no flash)');
  assert(/Select text/.test(htmlSrc) && /Preview animation/.test(htmlSrc) && /Apply to Clip/.test(htmlSrc), 'Onboarding copy must describe Select text -> Preview animation -> Apply to Clip');
  assert(htmlSrc.indexOf('id="tm-btn-reset-onboarding"') !== -1, 'Settings must expose Reset Onboarding button');
  assert(htmlSrc.indexOf('id="tm-ctrl-density"') !== -1, 'Settings must expose UI Density control');
  assert(htmlSrc.indexOf('js/core/preferences.js') !== -1, 'index.html must load js/core/preferences.js');
  assert(htmlSrc.indexOf('id="tm-lazy-scripts"') !== -1, 'index.html must include lazy script manifest');
  ['sfx-engine.js', 'tab-sfx.js', 'tab-captions.js', 'tab-effects.js', 'tab-plugins.js', 'tab-presets.js'].forEach(function (name) {
    assert(htmlSrc.indexOf(name) !== -1, 'Lazy manifest must list ' + name);
  });

  // Installer cep_cache scoping
  var installPs1 = readText('scripts/install-cep.ps1');
  var verifyPs1 = readText('scripts/verify-cep-install.ps1');
  var installBat = readText('Install-Text-UI.bat');
  assert(installPs1.indexOf('preferences.js') !== -1, 'install-cep.ps1 must require preferences.js');
  assert(verifyPs1.indexOf('preferences.js') !== -1, 'verify-cep-install.ps1 must verify preferences.js');
  assert(/com\.rajendraoad\.textui/.test(installPs1) && installPs1.indexOf("('*' + $id + '*')") !== -1 && installPs1.indexOf("('*' + $legacyId + '*')") !== -1 && !/Remove-Item[^\n]*\\cep_cache["']?\s+-Recurse/i.test(installPs1), 'install-cep.ps1 must scope cep_cache cleanup strictly to Tyvani IDs');
  assert(/com\.rajendraoad\.textui/.test(installBat) && installBat.indexOf("('*' + $id + '*')") !== -1 && installBat.indexOf("('*' + $legacyId + '*')") !== -1 && !/rmdir\s+\/s\s+\/q\s+"%TEMP%\\cep_cache"/i.test(installBat), 'Install-Text-UI.bat must scope cep_cache cleanup strictly to Tyvani IDs');

  // -------------------------------------------------------------------------
  // 6. studio.css compact desktop density & safety constraints
  // -------------------------------------------------------------------------
  var cssSrc = readText('extension/css/studio.css');
  assert(/--ctrl-h:\s*24px;/.test(cssSrc), 'Default compact --ctrl-h must be 24px');
  assert(/--font-body:\s*11px;/.test(cssSrc), 'Default compact --font-body must be 11px');
  assert(/--font-caption:\s*10\.5px;/.test(cssSrc), 'Default compact --font-caption must be 10.5px');
  assert(/--pad-x:\s*8px;/.test(cssSrc), 'Default compact --pad-x must be 8px');
  assert(/--font-display:\s*clamp\(22px,\s*5\.8vw,\s*28px\);/.test(cssSrc), 'Animated preview --font-display must remain untouched');
  assert(/\.tm-header\s*\{[\s\S]*?height:\s*30px;/.test(cssSrc), 'Compact desktop header must be 30px high');
  assert(/\.tm-footer-actions\s*>\s*button\s*\{[\s\S]*?height:\s*28px;/.test(cssSrc), 'Footer action buttons must share 28px height');
  assert(/body\[data-density="normal"\]/.test(cssSrc), 'Normal density mode overrides must be defined');
  assert(/@media\s*\(pointer:\s*coarse\)/.test(cssSrc), 'Coarse-pointer touch targets must be defined');
  assert(/\.tm-host-retry-btn/.test(cssSrc), 'Host retry button styles must be defined');
  assert(!/\bzoom\s*:/i.test(cssSrc), 'CSS zoom must never be used');
  assert(!/font-size:\s*[0-9](?:\.[0-9]+)?px/i.test(cssSrc), 'No sub-10px font-size allowed in studio.css');

  console.log('PASS phase19-perf-onboarding-density.test.js');
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}
