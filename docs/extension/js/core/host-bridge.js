(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var cs = null;
  var HOST = 'BROWSER';
  var hostLoaded = false;
  var loadError = '';
  var HOST_CALL_TIMEOUT = 6000;

  var FN_MAP = {
    tmPing: '$._TMN_.ping',
    tmGetRuntimeInfo: '$._TMN_.getRuntimeInfo',
    tmGetLibraryPath: '$._TMN_.getLibraryPath',
    tmGetSelection: '$._TMN_.getSelection',
    tmApplyAnimationPlan: '$._TMN_.applyAnimationPlan',
    tmApplyPreset: '$._TMN_.applyPreset',
    tmAlignClips: '$._TMN_.alignClips',
    tmClearAnimation: '$._TMN_.clearAnimation',
    tmRestorePrevious: '$._TMN_.restorePrevious',
    tmGetMarkers: '$._TMN_.getMarkers',
    tmInspectClip: '$._TMN_.inspectClip',
    tmDiscoverEffects: '$._TMN_.discoverEffects',
    tmDiscoverPlugins: '$._TMN_.discoverPlugins',
    tmInspectEffectParams: '$._TMN_.inspectEffectParams',
    tmTestPluginEffect: '$._TMN_.testPluginEffect',
    tmVerifyPhase1: '$._TMN_.verifyPhase1',
    tmInspectSplitCapability: '$._TMN_.inspectSplitCapability',
    tmExecuteMultiClipSplit: '$._TMN_.executeMultiClipSplit',
    tmApplyWordCaptions: '$._TMN_.applyWordCaptions',
    tmImportTemplate: '$._TMN_.importTemplate',
    tmReadTemplateParams: '$._TMN_.readTemplateParams',
    tmSetTemplateParams: '$._TMN_.setTemplateParams',
    tmListSFX: '$._TMN_.listSFX',
    tmPlaceSFX: '$._TMN_.placeSFX',
    tmLoadUserPresets: '$._TMN_.loadUserPresets',
    tmSaveUserPreset: '$._TMN_.saveUserPreset',
    tmDeleteUserPreset: '$._TMN_.deleteUserPreset',
    tmProbeP0: '$._TMN_.probeP0',
    tmProbeP1: '$._TMN_.probeP1',
    tmProbeP2: '$._TMN_.probeP2',
    ae_listBuilders: '$._TMN_.ae_listBuilders',
    ae_readComp: '$._TMN_.ae_readComp',
    ae_inspectLayer: '$._TMN_.ae_inspectLayer',
    ae_discoverEffects: '$._TMN_.ae_discoverEffects',
    ae_discoverPlugins: '$._TMN_.ae_discoverPlugins',
    ae_inspectEffectParams: '$._TMN_.ae_inspectEffectParams',
    ae_testPluginEffect: '$._TMN_.ae_testPluginEffect',
    ae_verifyPhase1: '$._TMN_.ae_verifyPhase1',
    ae_applyAnimationPlan: '$._TMN_.ae_applyAnimationPlan',
    ae_build: '$._TMN_.ae_build',
    ae_exportTemplate: '$._TMN_.ae_exportTemplate',
    ae_buildMorph: '$._TMN_.ae_buildMorph',
    ae_listLibrary: '$._TMN_.ae_listLibrary',
    ae_deleteTemplate: '$._TMN_.ae_deleteTemplate',
    tmProbeP3: '$._TMN_.probeP3',
    tmProbeP4: '$._TMN_.probeP4',
    tmProbeP5: '$._TMN_.probeP5',
    tmProbeP6: '$._TMN_.probeP6'
  };

  function detectHost() {
    try {
      if (global.__adobe_cep__ && typeof global.CSInterface === 'function') {
        cs = new global.CSInterface();
        var env = cs.getHostEnvironment();
        if (env && (env.appName === 'PPRO' || env.appName === 'AEFT')) {
          HOST = env.appName;
        }
      }
    } catch (e) {
      HOST = 'BROWSER';
    }
    if (HOST === 'BROWSER' && global.location && global.location.search) {
      var m = global.location.search.match(/[?&]host=(PPRO|AEFT)/i);
      if (m) HOST = m[1].toUpperCase();
    }
    return HOST;
  }

  function escapeJsStr(value) {
    return String(value)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');
  }

  function parseReply(raw) {
    if (!raw || raw === 'undefined' || raw === 'null') {
      return { ok: false, message: 'Host did not return a response.' };
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return { ok: false, message: 'Invalid host JSON: ' + String(raw).slice(0, 160) };
    }
  }

  function evalHost(script, done) {
    if (!cs) {
      done('');
      return;
    }
    try {
      cs.evalScript(script, done);
    } catch (e) {
      done(JSON.stringify({ ok: false, message: 'evalScript threw: ' + e.message }));
    }
  }

  function ensureLoaded(done) {
    if (hostLoaded) { done(true); return; }
    if (!cs || HOST === 'BROWSER') { done(false); return; }

    var extPath = '';
    try {
      extPath = cs.getSystemPath(global.SystemPath.EXTENSION).replace(/\\/g, '/');
    } catch (ePath) {}
    var targetJsx = extPath ? (extPath + (HOST === 'AEFT' ? '/host/ae/index.jsx' : '/host/ppro/index.jsx')) : '';

    function checkReady(reply) {
      if (reply === 'OK|HOST_LOADED' || reply === 'OK|HOST_ALREADY_LOADED' || reply === 'true') {
        hostLoaded = true;
        done(true);
        return true;
      }
      return false;
    }

    if (typeof global.tmLoadTextMotionHostV2 === 'function' || targetJsx) {
      evalHost("typeof $._TMN_ !== 'undefined' ? 'OK|HOST_ALREADY_LOADED' : (typeof tmLoadTextMotionHostV2 === 'function' ? tmLoadTextMotionHostV2('" + escapeJsStr(targetJsx) + "') : 'NO_BOOT')", function (r1) {
        if (checkReady(r1)) return;
        if (!targetJsx) {
          loadError = String(r1 || 'HOST_PATH_MISSING');
          done(false);
          return;
        }
        // Fallback: direct $.evalFile in case ScriptPath bootstrap did not execute
        evalHost("$.evalFile('" + escapeJsStr(targetJsx) + "'); (typeof $._TMN_ !== 'undefined' ? 'OK|HOST_LOADED' : 'ERR|DIRECT_EVAL_FAILED')", function (r2) {
          if (checkReady(r2)) return;
          loadError = String(r2 || r1 || 'HOST_LOAD_FAILED');
          done(false);
        });
      });
    } else {
      done(false);
    }
  }

  TM.host = {
    detect: function () {
      detectHost();
      if (document && document.body) {
        document.body.setAttribute('data-host', HOST);
      }
      return HOST;
    },
    init: function (cb) {
      detectHost();
      document.body.setAttribute('data-host', HOST);
      ensureLoaded(function (ok) {
        if (cb) cb({ host: HOST, loaded: ok, error: loadError, cepActive: !!cs });
      });
    },
    getHostId: function () { return HOST; },
    getCS: function () { return cs; },
    isCEP: function () { return !!cs; },
    getExtensionPath: function () {
      if (!cs) return '';
      try { return cs.getSystemPath(global.SystemPath.EXTENSION).replace(/\\/g, '/'); } catch (e) { return ''; }
    },
    getLoadError: function () { return loadError; },
    callHost: function (fnKey, argObj, done) {
      var cb = typeof done === 'function' ? done : function () {};
      if (!cs) {
        cb({ ok: false, offline: true, message: 'Host bridge inactive (Browser Preview).' });
        return;
      }
      var hostFn = FN_MAP[fnKey];
      if (!hostFn) {
        cb({ ok: false, message: 'Unsupported host operation: ' + fnKey });
        return;
      }
      ensureLoaded(function (ok) {
        if (!ok) {
          cb({ ok: false, message: 'Host bridge unavailable: ' + (loadError || 'UNKNOWN') });
          return;
        }
        var payload = argObj === undefined ? {} : argObj;
        var script = hostFn + "('" + escapeJsStr(JSON.stringify(payload)) + "')";
        var settled = false;
        var timeoutMs = HOST_CALL_TIMEOUT;
        if (fnKey === 'tmApplyWordCaptions' || fnKey === 'tmExecuteMultiClipSplit') {
          var batchLen = (payload && payload.chunks && payload.chunks.length) ? payload.chunks.length : 0;
          timeoutMs = Math.max(HOST_CALL_TIMEOUT, 30000 + Math.min(90000, batchLen * 800));
        }
        var timer = global.setTimeout(function () {
          if (!settled) {
            settled = true;
            cb({ ok: false, message: 'Adobe host call timed out.' });
          }
        }, timeoutMs);
        evalHost(script, function (raw) {
          if (settled) return;
          settled = true;
          global.clearTimeout(timer);
          if (raw === 'EvalScript error.') {
            cb({ ok: false, message: 'ExtendScript evaluation error in ' + fnKey });
            return;
          }
          cb(parseReply(raw));
        });
      });
    }
  };
}(window));
