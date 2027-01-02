'use strict';

var assert = require('assert');
var crypto = require('crypto');
var EventEmitter = require('events');
var fs = require('fs');
var os = require('os');
var path = require('path');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');

global.window = global;
var updater = require(path.join(extDir, 'js', 'services', 'updater.js'));

console.log('--- Running Phase 10 Release Checklist & Updater Checksum Tests ---');

// ---------------------------------------------------------------------------
// 1. Release workflow gates (ES3 check, tests, SFX files, SHA-256 publishing)
// ---------------------------------------------------------------------------
var releaseYml = fs.readFileSync(path.join(rootDir, '.github', 'workflows', 'release.yml'), 'utf8');
assert(/actions\/setup-node@v4/.test(releaseYml), 'release.yml must set up Node.js');
assert(/node scripts\/check-es3\.js/.test(releaseYml), 'release.yml must run scripts/check-es3.js');
assert(/tests\/phase\*\.test\.js/.test(releaseYml), 'release.yml must run all tests/phase*.test.js suites');
assert(/sfx-engine\.js/.test(releaseYml) && /tab-sfx\.js/.test(releaseYml), 'release.yml must verify SFX Studio files are packaged');
assert(/sha256sum text-ui\.zip > text-ui\.zip\.sha256/.test(releaseYml), 'release.yml must generate text-ui.zip.sha256');
assert(/files:[\s\S]*?text-ui\.zip[\s\S]*?text-ui\.zip\.sha256/.test(releaseYml), 'release.yml must publish both text-ui.zip and text-ui.zip.sha256');
assert(/! unzip -l text-ui\.zip \| grep -E "\(\\\.debug/.test(releaseYml), 'release.yml must continue excluding .debug');
console.log('PASS: release.yml runs ES3 check, all tests, and publishes text-ui.zip.sha256');

// ---------------------------------------------------------------------------
// 2. README & Live Host Test Sheet checks
// ---------------------------------------------------------------------------
var readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
assert(readme.indexOf('3px progress bar') === -1, 'README must no longer reference the old 3px progress bar');
assert(readme.indexOf('24px cutting-room timeline strip') !== -1, 'README must document the 24px timeline strip');
assert(readme.indexOf('Windows beta') !== -1, 'README must accurately state Windows beta status');
assert(readme.indexOf('text-ui.zip.sha256') !== -1, 'README must document SHA-256 verification');
assert(readme.indexOf('SFX Studio') !== -1 && readme.indexOf('Restore Previous') !== -1, 'README must document SFX Studio and Restore Previous');
assert(readme.indexOf('108 animation presets') !== -1, 'README must report 108 animation presets');

var testSheetPath = path.join(rootDir, 'docs', 'LIVE_HOST_TEST_SHEET.md');
assert(fs.existsSync(testSheetPath), 'docs/LIVE_HOST_TEST_SHEET.md must exist');
var testSheet = fs.readFileSync(testSheetPath, 'utf8');
[
  'Premiere Pro',
  'After Effects',
  'Windows',
  'macOS',
  'Phase 0',
  'Restore Previous',
  'Clip Delay',
  'captions',
  'SFX Studio',
  'text-ui.zip.sha256',
  'ZXPSignCmd',
  'Trademark',
  'Audio license'
].forEach(function (term) {
  assert(testSheet.indexOf(term) !== -1, 'LIVE_HOST_TEST_SHEET.md must cover: ' + term);
});
console.log('PASS: README and docs/LIVE_HOST_TEST_SHEET.md consistency');

// ---------------------------------------------------------------------------
// 2b. Tyvani rebrand & SEO metadata checks (preserving technical IDs & URLs)
// ---------------------------------------------------------------------------
var manifestSrc = fs.readFileSync(path.join(extDir, 'CSXS', 'manifest.xml'), 'utf8');
assert(/ExtensionBundleId="com\.rajendraoad\.textui"/.test(manifestSrc), 'CEP bundle ID must remain com.rajendraoad.textui');
assert(/ExtensionBundleName="Tyvani"/.test(manifestSrc), 'ExtensionBundleName must be Tyvani');
assert(/<Menu>Tyvani<\/Menu>/.test(manifestSrc), 'Adobe Window > Extensions menu name must be Tyvani');

var panelHtml = fs.readFileSync(path.join(extDir, 'index.html'), 'utf8');
assert(panelHtml.indexOf('<title>Tyvani</title>') !== -1, 'Panel title must be Tyvani');
assert(panelHtml.indexOf('Glyphbeat') === -1, 'Panel HTML must not contain legacy Glyphbeat branding');

var siteHtml = fs.readFileSync(path.join(rootDir, 'docs', 'index.html'), 'utf8');
assert(siteHtml.indexOf('<title>Tyvani — Text Animation for Premiere Pro &amp; After Effects</title>') !== -1, 'Landing page title must match Tyvani spec');
assert(siteHtml.indexOf('name="google-site-verification" content="4AFyuSP6FWo_GHdxncnK_F_1BYD_EX0BrBQUpiexYS0"') !== -1, 'Google Search Console verification tag must be preserved');
assert(siteHtml.indexOf('<link rel="canonical" href="https://rajendra-oad.github.io/text-ui/">') !== -1, 'Canonical URL must be preserved');
assert(siteHtml.indexOf('"@type": "WebSite"') !== -1 && siteHtml.indexOf('"@type": "SoftwareApplication"') !== -1, 'Structured data must include WebSite and SoftwareApplication');
assert(siteHtml.indexOf('Glyphbeat') === -1, 'Landing page must not contain legacy Glyphbeat branding');
assert(readme.indexOf('Glyphbeat') === -1, 'README must not contain legacy Glyphbeat branding');
assert(readme.indexOf('Words in motion.') !== -1, 'README must include Tyvani tagline');
console.log('PASS: Tyvani rebrand, SEO metadata, and preserved CEP IDs');

// ---------------------------------------------------------------------------
// 3. parseSha256Text & classifyUpdate asset detection
// ---------------------------------------------------------------------------
var goodHex = 'a'.repeat(64);
var otherHex = 'b'.repeat(64);
assert.strictEqual(updater.parseSha256Text(goodHex.toUpperCase() + '  text-ui.zip\n', 'text-ui.zip'), goodHex);
assert.strictEqual(updater.parseSha256Text('\uFEFF' + goodHex + ' *./text-ui.zip\r\n', 'text-ui.zip'), goodHex);
assert.strictEqual(updater.parseSha256Text(goodHex + '\n', 'text-ui.zip'), goodHex);
assert.strictEqual(updater.parseSha256Text(otherHex + '  other.zip\n' + goodHex + '  text-ui.zip\n', 'text-ui.zip'), goodHex);
assert.strictEqual(updater.parseSha256Text(otherHex + '  other.zip\n', 'text-ui.zip'), '', 'Must reject checksum file listing only another filename');
assert.strictEqual(updater.parseSha256Text('not-a-hash  text-ui.zip', 'text-ui.zip'), '', 'Must reject invalid hash string');
assert.strictEqual(updater.parseSha256Text(goodHex.slice(0, 63), 'text-ui.zip'), '', 'Must reject truncated hash');

var clsWithSha = updater.classifyUpdate('1.1.1', '1.2.0', {
  name: 'v1.2.0',
  body: '- Adds SHA-256 verification',
  assets: [
    { name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' },
    { name: 'unrelated.exe.sha256', browser_download_url: 'https://example.com/unrelated.sha256' },
    { name: 'text-ui.zip.sha256', browser_download_url: 'https://example.com/text-ui.zip.sha256' }
  ]
});
assert(clsWithSha.sha256Asset && clsWithSha.sha256Asset.name === 'text-ui.zip.sha256', 'Must pick matching text-ui.zip.sha256 asset');

var clsNoSha = updater.classifyUpdate('1.1.1', '1.2.0', {
  name: 'v1.2.0',
  body: '- Legacy release',
  assets: [{ name: 'text-ui.zip', browser_download_url: 'https://example.com/text-ui.zip' }]
});
assert.strictEqual(clsNoSha.sha256Asset, null, 'Must return null sha256Asset when none matches');
console.log('PASS: parseSha256Text and classifyUpdate checksum asset discovery');

// ---------------------------------------------------------------------------
// 4. performUpdate SHA-256 verification (match, mismatch, bad file, 404, missing, no crypto)
// ---------------------------------------------------------------------------
function makeMockHttps(routes) {
  return {
    get: function (url, opts, cb) {
      var req = new EventEmitter();
      req.destroy = function () {};
      process.nextTick(function () {
        var r = routes[url];
        var res = new EventEmitter();
        res.resume = function () {};
        if (!r) {
          res.statusCode = 404;
          res.headers = {};
          cb(res);
          return;
        }
        var buf = Buffer.isBuffer(r.body) ? r.body : Buffer.from(String(r.body || ''), 'utf8');
        res.statusCode = r.status || 200;
        res.headers = { 'content-length': String(buf.length) };
        res.pipe = function (stream) {
          res.on('data', function (chunk) { stream.write(chunk); });
          res.on('end', function () { stream.end(); });
        };
        cb(res);
        process.nextTick(function () {
          res.emit('data', buf);
          res.emit('end');
        });
      });
      return req;
    }
  };
}

function setupTempEnv(zipBytes, tag) {
  var base = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-p10-' + tag + '-'));
  var ext = path.join(base, 'ext');
  var tmp = path.join(base, 'tmp');
  fs.mkdirSync(path.join(ext, 'js'), { recursive: true });
  fs.mkdirSync(tmp, { recursive: true });
  fs.writeFileSync(path.join(ext, 'index.html'), '<html>old</html>', 'utf8');
  fs.writeFileSync(path.join(ext, 'js', 'presets.user.js'), 'window.TM_USER_PRESETS = ["keep"];', 'utf8');
  var extractCount = 0;
  var mockCp = {
    execFile: function (cmd, args, opts, cb) {
      extractCount++;
      var stageDir = '';
      if (process.platform === 'win32') {
        var m = String(args[3] || '').match(/-DestinationPath '([^']+)'/);
        stageDir = m ? m[1] : '';
      } else {
        stageDir = args[args.length - 1];
      }
      fs.mkdirSync(path.join(stageDir, 'CSXS'), { recursive: true });
      fs.mkdirSync(path.join(stageDir, 'js'), { recursive: true });
      fs.writeFileSync(path.join(stageDir, 'index.html'), '<html>new</html>', 'utf8');
      fs.writeFileSync(path.join(stageDir, 'CSXS', 'manifest.xml'), '<ExtensionManifest ExtensionBundleVersion="1.2.0" />', 'utf8');
      fs.writeFileSync(path.join(stageDir, 'js', 'presets.user.js'), 'window.TM_USER_PRESETS = [];', 'utf8');
      cb(null);
    }
  };
  return {
    base: base,
    ext: ext,
    tmp: tmp,
    mockCp: mockCp,
    getExtractCount: function () { return extractCount; },
    cleanup: function () { fs.rmSync(base, { recursive: true, force: true }); }
  };
}

function runPerform(updateInfo, routes, env, cryptoOverride) {
  return new Promise(function (resolve) {
    var nodes = {
      fs: fs,
      path: path,
      os: { tmpdir: function () { return env.tmp; } },
      https: makeMockHttps(routes),
      http: null,
      child_process: env.mockCp,
      crypto: cryptoOverride === undefined ? crypto : cryptoOverride
    };
    updater.performUpdate(updateInfo, { extDir: env.ext, nodeModules: nodes, allowUnsignedZipAutoUpdate: true }, function () {}, resolve);
  });
}

(async function runAll() {
  var zipBytes = Buffer.from('fake-zip-payload-v1.2.0');
  var validHash = crypto.createHash('sha256').update(zipBytes).digest('hex');
  var wrongHash = crypto.createHash('sha256').update(Buffer.from('tampered')).digest('hex');
  var zipUrl = 'https://example.com/text-ui.zip';
  var shaUrl = 'https://example.com/text-ui.zip.sha256';
  var baseInfo = {
    latestVersion: '1.2.0',
    requiresRestart: false,
    releaseUrl: 'https://example.com/releases/v1.2.0',
    zipAsset: { name: 'text-ui.zip', browser_download_url: zipUrl },
    sha256Asset: { name: 'text-ui.zip.sha256', browser_download_url: shaUrl }
  };

  // Case 1: valid SHA-256 -> extracts, installs, preserves presets.user.js, cleans temp
  var e1 = setupTempEnv(zipBytes, 'valid');
  try {
    var routes1 = {};
    routes1[zipUrl] = { body: zipBytes };
    routes1[shaUrl] = { body: validHash + '  text-ui.zip\n' };
    var r1 = await runPerform(baseInfo, routes1, e1);
    assert.strictEqual(r1.ok, true, 'Valid checksum must install: ' + JSON.stringify(r1));
    assert.strictEqual(e1.getExtractCount(), 1, 'extractZip must run once on valid checksum');
    assert.strictEqual(fs.readFileSync(path.join(e1.ext, 'index.html'), 'utf8'), '<html>new</html>');
    assert.strictEqual(fs.readFileSync(path.join(e1.ext, 'js', 'presets.user.js'), 'utf8'), 'window.TM_USER_PRESETS = ["keep"];');
    assert.strictEqual(fs.readdirSync(e1.tmp).length, 0, 'Temp directory must be cleaned after update');
  } finally { e1.cleanup(); }

  // Case 2: mismatched SHA-256 -> refuses before extraction, deletes zip, preserves old install
  var e2 = setupTempEnv(zipBytes, 'mismatch');
  try {
    var routes2 = {};
    routes2[zipUrl] = { body: zipBytes };
    routes2[shaUrl] = { body: wrongHash + '  text-ui.zip\n' };
    var r2 = await runPerform(baseInfo, routes2, e2);
    assert.strictEqual(r2.ok, false, 'Mismatched checksum must fail');
    assert.strictEqual(r2.checksumMismatch, true, 'Result must flag checksumMismatch');
    assert.strictEqual(e2.getExtractCount(), 0, 'extractZip must NEVER run on checksum mismatch');
    assert.strictEqual(fs.readFileSync(path.join(e2.ext, 'index.html'), 'utf8'), '<html>old</html>');
    assert.strictEqual(fs.readdirSync(e2.tmp).length, 0, 'Downloaded zip must be deleted on mismatch');
  } finally { e2.cleanup(); }

  // Case 3: malformed .sha256 file -> refuses before extraction
  var e3 = setupTempEnv(zipBytes, 'malformed');
  try {
    var routes3 = {};
    routes3[zipUrl] = { body: zipBytes };
    routes3[shaUrl] = { body: 'corrupt-checksum-text\n' };
    var r3 = await runPerform(baseInfo, routes3, e3);
    assert.strictEqual(r3.ok, false);
    assert.strictEqual(e3.getExtractCount(), 0, 'extractZip must NOT run on malformed checksum');
    assert.strictEqual(fs.readdirSync(e3.tmp).length, 0);
  } finally { e3.cleanup(); }

  // Case 4: checksum URL returns HTTP 404 -> refuses before extraction
  var e4 = setupTempEnv(zipBytes, 'http404');
  try {
    var routes4 = {};
    routes4[zipUrl] = { body: zipBytes };
    var r4 = await runPerform(baseInfo, routes4, e4);
    assert.strictEqual(r4.ok, false);
    assert.strictEqual(e4.getExtractCount(), 0, 'extractZip must NOT run when checksum fetch fails');
    assert.strictEqual(fs.readdirSync(e4.tmp).length, 0);
  } finally { e4.cleanup(); }

  // Case 5: release omits .sha256 asset -> fails closed with browser fallback
  var e5 = setupTempEnv(zipBytes, 'missing');
  try {
    var noShaInfo = {
      latestVersion: '1.2.0',
      requiresRestart: false,
      releaseUrl: 'https://example.com/releases/v1.2.0',
      zipAsset: { name: 'text-ui.zip', browser_download_url: zipUrl },
      sha256Asset: null
    };
    var r5 = await runPerform(noShaInfo, {}, e5);
    assert.strictEqual(r5.ok, false);
    assert.strictEqual(r5.fallbackBrowser, true);
    assert.strictEqual(r5.reason, 'no-checksum');
    assert.strictEqual(e5.getExtractCount(), 0);
  } finally { e5.cleanup(); }

  // Case 6: crypto module unavailable -> refuses before extraction
  var e6 = setupTempEnv(zipBytes, 'nocrypto');
  try {
    var routes6 = {};
    routes6[zipUrl] = { body: zipBytes };
    routes6[shaUrl] = { body: validHash + '  text-ui.zip\n' };
    var r6 = await runPerform(baseInfo, routes6, e6, null);
    assert.strictEqual(r6.ok, false);
    assert.strictEqual(e6.getExtractCount(), 0, 'extractZip must NOT run without crypto module');
    assert.strictEqual(fs.readdirSync(e6.tmp).length, 0);
  } finally { e6.cleanup(); }

  console.log('PASS: performUpdate SHA-256 verification (match, mismatch, malformed, 404, missing, no-crypto)');

  // ---------------------------------------------------------------------------
  // 5. showBanner falls back to Download Release when checksum asset is absent
  // ---------------------------------------------------------------------------
  var domMap = {};
  function mkEl(id) {
    var attrs = {};
    var node = {
      id: id,
      hidden: false,
      disabled: false,
      textContent: '',
      className: '',
      style: {},
      classList: {
        add: function () {},
        remove: function () {},
        contains: function () { return false; }
      },
      setAttribute: function (k, v) { attrs[k] = String(v); },
      getAttribute: function (k) { return attrs[k] || null; },
      removeAttribute: function (k) { delete attrs[k]; },
      appendChild: function () {}
    };
    domMap[id] = node;
    return node;
  }
  [
    'tm-update-banner', 'tm-update-badge', 'tm-update-diff', 'tm-update-summary',
    'tm-update-details-toggle', 'tm-update-details', 'tm-update-action',
    'tm-update-progress', 'tm-update-progress-fill', 'tm-update-progress-label', 'tm-update-later'
  ].forEach(mkEl);

  var prevDoc = global.document;
  var prevHost = global.TM.host;
  var prevCepNode = global.cep_node;
  global.document = {
    getElementById: function (id) { return domMap[id] || null; },
    createElement: function () { return mkEl('dyn-' + Math.random()); }
  };
  var eBanner = setupTempEnv(zipBytes, 'banner');
  try {
    global.TM.host = { getExtensionPath: function () { return eBanner.ext; } };
    global.cep_node = {
      require: function (m) {
        if (m === 'fs') return fs;
        if (m === 'path') return path;
        if (m === 'os') return os;
        if (m === 'crypto') return crypto;
        return {};
      }
    };
    updater.showBanner({
      currentVersion: '1.1.1',
      latestVersion: '1.2.0',
      badgeLabel: 'FEATURE',
      updateType: 'feature',
      requiresRestart: false,
      zipAsset: { name: 'text-ui.zip', browser_download_url: zipUrl },
      sha256Asset: null
    });
    assert.strictEqual(domMap['tm-update-action'].getAttribute('data-mode'), 'download', 'Banner must stay in manual download mode without signed ZXP');
    assert.strictEqual(domMap['tm-update-action'].textContent, 'Download Release');

    updater.showBanner({
      currentVersion: '1.1.1',
      latestVersion: '1.2.0',
      badgeLabel: 'FEATURE',
      updateType: 'feature',
      requiresRestart: false,
      zxpAsset: { name: 'Tyvani-Windows.zxp', browser_download_url: 'https://example.com/Tyvani-Windows.zxp' },
      zxpSha256Asset: { name: 'Tyvani-Windows.zxp.sha256', browser_download_url: 'https://example.com/Tyvani-Windows.zxp.sha256' }
    });
    assert.strictEqual(domMap['tm-update-action'].getAttribute('data-mode'), 'download', 'Signed ZXP updates must use safe manual installation mode');
    assert.strictEqual(domMap['tm-update-action'].textContent, 'Download Signed ZXP');
  } finally {
    global.document = prevDoc;
    global.TM.host = prevHost;
    global.cep_node = prevCepNode;
    eBanner.cleanup();
  }
  console.log('PASS: showBanner gates Update Now on SHA-256 presence');
  console.log('ALL PHASE 10 RELEASE CHECKS PASSED.');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
