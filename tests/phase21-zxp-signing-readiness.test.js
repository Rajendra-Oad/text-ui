'use strict';

var assert = require('assert');
var crypto = require('crypto');
var EventEmitter = require('events');
var fs = require('fs');
var os = require('os');
var path = require('path');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

console.log('--- Running Phase 21 Signed ZXP Release Readiness Tests ---');

// 1. Separate dev vs production installers & clean staging scripts
var issSrc = fs.readFileSync(path.join(rootDir, 'installer', 'TextMotionNative.iss'), 'utf8');
var issActive = issSrc.split(/\r?\n/).filter(function (l) { return !/^\s*;/.test(l); }).join('\n');
assert(!/PlayerDebugMode/i.test(issActive), 'Production Inno Setup script must NEVER set PlayerDebugMode');
assert(!/\.debug/i.test(issActive), 'Production Inno Setup script must NEVER install .debug');
assert(!/Tasks:\s*devmode/i.test(issActive), 'Production Inno Setup script must not include devmode task');

var prodInst = fs.readFileSync(path.join(rootDir, 'scripts', 'install-zxp-prod.ps1'), 'utf8');
assert(!/New-ItemProperty.*PlayerDebugMode/i.test(prodInst), 'Production ZXP installer must NEVER write PlayerDebugMode');
assert(/ZXPSignCmd/.test(prodInst) && /-verify/.test(prodInst) && /-certInfo/.test(prodInst), 'Production installer must verify ZXP signature');

var devInst = fs.readFileSync(path.join(rootDir, 'scripts', 'install-cep-dev.ps1'), 'utf8');
assert(/\[DEV\]/.test(devInst) && /install-cep\.ps1/.test(devInst), 'Dev installer wrapper must be clearly labeled');

var createCertSrc = fs.readFileSync(path.join(rootDir, 'scripts', 'create-cert.ps1'), 'utf8');
assert(/Read-Host.*-AsSecureString/.test(createCertSrc), 'create-cert.ps1 must prompt privately via -AsSecureString');
assert(/SECURITY REFUSAL/.test(createCertSrc), 'create-cert.ps1 must refuse certificate paths inside the repository');
assert(/'IN'\s+'Telangana'\s+'Tyvani'\s+'Rajendra Oad'/.test(createCertSrc), 'create-cert.ps1 must use exact Tyvani subject fields');
assert(/ZeroFreeBSTR/.test(createCertSrc), 'create-cert.ps1 must zero BSTR memory');

var signSrc = fs.readFileSync(path.join(rootDir, 'scripts', 'sign-zxp.ps1'), 'utf8');
assert(/Read-Host.*-AsSecureString/.test(signSrc), 'sign-zxp.ps1 must prompt privately via -AsSecureString');
assert(/-tsa\s+\$tsa/.test(signSrc), 'sign-zxp.ps1 must pass -tsa timestamp server');
assert(/-verify\s+\$OutputZxp\s+-certInfo/.test(signSrc), 'sign-zxp.ps1 must verify signature and cert info');
assert(/hasTsaOk/.test(signSrc), 'sign-zxp.ps1 must fail closed if timestamp verification fails');

var stageSrc = fs.readFileSync(path.join(rootDir, 'scripts', 'build-zxp-stage.ps1'), 'utf8');
assert(/ReparsePoint/.test(stageSrc), 'build-zxp-stage.ps1 must block symlinks/reparse points (KnownIssue2024)');
assert(/\.debug/.test(stageSrc) && /user-presets\\\.json/.test(stageSrc), 'build-zxp-stage.ps1 must exclude .debug and writable user data');
console.log('PASS: Dev/prod separation, cert/signing security guardrails, and staging audit');

// 2. Preset manager never writes inside extension directory; migrates & backs up legacy presets externally
var tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-p21-presets-'));
var fakeAppData = path.join(tmpBase, 'appdata');
var fakeExt = path.join(tmpBase, 'ext');
fs.mkdirSync(path.join(fakeExt, 'js'), { recursive: true });
var legacyPresets = [{ id: 'legacy-pop', name: 'Legacy Pop', category: 'saved', duration: 0.5 }];
fs.writeFileSync(path.join(fakeExt, 'js', 'user-presets.json'), JSON.stringify(legacyPresets), 'utf8');

global.window = global;
global.TM = {};
global.TextMotionUserPresets = [];
global.localStorage = {
  _m: {},
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
  setItem: function (k, v) { this._m[k] = String(v); },
  removeItem: function (k) { delete this._m[k]; }
};
global.cep_node = {
  require: function (m) {
    if (m === 'fs') return fs;
    if (m === 'path') return path;
    if (m === 'os') return { platform: function () { return 'win32'; }, homedir: function () { return path.join(tmpBase, 'home'); }, tmpdir: function () { return path.join(tmpBase, 'other-tmp'); } };
    return require(m);
  }
};
global.cep = {
  fs: {
    readFile: function (p) {
      if (!fs.existsSync(p)) return { err: 1, data: '' };
      return { err: 0, data: fs.readFileSync(p, 'utf8') };
    },
    writeFile: function () {
      throw new Error('SECURITY FAILURE: preset-manager must NEVER write inside the signed extension directory!');
    }
  }
};
global.TM.host = {
  isCEP: function () { return false; },
  getExtensionPath: function () { return fakeExt; }
};

delete require.cache[require.resolve(path.join(extDir, 'js', 'core', 'preferences.js'))];
delete require.cache[require.resolve(path.join(extDir, 'js', 'services', 'preset-manager.js'))];
require(path.join(extDir, 'js', 'core', 'preferences.js'));
global.TM.prefs.configureForTest({
  appDataDir: fakeAppData,
  extDir: fakeExt,
  platform: 'win32',
  env: {},
  nodeModules: {
    fs: fs,
    path: path,
    os: { platform: function () { return 'win32'; }, homedir: function () { return path.join(tmpBase, 'home'); }, tmpdir: function () { return path.join(tmpBase, 'other-tmp'); } }
  }
});
require(path.join(extDir, 'js', 'services', 'preset-manager.js'));

try {
  global.TM.presets.syncFromHost(null, function () {});
  var extPresetFile = path.join(fakeAppData, 'Tyvani', 'user-presets.json');
  assert(fs.existsSync(extPresetFile), 'Legacy presets must be migrated to external %APPDATA%\\Tyvani\\user-presets.json');
  var migrated = JSON.parse(fs.readFileSync(extPresetFile, 'utf8'));
  assert.strictEqual(migrated.length, 1);
  assert.strictEqual(migrated[0].id, 'legacy-pop');

  var backupDir = path.join(fakeAppData, 'Tyvani', 'backups');
  assert(fs.existsSync(backupDir) && fs.readdirSync(backupDir).length >= 1, 'Legacy preset migration must create a backup');

  global.TM.presets.saveExtensionPreset({ id: 'new-signed-safe', name: 'Signed Safe', category: 'saved', duration: 0.4 });
  var savedNow = JSON.parse(fs.readFileSync(extPresetFile, 'utf8'));
  assert(savedNow.some(function (p) { return p.id === 'new-signed-safe'; }), 'New preset must persist outside signed extension');
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(fakeExt, 'js', 'user-presets.json'), 'utf8')).length, 1, 'Signed extension file must remain untouched');
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}
console.log('PASS: Writable presets externalized with backup migration (zero writes inside extension dir)');

// 3. Updater prefers signed ZXP, blocks unsigned ZIP auto-overwrite, verifies ZXP SHA-256
delete require.cache[require.resolve(path.join(extDir, 'js', 'services', 'updater.js'))];
var updater = require(path.join(extDir, 'js', 'services', 'updater.js'));
assert.strictEqual(updater.CONFIG.preferSignedZxp, true);
assert.strictEqual(updater.CONFIG.allowUnsignedZipAutoUpdate, false);

var zxpInfo = updater.classifyUpdate('1.1.1', '1.2.0', {
  name: 'v1.2.0',
  body: '- Signed Windows release',
  assets: [
    { name: 'Tyvani-Windows.zxp', browser_download_url: 'https://example.com/Tyvani-Windows.zxp' },
    { name: 'Tyvani-Windows.zxp.sha256', browser_download_url: 'https://example.com/Tyvani-Windows.zxp.sha256' },
    { name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' }
  ]
});
assert(zxpInfo.signedUpdateAvailable === true, 'Must detect signed ZXP asset');
assert(zxpInfo.requiresManualInstall === true, 'Signed ZXP must require safe manual installation');
assert(zxpInfo.zxpAsset.name === 'Tyvani-Windows.zxp');
assert(zxpInfo.zxpSha256Asset.name === 'Tyvani-Windows.zxp.sha256');

var blocked = null;
updater.performUpdate(zxpInfo, { extDir: os.tmpdir() }, function () {}, function (r) { blocked = r; });
assert(blocked && blocked.ok === false && blocked.fallbackBrowser === true && blocked.reason === 'manual-zxp-required', 'Must refuse in-place overwrite when signed ZXP exists');

var blockedZip = null;
updater.performUpdate({
  latestVersion: '1.2.0',
  zipAsset: { name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' },
  sha256Asset: { name: 'text-ui.zip.sha256', browser_download_url: 'https://example.com/text-ui.zip.sha256' }
}, { extDir: os.tmpdir() }, function () {}, function (r) { blockedZip = r; });
assert(blockedZip && blockedZip.ok === false && blockedZip.reason === 'unsigned-zip-disabled', 'Must refuse unsigned ZIP overwrite by default');

function mockHttps(routes) {
  return {
    get: function (url, opts, cb) {
      var req = new EventEmitter();
      req.destroy = function () {};
      process.nextTick(function () {
        var r = routes[url];
        var res = new EventEmitter();
        res.resume = function () {};
        if (!r) { res.statusCode = 404; res.headers = {}; cb(res); return; }
        var buf = Buffer.isBuffer(r.body) ? r.body : Buffer.from(String(r.body), 'utf8');
        res.statusCode = 200;
        res.headers = { 'content-length': String(buf.length) };
        res.pipe = function (s) { res.on('data', function (c) { s.write(c); }); res.on('end', function () { s.end(); }); };
        cb(res);
        process.nextTick(function () { res.emit('data', buf); res.emit('end'); });
      });
      return req;
    }
  };
}

(async function () {
  var zDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-p21-zxp-'));
  var bytes = Buffer.from('signed-zxp-bytes');
  var good = crypto.createHash('sha256').update(bytes).digest('hex');
  var bad = crypto.createHash('sha256').update(Buffer.from('bad')).digest('hex');
  try {
    var okRes = await new Promise(function (resolve) {
      var routes = {};
      routes['https://example.com/Tyvani-Windows.zxp'] = { body: bytes };
      routes['https://example.com/Tyvani-Windows.zxp.sha256'] = { body: good + '  Tyvani-Windows.zxp\n' };
      updater.downloadAndVerifyZxp(zxpInfo, {
        destDir: zDir,
        nodeModules: { fs: fs, path: path, os: os, crypto: crypto, https: mockHttps(routes) }
      }, function () {}, resolve);
    });
    assert.strictEqual(okRes.ok, true);
    assert.strictEqual(okRes.manualInstallRequired, true);
    assert(fs.existsSync(okRes.zxpPath));

    var badRes = await new Promise(function (resolve) {
      var routes = {};
      routes['https://example.com/Tyvani-Windows.zxp'] = { body: bytes };
      routes['https://example.com/Tyvani-Windows.zxp.sha256'] = { body: bad + '  Tyvani-Windows.zxp\n' };
      updater.downloadAndVerifyZxp(zxpInfo, {
        destDir: zDir,
        nodeModules: { fs: fs, path: path, os: os, crypto: crypto, https: mockHttps(routes) }
      }, function () {}, resolve);
    });
    assert.strictEqual(badRes.ok, false);
    assert.strictEqual(badRes.checksumMismatch, true);
    assert(!fs.existsSync(path.join(zDir, 'Tyvani-Windows.zxp')), 'Tampered ZXP must be deleted on mismatch');
    console.log('PASS: Signed ZXP updater gating and SHA-256 download verification');
    console.log('ALL PHASE 21 ZXP SIGNING READINESS TESTS PASSED.');
  } finally {
    fs.rmSync(zDir, { recursive: true, force: true });
  }
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
