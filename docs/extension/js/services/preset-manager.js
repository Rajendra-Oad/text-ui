(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var FAV_KEY = 'tmPhase2Favorites';
  var RECENT_KEY = 'tmPhase2Recents';
  var SAVED_KEY = 'tmSavedPresets';

  function loadJson(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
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

  // File-based persistent preset store (Section 5.12):
  // Never uses browser localStorage as the permanent preset store.
  // Reads/writes via ExtendScript Documents/TextMotion/user-presets.json or CEP fs, plus window.TextMotionUserPresets.
  var favMap = loadJson(FAV_KEY, {});
  var recentIds = loadJson(RECENT_KEY, []);
  var fileSavedPresets = [];
  var customStorageDriver = null;

  function loadInitialFilePresets() {
    var out = [];
    if (global.TextMotionUserPresets && Object.prototype.toString.call(global.TextMotionUserPresets) === '[object Array]') {
      for (var u = 0; u < global.TextMotionUserPresets.length; u++) {
        if (global.TextMotionUserPresets[u] && global.TextMotionUserPresets[u].id) {
          out.push(global.TextMotionUserPresets[u]);
        }
      }
    }
    try {
      if (global.cep && global.cep.fs && TM.host && TM.host.getExtensionPath) {
        var extPath = TM.host.getExtensionPath();
        if (extPath) {
          var res = global.cep.fs.readFile(extPath + '/js/user-presets.json');
          if (res && res.err === 0 && res.data) {
            var parsed = JSON.parse(res.data);
            if (parsed && parsed.length) out = out.concat(parsed);
          }
        }
      }
    } catch (eCep) {}
    fileSavedPresets = out;
  }

  function persistToCepFs(list) {
    try {
      if (global.cep && global.cep.fs && TM.host && TM.host.getExtensionPath) {
        var extPath = TM.host.getExtensionPath();
        if (extPath) {
          global.cep.fs.writeFile(extPath + '/js/user-presets.json', JSON.stringify(list, null, 2));
          return true;
        }
      }
    } catch (eW) {}
    return false;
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
      return JSON.stringify(fileSavedPresets, null, 2);
    },
    importPresetsFromJSON: function (jsonInput, cb) {
      var parsed = null;
      try {
        parsed = (typeof jsonInput === 'string') ? JSON.parse(jsonInput) : jsonInput;
      } catch (eParse) {
        var parseErr = { ok: false, imported: 0, message: 'Invalid preset JSON: ' + eParse.message };
        if (cb) cb(parseErr);
        return parseErr;
      }
      var list = null;
      if (Object.prototype.toString.call(parsed) === '[object Array]') {
        list = parsed;
      } else if (parsed && Object.prototype.toString.call(parsed.presets) === '[object Array]') {
        list = parsed.presets;
      } else if (parsed && typeof parsed === 'object' && (parsed.name || parsed.id || parsed.keyframes || parsed.savedConfig)) {
        list = [parsed];
      }
      if (!list || !list.length) {
        var emptyErr = { ok: false, imported: 0, message: 'JSON contains no preset items.' };
        if (cb) cb(emptyErr);
        return emptyErr;
      }

      var stampedNow = Date.now();
      var importedItems = [];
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
      if (!importedItems.length) {
        var badErr = { ok: false, imported: 0, message: 'No valid presets found in JSON.' };
        if (cb) cb(badErr);
        return badErr;
      }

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
      var resObj = { ok: true, imported: importedItems.length, count: fileSavedPresets.length, presets: fileSavedPresets.slice() };
      if (cb) cb(resObj);
      return resObj;
    },
    exportPresetsToFile: function (onDone) {
      var json = JSON.stringify(fileSavedPresets, null, 2);
      try {
        if (typeof Blob === 'function' && global.URL && typeof global.URL.createObjectURL === 'function' && document.createElement) {
          var blob = new Blob([json], { type: 'application/json' });
          var url = global.URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'textmotion-presets.json';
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
      var out = { ok: true, count: fileSavedPresets.length, json: json };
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
