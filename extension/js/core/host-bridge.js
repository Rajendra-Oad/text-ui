(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var cs = null;
  var HOST = 'BROWSER';
  var hostLoaded = false;
  var loadError = '';
  var HOST_CALL_TIMEOUT = 6000;
  var INIT_TIMEOUT_MS = 5000;
  var loadingCallbacks = null;
  var cmdQueue = [];
  var cmdInFlight = false;
  var WRITE_FNS = {
    tmApplyAnimationPlan: 1,
    tmApplyPreset: 1,
    tmAlignClips: 1,
    tmClearAnimation: 1,
    tmRestorePrevious: 1,
    tmExecuteMultiClipSplit: 1,
    tmApplyWordCaptions: 1,
    tmImportTemplate: 1,
    tmSetTemplateParams: 1,
    tmPlaceSFX: 1,
    tmSaveUserPreset: 1,
    tmDeleteUserPreset: 1,
    ae_applyAnimationPlan: 1,
    ae_build: 1,
    ae_exportTemplate: 1,
    ae_buildMorph: 1,
    ae_deleteTemplate: 1
  };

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

  function flushLoadCallbacks(ok) {
    var list = loadingCallbacks || [];
    loadingCallbacks = null;
    for (var i = 0; i < list.length; i++) {
      try { list[i](ok); } catch (e) {}
    }
  }

  function ensureLoaded(done) {
    if (hostLoaded) { done(true); return; }
    if (!cs || HOST === 'BROWSER') { done(false); return; }
    if (loadingCallbacks) {
      loadingCallbacks.push(done);
      return;
    }
    loadingCallbacks = [done];

    var extPath = '';
    try {
      extPath = cs.getSystemPath(global.SystemPath.EXTENSION).replace(/\\/g, '/');
    } catch (ePath) {}
    var targetJsx = extPath ? (extPath + (HOST === 'AEFT' ? '/host/ae/index.jsx' : '/host/ppro/index.jsx')) : '';
    var settled = false;
    var initTimer = global.setTimeout(function () {
      if (settled) return;
      settled = true;
      loadError = 'HOST_INIT_TIMEOUT';
      flushLoadCallbacks(false);
    }, INIT_TIMEOUT_MS);

    function finish(ok) {
      if (settled) return;
      settled = true;
      global.clearTimeout(initTimer);
      if (ok) {
        hostLoaded = true;
        loadError = '';
      }
      flushLoadCallbacks(ok);
    }

    function checkReady(reply) {
      if (reply === 'OK|HOST_LOADED' || reply === 'OK|HOST_ALREADY_LOADED' || reply === 'true') {
        finish(true);
        return true;
      }
      return false;
    }

    if (typeof global.tmLoadTextMotionHostV2 === 'function' || targetJsx) {
      evalHost("typeof $._TMN_ !== 'undefined' ? 'OK|HOST_ALREADY_LOADED' : (typeof tmLoadTextMotionHostV2 === 'function' ? tmLoadTextMotionHostV2('" + escapeJsStr(targetJsx) + "') : 'NO_BOOT')", function (r1) {
        if (settled) return;
        if (checkReady(r1)) return;
        if (!targetJsx) {
          loadError = String(r1 || 'HOST_PATH_MISSING');
          finish(false);
          return;
        }
        // Fallback: direct $.evalFile in case ScriptPath bootstrap did not execute
        evalHost("$.evalFile('" + escapeJsStr(targetJsx) + "'); (typeof $._TMN_ !== 'undefined' ? 'OK|HOST_LOADED' : 'ERR|DIRECT_EVAL_FAILED')", function (r2) {
          if (settled) return;
          if (checkReady(r2)) return;
          loadError = String(r2 || r1 || 'HOST_LOAD_FAILED');
          finish(false);
        });
      });
    } else {
      finish(false);
    }
  }

  function pumpQueue() {
    if (cmdInFlight || !cmdQueue.length) return;
    var job = cmdQueue.shift();
    cmdInFlight = true;
    var settled = false;
    var timer = global.setTimeout(function () {
      if (settled) return;
      settled = true;
      cmdInFlight = false;
      job.cb({
        ok: false,
        timedOut: true,
        mayHaveExecuted: !!job.noAutoRetry,
        message: job.noAutoRetry
          ? 'Adobe host call timed out — verify timeline before retrying.'
          : 'Adobe host call timed out.'
      });
      pumpQueue();
    }, job.timeoutMs);

    evalHost(job.script, function (raw) {
      if (settled) return;
      settled = true;
      global.clearTimeout(timer);
      cmdInFlight = false;
      if (raw === 'EvalScript error.') {
        job.cb({ ok: false, mayHaveExecuted: !!job.noAutoRetry, message: 'ExtendScript evaluation error in ' + job.fnKey });
      } else {
        job.cb(parseReply(raw));
      }
      pumpQueue();
    });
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
      var t0 = (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now();
      detectHost();
      if (document && document.body) {
        document.body.setAttribute('data-host', HOST);
      }
      ensureLoaded(function (ok) {
        var elapsed = ((global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now()) - t0;
        if (cb) cb({ host: HOST, loaded: ok, error: loadError, cepActive: !!cs, handshakeMs: Math.round(elapsed * 10) / 10 });
      });
    },
    retryInit: function (cb) {
      hostLoaded = false;
      loadError = '';
      loadingCallbacks = null;
      TM.host.init(cb);
    },
    getHostId: function () { return HOST; },
    getCS: function () { return cs; },
    isCEP: function () { return !!cs; },
    isWriteFn: function (fnKey) { return !!WRITE_FNS[fnKey]; },
    getQueueDepth: function () { return cmdQueue.length + (cmdInFlight ? 1 : 0); },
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
        var timeoutMs = HOST_CALL_TIMEOUT;
        if (fnKey === 'tmApplyWordCaptions' || fnKey === 'tmExecuteMultiClipSplit') {
          var batchLen = (payload && payload.chunks && payload.chunks.length) ? payload.chunks.length : 0;
          timeoutMs = Math.max(HOST_CALL_TIMEOUT, 30000 + Math.min(90000, batchLen * 800));
        }
        cmdQueue.push({
          fnKey: fnKey,
          script: script,
          timeoutMs: timeoutMs,
          noAutoRetry: !!WRITE_FNS[fnKey],
          cb: cb
        });
        pumpQueue();
      });
    }
  };
}(window));
