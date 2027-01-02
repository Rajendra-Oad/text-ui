(function (global) {
  'use strict';

  var TM = (global.TM = global.TM || {});

  var LOCAL_ONBOARDING_KEY = 'textui_onboarding_seen';
  var LOCAL_PREFS_MIRROR_KEY = 'tyvaniUserPreferencesV1';
  var DEFAULT_DATA = {
    schemaVersion: 1,
    onboardingCompleted: false,
    onboardingCompletedAt: '',
    density: 'compact',
    settings: {}
  };

  var memState = null;
  var activeFilePath = null;
  var lastError = '';
  var testOverrides = null;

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
      return {
        fs: req('fs'),
        path: req('path'),
        os: req('os')
      };
    } catch (eM) {
      return null;
    }
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && Object.prototype.toString.call(v) === '[object Object]';
  }

  function cloneDefaults(src) {
    var out = {};
    var k;
    for (k in DEFAULT_DATA) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_DATA, k)) {
        out[k] = DEFAULT_DATA[k];
      }
    }
    if (isPlainObject(src)) {
      for (k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k)) {
          out[k] = src[k];
        }
      }
    }
    out.schemaVersion = 1;
    out.onboardingCompleted = !!out.onboardingCompleted;
    out.density = out.density === 'normal' ? 'normal' : 'compact';
    out.settings = isPlainObject(out.settings) ? out.settings : {};
    return out;
  }

  function getExtensionDir(opts) {
    if (opts && opts.extDir) return String(opts.extDir);
    if (TM.host && typeof TM.host.getExtensionPath === 'function') {
      return String(TM.host.getExtensionPath() || '');
    }
    return '';
  }

  function isUnsafeStorageDir(candidate, extDir, env, osMod) {
    if (!candidate) return true;
    var norm = String(candidate).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    if (!norm) return true;
    if (/\/cep_cache(\/|$)/.test(norm)) return true;
    var tmpRoots = [];
    if (env && env.TEMP) tmpRoots.push(env.TEMP);
    if (env && env.TMP) tmpRoots.push(env.TMP);
    if (env && env.TMPDIR) tmpRoots.push(env.TMPDIR);
    try {
      if (osMod && typeof osMod.tmpdir === 'function') tmpRoots.push(osMod.tmpdir());
    } catch (eTmp) {}
    for (var i = 0; i < tmpRoots.length; i++) {
      var tn = String(tmpRoots[i] || '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
      if (tn && (norm === tn || norm.indexOf(tn + '/') === 0)) return true;
    }
    if (extDir) {
      var en = String(extDir).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
      if (en && (norm === en || norm.indexOf(en + '/') === 0)) return true;
    }
    return false;
  }

  function resolveUserDataDir(opts) {
    var nodes = getNodeModules(opts && opts.nodeModules);
    if (!nodes || !nodes.fs || !nodes.path || !nodes.os) return '';
    var fsMod = nodes.fs;
    var pathMod = nodes.path;
    var osMod = nodes.os;
    var platform = (opts && opts.platform) || (typeof osMod.platform === 'function' ? osMod.platform() : '');
    var env = (opts && opts.env) || (global.process && global.process.env) || {};
    var home = '';
    try {
      home = (opts && opts.homeDir) || (typeof osMod.homedir === 'function' ? osMod.homedir() : '') || env.USERPROFILE || env.HOME || '';
    } catch (eH) {}
    var extDir = getExtensionDir(opts);

    var candidates = [];
    if (opts && opts.appDataDir) {
      candidates.push(pathMod.join(String(opts.appDataDir), 'Tyvani'));
    } else if (platform === 'win32') {
      if (env.APPDATA) candidates.push(pathMod.join(env.APPDATA, 'Tyvani'));
      if (home) candidates.push(pathMod.join(home, 'AppData', 'Roaming', 'Tyvani'));
    } else if (platform === 'darwin') {
      if (home) candidates.push(pathMod.join(home, 'Library', 'Application Support', 'Tyvani'));
    } else {
      if (env.XDG_CONFIG_HOME) candidates.push(pathMod.join(env.XDG_CONFIG_HOME, 'Tyvani'));
      if (home) candidates.push(pathMod.join(home, '.config', 'Tyvani'));
    }

    for (var i = 0; i < candidates.length; i++) {
      var cand = candidates[i];
      if (!cand || isUnsafeStorageDir(cand, extDir, env, osMod)) continue;
      try {
        ensureDirSync(cand, fsMod, pathMod);
        if (typeof fsMod.accessSync === 'function') {
          var mode = (fsMod.constants && fsMod.constants.W_OK !== undefined) ? fsMod.constants.W_OK : 2;
          fsMod.accessSync(cand, mode);
        }
        return cand;
      } catch (eCand) {
        lastError = String((eCand && eCand.message) || eCand);
      }
    }
    return '';
  }

  function ensureDirSync(dirPath, fsMod, pathMod) {
    if (!dirPath || fsMod.existsSync(dirPath)) return;
    var parent = pathMod.dirname(dirPath);
    if (parent && parent !== dirPath && !fsMod.existsSync(parent)) {
      ensureDirSync(parent, fsMod, pathMod);
    }
    fsMod.mkdirSync(dirPath);
  }

  function readLocalJson(key) {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return isPlainObject(parsed) ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function writeLocalMirror(data) {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(LOCAL_PREFS_MIRROR_KEY, JSON.stringify(data));
      if (data.onboardingCompleted) {
        global.localStorage.setItem(LOCAL_ONBOARDING_KEY, '1');
      } else {
        global.localStorage.removeItem(LOCAL_ONBOARDING_KEY);
      }
    } catch (e) {}
  }

  function atomicWriteJsonSync(filePath, data, nodes) {
    if (!filePath || !nodes || !nodes.fs || !nodes.path) return false;
    var fsMod = nodes.fs;
    var pathMod = nodes.path;
    var dir = pathMod.dirname(filePath);
    ensureDirSync(dir, fsMod, pathMod);
    var suffix = (global.process && global.process.pid ? global.process.pid : '0') + '.' + Math.floor(Math.random() * 1e6);
    var tmpPath = filePath + '.tmp.' + suffix;
    var payload = JSON.stringify(data, null, 2) + '\n';
    try {
      fsMod.writeFileSync(tmpPath, payload, 'utf8');
      try {
        fsMod.renameSync(tmpPath, filePath);
      } catch (eRen) {
        if (fsMod.existsSync(filePath)) {
          fsMod.unlinkSync(filePath);
        }
        fsMod.renameSync(tmpPath, filePath);
      }
      return true;
    } catch (eW) {
      lastError = String((eW && eW.message) || eW);
      try {
        if (fsMod.existsSync(tmpPath)) fsMod.unlinkSync(tmpPath);
      } catch (eCln) {}
      return false;
    }
  }

  function readJsonSafeSync(filePath, fsMod) {
    if (!filePath || !fsMod) return { exists: false, data: null, corrupt: false };
    try {
      if (!fsMod.existsSync(filePath)) return { exists: false, data: null, corrupt: false };
      var raw = fsMod.readFileSync(filePath, 'utf8');
      if (!raw || !String(raw).trim()) return { exists: true, data: null, corrupt: true };
      var parsed = JSON.parse(raw);
      if (!isPlainObject(parsed)) return { exists: true, data: null, corrupt: true };
      return { exists: true, data: parsed, corrupt: false };
    } catch (eRead) {
      lastError = String((eRead && eRead.message) || eRead);
      return { exists: true, data: null, corrupt: true };
    }
  }

  function isLegacyLocalSeen() {
    try {
      return !!(global.localStorage && global.localStorage.getItem(LOCAL_ONBOARDING_KEY) === '1');
    } catch (e) {
      return false;
    }
  }

  function load(opts) {
    var effectiveOpts = opts || testOverrides || {};
    var nodes = getNodeModules(effectiveOpts.nodeModules);
    var dir = resolveUserDataDir(effectiveOpts);
    var filePath = (dir && nodes && nodes.path) ? nodes.path.join(dir, 'preferences.json') : '';
    activeFilePath = filePath || null;

    var diskRes = (filePath && nodes) ? readJsonSafeSync(filePath, nodes.fs) : { exists: false, data: null, corrupt: false };
    var lsMirror = readLocalJson(LOCAL_PREFS_MIRROR_KEY);
    var base = cloneDefaults(diskRes.data || lsMirror || {});

    var dirty = false;
    if (!base.onboardingCompleted && isLegacyLocalSeen()) {
      base.onboardingCompleted = true;
      if (!base.onboardingCompletedAt) base.onboardingCompletedAt = new Date().toISOString();
      dirty = true;
    }
    if (filePath && (!diskRes.exists || diskRes.corrupt || dirty)) {
      atomicWriteJsonSync(filePath, base, nodes);
    }

    memState = base;
    writeLocalMirror(base);
    return base;
  }

  function ensureLoaded(opts) {
    if (!memState || opts) return load(opts);
    return memState;
  }

  function savePatch(patch, opts) {
    var effectiveOpts = opts || testOverrides || {};
    var cur = cloneDefaults(ensureLoaded(opts ? effectiveOpts : null));
    if (isPlainObject(patch)) {
      for (var k in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) {
          cur[k] = patch[k];
        }
      }
    }
    cur = cloneDefaults(cur);
    memState = cur;
    writeLocalMirror(cur);
    var nodes = getNodeModules(effectiveOpts.nodeModules);
    var dir = resolveUserDataDir(effectiveOpts);
    var filePath = (dir && nodes && nodes.path) ? nodes.path.join(dir, 'preferences.json') : '';
    activeFilePath = filePath || null;
    var diskOk = filePath && nodes ? atomicWriteJsonSync(filePath, cur, nodes) : false;
    return { ok: true, persistedToDisk: diskOk, filePath: filePath || '', data: cur };
  }

  function isWebsiteDemo() {
    try {
      var search = global.location ? String(global.location.search || '') : '';
      if (/[?&]onboarding=1(?:&|$)/i.test(search)) return false;
      if (/[?&]demo=1(?:&|$)/i.test(search)) return true;
      if (global.location && String(global.location.protocol || '') === 'about:') return true;
      if (TM.host && typeof TM.host.isCEP === 'function') {
        return !TM.host.isCEP();
      }
    } catch (e) {}
    return true;
  }

  TM.prefs = {
    configureForTest: function (opts) {
      testOverrides = opts || null;
      memState = null;
      activeFilePath = null;
      lastError = '';
    },
    load: load,
    getAll: function () {
      return cloneDefaults(ensureLoaded());
    },
    get: function (key, fallback) {
      var all = ensureLoaded();
      return Object.prototype.hasOwnProperty.call(all, key) && all[key] !== undefined ? all[key] : fallback;
    },
    set: function (key, val) {
      var p = {};
      p[key] = val;
      return savePatch(p);
    },
    setMany: function (patch) {
      return savePatch(patch);
    },
    isOnboardingCompleted: function () {
      return !!ensureLoaded().onboardingCompleted;
    },
    shouldAutoShowOnboarding: function () {
      if (isWebsiteDemo()) return false;
      return !ensureLoaded().onboardingCompleted;
    },
    markOnboardingCompleted: function () {
      return savePatch({
        onboardingCompleted: true,
        onboardingCompletedAt: new Date().toISOString()
      });
    },
    resetOnboarding: function () {
      return savePatch({
        onboardingCompleted: false,
        onboardingCompletedAt: ''
      });
    },
    getDensity: function () {
      return ensureLoaded().density === 'normal' ? 'normal' : 'compact';
    },
    setDensity: function (mode) {
      return savePatch({ density: mode === 'normal' ? 'normal' : 'compact' });
    },
    getSetting: function (key, fallback) {
      var st = ensureLoaded().settings;
      if (st && Object.prototype.hasOwnProperty.call(st, key) && st[key] !== undefined && st[key] !== null) {
        return st[key];
      }
      try {
        if (global.localStorage) {
          var v = global.localStorage.getItem(String(key));
          if (v !== null && v !== undefined) return v;
        }
      } catch (e) {}
      return fallback;
    },
    setSetting: function (key, val) {
      var k = String(key);
      var all = ensureLoaded();
      var nextSettings = {};
      if (all && isPlainObject(all.settings)) {
        for (var sk in all.settings) {
          if (Object.prototype.hasOwnProperty.call(all.settings, sk)) nextSettings[sk] = all.settings[sk];
        }
      }
      if (val === null || val === undefined) {
        delete nextSettings[k];
      } else {
        nextSettings[k] = val;
      }
      try {
        if (global.localStorage) {
          if (val === null || val === undefined) global.localStorage.removeItem(k);
          else global.localStorage.setItem(k, String(val));
        }
      } catch (e) {}
      return savePatch({ settings: nextSettings });
    },
    getUserDataDir: function (opts) {
      return resolveUserDataDir(opts || testOverrides || {});
    },
    getFilePath: function () {
      if (!activeFilePath) ensureLoaded();
      return activeFilePath || '';
    },
    getCacheFilePath: function (filename) {
      var dir = resolveUserDataDir(testOverrides || {});
      var nodes = getNodeModules((testOverrides && testOverrides.nodeModules) || null);
      if (!dir || !nodes || !nodes.path) return '';
      return nodes.path.join(dir, 'cache', String(filename || 'cache.json'));
    },
    getLastError: function () { return lastError; },
    isWebsiteDemo: isWebsiteDemo
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TM.prefs;
  }
}(typeof window !== 'undefined' ? window : global));
