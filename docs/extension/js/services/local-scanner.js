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

  function runScan(options) {
    options = options || {};
    var req = options.requireFn || getNodeRequire();
    if (!req) return { ok: false, reason: 'no_node' };
    if (!options.force && !isLiveCEP()) return { ok: false, reason: 'not_cep' };

    var fontsCount = 0;
    var pluginGroups = 0;
    try {
      var fonts = scanFonts(req);
      if (fonts && fonts.length) {
        global.TM_SYSTEM_FONTS = fonts;
        fontsCount = fonts.length;
      }
    } catch (eFonts) {}

    try {
      var inv = scanMediaCorePlugins(req);
      global.TM_INVENTORY = inv;
      pluginGroups = (inv.thirdParty && inv.thirdParty.length) || 0;
      if (TM.pluginDiscovery && typeof TM.pluginDiscovery.loadDiskInventory === 'function') {
        TM.pluginDiscovery.loadDiskInventory(inv);
      }
    } catch (eInv) {}

    if (typeof options.onComplete === 'function') {
      options.onComplete({ ok: true, fontsCount: fontsCount, pluginGroups: pluginGroups });
    }
    return { ok: true, fontsCount: fontsCount, pluginGroups: pluginGroups };
  }

  TM.localScanner = {
    isLiveCEP: isLiveCEP,
    runScan: runScan,
    scheduleScan: function (onComplete) {
      if (!isLiveCEP() || !getNodeRequire()) return;
      var run = function () {
        runScan({ onComplete: onComplete });
      };
      // Defer heavy synchronous font/plugin disk scan until after first paint and host handshake.
      global.setTimeout(function () {
        if (typeof global.requestIdleCallback === 'function') {
          global.requestIdleCallback(run, { timeout: 1200 });
        } else {
          run();
        }
      }, 1500);
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TM.localScanner;
  }
}(typeof window !== 'undefined' ? window : global));
