(function (global) {
  'use strict';

  var TM = (global.TM = global.TM || {});
  var FONT_EXT = /\.(ttf|otf|ttc|otc)$/i;
  var PLUGIN_EXT = /\.(aex|prm|ofx|plugin|blaceplugin)$/i;

  function getNodeRequire() {
    if (global.cep_node && typeof global.cep_node.require === 'function') {
      return global.cep_node.require;
    }
    if (typeof global.require === 'function') {
      return global.require;
    }
    return null;
  }

  function isLiveCEP() {
    try {
      if (global.location && /[?&]demo=1\b/.test(String(global.location.search || ''))) {
        return false;
      }
      return !!(TM.host && typeof TM.host.isCEP === 'function' && TM.host.isCEP());
    } catch (e) {
      return false;
    }
  }

  function readUtf16BE(buf, off, len) {
    var out = '';
    var end = Math.min(buf.length, off + len);
    for (var i = off; i + 1 < end; i += 2) {
      var code = buf.readUInt16BE(i);
      if (code >= 32) out += String.fromCharCode(code);
    }
    return out.trim();
  }

  function readLatin1(buf, off, len) {
    var end = Math.min(buf.length, off + len);
    var out = '';
    for (var i = off; i < end; i++) {
      var code = buf[i];
      if (code >= 32 && code < 127) out += String.fromCharCode(code);
    }
    return out.trim();
  }

  function parseSfntAt(fsMod, fd, sfntOffset, filePath, sourceCode) {
    var sh = Buffer.alloc(12);
    if (fsMod.readSync(fd, sh, 0, 12, sfntOffset) < 12) return null;
    var numTables = sh.readUInt16BE(4);
    if (!numTables || numTables > 128) return null;

    var tbl = Buffer.alloc(numTables * 16);
    if (fsMod.readSync(fd, tbl, 0, tbl.length, sfntOffset + 12) < tbl.length) return null;

    var nameOff = 0;
    var nameLen = 0;
    for (var i = 0; i < numTables; i++) {
      if (tbl.toString('ascii', i * 16, i * 16 + 4) === 'name') {
        nameOff = tbl.readUInt32BE(i * 16 + 8);
        nameLen = tbl.readUInt32BE(i * 16 + 12);
        break;
      }
    }
    if (!nameOff || nameLen < 6 || nameLen > 524288) return null;

    var nb = Buffer.alloc(nameLen);
    if (fsMod.readSync(fd, nb, 0, nameLen, nameOff) < 6) return null;
    var count = nb.readUInt16BE(2);
    var strStart = nb.readUInt16BE(4);

    var picked = {};
    for (var r = 0; r < count; r++) {
      var rec = 6 + r * 12;
      if (rec + 12 > nb.length) break;
      var plat = nb.readUInt16BE(rec);
      var lang = nb.readUInt16BE(rec + 4);
      var id = nb.readUInt16BE(rec + 6);
      if (id !== 1 && id !== 2 && id !== 6 && id !== 16 && id !== 17) continue;
      var len = nb.readUInt16BE(rec + 8);
      var sOff = strStart + nb.readUInt16BE(rec + 10);
      if (sOff + len > nb.length || len === 0) continue;
      var val = (plat === 0 || plat === 3) ? readUtf16BE(nb, sOff, len) : readLatin1(nb, sOff, len);
      if (!val) continue;
      var prio = (plat === 3 ? 4 : plat === 0 ? 3 : 1) + (lang === 0x0409 || lang === 0 ? 2 : 0);
      if (!picked[id] || prio > picked[id].prio) picked[id] = { val: val, prio: prio };
    }

    var family = (picked[16] && picked[16].val) || (picked[1] && picked[1].val) || '';
    var style = (picked[17] && picked[17].val) || (picked[2] && picked[2].val) || 'Regular';
    var psName = (picked[6] && picked[6].val) || family.replace(/\s+/g, '');
    if (!family || !psName) return null;
    return [family, style, psName, sourceCode, String(filePath).replace(/\\/g, '/')];
  }

  function parseFontFile(fsMod, filePath, sourceCode) {
    var fd;
    var results = [];
    try {
      fd = fsMod.openSync(filePath, 'r');
      var h = Buffer.alloc(12);
      if (fsMod.readSync(fd, h, 0, 12, 0) < 12) return results;
      var sig = h.toString('ascii', 0, 4);
      var sigU32 = h.readUInt32BE(0);
      if (sig === 'ttcf') {
        var count = Math.min(h.readUInt32BE(8), 16);
        var offs = Buffer.alloc(count * 4);
        if (fsMod.readSync(fd, offs, 0, count * 4, 12) === count * 4) {
          for (var i = 0; i < count; i++) {
            var item = parseSfntAt(fsMod, fd, offs.readUInt32BE(i * 4), filePath, sourceCode);
            if (item) results.push(item);
          }
        }
      } else if (sigU32 === 0x00010000 || sig === 'OTTO' || sig === 'true') {
        var one = parseSfntAt(fsMod, fd, 0, filePath, sourceCode);
        if (one) results.push(one);
      }
    } catch (e) {
      // Skip unreadable or unsupported font files
    } finally {
      if (fd !== undefined) {
        try { fsMod.closeSync(fd); } catch (e2) {}
      }
    }
    return results;
  }

  function walkFiles(fsMod, pathMod, dir, extRe, maxFiles, maxDepth, out, depth) {
    if (!dir || depth > maxDepth || out.length >= maxFiles) return;
    var exists = false;
    try { exists = fsMod.existsSync(dir); } catch (e0) { return; }
    if (!exists) return;
    var entries = [];
    try { entries = fsMod.readdirSync(dir, { withFileTypes: true }); } catch (e1) { return; }
    for (var i = 0; i < entries.length && out.length < maxFiles; i++) {
      var ent = entries[i];
      var full = pathMod.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (/^(resources|mochaui|python|lib|xml|help|documentation|licenses)$/i.test(ent.name)) continue;
        walkFiles(fsMod, pathMod, full, extRe, maxFiles, maxDepth, out, depth + 1);
      } else if (extRe.test(ent.name)) {
        out.push(full);
      }
    }
  }

  function getFontTargets(osMod, pathMod) {
    var platform = osMod.platform();
    var home = osMod.homedir ? osMod.homedir() : '';
    var env = (global.process && global.process.env) || {};
    if (platform === 'win32') {
      var windir = env.WINDIR || env.SystemRoot || 'C:\\Windows';
      var localApp = env.LOCALAPPDATA || '';
      var appData = env.APPDATA || '';
      var progFiles = env.ProgramFiles || 'C:\\Program Files';
      return [
        { dir: localApp ? pathMod.join(localApp, 'Microsoft', 'Windows', 'Fonts') : '', code: 'u' },
        { dir: localApp ? pathMod.join(localApp, 'Adobe', 'CoreSync', 'plugins', 'livetype') : '', code: 'a' },
        { dir: appData ? pathMod.join(appData, 'Adobe', 'CoreSync', 'plugins', 'livetype') : '', code: 'a' },
        { dir: pathMod.join(progFiles, 'Common Files', 'Adobe', 'Fonts'), code: 'a' },
        { dir: pathMod.join(windir, 'Fonts'), code: 's' }
      ];
    }
    if (platform === 'darwin') {
      return [
        { dir: home ? pathMod.join(home, 'Library', 'Fonts') : '', code: 'u' },
        { dir: home ? pathMod.join(home, 'Library', 'Application Support', 'Adobe', 'CoreSync', 'plugins', 'livetype') : '', code: 'a' },
        { dir: '/Library/Application Support/Adobe/Fonts', code: 'a' },
        { dir: '/Library/Fonts', code: 's' },
        { dir: '/System/Library/Fonts', code: 's' }
      ];
    }
    return [];
  }

  function getMediaCoreDir(osMod, pathMod) {
    var platform = osMod.platform();
    var env = (global.process && global.process.env) || {};
    if (platform === 'win32') {
      var progFiles = env.ProgramFiles || 'C:\\Program Files';
      return pathMod.join(progFiles, 'Adobe', 'Common', 'Plug-ins', '7.0', 'MediaCore');
    }
    if (platform === 'darwin') {
      return '/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore';
    }
    return '';
  }

  function scanFonts(req) {
    var fsMod = req('fs');
    var pathMod = req('path');
    var osMod = req('os');
    if (typeof Buffer === 'undefined') return null;

    var targets = getFontTargets(osMod, pathMod);
    var seen = {};
    var list = [];
    for (var t = 0; t < targets.length; t++) {
      if (!targets[t].dir) continue;
      var files = [];
      walkFiles(fsMod, pathMod, targets[t].dir, FONT_EXT, 2500, 4, files, 0);
      for (var i = 0; i < files.length; i++) {
        var parsed = parseFontFile(fsMod, files[i], targets[t].code);
        for (var j = 0; j < parsed.length; j++) {
          var row = parsed[j];
          var key = String(row[2] || '').toLowerCase();
          if (key && !seen[key]) {
            seen[key] = true;
            list.push(row);
          }
        }
      }
    }
    if (!list.length) return null;
    var rank = { u: 0, a: 1, s: 2 };
    list.sort(function (a, b) {
      if (rank[a[3]] !== rank[b[3]]) return rank[a[3]] - rank[b[3]];
      var fc = String(a[0]).localeCompare(String(b[0]));
      return fc !== 0 ? fc : String(a[1]).localeCompare(String(b[1]));
    });
    return list;
  }

  function scanMediaCorePlugins(req) {
    var fsMod = req('fs');
    var pathMod = req('path');
    var osMod = req('os');
    var mcDir = getMediaCoreDir(osMod, pathMod);
    var thirdParty = [];
    var vendorDefs = [
      { id: 'sapphire', name: 'Boris FX Sapphire', vendor: 'Boris FX', dir: 'BorisFX/Sapphire Plug-ins', compat: 'PPRO+AEFT', gpu: 'Optional / OpenCL-CUDA' },
      { id: 'continuum', name: 'Boris FX Continuum', vendor: 'Boris FX', dir: 'Continuum Plug-ins', compat: 'PPRO+AEFT', gpu: 'Mixed CPU/GPU' },
      { id: 'mochpro', name: 'Boris FX Mocha Pro', vendor: 'Boris FX', dir: 'BorisFX/MochaPro2023', compat: 'PPRO+AEFT', gpu: 'Custom UI / Planar Tracker' },
      { id: 'filmimpact', name: 'Film Impact', vendor: 'Film Impact', dir: 'Film Impact', compat: 'PPRO', gpu: 'GPU Accelerated Transitions' },
      { id: 'revision', name: 'RE:VisionFX', vendor: 'RE:Vision Effects', dir: 'REVisionEffects', compat: 'PPRO+AEFT', gpu: 'Mixed CPU/GPU' }
    ];

    if (mcDir && fsMod.existsSync(mcDir)) {
      for (var i = 0; i < vendorDefs.length; i++) {
        var def = vendorDefs[i];
        var full = pathMod.join(mcDir, def.dir);
        if (!fsMod.existsSync(full)) continue;
        var files = [];
        walkFiles(fsMod, pathMod, full, PLUGIN_EXT, 600, 3, files, 0);
        if (!files.length) continue;
        var names = [];
        var seen = {};
        for (var j = 0; j < files.length; j++) {
          var clean = pathMod.basename(files[j])
            .replace(/\.(aex|prm|ofx|plugin|blaceplugin)$/i, '')
            .replace(/^AEFilter/, '')
            .replace(/_64$/i, '')
            .replace(/_/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (clean && !seen[clean]) {
            seen[clean] = true;
            names.push(clean);
          }
        }
        names.sort();
        thirdParty.push({
          id: def.id,
          name: def.name,
          vendor: def.vendor,
          version: '',
          binaryCount: files.length,
          totalUnique: names.length,
          items: names,
          status: def.id === 'mochpro' ? 'Manual Application Required' : 'Detected on Disk',
          hosts: def.compat,
          gpu: def.gpu,
          location: full.replace(/\\/g, '/')
        });
      }
    }

    return {
      scannedAt: new Date().toISOString(),
      paths: {
        mediacore: (mcDir && fsMod.existsSync(mcDir)) ? mcDir.replace(/\\/g, '/') : ''
      },
      installedSuites: {},
      native: (global.TM_INVENTORY && global.TM_INVENTORY.native) || { PPRO: [], AEFT: [] },
      thirdParty: thirdParty,
      extensions: [],
      presets: (global.TM_INVENTORY && global.TM_INVENTORY.presets) || {
        aeTotal: 0, aeGroups: [], pproTotal: 0, pproFiles: [], mogrtTotal: 0, mogrtGroups: []
      }
    };
  }

  var CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var scanInFlight = false;
  var VENDOR_DEFS = [
    { id: 'sapphire', name: 'Boris FX Sapphire', vendor: 'Boris FX', dir: 'BorisFX/Sapphire Plug-ins', compat: 'PPRO+AEFT', gpu: 'Optional / OpenCL-CUDA' },
    { id: 'continuum', name: 'Boris FX Continuum', vendor: 'Boris FX', dir: 'Continuum Plug-ins', compat: 'PPRO+AEFT', gpu: 'Mixed CPU/GPU' },
    { id: 'mochpro', name: 'Boris FX Mocha Pro', vendor: 'Boris FX', dir: 'BorisFX/MochaPro2023', compat: 'PPRO+AEFT', gpu: 'Custom UI / Planar Tracker' },
    { id: 'filmimpact', name: 'Film Impact', vendor: 'Film Impact', dir: 'Film Impact', compat: 'PPRO', gpu: 'GPU Accelerated Transitions' },
    { id: 'revision', name: 'RE:VisionFX', vendor: 'RE:Vision Effects', dir: 'REVisionEffects', compat: 'PPRO+AEFT', gpu: 'Mixed CPU/GPU' }
  ];

  function getInventoryCachePath() {
    if (TM.prefs && typeof TM.prefs.getCacheFilePath === 'function') {
      return TM.prefs.getCacheFilePath('inventory-cache.json');
    }
    return '';
  }

  function ensureDirSync(dirPath, fsMod, pathMod) {
    if (!dirPath || fsMod.existsSync(dirPath)) return;
    var parent = pathMod.dirname(dirPath);
    if (parent && parent !== dirPath && !fsMod.existsSync(parent)) ensureDirSync(parent, fsMod, pathMod);
    fsMod.mkdirSync(dirPath);
  }

  function collectDirSignature(fsMod, pathMod, osMod) {
    var fontTargets = getFontTargets(osMod, pathMod);
    var mcDir = getMediaCoreDir(osMod, pathMod);
    var dirs = [];
    var i;
    for (i = 0; i < fontTargets.length; i++) {
      if (fontTargets[i].dir) dirs.push(fontTargets[i].dir);
    }
    if (mcDir) {
      dirs.push(mcDir);
      for (i = 0; i < VENDOR_DEFS.length; i++) {
        dirs.push(pathMod.join(mcDir, VENDOR_DEFS[i].dir));
      }
    }
    var sigParts = [];
    for (i = 0; i < dirs.length; i++) {
      try {
        var st = fsMod.statSync(dirs[i]);
        sigParts.push(dirs[i] + ':' + Math.round(st.mtimeMs || 0));
      } catch (eSt) {
        sigParts.push(dirs[i] + ':0');
      }
    }
    return sigParts.join('|');
  }

  function readCache(fsMod, cachePath, expectedSig) {
    if (!cachePath) return null;
    try {
      if (!fsMod.existsSync(cachePath)) return null;
      var parsed = JSON.parse(fsMod.readFileSync(cachePath, 'utf8'));
      if (!parsed || typeof parsed !== 'object') return null;
      if ((Date.now() - Number(parsed.cachedAt || 0)) > CACHE_TTL_MS) return null;
      if (expectedSig && parsed.dirSignature !== expectedSig) return null;
      return parsed;
    } catch (eC) {
      return null;
    }
  }

  function writeCacheAtomic(fsMod, pathMod, cachePath, payload) {
    if (!cachePath) return;
    try {
      ensureDirSync(pathMod.dirname(cachePath), fsMod, pathMod);
      var tmp = cachePath + '.tmp.' + Math.floor(Math.random() * 1e6);
      fsMod.writeFileSync(tmp, JSON.stringify(payload), 'utf8');
      try {
        fsMod.renameSync(tmp, cachePath);
      } catch (eRen) {
        if (fsMod.existsSync(cachePath)) fsMod.unlinkSync(cachePath);
        fsMod.renameSync(tmp, cachePath);
      }
    } catch (eW) {}
  }

  function applyInventoryResults(fonts, inv) {
    var fontsCount = 0;
    var pluginGroups = 0;
    if (fonts && fonts.length) {
      global.TM_SYSTEM_FONTS = fonts;
      fontsCount = fonts.length;
    }
    if (inv) {
      global.TM_INVENTORY = inv;
      pluginGroups = (inv.thirdParty && inv.thirdParty.length) || 0;
      if (TM.pluginDiscovery && typeof TM.pluginDiscovery.loadDiskInventory === 'function') {
        TM.pluginDiscovery.loadDiskInventory(inv);
      }
    }
    return { fontsCount: fontsCount, pluginGroups: pluginGroups };
  }

  function runScan(options) {
    options = options || {};
    var req = options.requireFn || getNodeRequire();
    if (!req) return { ok: false, reason: 'no_node' };
    if (!options.force && !isLiveCEP()) return { ok: false, reason: 'not_cep' };

    var fonts = null;
    var inv = null;
    try { fonts = scanFonts(req); } catch (eFonts) {}
    try { inv = scanMediaCorePlugins(req); } catch (eInv) {}
    var counts = applyInventoryResults(fonts, inv);

    if (typeof options.onComplete === 'function') {
      options.onComplete({ ok: true, cached: false, fontsCount: counts.fontsCount, pluginGroups: counts.pluginGroups });
    }
    return { ok: true, cached: false, fontsCount: counts.fontsCount, pluginGroups: counts.pluginGroups };
  }

  // Non-blocking incremental async scan (yields to CEF UI thread every chunk; uses persistent mtime cache).
  function runScanAsync(options, cb) {
    options = options || {};
    var done = typeof cb === 'function' ? cb : function () {};
    var req = options.requireFn || getNodeRequire();
    if (!req) { done({ ok: false, reason: 'no_node' }); return; }
    if (!options.force && !isLiveCEP()) { done({ ok: false, reason: 'not_cep' }); return; }
    if (scanInFlight) { done({ ok: false, reason: 'scan_in_flight' }); return; }
    scanInFlight = true;

    var tStart = (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now();
    var fsMod, pathMod, osMod;
    try {
      fsMod = req('fs');
      pathMod = req('path');
      osMod = req('os');
    } catch (eMod) {
      scanInFlight = false;
      done({ ok: false, reason: 'missing_modules' });
      return;
    }

    var cachePath = options.cachePath !== undefined ? options.cachePath : getInventoryCachePath();
    var dirSig = collectDirSignature(fsMod, pathMod, osMod);
    if (!options.force) {
      var cached = readCache(fsMod, cachePath, dirSig);
      if (cached && cached.inventory) {
        var cCounts = applyInventoryResults(cached.fonts || null, cached.inventory);
        scanInFlight = false;
        var cMs = ((global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now()) - tStart;
        global.__tmPerf = global.__tmPerf || {};
        global.__tmPerf.scanMs = Math.round(cMs * 10) / 10;
        global.__tmPerf.scanCached = true;
        done({ ok: true, cached: true, scanMs: global.__tmPerf.scanMs, fontsCount: cCounts.fontsCount, pluginGroups: cCounts.pluginGroups });
        return;
      }
    }

    var fontTargets = getFontTargets(osMod, pathMod);
    var workDirs = [];
    for (var t = 0; t < fontTargets.length; t++) {
      if (fontTargets[t].dir) workDirs.push({ dir: fontTargets[t].dir, code: fontTargets[t].code, depth: 0 });
    }
    var fontFiles = [];
    var seenFonts = {};
    var fontRows = [];
    var fileIdx = 0;
    var fsp = fsMod.promises || null;

    function finishPluginsAndDone() {
      var inv = null;
      try { inv = scanMediaCorePlugins(req); } catch (eP) {}
      var rank = { u: 0, a: 1, s: 2 };
      fontRows.sort(function (a, b) {
        if (rank[a[3]] !== rank[b[3]]) return rank[a[3]] - rank[b[3]];
        var fc = String(a[0]).localeCompare(String(b[0]));
        return fc !== 0 ? fc : String(a[1]).localeCompare(String(b[1]));
      });
      var finalFonts = fontRows.length ? fontRows : null;
      var counts = applyInventoryResults(finalFonts, inv);
      if (cachePath && inv) {
        writeCacheAtomic(fsMod, pathMod, cachePath, {
          cachedAt: Date.now(),
          dirSignature: dirSig,
          fonts: finalFonts || [],
          inventory: inv
        });
      }
      scanInFlight = false;
      var elapsed = ((global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now()) - tStart;
      global.__tmPerf = global.__tmPerf || {};
      global.__tmPerf.scanMs = Math.round(elapsed * 10) / 10;
      global.__tmPerf.scanCached = false;
      done({ ok: true, cached: false, scanMs: global.__tmPerf.scanMs, fontsCount: counts.fontsCount, pluginGroups: counts.pluginGroups });
    }

    function parseNextBatch() {
      if (typeof Buffer === 'undefined' || fileIdx >= fontFiles.length) {
        global.setTimeout(finishPluginsAndDone, 0);
        return;
      }
      var sliceStart = Date.now();
      var parsedInSlice = 0;
      while (fileIdx < fontFiles.length && parsedInSlice < 10 && (Date.now() - sliceStart) < 10) {
        var item = fontFiles[fileIdx++];
        parsedInSlice++;
        var parsed = parseFontFile(fsMod, item.path, item.code);
        for (var j = 0; j < parsed.length; j++) {
          var row = parsed[j];
          var key = String(row[2] || '').toLowerCase();
          if (key && !seenFonts[key]) {
            seenFonts[key] = true;
            fontRows.push(row);
          }
        }
      }
      global.setTimeout(parseNextBatch, 0);
    }

    function walkNextDir() {
      if (!workDirs.length || fontFiles.length >= 2500) {
        global.setTimeout(parseNextBatch, 0);
        return;
      }
      var cur = workDirs.shift();
      if (!cur || cur.depth > 4) {
        global.setTimeout(walkNextDir, 0);
        return;
      }
      var handleEntries = function (entries) {
        if (entries && entries.length) {
          for (var i = 0; i < entries.length && fontFiles.length < 2500; i++) {
            var ent = entries[i];
            var full = pathMod.join(cur.dir, ent.name);
            if (ent.isDirectory && ent.isDirectory()) {
              if (!/^(resources|mochaui|python|lib|xml|help|documentation|licenses)$/i.test(ent.name)) {
                workDirs.push({ dir: full, code: cur.code, depth: cur.depth + 1 });
              }
            } else if (FONT_EXT.test(ent.name)) {
              fontFiles.push({ path: full, code: cur.code });
            }
          }
        }
        global.setTimeout(walkNextDir, 0);
      };
      if (fsp && typeof fsp.readdir === 'function') {
        fsp.readdir(cur.dir, { withFileTypes: true }).then(handleEntries, function () {
          global.setTimeout(walkNextDir, 0);
        });
      } else {
        try {
          handleEntries(fsMod.readdirSync(cur.dir, { withFileTypes: true }));
        } catch (eRd) {
          global.setTimeout(walkNextDir, 0);
        }
      }
    }

    global.setTimeout(walkNextDir, 0);
  }

  TM.localScanner = {
    isLiveCEP: isLiveCEP,
    runScan: runScan,
    runScanAsync: runScanAsync,
    scheduleScan: function (onComplete) {
      if (!isLiveCEP() || !getNodeRequire()) return;
      var run = function () {
        runScanAsync({}, onComplete);
      };
      // Defer incremental non-blocking disk scan until after first paint and host handshake.
      global.setTimeout(function () {
        if (typeof global.requestIdleCallback === 'function') {
          global.requestIdleCallback(run, { timeout: 1500 });
        } else {
          run();
        }
      }, 1800);
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TM.localScanner;
  }
}(typeof window !== 'undefined' ? window : global));
