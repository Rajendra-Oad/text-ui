(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  // GitHub repository used for release checks and verified signed ZXP updates.
  var CONFIG = {
    repoOwner: 'Rajendra-Oad',
    repoName: 'text-ui',
    assetZxpName: 'Tyvani-Windows.zxp',
    assetZipName: 'text-ui.zip',
    preferSignedZxp: true,
    allowUnsignedZipAutoUpdate: false,
    requireChecksum: true,
    requestTimeoutMs: 6000,
    dismissedStorageKey: 'tmDismissedUpdateVersion'
  };

  var BADGE_META = {
    bugfix: { label: 'BUG FIX', color: '#B45309' },
    feature: { label: 'FEATURE', color: '#1D64D8' },
    version: { label: 'MAJOR', color: '#6D28D9' },
    native: { label: 'NATIVE', color: '#B91C1C' }
  };

  var callbacks = {
    onToast: function () {}
  };

  var activeUpdate = null;
  var isUpdating = false;
  var bannerHideTimer = null;
  var inFlightChecks = null;
  var AUTO_CACHE_KEY = 'tmUpdateCheckCacheV1';
  var AUTO_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  var autoCheckTimer = null;

  function readCachedCheck(currentVersion) {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(AUTO_CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      if (obj.currentVersion !== currentVersion) return null;
      if ((Date.now() - Number(obj.checkedAt || 0)) > AUTO_CACHE_TTL_MS) return null;
      return obj.result || null;
    } catch (e) {
      return null;
    }
  }

  function writeCachedCheck(currentVersion, result) {
    try {
      if (!global.localStorage || !result) return;
      global.localStorage.setItem(AUTO_CACHE_KEY, JSON.stringify({
        checkedAt: Date.now(),
        currentVersion: currentVersion,
        result: result
      }));
    } catch (e) {}
  }

  function el(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function isPlaceholderRepo(owner, name) {
    return (
      !owner ||
      !name ||
      owner === 'YOUR_GITHUB_OWNER' ||
      owner.indexOf('YOUR_') === 0 ||
      name.indexOf('YOUR_') === 0
    );
  }

  function getNodeModules(override) {
    if (override) return override;
    var req = null;
    try {
      if (global.cep_node && typeof global.cep_node.require === 'function') {
        req = global.cep_node.require;
      } else if (typeof global.require === 'function' && global.process && global.process.versions && global.process.versions.node) {
        req = global.require;
      }
    } catch (eR) {
      return null;
    }
    if (!req) return null;
    try {
      var cryptoMod = null;
      try {
        cryptoMod = req('crypto');
      } catch (eCr) {}
      return {
        fs: req('fs'),
        path: req('path'),
        os: req('os'),
        https: req('https'),
        http: req('http'),
        child_process: req('child_process'),
        crypto: cryptoMod
      };
    } catch (eM) {
      return null;
    }
  }

  function getExtensionDir(opts) {
    if (opts && opts.extDir) return String(opts.extDir);
    if (TM.host && typeof TM.host.getExtensionPath === 'function') {
      var p = TM.host.getExtensionPath();
      if (p) return String(p);
    }
    return '';
  }

  function parseSemVer(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).trim().replace(/^[vV]+/, '').trim();
    if (!s) return null;
    var core = s.split(/[-+\s]/)[0];
    var m = core.match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
    if (!m) return null;
    var major = parseInt(m[1], 10);
    var minor = parseInt(m[2], 10);
    var patch = m[3] !== undefined ? parseInt(m[3], 10) : 0;
    return {
      major: major,
      minor: minor,
      patch: patch,
      raw: s,
      core: major + '.' + minor + '.' + patch
    };
  }

  function compareSemVer(a, b) {
    var pa = parseSemVer(a);
    var pb = parseSemVer(b);
    if (!pa || !pb) return 0;
    if (pa.major !== pb.major) return pa.major < pb.major ? -1 : 1;
    if (pa.minor !== pb.minor) return pa.minor < pb.minor ? -1 : 1;
    if (pa.patch !== pb.patch) return pa.patch < pb.patch ? -1 : 1;
    return 0;
  }

  function normalizeUpdateType(val) {
    var s = String(val || '').trim().toLowerCase();
    if (!s) return '';
    if (s === 'fix' || s === 'bugfix' || s === 'bug' || s === 'patch') return 'bugfix';
    if (s === 'feat' || s === 'feature' || s === 'minor') return 'feature';
    if (s === 'major' || s === 'version' || s === 'breaking') return 'version';
    if (s === 'native' || s === 'installer' || s === 'bundle') return 'native';
    return '';
  }

  function extractJsonMetadata(body) {
    if (!body) return null;
    var text = String(body);
    var candidates = [];
    var fence = text.match(/```json\s*([\s\S]*?)```/i);
    if (fence && fence[1]) candidates.push(fence[1]);
    var comment = text.match(/<!--\s*tm-update:\s*(\{[\s\S]*?\})\s*-->/i);
    if (comment && comment[1]) candidates.push(comment[1]);
    for (var i = 0; i < candidates.length; i++) {
      try {
        var obj = JSON.parse(candidates[i]);
        if (obj && typeof obj === 'object') return obj;
      } catch (eJ) {}
    }
    return null;
  }

  function extractReleaseNotes(body) {
    var raw = String(body || '');
    var cleaned = raw
      .replace(/```json[\s\S]*?```/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\r\n/g, '\n');
    var lines = cleaned.split('\n');
    var meaningful = [];
    var bullets = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].trim();
      if (!ln) continue;
      if (/^#{1,6}\s+/.test(ln)) continue;
      var stripped = ln.replace(/^[-*•]\s+/, '').trim();
      if (!stripped) continue;
      meaningful.push(stripped);
      if (/^[-*•]\s+/.test(ln)) {
        bullets.push(stripped);
      }
    }
    var summary = meaningful.slice(0, 2).join(' ');
    if (summary.length > 150) {
      summary = summary.slice(0, 147).replace(/\s+\S*$/, '') + '...';
    }
    if (!summary) {
      summary = 'A new version of Tyvani is available.';
    }
    return {
      summary: summary,
      details: bullets.length ? bullets : meaningful,
      fullText: cleaned.trim()
    };
  }

  function findAssets(release, zipName, zxpName) {
    var assets = (release && release.assets) || [];
    var targetZip = String(zipName || CONFIG.assetZipName).toLowerCase();
    var targetZxp = String(zxpName || CONFIG.assetZxpName).toLowerCase();
    var zipAsset = null;
    var sha256Asset = null;
    var zxpAsset = null;
    var zxpSha256Asset = null;
    var hasNativeAsset = false;
    for (var i = 0; i < assets.length; i++) {
      var a = assets[i];
      if (!a || !a.name) continue;
      var lower = String(a.name).toLowerCase();
      if (/\.(aex|exe|msi|pkg|dmg)$/.test(lower)) {
        hasNativeAsset = true;
      }
      if (lower === targetZxp && !zxpAsset) {
        zxpAsset = a;
      }
      if (lower === targetZip && !zipAsset) {
        zipAsset = a;
      }
    }
    if (!zxpAsset) {
      for (var z = 0; z < assets.length; z++) {
        var zb = assets[z];
        if (!zb || !zb.name) continue;
        if (/\.zxp$/i.test(String(zb.name))) {
          zxpAsset = zb;
          break;
        }
      }
    }
    if (!zipAsset) {
      for (var j = 0; j < assets.length; j++) {
        var b = assets[j];
        if (!b || !b.name) continue;
        if (/\.zip$/i.test(String(b.name))) {
          zipAsset = b;
          break;
        }
      }
    }
    var zxpLower = zxpAsset && zxpAsset.name ? String(zxpAsset.name).toLowerCase() : targetZxp;
    var zxpShaCandidates = [
      targetZxp + '.sha256',
      targetZxp + '.sha256.txt',
      zxpLower + '.sha256',
      zxpLower + '.sha256.txt'
    ];
    var zipLower = zipAsset && zipAsset.name ? String(zipAsset.name).toLowerCase() : targetZip;
    var zipShaCandidates = [
      targetZip + '.sha256',
      targetZip + '.sha256.txt',
      zipLower + '.sha256',
      zipLower + '.sha256.txt'
    ];
    for (var k = 0; k < assets.length; k++) {
      var c = assets[k];
      if (!c || !c.name) continue;
      var cLower = String(c.name).toLowerCase();
      if (!zxpSha256Asset && zxpShaCandidates.indexOf(cLower) !== -1) {
        zxpSha256Asset = c;
      }
      if (!sha256Asset && zipShaCandidates.indexOf(cLower) !== -1) {
        sha256Asset = c;
      }
    }
    return {
      zxpAsset: zxpAsset,
      zxpSha256Asset: zxpSha256Asset,
      zipAsset: zipAsset,
      sha256Asset: sha256Asset,
      hasNativeAsset: hasNativeAsset
    };
  }

  function classifyUpdate(currentVer, latestVer, release, opts) {
    var rel = release || {};
    var cur = parseSemVer(currentVer) || { major: 0, minor: 0, patch: 0, core: '0.0.0' };
    var lat = parseSemVer(latestVer) || { major: 0, minor: 0, patch: 0, core: '0.0.0' };
    var assetInfo = findAssets(rel, opts && opts.assetZipName, opts && opts.assetZxpName);
    var meta = extractJsonMetadata(rel.body);
    var notes = extractReleaseNotes(rel.body);

    var explicitType = '';
    if (meta && (meta.updateType || meta.type)) {
      explicitType = normalizeUpdateType(meta.updateType || meta.type);
    }
    var titleStr = String(rel.name || rel.title || '');
    var firstBodyLine = String(rel.body || '').trim().split(/\r?\n/)[0] || '';
    if (!explicitType) {
      var tagMatch = (titleStr + '\n' + firstBodyLine).match(/\[(fix|bugfix|bug|patch|feat|feature|minor|major|version|breaking|native|installer|bundle)\]/i);
      if (tagMatch && tagMatch[1]) {
        explicitType = normalizeUpdateType(tagMatch[1]);
      }
    }

    var requiresRestart = !!(
      assetInfo.hasNativeAsset ||
      (meta && meta.requiresRestart) ||
      explicitType === 'native'
    );

    var updateType = explicitType;
    if (requiresRestart) {
      updateType = 'native';
    } else if (!updateType) {
      if (lat.major > cur.major) updateType = 'version';
      else if (lat.minor > cur.minor) updateType = 'feature';
      else updateType = 'bugfix';
    }

    var badge = BADGE_META[updateType] || BADGE_META.bugfix;
    var signedUpdateAvailable = !!assetInfo.zxpAsset;
    var requiresManualInstall = !!(signedUpdateAvailable || !CONFIG.allowUnsignedZipAutoUpdate || requiresRestart);
    return {
      updateType: updateType,
      badgeLabel: badge.label,
      badgeColor: badge.color,
      requiresRestart: requiresRestart,
      signedUpdateAvailable: signedUpdateAvailable,
      requiresManualInstall: requiresManualInstall,
      summary: (meta && meta.summary) ? String(meta.summary) : notes.summary,
      details: notes.details,
      fullChangelog: notes.fullText,
      zxpAsset: assetInfo.zxpAsset,
      zxpSha256Asset: assetInfo.zxpSha256Asset,
      zipAsset: assetInfo.zipAsset,
      sha256Asset: assetInfo.sha256Asset,
      hasNativeAsset: assetInfo.hasNativeAsset,
      releaseUrl: String(rel.html_url || '')
    };
  }

  function getCurrentVersion(opts) {
    var nodes = getNodeModules(opts && opts.nodeModules);
    var extDir = getExtensionDir(opts);
    var manifestVer = '';

    if (extDir && nodes && nodes.fs && nodes.path) {
      try {
        var mPath = nodes.path.join(extDir, 'CSXS', 'manifest.xml');
        if (nodes.fs.existsSync(mPath)) {
          var xml = nodes.fs.readFileSync(mPath, 'utf8');
          var mm = String(xml).match(/ExtensionBundleVersion="([^"]+)"/);
          if (mm) manifestVer = mm[1];
        }
      } catch (eN) {}
    }
    if (!manifestVer && extDir && global.cep && global.cep.fs) {
      try {
        var mf = global.cep.fs.readFile(extDir + '/CSXS/manifest.xml');
        if (mf && mf.err === 0 && mf.data) {
          var mc = String(mf.data).match(/ExtensionBundleVersion="([^"]+)"/);
          if (mc) manifestVer = mc[1];
        }
      } catch (eC) {}
    }

    var fallback = (opts && opts.currentVersion) || manifestVer || TM.BUILD_VERSION || '1.0.0';
    var parsed = parseSemVer(fallback);
    return parsed ? parsed.core : String(fallback).replace(/^[vV]/, '').split(/[-+]/)[0];
  }

  function getDismissedVersion() {
    try {
      return global.localStorage ? (global.localStorage.getItem(CONFIG.dismissedStorageKey) || '') : '';
    } catch (eS) {
      return '';
    }
  }

  function setDismissedVersion(ver) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CONFIG.dismissedStorageKey, String(ver || ''));
      }
    } catch (eS) {}
  }

  function isDirWritable(extDir, fsMod) {
    if (!extDir || !fsMod || typeof fsMod.accessSync !== 'function') return false;
    try {
      var mode = (fsMod.constants && fsMod.constants.W_OK !== undefined) ? fsMod.constants.W_OK : 2;
      fsMod.accessSync(extDir, mode);
      return true;
    } catch (eW) {
      return false;
    }
  }

  function ensureDirSync(dirPath, fsMod, pathMod) {
    if (fsMod.existsSync(dirPath)) return;
    var parent = pathMod.dirname(dirPath);
    if (parent && parent !== dirPath && !fsMod.existsSync(parent)) {
      ensureDirSync(parent, fsMod, pathMod);
    }
    fsMod.mkdirSync(dirPath);
  }

  function removeDirRecursiveSync(targetPath, fsMod, pathMod) {
    if (!targetPath || !fsMod.existsSync(targetPath)) return;
    var entries = fsMod.readdirSync(targetPath);
    for (var i = 0; i < entries.length; i++) {
      var full = pathMod.join(targetPath, entries[i]);
      var st = fsMod.lstatSync(full);
      if (st.isDirectory()) {
        removeDirRecursiveSync(full, fsMod, pathMod);
      } else {
        fsMod.unlinkSync(full);
      }
    }
    fsMod.rmdirSync(targetPath);
  }

  function copyDirRecursiveSync(srcDir, destDir, fsMod, pathMod, relPrefix, shouldSkipFile) {
    ensureDirSync(destDir, fsMod, pathMod);
    var entries = fsMod.readdirSync(srcDir);
    for (var i = 0; i < entries.length; i++) {
      var name = entries[i];
      var srcPath = pathMod.join(srcDir, name);
      var destPath = pathMod.join(destDir, name);
      var rel = relPrefix ? (relPrefix + '/' + name) : name;
      var st = fsMod.lstatSync(srcPath);
      if (st.isDirectory()) {
        copyDirRecursiveSync(srcPath, destPath, fsMod, pathMod, rel, shouldSkipFile);
      } else {
        if (typeof shouldSkipFile === 'function' && shouldSkipFile(rel, destPath)) {
          continue;
        }
        fsMod.copyFileSync(srcPath, destPath);
      }
    }
  }

  function copyDirPreservingUserPresets(srcDir, destDir, fsMod, pathMod) {
    copyDirRecursiveSync(srcDir, destDir, fsMod, pathMod, '', function (rel, destPath) {
      var norm = String(rel || '').replace(/\\/g, '/').toLowerCase();
      if (norm === 'js/presets.user.js' && fsMod.existsSync(destPath)) {
        return true;
      }
      return false;
    });
  }

  function resolveExtractedRoot(stageDir, fsMod, pathMod) {
    if (fsMod.existsSync(pathMod.join(stageDir, 'index.html'))) {
      return stageDir;
    }
    var entries = fsMod.readdirSync(stageDir);
    for (var i = 0; i < entries.length; i++) {
      var cand = pathMod.join(stageDir, entries[i]);
      try {
        if (fsMod.lstatSync(cand).isDirectory() && fsMod.existsSync(pathMod.join(cand, 'index.html'))) {
          return cand;
        }
      } catch (eD) {}
    }
    return stageDir;
  }

  function fetchLatestRelease(owner, name, opts, cb) {
    var timeoutMs = (opts && opts.timeoutMs) || CONFIG.requestTimeoutMs;
    var url = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(name) + '/releases/latest';

    if (opts && typeof opts.fetchFn === 'function') {
      var settled = false;
      var tId = global.setTimeout(function () {
        if (settled) return;
        settled = true;
        cb({ ok: false, offline: true, error: 'Request timed out' });
      }, timeoutMs);
      try {
        Promise.resolve(opts.fetchFn(url, { timeoutMs: timeoutMs })).then(function (data) {
          if (settled) return;
          settled = true;
          global.clearTimeout(tId);
          cb({ ok: true, data: data });
        }, function (err) {
          if (settled) return;
          settled = true;
          global.clearTimeout(tId);
          cb({ ok: false, offline: true, error: String((err && err.message) || err || 'Network error') });
        });
      } catch (eF) {
        if (!settled) {
          settled = true;
          global.clearTimeout(tId);
          cb({ ok: false, offline: true, error: String((eF && eF.message) || eF) });
        }
      }
      return;
    }

    if (typeof global.fetch === 'function') {
      var controller = (typeof global.AbortController === 'function') ? new global.AbortController() : null;
      var done = false;
      var timer = global.setTimeout(function () {
        if (done) return;
        done = true;
        if (controller) {
          try { controller.abort(); } catch (eA) {}
        }
        cb({ ok: false, offline: true, error: 'Update check timed out' });
      }, timeoutMs);

      var fetchOpts = {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TextMotionNative-Updater'
        }
      };
      if (controller) fetchOpts.signal = controller.signal;

      global.fetch(url, fetchOpts).then(function (resp) {
        if (done) return null;
        if (!resp || !resp.ok) {
          done = true;
          global.clearTimeout(timer);
          cb({ ok: false, offline: true, status: resp ? resp.status : 0, error: 'GitHub API HTTP ' + (resp ? resp.status : 'error') });
          return null;
        }
        return resp.json();
      }).then(function (json) {
        if (done || !json) return;
        done = true;
        global.clearTimeout(timer);
        cb({ ok: true, data: json });
      }, function (err) {
        if (done) return;
        done = true;
        global.clearTimeout(timer);
        cb({ ok: false, offline: true, error: String((err && err.message) || err || 'Offline') });
      });
      return;
    }

    var nodes = getNodeModules(opts && opts.nodeModules);
    if (nodes && nodes.https) {
      var fin = false;
      var req = nodes.https.get(url, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TextMotionNative-Updater'
        },
        timeout: timeoutMs
      }, function (res) {
        var chunks = '';
        res.on('data', function (c) { chunks += c; });
        res.on('end', function () {
          if (fin) return;
          fin = true;
          if (res.statusCode < 200 || res.statusCode >= 300) {
            cb({ ok: false, offline: true, status: res.statusCode, error: 'GitHub API HTTP ' + res.statusCode });
            return;
          }
          try {
            cb({ ok: true, data: JSON.parse(chunks) });
          } catch (eP) {
            cb({ ok: false, offline: false, error: 'Invalid release JSON' });
          }
        });
      });
      req.on('timeout', function () {
        if (fin) return;
        fin = true;
        req.destroy();
        cb({ ok: false, offline: true, error: 'Update check timed out' });
      });
      req.on('error', function (err) {
        if (fin) return;
        fin = true;
        cb({ ok: false, offline: true, error: String((err && err.message) || err) });
      });
      return;
    }

    cb({ ok: false, offline: true, error: 'Network unavailable' });
  }

  function downloadFileWithProgress(url, destPath, nodes, onProgress, cb, redirectsLeft) {
    var hops = redirectsLeft === undefined ? 5 : redirectsLeft;
    if (hops < 0) {
      cb({ ok: false, error: 'Too many redirects' });
      return;
    }
    var client = /^http:\/\//i.test(url) ? nodes.http : nodes.https;
    if (!client) {
      cb({ ok: false, error: 'HTTPS client unavailable' });
      return;
    }
    var settled = false;
    var req = client.get(url, {
      headers: { 'User-Agent': 'TextMotionNative-Updater' },
      timeout: 30000
    }, function (res) {
      var code = Number(res.statusCode || 0);
      if (code >= 300 && code < 400 && res.headers && res.headers.location) {
        res.resume();
        settled = true;
        downloadFileWithProgress(res.headers.location, destPath, nodes, onProgress, cb, hops - 1);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        if (!settled) {
          settled = true;
          cb({ ok: false, error: 'Download failed (HTTP ' + code + ')' });
        }
        return;
      }
      var total = Number(res.headers && res.headers['content-length']) || 0;
      var received = 0;
      var out = nodes.fs.createWriteStream(destPath);
      res.on('data', function (chunk) {
        received += chunk.length;
        if (typeof onProgress === 'function' && total > 0) {
          onProgress(Math.min(100, Math.round((received / total) * 100)));
        }
      });
      res.pipe(out);
      out.on('finish', function () {
        out.close(function () {
          if (!settled) {
            settled = true;
            if (typeof onProgress === 'function') onProgress(100);
            cb({ ok: true, bytes: received });
          }
        });
      });
      out.on('error', function (err) {
        if (!settled) {
          settled = true;
          cb({ ok: false, error: String((err && err.message) || err) });
        }
      });
    });
    req.on('timeout', function () {
      if (!settled) {
        settled = true;
        req.destroy();
        cb({ ok: false, error: 'Download timed out' });
      }
    });
    req.on('error', function (err) {
      if (!settled) {
        settled = true;
        cb({ ok: false, error: String((err && err.message) || err) });
      }
    });
  }

  function parseSha256Text(raw, expectedFileName) {
    if (raw === null || raw === undefined) return '';
    var cleaned = String(raw).replace(/^\uFEFF/, '');
    var lines = cleaned.split(/\r?\n/);
    var wantBase = expectedFileName
      ? String(expectedFileName).replace(/\\/g, '/').split('/').pop().toLowerCase()
      : '';
    var bareMatch = '';
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].trim();
      if (!ln) continue;
      var m = ln.match(/^([a-fA-F0-9]{64})(?:\s+\*?(.+))?$/);
      if (!m) continue;
      var hash = m[1].toLowerCase();
      var filePart = m[2] ? m[2].trim() : '';
      if (!filePart) {
        if (!bareMatch) bareMatch = hash;
        continue;
      }
      var gotBase = filePart.replace(/\\/g, '/').split('/').pop().toLowerCase();
      if (!wantBase || gotBase === wantBase) {
        return hash;
      }
    }
    return bareMatch;
  }

  function fetchText(url, nodes, timeoutMs, cb, redirectsLeft) {
    var hops = redirectsLeft === undefined ? 5 : redirectsLeft;
    if (hops < 0) {
      cb({ ok: false, error: 'Too many redirects' });
      return;
    }
    var client = /^http:\/\//i.test(url) ? nodes.http : nodes.https;
    if (!client) {
      cb({ ok: false, error: 'HTTPS client unavailable' });
      return;
    }
    var maxBytes = 65536;
    var settled = false;
    var req = client.get(url, {
      headers: { 'User-Agent': 'TextMotionNative-Updater' },
      timeout: timeoutMs || 15000
    }, function (res) {
      var code = Number(res.statusCode || 0);
      if (code >= 300 && code < 400 && res.headers && res.headers.location) {
        res.resume();
        settled = true;
        fetchText(res.headers.location, nodes, timeoutMs, cb, hops - 1);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        if (!settled) {
          settled = true;
          cb({ ok: false, error: 'Checksum download failed (HTTP ' + code + ')' });
        }
        return;
      }
      var chunks = '';
      res.on('data', function (chunk) {
        if (settled) return;
        chunks += String(chunk);
        if (chunks.length > maxBytes) {
          settled = true;
          req.destroy();
          cb({ ok: false, error: 'Checksum file exceeded maximum size' });
        }
      });
      res.on('end', function () {
        if (!settled) {
          settled = true;
          cb({ ok: true, text: chunks });
        }
      });
    });
    req.on('timeout', function () {
      if (!settled) {
        settled = true;
        req.destroy();
        cb({ ok: false, error: 'Checksum download timed out' });
      }
    });
    req.on('error', function (err) {
      if (!settled) {
        settled = true;
        cb({ ok: false, error: String((err && err.message) || err) });
      }
    });
  }

  function computeFileSha256(filePath, nodes, cb) {
    if (!nodes || !nodes.crypto || typeof nodes.crypto.createHash !== 'function') {
      cb({ ok: false, error: 'SHA-256 verification unavailable (crypto module missing).' });
      return;
    }
    var hash = nodes.crypto.createHash('sha256');
    if (nodes.fs && typeof nodes.fs.createReadStream === 'function') {
      var settled = false;
      var stream = nodes.fs.createReadStream(filePath);
      stream.on('data', function (chunk) {
        hash.update(chunk);
      });
      stream.on('end', function () {
        if (!settled) {
          settled = true;
          cb({ ok: true, sha256: hash.digest('hex').toLowerCase() });
        }
      });
      stream.on('error', function (err) {
        if (!settled) {
          settled = true;
          cb({ ok: false, error: String((err && err.message) || err) });
        }
      });
      return;
    }
    try {
      hash.update(nodes.fs.readFileSync(filePath));
      cb({ ok: true, sha256: hash.digest('hex').toLowerCase() });
    } catch (eH) {
      cb({ ok: false, error: String((eH && eH.message) || eH) });
    }
  }

  function compareSha256Hex(expectedHex, actualHex, cryptoMod) {
    if (!expectedHex || !actualHex) return false;
    var a = String(expectedHex).toLowerCase();
    var b = String(actualHex).toLowerCase();
    if (a.length !== 64 || b.length !== 64) return false;
    if (cryptoMod && typeof cryptoMod.timingSafeEqual === 'function' && typeof Buffer !== 'undefined') {
      try {
        return cryptoMod.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
      } catch (eEq) {}
    }
    return a === b;
  }

  function verifyFileChecksum(filePath, fileName, expectedOverride, sha256Asset, nodes, cb) {
    if (!nodes || !nodes.crypto || typeof nodes.crypto.createHash !== 'function') {
      cb({ ok: false, error: 'SHA-256 verification unavailable (crypto module missing).' });
      return;
    }
    function finishWithExpected(expectedRaw) {
      var expected = parseSha256Text(expectedRaw, fileName);
      if (!expected) {
        cb({ ok: false, invalid: true, error: 'Invalid SHA-256 checksum file — update aborted.' });
        return;
      }
      computeFileSha256(filePath, nodes, function (hashRes) {
        if (!hashRes || !hashRes.ok) {
          cb({ ok: false, error: (hashRes && hashRes.error) || 'Could not compute SHA-256 checksum.' });
          return;
        }
        var actual = hashRes.sha256;
        if (!compareSha256Hex(expected, actual, nodes.crypto)) {
          cb({
            ok: false,
            mismatch: true,
            expected: expected,
            actual: actual,
            error: 'SHA-256 checksum mismatch — update aborted for safety.'
          });
          return;
        }
        cb({ ok: true, expected: expected, actual: actual });
      });
    }

    if (expectedOverride) {
      finishWithExpected(expectedOverride);
      return;
    }
    if (sha256Asset && sha256Asset.browser_download_url) {
      fetchText(sha256Asset.browser_download_url, nodes, 15000, function (txtRes) {
        if (!txtRes || !txtRes.ok) {
          cb({
            ok: false,
            error: 'Could not verify SHA-256 checksum (' + ((txtRes && txtRes.error) || 'download failed') + ') — update aborted.'
          });
          return;
        }
        finishWithExpected(txtRes.text);
      });
      return;
    }
    cb({
      ok: false,
      missing: true,
      error: 'Release is missing a SHA-256 checksum file (' + fileName + '.sha256).'
    });
  }

  function verifyZipChecksum(zipPath, updateInfo, nodes, cb) {
    var zipName = (updateInfo && updateInfo.zipAsset && updateInfo.zipAsset.name) || CONFIG.assetZipName;
    verifyFileChecksum(
      zipPath,
      zipName,
      updateInfo && updateInfo.expectedSha256,
      updateInfo && updateInfo.sha256Asset,
      nodes,
      cb
    );
  }

  // Verified signed ZXP download helper (never overwrites the installed signed bundle in place).
  function downloadAndVerifyZxp(updateInfo, opts, onProgress, onDone) {
    var nodes = getNodeModules(opts && opts.nodeModules);
    var zxpAsset = updateInfo && updateInfo.zxpAsset;
    var shaAsset = updateInfo && updateInfo.zxpSha256Asset;
    var expectedOverride = updateInfo && updateInfo.expectedZxpSha256;
    if (!nodes || !zxpAsset || !zxpAsset.browser_download_url) {
      onDone({ ok: false, fallbackBrowser: true, reason: 'no-zxp', releaseUrl: (updateInfo && updateInfo.releaseUrl) || '' });
      return;
    }
    if (!expectedOverride && !(shaAsset && shaAsset.browser_download_url)) {
      onDone({ ok: false, fallbackBrowser: true, reason: 'no-checksum', error: 'Release is missing a SHA-256 checksum file for the signed ZXP.', releaseUrl: (updateInfo && updateInfo.releaseUrl) || '' });
      return;
    }
    var outDir = (opts && opts.destDir) || nodes.os.tmpdir();
    try { ensureDirSync(outDir, nodes.fs, nodes.path); } catch (eD) {}
    var fileName = String(zxpAsset.name || CONFIG.assetZxpName).replace(/[\\/:*?"<>|]/g, '_');
    var destPath = nodes.path.join(outDir, fileName);
    var progressCb = typeof onProgress === 'function' ? onProgress : function () {};
    progressCb(0, 'Downloading signed ZXP 0%...');
    downloadFileWithProgress(zxpAsset.browser_download_url, destPath, nodes, function (pct) {
      progressCb(pct, 'Downloading signed ZXP ' + pct + '%...');
    }, function (dlRes) {
      if (!dlRes || !dlRes.ok) {
        try { if (nodes.fs.existsSync(destPath)) nodes.fs.unlinkSync(destPath); } catch (eC) {}
        onDone({ ok: false, error: (dlRes && dlRes.error) || 'ZXP download failed.' });
        return;
      }
      progressCb(100, 'Verifying ZXP SHA-256...');
      verifyFileChecksum(destPath, fileName, expectedOverride, shaAsset, nodes, function (chkRes) {
        if (!chkRes || !chkRes.ok) {
          try { if (nodes.fs.existsSync(destPath)) nodes.fs.unlinkSync(destPath); } catch (eC2) {}
          onDone({
            ok: false,
            checksumMismatch: !!(chkRes && chkRes.mismatch),
            expectedSha256: (chkRes && chkRes.expected) || '',
            actualSha256: (chkRes && chkRes.actual) || '',
            error: (chkRes && chkRes.error) || 'ZXP SHA-256 verification failed.'
          });
          return;
        }
        onDone({
          ok: true,
          zxpPath: destPath,
          sha256: chkRes.actual,
          manualInstallRequired: true,
          message: 'Verified ' + fileName + ' (SHA-256 OK). Install with Adobe UPIA / ZXPInstaller.'
        });
      });
    });
  }

  function extractZip(zipPath, stageDir, nodes, cb) {
    var cp = nodes.child_process;
    if (!cp || typeof cp.execFile !== 'function') {
      cb({ ok: false, error: 'Archive extraction unavailable' });
      return;
    }
    var isWin = !!(global.process && global.process.platform === 'win32');
    var cmd = isWin ? 'powershell.exe' : 'unzip';
    var args = isWin
      ? [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          "Expand-Archive -LiteralPath '" +
            String(zipPath).replace(/'/g, "''") +
            "' -DestinationPath '" +
            String(stageDir).replace(/'/g, "''") +
            "' -Force"
        ]
      : ['-q', '-o', zipPath, '-d', stageDir];
    cp.execFile(cmd, args, { windowsHide: true }, function (err) {
      if (err) cb({ ok: false, error: String((err && err.message) || err) });
      else cb({ ok: true });
    });
  }

  function openReleaseUrl(url) {
    if (!url) return false;
    try {
      if (typeof global.CSInterface === 'function') {
        var csi = new global.CSInterface();
        if (csi && typeof csi.openURLInDefaultBrowser === 'function') {
          csi.openURLInDefaultBrowser(url);
          return true;
        }
      }
    } catch (eC) {}
    try {
      if (global.cep && global.cep.util && typeof global.cep.util.openURLInDefaultBrowser === 'function') {
        global.cep.util.openURLInDefaultBrowser(url);
        return true;
      }
    } catch (eU) {}
    try {
      if (typeof global.open === 'function') {
        global.open(url, '_blank', 'noopener,noreferrer');
        return true;
      }
    } catch (eO) {}
    return false;
  }

  function performUpdate(updateInfo, opts, onProgress, onDone) {
    var allowUnsigned = !!(opts && opts.allowUnsignedZipAutoUpdate === true) || !!CONFIG.allowUnsignedZipAutoUpdate;
    var hasZxp = !!(updateInfo && updateInfo.zxpAsset && updateInfo.zxpAsset.browser_download_url);
    // Safe signed-ZXP policy: never overwrite a signed extension bundle with an unsigned ZIP.
    if (hasZxp || (CONFIG.preferSignedZxp && !allowUnsigned)) {
      onDone({
        ok: false,
        fallbackBrowser: true,
        reason: hasZxp ? 'manual-zxp-required' : 'unsigned-zip-disabled',
        error: hasZxp
          ? 'Signed ZXP update requires manual installation via Adobe UPIA / ZXPInstaller.'
          : 'Unsigned ZIP auto-update is disabled; download the signed ZXP release manually.',
        releaseUrl: (updateInfo && updateInfo.releaseUrl) || ''
      });
      return;
    }
    var nodes = getNodeModules(opts && opts.nodeModules);
    var extDir = getExtensionDir(opts);
    var canWrite = !!(nodes && extDir && isDirWritable(extDir, nodes.fs));
    var hasZip = !!(updateInfo && updateInfo.zipAsset && updateInfo.zipAsset.browser_download_url);
    var requireChecksum = !(opts && opts.requireChecksum === false) && CONFIG.requireChecksum;
    var hasChecksum = !!(
      updateInfo &&
      (updateInfo.expectedSha256 || (updateInfo.sha256Asset && updateInfo.sha256Asset.browser_download_url))
    );

    if (!updateInfo || updateInfo.requiresRestart || !canWrite || !hasZip || (requireChecksum && !hasChecksum)) {
      var fallbackReason = updateInfo && updateInfo.requiresRestart
        ? 'native'
        : (!canWrite ? 'readonly' : (!hasZip ? 'no-zip' : 'no-checksum'));
      onDone({
        ok: false,
        fallbackBrowser: true,
        reason: fallbackReason,
        error: fallbackReason === 'no-checksum'
          ? 'Release is missing a SHA-256 checksum file.'
          : '',
        releaseUrl: (updateInfo && updateInfo.releaseUrl) || ''
      });
      return;
    }

    var tmpRoot = nodes.os.tmpdir();
    var stamp = Date.now();
    var zipPath = nodes.path.join(tmpRoot, 'tm-update-' + updateInfo.latestVersion + '-' + stamp + '.zip');
    var stageDir = nodes.path.join(tmpRoot, 'tm-update-stage-' + stamp);
    var backupDir = nodes.path.join(tmpRoot, 'tm-update-backup-' + stamp);

    var progressCb = typeof onProgress === 'function' ? onProgress : function () {};
    progressCb(0, 'Updating 0%...');

    function cleanupZip() {
      try { if (nodes.fs.existsSync(zipPath)) nodes.fs.unlinkSync(zipPath); } catch (eCz) {}
    }

    function extractAndInstall() {
      try {
        ensureDirSync(stageDir, nodes.fs, nodes.path);
      } catch (eDir) {
        cleanupZip();
        onDone({ ok: false, error: 'Could not create staging directory' });
        return;
      }
      progressCb(100, 'Extracting...');
      extractZip(zipPath, stageDir, nodes, function (exRes) {
        if (!exRes || !exRes.ok) {
          try { removeDirRecursiveSync(stageDir, nodes.fs, nodes.path); } catch (e0) {}
          cleanupZip();
          onDone({ ok: false, error: (exRes && exRes.error) || 'Extraction failed' });
          return;
        }

        var backupCreated = false;
        try {
          var srcRoot = resolveExtractedRoot(stageDir, nodes.fs, nodes.path);
          if (!nodes.fs.existsSync(nodes.path.join(srcRoot, 'index.html'))) {
            throw new Error('Update archive is missing index.html');
          }
          var stagedManifestVer = '';
          try {
            var smPath = nodes.path.join(srcRoot, 'CSXS', 'manifest.xml');
            if (nodes.fs.existsSync(smPath)) {
              var sXml = nodes.fs.readFileSync(smPath, 'utf8');
              var sMatch = String(sXml).match(/ExtensionBundleVersion="([^"]+)"/);
              if (sMatch) stagedManifestVer = sMatch[1];
            }
          } catch (eSm) {}
          var verMismatch = !!(
            stagedManifestVer &&
            compareSemVer(stagedManifestVer, updateInfo.latestVersion) < 0
          );
          copyDirRecursiveSync(extDir, backupDir, nodes.fs, nodes.path, '');
          backupCreated = true;

          copyDirPreservingUserPresets(srcRoot, extDir, nodes.fs, nodes.path);

          if (!nodes.fs.existsSync(nodes.path.join(extDir, 'index.html'))) {
            throw new Error('Post-update verification failed: index.html missing');
          }

          try { removeDirRecursiveSync(stageDir, nodes.fs, nodes.path); } catch (eC1) {}
          cleanupZip();
          try { removeDirRecursiveSync(backupDir, nodes.fs, nodes.path); } catch (eC3) {}

          // Prevent infinite re-prompting if a release zip shipped a stale manifest version or CEP caches it briefly.
          setDismissedVersion(updateInfo.latestVersion);

          onDone({
            ok: true,
            version: updateInfo.latestVersion,
            manifestVersion: stagedManifestVer || updateInfo.latestVersion,
            versionMismatch: verMismatch,
            message: verMismatch
              ? 'Installed v' + updateInfo.latestVersion + ' (archive manifest reported v' + stagedManifestVer + ') — Reloading...'
              : 'Updated to v' + updateInfo.latestVersion + ' — Reloading...'
          });
        } catch (eApply) {
          var restored = false;
          if (backupCreated) {
            try {
              copyDirRecursiveSync(backupDir, extDir, nodes.fs, nodes.path, '');
              restored = true;
            } catch (eRb) {}
          }
          try { removeDirRecursiveSync(stageDir, nodes.fs, nodes.path); } catch (eC4) {}
          cleanupZip();
          onDone({
            ok: false,
            restored: restored,
            error: String((eApply && eApply.message) || eApply || 'Update failed')
          });
        }
      });
    }

    downloadFileWithProgress(
      updateInfo.zipAsset.browser_download_url,
      zipPath,
      nodes,
      function (pct) {
        progressCb(pct, 'Updating ' + pct + '%...');
      },
      function (dlRes) {
        if (!dlRes || !dlRes.ok) {
          cleanupZip();
          onDone({ ok: false, error: (dlRes && dlRes.error) || 'Download failed' });
          return;
        }
        if (hasChecksum || requireChecksum) {
          progressCb(100, 'Verifying checksum...');
          verifyZipChecksum(zipPath, updateInfo, nodes, function (chkRes) {
            if (!chkRes || !chkRes.ok) {
              cleanupZip();
              onDone({
                ok: false,
                checksumMismatch: !!(chkRes && chkRes.mismatch),
                expectedSha256: (chkRes && chkRes.expected) || '',
                actualSha256: (chkRes && chkRes.actual) || '',
                error: (chkRes && chkRes.error) || 'SHA-256 checksum verification failed.'
              });
              return;
            }
            extractAndInstall();
          });
          return;
        }
        extractAndInstall();
      }
    );
  }

  function checkForUpdates(opts, cb) {
    var options = opts || {};
    var done = typeof cb === 'function' ? cb : function () {};
    var owner = options.repoOwner || CONFIG.repoOwner;
    var name = options.repoName || CONFIG.repoName;
    var manual = !!options.manual;

    if (isPlaceholderRepo(owner, name)) {
      done({
        ok: false,
        configured: false,
        hasUpdate: false,
        offline: false,
        error: manual ? 'Set repoOwner in js/services/updater.js to check GitHub releases.' : ''
      });
      return;
    }

    var currentVersion = getCurrentVersion(options);
    var useCache = !manual && !options.ignoreCache && !options.fetchFn;
    if (useCache) {
      var cached = readCachedCheck(currentVersion);
      if (cached) {
        if (cached.hasUpdate && cached.latestVersion && getDismissedVersion() === cached.latestVersion && !options.ignoreDismissed) {
          cached = Object.assign({}, cached, { dismissed: true });
        }
        done(Object.assign({}, cached, { cached: true }));
        return;
      }
    }

    if (!options.fetchFn && inFlightChecks) {
      inFlightChecks.push(done);
      return;
    }
    var notifyAll = function (payload) {
      if (options.fetchFn) {
        done(payload);
        return;
      }
      var list = inFlightChecks || [done];
      inFlightChecks = null;
      for (var ci = 0; ci < list.length; ci++) {
        try { list[ci](payload); } catch (eCb) {}
      }
    };
    if (!options.fetchFn) {
      inFlightChecks = [done];
    }

    fetchLatestRelease(owner, name, options, function (res) {
      if (!res || !res.ok || !res.data) {
        var failObj = {
          ok: false,
          configured: true,
          offline: !!(res && res.offline),
          hasUpdate: false,
          currentVersion: currentVersion,
          error: (res && res.error) || 'Could not reach GitHub releases'
        };
        if (!options.fetchFn && failObj.offline) writeCachedCheck(currentVersion, failObj);
        notifyAll(failObj);
        return;
      }

      var release = res.data;
      var latestParsed = parseSemVer(release.tag_name || release.name);
      if (!latestParsed) {
        notifyAll({
          ok: false,
          configured: true,
          offline: false,
          hasUpdate: false,
          currentVersion: currentVersion,
          error: 'Latest release tag is not valid SemVer'
        });
        return;
      }

      var cmp = compareSemVer(currentVersion, latestParsed.core);
      if (cmp >= 0) {
        var upToDate = {
          ok: true,
          configured: true,
          hasUpdate: false,
          currentVersion: currentVersion,
          latestVersion: latestParsed.core
        };
        if (!options.fetchFn) writeCachedCheck(currentVersion, upToDate);
        notifyAll(upToDate);
        return;
      }

      var dismissed = options.ignoreDismissed || manual ? '' : getDismissedVersion();
      if (dismissed && dismissed === latestParsed.core) {
        var disObj = {
          ok: true,
          configured: true,
          hasUpdate: true,
          dismissed: true,
          currentVersion: currentVersion,
          latestVersion: latestParsed.core
        };
        if (!options.fetchFn) writeCachedCheck(currentVersion, disObj);
        notifyAll(disObj);
        return;
      }

      var info = classifyUpdate(currentVersion, latestParsed.core, release, options);
      info.ok = true;
      info.configured = true;
      info.hasUpdate = true;
      info.currentVersion = currentVersion;
      info.latestVersion = latestParsed.core;
      info.dismissed = false;
      if (!options.fetchFn) writeCachedCheck(currentVersion, info);
      notifyAll(info);
    });
  }

  function hideBanner() {
    var banner = el('tm-update-banner');
    if (!banner) return;
    banner.classList.remove('is-open');
    if (bannerHideTimer) global.clearTimeout(bannerHideTimer);
    bannerHideTimer = global.setTimeout(function () {
      if (!banner.classList.contains('is-open')) {
        banner.hidden = true;
      }
    }, 220);
  }

  function setBannerProgress(pct, labelText) {
    var progWrap = el('tm-update-progress');
    var progFill = el('tm-update-progress-fill');
    var progLbl = el('tm-update-progress-label');
    var actBtn = el('tm-update-action');
    var laterBtn = el('tm-update-later');
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    if (progWrap) progWrap.hidden = false;
    if (progFill) progFill.style.width = clamped + '%';
    if (progLbl) progLbl.textContent = labelText || ('Updating ' + Math.round(clamped) + '%...');
    if (actBtn) {
      if (clamped >= 100) {
        actBtn.disabled = false;
        actBtn.textContent = 'Reload Panel';
        actBtn.setAttribute('data-mode', 'reload');
      } else {
        if (!actBtn.getAttribute('data-prev-label')) {
          actBtn.setAttribute('data-prev-label', actBtn.textContent || 'Update Now');
        }
        actBtn.disabled = true;
        actBtn.textContent = 'Updating...';
      }
    }
    if (laterBtn) {
      laterBtn.hidden = true;
      laterBtn.disabled = true;
    }
  }

  function resetBannerProgress() {
    var progWrap = el('tm-update-progress');
    var progFill = el('tm-update-progress-fill');
    var progLbl = el('tm-update-progress-label');
    var actBtn = el('tm-update-action');
    var laterBtn = el('tm-update-later');
    if (progWrap) progWrap.hidden = true;
    if (progFill) progFill.style.width = '0%';
    if (progLbl) progLbl.textContent = '';
    if (actBtn) {
      actBtn.disabled = false;
      var prev = actBtn.getAttribute('data-prev-label');
      if (prev) {
        actBtn.textContent = prev;
        actBtn.removeAttribute('data-prev-label');
      }
    }
    if (laterBtn) {
      laterBtn.hidden = false;
      laterBtn.disabled = false;
    }
  }

  function showBanner(info) {
    var banner = el('tm-update-banner');
    if (!banner || !info) return;
    activeUpdate = info;
    if (bannerHideTimer) {
      global.clearTimeout(bannerHideTimer);
      bannerHideTimer = null;
    }

    var badgeEl = el('tm-update-badge');
    if (badgeEl) {
      badgeEl.textContent = info.badgeLabel || 'UPDATE';
      badgeEl.className = 'tm-update-badge is-' + (info.updateType || 'bugfix');
    }
    var diffEl = el('tm-update-diff');
    if (diffEl) {
      diffEl.textContent = 'v' + info.currentVersion + ' \u2192 v' + info.latestVersion;
    }
    var sumEl = el('tm-update-summary');
    if (sumEl) {
      sumEl.textContent = info.summary || 'A new version is available.';
    }
    var detToggle = el('tm-update-details-toggle');
    var detBox = el('tm-update-details');
    if (detBox) {
      detBox.textContent = '';
      var items = info.details || [];
      if (items.length && typeof document.createElement === 'function') {
        var ul = document.createElement('ul');
        ul.className = 'tm-update-notes-list';
        for (var i = 0; i < items.length; i++) {
          var li = document.createElement('li');
          li.textContent = items[i];
          ul.appendChild(li);
        }
        detBox.appendChild(ul);
      } else if (info.fullChangelog) {
        detBox.textContent = info.fullChangelog;
      }
      detBox.hidden = true;
      if (detToggle) {
        detToggle.hidden = !(items.length || info.fullChangelog);
        detToggle.setAttribute('aria-expanded', 'false');
        detToggle.textContent = "What's new";
      }
    }

    var nodes = getNodeModules();
    var extDir = getExtensionDir();
    var hasZxp = !!(info.zxpAsset && info.zxpAsset.browser_download_url);
    var hasChecksum = !!(
      info.expectedSha256 ||
      (info.sha256Asset && info.sha256Asset.browser_download_url)
    );
    var canAutoUpdate = !!(
      !hasZxp &&
      CONFIG.allowUnsignedZipAutoUpdate &&
      nodes &&
      extDir &&
      isDirWritable(extDir, nodes.fs) &&
      !info.requiresRestart &&
      info.zipAsset &&
      info.zipAsset.browser_download_url &&
      (!CONFIG.requireChecksum || hasChecksum)
    );
    var actBtn = el('tm-update-action');
    if (actBtn) {
      actBtn.textContent = hasZxp
        ? 'Download Signed ZXP'
        : (canAutoUpdate ? 'Update Now' : 'Download Release');
      actBtn.setAttribute('data-mode', canAutoUpdate ? 'auto' : 'download');
    }

    resetBannerProgress();
    banner.hidden = false;
    var reveal = function () {
      banner.classList.add('is-open');
    };
    if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(reveal);
    } else {
      reveal();
    }
  }

  function handleActionClick() {
    var actBtn = el('tm-update-action');
    var mode = actBtn ? actBtn.getAttribute('data-mode') : 'download';
    if (mode === 'reload') {
      if (global.location && typeof global.location.reload === 'function') {
        global.location.reload();
      }
      return;
    }
    if (!activeUpdate || isUpdating) return;
    if (mode !== 'auto') {
      openReleaseUrl(activeUpdate.releaseUrl);
      return;
    }

    isUpdating = true;
    performUpdate(
      activeUpdate,
      {},
      function (pct, lbl) {
        setBannerProgress(pct, lbl);
      },
      function (res) {
        isUpdating = false;
        if (res && res.fallbackBrowser) {
          resetBannerProgress();
          if (res.error) {
            callbacks.onToast(res.error + ' Opening Releases page for manual download.', true);
          }
          openReleaseUrl(res.releaseUrl || activeUpdate.releaseUrl);
          return;
        }
        if (res && res.ok) {
          setBannerProgress(100, res.message || ('Updated to v' + res.version + ' — Ready to reload'));
          callbacks.onToast(res.message || ('Updated to v' + res.version + ' — Click Reload Panel'), false);
        } else {
          resetBannerProgress();
          var errMsg = (res && res.error ? res.error : 'Update failed.') +
            (res && res.restored ? ' Backup restored.' : '');
          callbacks.onToast(errMsg + ' Use Download Release to update manually.', true);
          if (actBtn) {
            actBtn.textContent = 'Download Release';
            actBtn.setAttribute('data-mode', 'download');
          }
        }
      }
    );
  }

  function bindUI() {
    var dismissBtn = el('tm-update-dismiss');
    if (dismissBtn && !dismissBtn._tmBound) {
      dismissBtn._tmBound = true;
      dismissBtn.addEventListener('click', function () {
        if (activeUpdate && activeUpdate.latestVersion) {
          setDismissedVersion(activeUpdate.latestVersion);
        }
        hideBanner();
      });
    }
    var laterBtn = el('tm-update-later');
    if (laterBtn && !laterBtn._tmBound) {
      laterBtn._tmBound = true;
      laterBtn.addEventListener('click', function () {
        if (activeUpdate && activeUpdate.latestVersion) {
          setDismissedVersion(activeUpdate.latestVersion);
        }
        hideBanner();
      });
    }
    var detToggle = el('tm-update-details-toggle');
    var detBox = el('tm-update-details');
    if (detToggle && detBox && !detToggle._tmBound) {
      detToggle._tmBound = true;
      detToggle.addEventListener('click', function () {
        var nextHidden = !detBox.hidden;
        detBox.hidden = nextHidden;
        detToggle.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
        detToggle.textContent = nextHidden ? "What's new" : 'Hide details';
      });
    }
    var actBtn = el('tm-update-action');
    if (actBtn && !actBtn._tmBound) {
      actBtn._tmBound = true;
      actBtn.addEventListener('click', handleActionClick);
    }
    var checkBtn = el('tm-btn-check-updates');
    if (checkBtn && !checkBtn._tmBound) {
      checkBtn._tmBound = true;
      checkBtn.addEventListener('click', function () {
        checkBtn.disabled = true;
        var origText = checkBtn.textContent;
        checkBtn.textContent = 'Checking...';
        checkForUpdates({ manual: true }, function (res) {
          checkBtn.disabled = false;
          checkBtn.textContent = origText;
          if (res && res.hasUpdate) {
            showBanner(res);
          } else if (res && res.ok) {
            callbacks.onToast('You are up to date (v' + res.currentVersion + ').', false);
          } else {
            callbacks.onToast((res && res.error) || 'Could not check for updates (offline).', true);
          }
        });
      });
    }
  }

  var api = {
    CONFIG: CONFIG,
    BADGE_META: BADGE_META,
    configure: function (cfg) {
      if (!cfg) return;
      for (var k in cfg) {
        if (Object.prototype.hasOwnProperty.call(cfg, k)) {
          CONFIG[k] = cfg[k];
        }
      }
    },
    parseSemVer: parseSemVer,
    compareSemVer: compareSemVer,
    parseSha256Text: parseSha256Text,
    verifyFileChecksum: verifyFileChecksum,
    verifyZipChecksum: verifyZipChecksum,
    downloadAndVerifyZxp: downloadAndVerifyZxp,
    classifyUpdate: classifyUpdate,
    extractReleaseNotes: extractReleaseNotes,
    getCurrentVersion: getCurrentVersion,
    isDirWritable: isDirWritable,
    copyDirPreservingUserPresets: copyDirPreservingUserPresets,
    checkForUpdates: checkForUpdates,
    performUpdate: performUpdate,
    showBanner: showBanner,
    hideBanner: hideBanner,
    setBannerProgress: setBannerProgress,
    resetBannerProgress: resetBannerProgress,
    openReleaseUrl: openReleaseUrl,
    init: function (opts) {
      if (opts && typeof opts.onToast === 'function') {
        callbacks.onToast = opts.onToast;
      }
      bindUI();
      var isDemoMode = !!(
        global.location &&
        /[?&]demo=1(?:&|$)/.test(String(global.location.search || ''))
      );
      if (!(opts && opts.skipAutoCheck) && !isDemoMode) {
        var delayMs = (opts && typeof opts.autoCheckDelayMs === 'number') ? opts.autoCheckDelayMs : 2800;
        if (autoCheckTimer) global.clearTimeout(autoCheckTimer);
        var kickCheck = function () {
          autoCheckTimer = null;
          checkForUpdates({ manual: false }, function (res) {
            if (res && res.hasUpdate && !res.dismissed) {
              showBanner(res);
            }
          });
        };
        if (delayMs > 0) {
          autoCheckTimer = global.setTimeout(function () {
            if (typeof global.requestIdleCallback === 'function') {
              global.requestIdleCallback(kickCheck, { timeout: 1500 });
            } else {
              kickCheck();
            }
          }, delayMs);
        } else {
          kickCheck();
        }
      }
    }
  };

  TM.updater = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : global);
