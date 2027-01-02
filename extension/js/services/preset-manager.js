(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var FAV_KEY = 'tmPhase2Favorites';
  var EFFECT_FAV_KEY = 'tmPhase2EffectFavs';
  var RECENT_KEY = 'tmPhase2Recents';
  var SAVED_KEY = 'tmSavedPresets';
  var BROWSE_PREFS_KEY = 'tmAnimBrowsePrefs';
  var STAGE_HEIGHT_KEY = 'tmStageHeight';
  var PREVIEW_TEXT_KEY = 'tmPreviewText';
  var SFX_PRESETS_KEY = 'tmSfxPresets';
  var SFX_LINK_KEY = 'tmSfxLinkEnabled';
  var BRAND_STYLES_KEY = 'tmBrandStyles';

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && Object.prototype.toString.call(v) === '[object Object]';
  }

  function collectBackupSettings() {
    var settings = {};
    var browsePrefs = loadJson(BROWSE_PREFS_KEY, null);
    if (isPlainObject(browsePrefs)) settings.browsePrefs = browsePrefs;
    try {
      var shRaw = global.localStorage && global.localStorage.getItem(STAGE_HEIGHT_KEY);
      var shNum = Number(shRaw);
      if (shRaw !== null && shRaw !== '' && isFinite(shNum) && shNum >= 80 && shNum <= 500) {
        settings.stageHeight = Math.round(shNum);
      }
      var pt = global.localStorage && global.localStorage.getItem(PREVIEW_TEXT_KEY);
      if (typeof pt === 'string' && pt.length > 0) settings.previewText = pt;
      var sl = global.localStorage && global.localStorage.getItem(SFX_LINK_KEY);
      if (sl === '0' || sl === '1') settings.sfxLinkPreset = (sl === '1');
    } catch (eSt) {}
    var sfxList = loadJson(SFX_PRESETS_KEY, null);
    if (Object.prototype.toString.call(sfxList) === '[object Array]') settings.sfxPresets = sfxList;
    var brandList = loadJson(BRAND_STYLES_KEY, null);
    if (Object.prototype.toString.call(brandList) === '[object Array]' && brandList.length) {
      settings.brandStyles = brandList;
    }
    return settings;
  }

  function buildBackupPayload() {
    var effFavs = loadJson(EFFECT_FAV_KEY, {});
    var settings = collectBackupSettings();
    return {
      app: 'tyvani',
      version: 1,
      schema: 'tyvani-backup',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      buildVersion: TM.BUILD_VERSION || '',
      presets: fileSavedPresets.slice(),
      favorites: JSON.parse(JSON.stringify(favMap || {})),
      effectFavorites: isPlainObject(effFavs) ? effFavs : {},
      soundPresets: settings.sfxPresets || [],
      brandStyles: settings.brandStyles || [],
      settings: settings
    };
  }

  function loadJson(key, fallback) {
    try {
      if (TM.prefs && typeof TM.prefs.getSetting === 'function') {
        var pv = TM.prefs.getSetting(key, null);
        if (pv !== null && pv !== undefined) {
          return typeof pv === 'string' ? JSON.parse(pv) : pv;
        }
      }
    } catch (eP) {}
    try {
      var raw = global.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    var encoded = JSON.stringify(val);
    try {
      global.localStorage.setItem(key, encoded);
    } catch (e) {}
    try {
      if (TM.prefs && typeof TM.prefs.setSetting === 'function') {
        TM.prefs.setSetting(key, encoded);
      }
    } catch (eP) {}
  }

  var CATEGORY_MAP = {
    'pop-and-drop': ['reels', 'entrance', 'exit', 'bounce', 'captions'],
    'snap-zoom': ['reels', 'entrance', 'exit', 'kinetic'],
    'slow-rise': ['cinematic', 'entrance', 'exit', 'typography'],
    'clean-fade-scale': ['corporate', 'cinematic', 'entrance', 'exit', 'typography'],
    'breathing-pulse': ['loop', 'aesthetic', 'captions'],
    'floating-bob': ['loop', 'aesthetic', 'cinematic'],
    'soft-float': ['aesthetic', 'entrance', 'exit', 'cinematic', 'typography'],
    'blur-reveal': ['cinematic', 'blur', 'entrance', 'exit', 'typography'],
    'fade-through-blur': ['cinematic', 'blur', 'aesthetic', 'entrance', 'exit'],
    'whip-swipe': ['reels', 'kinetic', 'blur', 'entrance', 'exit'],
    'mask-slide-up': ['aesthetic', 'cinematic', 'mask', 'entrance', 'exit', 'typography'],
    'letterbox-wipe': ['cinematic', 'mask', 'entrance', 'exit'],
    'curtain-reveal': ['cinematic', 'mask', 'entrance', 'exit', 'corporate'],
    'blue-to-white-blur-reveal': ['cinematic', 'typography', 'blur', 'entrance', 'exit', 'premium'],
    'word-cascade': ['typography', 'word', 'entrance', 'exit', 'kinetic'],
    'letter-wave': ['typography', 'character', 'bounce', 'entrance', 'kinetic'],
    'hormozi-pop': ['captions', 'reels', 'word', 'bounce', 'kinetic'],
    'karaoke-glow': ['captions', 'aesthetic', 'word', 'kinetic'],
    'random-pop': ['kinetic', 'reels', 'bounce', 'character', 'word'],
    'typewriter-erase': ['typography', 'character', 'word', 'entrance', 'exit'],
    'reverse-typewriter': ['exit', 'typography', 'character', 'word'],
    'scramble-decode': ['glitch', 'typography', 'character', 'kinetic', 'entrance'],
    'wave-flow': ['loop', 'aesthetic', 'character', 'kinetic', 'typography'],
    'slide-up': ['entrance', 'kinetic', 'typography'],
    'slide-down': ['entrance', 'kinetic'],
    'slide-left': ['entrance', 'kinetic'],
    'slide-right': ['entrance', 'kinetic'],
    'glide': ['entrance', 'cinematic', 'typography'],
    'rise': ['entrance', 'cinematic'],
    'apple-blur': ['entrance', 'blur', 'cinematic'],
    'bullet-train': ['entrance', 'kinetic', 'blur'],
    'feather-wipe': ['entrance', 'cinematic', 'blur'],
    'pop-in': ['entrance', 'bounce', 'captions'],
    'slam-bounce': ['entrance', 'bounce', 'kinetic'],
    'stomp-slam': ['entrance', 'bounce', 'cinematic'],
    'squash-pop': ['entrance', 'bounce'],
    'hop-in': ['entrance', 'bounce'],
    'punch': ['entrance', 'kinetic', 'captions'],
    'podcast-pop': ['entrance', 'captions', 'typography'],
    'flicker-flash': ['entrance', 'glitch'],
    '3d-tilt': ['entrance', 'cinematic', 'kinetic'],
    'tilt-pop': ['entrance', 'captions', 'bounce'],
    'tilt-pop-right': ['entrance', 'captions', 'bounce'],
    'fade-out': ['exit', 'cinematic'],
    'slide-down-out': ['exit', 'kinetic'],
    'scale-out': ['exit', 'kinetic'],
    'heartbeat': ['loop', 'bounce', 'captions'],
    'float-loop': ['loop', 'cinematic']
  };

  var AE_BUILDERS_META = [
    { id: 'letter-fade-up', name: 'Letter Fade Up', category: 'typography', isAEBuilder: true, tags: ['entrance', 'typography', 'kinetic'], target: 'letter', duration: 0.7, ease: 'cubicOut', scopes: ['character'] },
    { id: 'word-fade-up', name: 'Word Fade Up', category: 'typography', isAEBuilder: true, tags: ['entrance', 'typography', 'captions'], target: 'word', duration: 0.7, ease: 'cubicOut', scopes: ['word'] },
    { id: 'typewriter', name: 'Typewriter', category: 'typography', isAEBuilder: true, tags: ['entrance', 'typography'], target: 'letter', duration: 0.9, ease: 'linear', scopes: ['character'] },
    { id: 'letter-scale-pop', name: 'Letter Scale Pop', category: 'bounce', isAEBuilder: true, tags: ['entrance', 'bounce', 'typography'], target: 'letter', duration: 0.6, ease: 'overshoot', scopes: ['character'] },
    { id: 'ae-box-highlight', name: 'Box Highlight Pop', category: 'captions', isAEBuilder: true, tags: ['captions', 'bounce', 'corporate'], target: 'word', duration: 0.55, ease: 'spring', scopes: ['word', 'full'] },
    { id: 'karaoke-box', name: 'Karaoke Word Box', category: 'captions', isAEBuilder: true, tags: ['captions', 'kinetic'], target: 'word', duration: 0.65, ease: 'cubicOut', scopes: ['word'] },
    { id: 'odds-split', name: 'Odds Split', category: 'kinetic', isAEBuilder: true, tags: ['entrance', 'kinetic', 'glitch'], target: 'letter', duration: 0.65, ease: 'quintOut', scopes: ['character'] },
    { id: 'decoder', name: 'Decoder Reveal', category: 'glitch', isAEBuilder: true, tags: ['glitch', 'typography'], target: 'letter', duration: 0.85, ease: 'linear', scopes: ['character'] },
    { id: 'gradient-fill', name: 'Gradient Fill', category: 'cinematic', isAEBuilder: true, tags: ['cinematic', 'typography'], target: 'full', duration: 0.75, ease: 'cubicInOut', scopes: ['full'] }
  ];

  // File-based persistent preset store (Section 5.12 & ZXP-signing safe):
  // NEVER writes inside the signed extension directory.
  // Primary writable store: per-user app-data user-presets.json (%APPDATA%\Tyvani\user-presets.json on Windows)
  // plus ExtendScript Documents/TextMotion/user-presets.json.
  // Legacy entries from window.TextMotionUserPresets or extPath/js/user-presets.json are read-only migrated + backed up.
  var favMap = loadJson(FAV_KEY, {});
  var recentIds = loadJson(RECENT_KEY, []);
  var fileSavedPresets = [];
  var customStorageDriver = null;

  function getNodeFsBundle() {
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
      return { fs: req('fs'), path: req('path') };
    } catch (eM) {
      return null;
    }
  }

  function getExternalPresetsDir() {
    if (TM.prefs && typeof TM.prefs.getUserDataDir === 'function') {
      var d = TM.prefs.getUserDataDir();
      if (d) return d;
    }
    return '';
  }

  function getExternalPresetsPath() {
    var nodes = getNodeFsBundle();
    var dir = getExternalPresetsDir();
    if (!nodes || !dir) return '';
    return nodes.path.join(dir, 'user-presets.json');
  }

  function ensureDirSync(dirPath, nodes) {
    if (!dirPath || nodes.fs.existsSync(dirPath)) return;
    var parent = nodes.path.dirname(dirPath);
    if (parent && parent !== dirPath && !nodes.fs.existsSync(parent)) {
      ensureDirSync(parent, nodes);
    }
    nodes.fs.mkdirSync(dirPath);
  }

  function atomicWriteJsonSync(filePath, value, nodes) {
    if (!filePath || !nodes) return false;
    var tmpPath = filePath + '.tmp.' + Math.floor(Math.random() * 1e6);
    try {
      ensureDirSync(nodes.path.dirname(filePath), nodes);
      nodes.fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2) + '\n', 'utf8');
      try {
        nodes.fs.renameSync(tmpPath, filePath);
      } catch (eRen) {
        if (nodes.fs.existsSync(filePath)) nodes.fs.unlinkSync(filePath);
        nodes.fs.renameSync(tmpPath, filePath);
      }
      return true;
    } catch (eW) {
      try { if (nodes.fs.existsSync(tmpPath)) nodes.fs.unlinkSync(tmpPath); } catch (eC) {}
      return false;
    }
  }

  function readExternalPresetsSync() {
    var nodes = getNodeFsBundle();
    var p = getExternalPresetsPath();
    if (!nodes || !p) return [];
    try {
      if (!nodes.fs.existsSync(p)) return [];
      var parsed = JSON.parse(nodes.fs.readFileSync(p, 'utf8'));
      return Object.prototype.toString.call(parsed) === '[object Array]' ? parsed : [];
    } catch (eR) {
      return [];
    }
  }

  function backupLegacyPresetsSync(legacyItems) {
    var nodes = getNodeFsBundle();
    var dir = getExternalPresetsDir();
    if (!nodes || !dir || !legacyItems || !legacyItems.length) return '';
    var stamp = new Date().toISOString().replace(/[:.]/g, '-');
    var backupPath = nodes.path.join(dir, 'backups', 'legacy-user-presets-' + stamp + '.json');
    return atomicWriteJsonSync(backupPath, legacyItems, nodes) ? backupPath : '';
  }

  function mergeById(primary, secondary) {
    var seen = {};
    var out = [];
    var i, item;
    for (i = 0; i < primary.length; i++) {
      item = primary[i];
      if (item && item.id && !seen[item.id]) {
        seen[item.id] = true;
        out.push(item);
      }
    }
    var addedFromSecondary = false;
    for (i = 0; i < secondary.length; i++) {
      item = secondary[i];
      if (item && item.id && !seen[item.id]) {
        seen[item.id] = true;
        out.push(item);
        addedFromSecondary = true;
      }
    }
    return { list: out, migrated: addedFromSecondary };
  }

  function loadInitialFilePresets() {
    var external = readExternalPresetsSync();
    var legacy = [];
    if (global.TextMotionUserPresets && Object.prototype.toString.call(global.TextMotionUserPresets) === '[object Array]') {
      for (var u = 0; u < global.TextMotionUserPresets.length; u++) {
        if (global.TextMotionUserPresets[u] && global.TextMotionUserPresets[u].id) {
          legacy.push(global.TextMotionUserPresets[u]);
        }
      }
    }
    try {
      // Read-only migration from legacy extPath/js/user-presets.json if present (never writes inside extPath).
      if (global.cep && global.cep.fs && TM.host && TM.host.getExtensionPath) {
        var extPath = TM.host.getExtensionPath();
        if (extPath) {
          var res = global.cep.fs.readFile(extPath + '/js/user-presets.json');
          if (res && res.err === 0 && res.data) {
            var parsed = JSON.parse(res.data);
            if (parsed && parsed.length) legacy = legacy.concat(parsed);
          }
        }
      }
    } catch (eCep) {}
    var merged = mergeById(external, legacy);
    if (merged.migrated && legacy.length) {
      backupLegacyPresetsSync(legacy);
      persistExternal(merged.list);
    }
    fileSavedPresets = merged.list;
  }

  function persistExternal(list) {
    var nodes = getNodeFsBundle();
    var p = getExternalPresetsPath();
    if (!nodes || !p) return false;
    return atomicWriteJsonSync(p, list || [], nodes);
  }

  function persistToCepFs(list) {
    // Compatibility shim: delegates exclusively to external app-data storage (never modifies signed extension files).
    return persistExternal(list);
  }

  TM.presets = {
    setFileStorageDriver: function (driver) {
      customStorageDriver = driver;
      if (driver && typeof driver.load === 'function') {
        var loaded = driver.load();
        if (loaded && loaded.length) fileSavedPresets = loaded.slice();
      }
    },
    syncFromHost: function (hostBridge, cb) {
      loadInitialFilePresets();
      var bridge = hostBridge || TM.host;
      if (!bridge || !bridge.isCEP || !bridge.isCEP()) {
        if (cb) cb({ ok: true, source: 'local-file-cache', presets: this.getExtensionSaved() });
        return;
      }
      bridge.callHost('tmLoadUserPresets', {}, function (res) {
        if (res && res.ok && res.presets) {
          fileSavedPresets = res.presets;
        }
        if (cb) cb(res || { ok: false });
      });
    },
    getBuiltInAnimations: function (hostId) {
      var list = [];
      var reg = (TM.registry && TM.registry.getAll) ? TM.registry.getAll(hostId) : [];
      var i;
      for (i = 0; i < reg.length; i++) {
        var p = reg[i];
        if (CATEGORY_MAP[p.id]) p.tags = CATEGORY_MAP[p.id].slice();
        list.push(p);
      }
      if (hostId === 'AEFT' && TM.schema) {
        for (i = 0; i < AE_BUILDERS_META.length; i++) {
          list.push(TM.schema.normalize(AE_BUILDERS_META[i]));
        }
      }
      return list;
    },
    getExtensionSaved: function () {
      if (!fileSavedPresets.length && customStorageDriver && typeof customStorageDriver.load === 'function') {
        var loaded = customStorageDriver.load();
        if (loaded && loaded.length) fileSavedPresets = loaded.slice();
      }
      var out = [];
      for (var i = 0; i < fileSavedPresets.length; i++) {
        out.push(TM.schema ? TM.schema.normalize(fileSavedPresets[i]) : fileSavedPresets[i]);
      }
      return out;
    },
    saveExtensionPreset: function (presetObj, cb) {
      var norm = TM.schema ? TM.schema.normalize(presetObj) : presetObj;
      // Preserve custom parameters, backend prefs, and combined phases cleanly
      if (presetObj && presetObj.savedConfig) norm.savedConfig = presetObj.savedConfig;
      var updated = [norm];
      for (var i = 0; i < fileSavedPresets.length; i++) {
        if (fileSavedPresets[i] && fileSavedPresets[i].id !== norm.id) {
          updated.push(fileSavedPresets[i]);
        }
      }
      fileSavedPresets = updated;
      if (customStorageDriver && typeof customStorageDriver.save === 'function') {
        customStorageDriver.save(fileSavedPresets);
      }
      persistToCepFs(fileSavedPresets);
      if (TM.host && TM.host.isCEP && TM.host.isCEP()) {
        TM.host.callHost('tmSaveUserPreset', { preset: norm }, function (res) {
          if (cb) cb(res);
        });
      } else if (cb) {
        cb({ ok: true, count: fileSavedPresets.length, source: 'file-store' });
      }
      return fileSavedPresets.slice();
    },
    deleteExtensionPreset: function (id, cb) {
      fileSavedPresets = fileSavedPresets.filter(function (p) { return p && p.id !== id; });
      if (customStorageDriver && typeof customStorageDriver.save === 'function') {
        customStorageDriver.save(fileSavedPresets);
      }
      persistToCepFs(fileSavedPresets);
      if (TM.host && TM.host.isCEP && TM.host.isCEP()) {
        TM.host.callHost('tmDeleteUserPreset', { id: id }, function (res) {
          if (cb) cb(res);
        });
      } else if (cb) {
        cb({ ok: true, count: fileSavedPresets.length });
      }
      return fileSavedPresets.slice();
    },
    exportSavedPresetsJSON: function () {
      return JSON.stringify(buildBackupPayload(), null, 2);
    },
    buildBackupPayload: buildBackupPayload,
    importPresetsFromJSON: function (jsonInput, cb) {
      var parsed = null;
      try {
        parsed = (typeof jsonInput === 'string') ? JSON.parse(jsonInput) : jsonInput;
      } catch (eParse) {
        var parseErr = { ok: false, imported: 0, message: 'Invalid preset JSON: ' + eParse.message };
        if (cb) cb(parseErr);
        return parseErr;
      }
      var isBackupObj = isPlainObject(parsed) && (
        parsed.schema === 'tyvani-backup' ||
        isPlainObject(parsed.favorites) ||
        isPlainObject(parsed.effectFavorites) ||
        isPlainObject(parsed.settings)
      );
      var list = null;
      if (Object.prototype.toString.call(parsed) === '[object Array]') {
        list = parsed;
      } else if (parsed && Object.prototype.toString.call(parsed.presets) === '[object Array]') {
        list = parsed.presets;
      } else if (parsed && !isBackupObj && typeof parsed === 'object' && (parsed.name || parsed.id || parsed.keyframes || parsed.savedConfig)) {
        list = [parsed];
      }

      var hasFavs = isBackupObj && isPlainObject(parsed.favorites);
      var hasEffFavs = isBackupObj && isPlainObject(parsed.effectFavorites);
      var hasSettings = isBackupObj && isPlainObject(parsed.settings);
      if ((!list || !list.length) && !hasFavs && !hasEffFavs && !hasSettings) {
        var emptyErr = { ok: false, imported: 0, message: 'JSON contains no preset items, favorites, or settings.' };
        if (cb) cb(emptyErr);
        return emptyErr;
      }

      var stampedNow = Date.now();
      var importedItems = [];
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var rawItem = list[i];
          if (!rawItem || typeof rawItem !== 'object' || (!rawItem.name && !rawItem.id)) continue;
          var clone = JSON.parse(JSON.stringify(rawItem));
          if (!clone.id) clone.id = 'saved-imp-' + stampedNow + '-' + i;
          if (!clone.name) clone.name = clone.id;
          clone.category = 'saved';
          var norm = TM.schema ? TM.schema.normalize(clone) : clone;
          norm.category = 'saved';
          if (clone.savedConfig) norm.savedConfig = clone.savedConfig;
          importedItems.push(norm);
        }
      }

      var favoritesImported = 0;
      if (hasFavs) {
        for (var fk in parsed.favorites) {
          if (Object.prototype.hasOwnProperty.call(parsed.favorites, fk) && parsed.favorites[fk]) {
            favMap[fk] = true;
            favoritesImported++;
          }
        }
        saveJson(FAV_KEY, favMap);
      }
      if (hasEffFavs) {
        var curEffFavs = loadJson(EFFECT_FAV_KEY, {});
        if (!isPlainObject(curEffFavs)) curEffFavs = {};
        for (var efk in parsed.effectFavorites) {
          if (Object.prototype.hasOwnProperty.call(parsed.effectFavorites, efk) && parsed.effectFavorites[efk]) {
            curEffFavs[efk] = true;
            favoritesImported++;
          }
        }
        saveJson(EFFECT_FAV_KEY, curEffFavs);
      }

      var settingsImported = 0;
      if (hasSettings) {
        var st = parsed.settings;
        if (isPlainObject(st.browsePrefs)) {
          saveJson(BROWSE_PREFS_KEY, st.browsePrefs);
          settingsImported++;
        }
        if (st.stageHeight !== undefined && isFinite(Number(st.stageHeight))) {
          var shVal = Math.max(80, Math.min(500, Math.round(Number(st.stageHeight))));
          try { global.localStorage.setItem(STAGE_HEIGHT_KEY, String(shVal)); settingsImported++; } catch (eSh) {}
        }
        if (typeof st.previewText === 'string' && st.previewText.length > 0) {
          try { global.localStorage.setItem(PREVIEW_TEXT_KEY, st.previewText); settingsImported++; } catch (ePt) {}
        }
        if (typeof st.sfxLinkPreset === 'boolean') {
          try { global.localStorage.setItem(SFX_LINK_KEY, st.sfxLinkPreset ? '1' : '0'); settingsImported++; } catch (eSl) {}
        }
        if (Object.prototype.toString.call(st.sfxPresets) === '[object Array]') {
          saveJson(SFX_PRESETS_KEY, st.sfxPresets);
          settingsImported++;
        } else if (parsed && Object.prototype.toString.call(parsed) === '[object Object]' && Object.prototype.toString.call(parsed.soundPresets) === '[object Array]' && parsed.soundPresets.length > 0) {
          saveJson(SFX_PRESETS_KEY, parsed.soundPresets);
          settingsImported++;
        }
        var incomingBrands = Object.prototype.toString.call(st.brandStyles) === '[object Array]'
          ? st.brandStyles
          : (parsed && Object.prototype.toString.call(parsed) === '[object Object]' && Object.prototype.toString.call(parsed.brandStyles) === '[object Array]' ? parsed.brandStyles : null);
        if (incomingBrands && incomingBrands.length > 0) {
          var existingBrands = loadJson(BRAND_STYLES_KEY, []);
          if (Object.prototype.toString.call(existingBrands) !== '[object Array]') existingBrands = [];
          var bById = {};
          var bMerged = [];
          for (var bi = 0; bi < incomingBrands.length; bi++) {
            var bs = incomingBrands[bi];
            if (!bs || typeof bs !== 'object' || !bs.name) continue;
            var bid = bs.id || ('brand-imp-' + stampedNow + '-' + bi);
            bById[bid] = true;
            var bCopy = JSON.parse(JSON.stringify(bs));
            bCopy.id = bid;
            bMerged.push(bCopy);
          }
          for (var bei = 0; bei < existingBrands.length; bei++) {
            var exB = existingBrands[bei];
            if (exB && exB.id && !bById[exB.id]) bMerged.push(exB);
          }
          saveJson(BRAND_STYLES_KEY, bMerged);
          settingsImported++;
        }
      }

      if (!importedItems.length && !favoritesImported && !settingsImported) {
        var badErr = { ok: false, imported: 0, message: 'No valid presets, favorites, or settings found in JSON.' };
        if (cb) cb(badErr);
        return badErr;
      }

      if (importedItems.length) {
        var byId = {};
        var merged = [];
        for (var ii = 0; ii < importedItems.length; ii++) {
          byId[importedItems[ii].id] = true;
          merged.push(importedItems[ii]);
        }
        for (var ei = 0; ei < fileSavedPresets.length; ei++) {
          var ex = fileSavedPresets[ei];
          if (ex && !byId[ex.id]) merged.push(ex);
        }
        fileSavedPresets = merged;

        if (customStorageDriver && typeof customStorageDriver.save === 'function') {
          customStorageDriver.save(fileSavedPresets);
        }
        persistToCepFs(fileSavedPresets);
        if (TM.host && TM.host.isCEP && TM.host.isCEP()) {
          for (var hi = 0; hi < importedItems.length; hi++) {
            TM.host.callHost('tmSaveUserPreset', { preset: importedItems[hi] }, function () {});
          }
        }
      }

      var resObj = {
        ok: true,
        imported: importedItems.length,
        favoritesImported: favoritesImported,
        settingsImported: settingsImported,
        count: fileSavedPresets.length,
        presets: fileSavedPresets.slice()
      };
      if (cb) cb(resObj);
      return resObj;
    },
    exportPresetsToFile: function (onDone) {
      var payload = buildBackupPayload();
      var json = JSON.stringify(payload, null, 2);
      try {
        if (typeof Blob === 'function' && global.URL && typeof global.URL.createObjectURL === 'function' && document.createElement) {
          var blob = new Blob([json], { type: 'application/json' });
          var url = global.URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'tyvani-backup.json';
          if (document.body) document.body.appendChild(a);
          a.click();
          if (document.body && a.parentNode === document.body) document.body.removeChild(a);
          if (typeof global.setTimeout === 'function') {
            global.setTimeout(function () {
              try { global.URL.revokeObjectURL(url); } catch (eRev) {}
            }, 500);
          }
        }
      } catch (eDl) {}
      var favCount = 0;
      for (var fk in payload.favorites) {
        if (Object.prototype.hasOwnProperty.call(payload.favorites, fk) && payload.favorites[fk]) favCount++;
      }
      var effFavCount = 0;
      for (var efk in payload.effectFavorites) {
        if (Object.prototype.hasOwnProperty.call(payload.effectFavorites, efk) && payload.effectFavorites[efk]) effFavCount++;
      }
      var settingsCount = Object.keys(payload.settings || {}).length;
      var out = {
        ok: true,
        count: fileSavedPresets.length,
        favoritesCount: favCount + effFavCount,
        settingsCount: settingsCount,
        json: json
      };
      if (typeof onDone === 'function') onDone(out);
      return out;
    },
    triggerImportFile: function (fileInputEl, onDone) {
      if (!fileInputEl || !fileInputEl.files || !fileInputEl.files[0]) return;
      if (typeof FileReader === 'undefined') {
        if (typeof onDone === 'function') onDone({ ok: false, message: 'FileReader unavailable.' });
        return;
      }
      var file = fileInputEl.files[0];
      var reader = new FileReader();
      reader.onload = function () {
        var r = TM.presets.importPresetsFromJSON(String(reader.result || ''), onDone);
        try { fileInputEl.value = ''; } catch (eClr) {}
        return r;
      };
      reader.readAsText(file);
    },
    getNativePresetSaveGuide: function (hostId) {
      if (hostId === 'AEFT') {
        return 'After Effects .ffx presets are binary files that ExtendScript cannot serialize programmatically. To save as .ffx: select the animated layer & effects in Timeline/Effect Controls -> Animation > Save Animation Preset.';
      }
      return 'Premiere Pro .prfpset effect presets cannot be created cleanly via ExtendScript DOM. To save natively: select the animated clip effects in Effect Controls -> right-click Effect(s) -> Save Preset.';
    },
    isFavorite: function (id) {
      return !!favMap[id];
    },
    getBrandStyles: function () {
      var list = loadJson(BRAND_STYLES_KEY, []);
      return Object.prototype.toString.call(list) === '[object Array]' ? list.slice() : [];
    },
    saveBrandStyle: function (name, styleObj) {
      var cleanName = String(name || '').trim();
      if (!cleanName || !styleObj || typeof styleObj !== 'object') return null;
      var list = TM.presets.getBrandStyles();
      var lower = cleanName.toLowerCase();
      var slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'style';
      var saved = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i] && String(list[i].name || '').toLowerCase() === lower) {
          list[i] = {
            id: list[i].id || ('brand-' + slug + '-' + Date.now()),
            name: cleanName,
            style: JSON.parse(JSON.stringify(styleObj)),
            updatedAt: new Date().toISOString()
          };
          saved = list[i];
          break;
        }
      }
      if (!saved) {
        saved = {
          id: 'brand-' + slug + '-' + Date.now(),
          name: cleanName,
          style: JSON.parse(JSON.stringify(styleObj)),
          updatedAt: new Date().toISOString()
        };
        list.push(saved);
      }
      saveJson(BRAND_STYLES_KEY, list);
      return JSON.parse(JSON.stringify(saved));
    },
    deleteBrandStyle: function (id) {
      var list = TM.presets.getBrandStyles();
      var out = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id !== id) out.push(list[i]);
      }
      saveJson(BRAND_STYLES_KEY, out);
      return out;
    },
    toggleFavorite: function (id) {
      if (favMap[id]) delete favMap[id];
      else favMap[id] = true;
      saveJson(FAV_KEY, favMap);
      return !!favMap[id];
    },
    getRecents: function () {
      return recentIds.slice();
    },
    markRecent: function (id) {
      if (!id) return;
      var out = [id];
      for (var i = 0; i < recentIds.length && out.length < 24; i++) {
        if (recentIds[i] !== id) out.push(recentIds[i]);
      }
      recentIds = out;
      saveJson(RECENT_KEY, recentIds);
    },
    getInventoryPresets: function () {
      var inv = global.TM_INVENTORY || {};
      return inv.presets || { aeTotal: 0, aeGroups: [], pproTotal: 0, pproFiles: [], mogrtTotal: 0, mogrtGroups: [] };
    }
  };
}(window));
