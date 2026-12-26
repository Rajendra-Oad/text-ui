(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function el(id) { return document.getElementById(id); }

  function setChip(id, cls, text) {
    var d = el(id);
    if (!d) return;
    d.textContent = text;
    d.className = 'tm-status-badge ' + (cls || 'tm-chip-neutral');
  }

  var diagState = {
    lastPipelineTrace: null,
    lastApplyOutcome: null,
    lastError: null,
    lastRollbackStatus: 'None',
    lastHostLatencyMs: null,
    lastDeployVerify: null
  };

  TM.diagnostics = {
    getState: function () { return diagState; },
    recordPipelineTrace: function (trace, outcome) {
      diagState.lastPipelineTrace = trace || null;
      diagState.lastApplyOutcome = outcome ? {
        ok: !!outcome.ok,
        statusClassification: outcome.statusClassification || '',
        keyframeCount: outcome.keyframeCount || 0,
        message: outcome.message || ''
      } : null;
      if (trace && trace.hostLatencyMs !== undefined) diagState.lastHostLatencyMs = trace.hostLatencyMs;
      if (outcome && !outcome.ok) {
        diagState.lastError = outcome.message || 'Apply failed';
        diagState.lastRollbackStatus = /Incomplete rollback/i.test(String(outcome.message || ''))
          ? 'Incomplete (effect params zeroed)'
          : (/rolled back cleanly/i.test(String(outcome.message || '')) ? 'Clean Rollback Verified' : 'Aborted before write');
      } else if (outcome && outcome.ok) {
        diagState.lastError = null;
        diagState.lastRollbackStatus = 'None needed';
      }
    },
    exportReport: function () {
      var sel = TM.selection ? TM.selection.getState() : {};
      var hostId = TM.host ? TM.host.getHostId() : 'BROWSER';
      var plugSum = (TM.pluginDiscovery && TM.pluginDiscovery.getSummary)
        ? TM.pluginDiscovery.getSummary(hostId === 'BROWSER' ? 'PPRO' : hostId)
        : null;
      return JSON.stringify({
        generatedAt: new Date().toISOString(),
        buildVersion: TM.BUILD_VERSION,
        hostId: hostId,
        hostConnected: !!sel.connected,
        hostVersion: sel.hostVersion || 'unknown',
        selection: {
          hasSelection: !!sel.hasSelection,
          clipType: sel.clipType || '',
          hasVectorMotion: !!sel.hasVectorMotion,
          fps: sel.fps || 30,
          sourceTextAvailable: !!(sel.sourceText && sel.sourceText.length)
        },
        pluginCounts: plugSum ? plugSum.counts : null,
        previewMetrics: (TM.preview && TM.preview.getMetrics) ? TM.preview.getMetrics() : null,
        lastHostLatencyMs: diagState.lastHostLatencyMs,
        lastRollbackStatus: diagState.lastRollbackStatus,
        lastError: diagState.lastError,
        lastPipelineTrace: diagState.lastPipelineTrace,
        lastApplyOutcome: diagState.lastApplyOutcome,
        lastDeployVerify: diagState.lastDeployVerify
      }, null, 2);
    },
    verifyDeployment: function () {
      var cepManifestVer = null;
      var matched = null;
      var extPath = TM.host ? TM.host.getExtensionPath() : '';
      try {
        if (global.cep && global.cep.fs && extPath) {
          var mf = global.cep.fs.readFile(extPath + '/CSXS/manifest.xml');
          if (mf && mf.err === 0 && mf.data) {
            var m = mf.data.match(/ExtensionBundleVersion="([^"]+)"/);
            if (m) cepManifestVer = m[1];
          }
        }
      } catch (eM) {}
      var capBase = String(TM.BUILD_VERSION || '').split('-')[0];
      if (cepManifestVer) matched = (cepManifestVer === capBase || cepManifestVer === TM.BUILD_VERSION);
      diagState.lastDeployVerify = {
        buildVersion: TM.BUILD_VERSION,
        manifestVersion: cepManifestVer || 'unavailable-in-browser',
        hostLoaded: !!(TM.host && (!TM.host.isCEP() || !TM.host.getLoadError())),
        versionMatch: matched
      };
      return diagState.lastDeployVerify;
    },
    log: function (title, obj) {
      var logEl = el('tm-diag-log');
      if (!logEl) return;
      var txt = (typeof obj === 'string') ? obj : JSON.stringify(obj, null, 2);
      logEl.textContent = '[' + new Date().toLocaleTimeString() + '] ' + title + '\n' + txt;
    },
    updateStatus: function (bridgeInfo, runtime, selState) {
      var isCep = !!(bridgeInfo && bridgeInfo.cepActive);
      var rtOk = !!(runtime && runtime.ok);
      var selOk = !!(selState && selState.hasSelection);
      setChip('tm-chip-cep', isCep ? 'verified' : 'disk', isCep ? 'CEP 11' : 'Browser Preview');
      setChip('tm-chip-host', rtOk ? 'verified' : (isCep ? 'req' : 'tm-chip-neutral'), rtOk ? (TM.host.getHostId() + ' ' + runtime.version) : (isCep ? (TM.host.getHostId() + ' Offline') : 'Local Engine'));
      setChip('tm-chip-sel', selOk ? 'verified' : 'tm-chip-neutral', selOk ? 'Clip Selected' : 'No Clip');
      var pathEl = el('tm-diag-paths');
      if (pathEl) {
        var extPath = TM.host.getExtensionPath() || 'Standalone Browser';
        var invPaths = (global.TM_INVENTORY && global.TM_INVENTORY.paths) || {};
        pathEl.textContent =
          'Build: v' + TM.BUILD_VERSION + ' (' + TM.BUILD_DATE + ')\n' +
          'Extension Path: ' + extPath + '\n' +
          'Premiere 2023: ' + (invPaths.pproRoot || 'not cached') + '\n' +
          'After Effects 2023: ' + (invPaths.aeRoot || 'not cached') + '\n' +
          'MediaCore: ' + (invPaths.mediacore || 'not cached') +
          (bridgeInfo && bridgeInfo.error ? '\nBridge Error: ' + bridgeInfo.error : '');
      }
    },
    updatePluginSettingsSummary: function () {
      var sumEl = el('tm-plug-summary');
      var timeEl = el('tm-plug-last-scan');
      if (!TM.pluginDiscovery || !sumEl) return;
      var hostId = TM.host.getHostId() === 'BROWSER' ? 'PPRO' : TM.host.getHostId();
      var sum = TM.pluginDiscovery.getSummary(hostId);
      if (timeEl) {
        timeEl.textContent = sum.runtimeProbed && sum.lastRuntimeDiscoveryAt
          ? ('RT ' + new Date(sum.lastRuntimeDiscoveryAt).toLocaleTimeString())
          : ('Disk ' + (sum.lastDiskScanAt ? sum.lastDiskScanAt.slice(0, 10) : 'cached'));
      }
      var lines = [];
      for (var i = 0; i < sum.vendorGroups.length && i < 8; i++) {
        var g = sum.vendorGroups[i];
        var verStr = g.version ? (' v' + g.version) : '';
        var rtStr = sum.runtimeProbed ? (' · RT=' + (hostId === 'AEFT' ? g.runtimeCountAEFT : g.runtimeCountPPRO)) : '';
        lines.push(g.name + verStr + ' — ' + g.binaryCount + ' bin (' + g.diskStatus + rtStr + ')');
      }
      lines.push('FX Summary: Disk ' + sum.counts.diskDetected + ' · Runtime ' + sum.counts.runtimeDetected + ' · Verified ' + sum.counts.verified);
      sumEl.textContent = lines.join('\n');
    },
    setOpen: function (open) {
      var drawer = el('tm-diag-drawer');
      var animTab = el('tab-animations');
      var gearBtn = el('tm-btn-settings');
      var shell = el('tm-shell');
      var ws = el('tm-workspace');
      if (!drawer) return;
      drawer.hidden = !open;
      if (animTab) animTab.hidden = !!open;
      if (shell && shell.classList) shell.classList.toggle('is-settings-open', !!open);
      if (gearBtn && gearBtn.classList) gearBtn.classList.toggle('active', !!open);
      if (ws) ws.scrollTop = 0;
      if (open) TM.diagnostics.updatePluginSettingsSummary();
    },
    init: function () {
      var drawer = el('tm-diag-drawer');
      var gearBtn = el('tm-btn-settings');
      var closeBtn = el('tm-btn-settings-close');

      if (gearBtn && drawer) {
        gearBtn.addEventListener('click', function () {
          TM.diagnostics.setOpen(drawer.hidden);
        });
      }
      if (closeBtn && drawer) {
        closeBtn.addEventListener('click', function () {
          TM.diagnostics.setOpen(false);
        });
      }

      if (TM.pluginDiscovery) {
        TM.pluginDiscovery.loadDiskInventory();
        TM.diagnostics.updatePluginSettingsSummary();
      }

      var refreshPlugBtn = el('tm-btn-refresh-plugins');
      if (refreshPlugBtn) {
        refreshPlugBtn.addEventListener('click', function () {
          if (!TM.pluginDiscovery) return;
          TM.pluginDiscovery.refresh(TM.host, { reloadDisk: true }, function (res) {
            TM.diagnostics.updatePluginSettingsSummary();
            TM.diagnostics.log('Plugin Discovery (' + (res.ok ? 'Runtime' : 'Disk Only') + ')', res);
            if (TM.ui && TM.ui.animations && TM.ui.animations.refreshTimingWarnings) {
              TM.ui.animations.refreshTimingWarnings();
            }
          });
        });
      }

      var inspectFxBtn = el('tm-btn-inspect-plugin');
      if (inspectFxBtn) {
        inspectFxBtn.addEventListener('click', function () {
          var verifyBtn = el('tm-btn-verify-install');
      if (verifyBtn) {
        verifyBtn.addEventListener('click', function () {
          TM.diagnostics.log('Deployment & Version Check', TM.diagnostics.verifyDeployment());
        });
      }

      var runDiagBtn = el('tm-btn-run-diag');
      if (runDiagBtn) {
        runDiagBtn.addEventListener('click', function () {
          var hostId = TM.host ? TM.host.getHostId() : 'BROWSER';
          if (hostId === 'BROWSER') {
            TM.diagnostics.log('Full Diagnostic Report (Browser Preview)', JSON.parse(TM.diagnostics.exportReport()));
            return;
          }
          var t0 = Date.now();
          TM.host.callHost('tmGetRuntimeInfo', undefined, function (rt) {
            diagState.lastHostLatencyMs = Date.now() - t0;
            TM.diagnostics.verifyDeployment();
            TM.diagnostics.log('Live Host Diagnostics (' + hostId + ', ' + diagState.lastHostLatencyMs + 'ms)', {
              runtime: rt,
              report: JSON.parse(TM.diagnostics.exportReport())
            });
          });
        });
      }

      var exportDiagBtn = el('tm-btn-export-report');
      if (exportDiagBtn) {
        exportDiagBtn.addEventListener('click', function () {
          var rep = TM.diagnostics.exportReport();
          TM.diagnostics.log('Exported Diagnostic Report (No PII)', rep);
        });
      }

      var hostId = TM.host.getHostId();
          var fn = (hostId === 'AEFT') ? 'ae_inspectEffectParams' : 'tmInspectEffectParams';
          TM.host.callHost(fn, {}, function (res) {
            TM.diagnostics.log('Inspect Effect Parameters (' + hostId + ')', res);
          });
        });
      }

      var testFxBtn = el('tm-btn-test-plugin');
      if (testFxBtn) {
        testFxBtn.addEventListener('click', function () {
          var verifyBtn = el('tm-btn-verify-install');
      if (verifyBtn) {
        verifyBtn.addEventListener('click', function () {
          TM.diagnostics.log('Deployment & Version Check', TM.diagnostics.verifyDeployment());
        });
      }

      var runDiagBtn = el('tm-btn-run-diag');
      if (runDiagBtn) {
        runDiagBtn.addEventListener('click', function () {
          var hostId = TM.host ? TM.host.getHostId() : 'BROWSER';
          if (hostId === 'BROWSER') {
            TM.diagnostics.log('Full Diagnostic Report (Browser Preview)', JSON.parse(TM.diagnostics.exportReport()));
            return;
          }
          var t0 = Date.now();
          TM.host.callHost('tmGetRuntimeInfo', undefined, function (rt) {
            diagState.lastHostLatencyMs = Date.now() - t0;
            TM.diagnostics.verifyDeployment();
            TM.diagnostics.log('Live Host Diagnostics (' + hostId + ', ' + diagState.lastHostLatencyMs + 'ms)', {
              runtime: rt,
              report: JSON.parse(TM.diagnostics.exportReport())
            });
          });
        });
      }

      var exportDiagBtn = el('tm-btn-export-report');
      if (exportDiagBtn) {
        exportDiagBtn.addEventListener('click', function () {
          var rep = TM.diagnostics.exportReport();
          TM.diagnostics.log('Exported Diagnostic Report (No PII)', rep);
        });
      }

      var hostId = TM.host.getHostId();
          if (hostId === 'BROWSER') {
            TM.diagnostics.log('Test Effect on Clip', 'Open inside Premiere Pro 2023 or After Effects 2023 on a disposable test clip.');
            return;
          }
          var okConfirm = typeof global.confirm === 'function'
            ? global.confirm('Insert and verify S_Shake on the currently selected disposable clip/layer, then roll back/cleanup?')
            : false;
          if (!okConfirm) return;
          var fn = (hostId === 'AEFT') ? 'ae_testPluginEffect' : 'tmTestPluginEffect';
          TM.host.callHost(fn, {
            confirmed: true,
            pluginId: 's_shake',
            displayName: 'S_Shake',
            matchNameCandidates: ['S_Shake', 'Sapphire Shake']
          }, function (res) {
            if (res && res.ok && TM.pluginDiscovery) {
              TM.pluginDiscovery.recordRuntimeVerification(hostId, 's_shake', res);
              TM.diagnostics.updatePluginSettingsSummary();
            }
            TM.diagnostics.log('Test Plugin Effect (S_Shake)', res);
          });
        });
      }

      var fbBtn = el('tm-btn-view-fallback');
      if (fbBtn && TM.registry) {
        fbBtn.addEventListener('click', function () {
          var list = TM.registry.getAll();
          var matrix = [];
          for (var i = 0; i < list.length; i++) {
            if (list[i].nativeFallback || (list[i].pluginStrategies && list[i].pluginStrategies.length)) {
              matrix.push({
                preset: list[i].name,
                plugins: list[i].optionalPlugins,
                fallbackQuality: list[i].nativeFallback ? list[i].nativeFallback.quality : 'Equivalent',
                nativeFallback: list[i].nativeFallback ? list[i].nativeFallback.label : 'Native keyframes'
              });
            }
          }
          TM.diagnostics.log('Native Fallback Matrix', matrix);
        });
      }

      var verifyBtn = el('tm-btn-verify-install');
      if (verifyBtn) {
        verifyBtn.addEventListener('click', function () {
          TM.diagnostics.log('Deployment & Version Check', TM.diagnostics.verifyDeployment());
        });
      }

      var runDiagBtn = el('tm-btn-run-diag');
      if (runDiagBtn) {
        runDiagBtn.addEventListener('click', function () {
          var hostId = TM.host ? TM.host.getHostId() : 'BROWSER';
          if (hostId === 'BROWSER') {
            TM.diagnostics.log('Full Diagnostic Report (Browser Preview)', JSON.parse(TM.diagnostics.exportReport()));
            return;
          }
          var t0 = Date.now();
          TM.host.callHost('tmGetRuntimeInfo', undefined, function (rt) {
            diagState.lastHostLatencyMs = Date.now() - t0;
            TM.diagnostics.verifyDeployment();
            TM.diagnostics.log('Live Host Diagnostics (' + hostId + ', ' + diagState.lastHostLatencyMs + 'ms)', {
              runtime: rt,
              report: JSON.parse(TM.diagnostics.exportReport())
            });
          });
        });
      }

      var exportDiagBtn = el('tm-btn-export-report');
      if (exportDiagBtn) {
        exportDiagBtn.addEventListener('click', function () {
          var rep = TM.diagnostics.exportReport();
          TM.diagnostics.log('Exported Diagnostic Report (No PII)', rep);
        });
      }

      var hostId = TM.host.getHostId();
      var probes = [
        { id: 'tm-probe-p0', fn: 'tmProbeP0', host: 'PPRO' },
        { id: 'tm-probe-p1', fn: 'tmProbeP1', host: 'PPRO' },
        { id: 'tm-probe-p2', fn: 'tmProbeP2', host: 'PPRO' },
        { id: 'tm-probe-discover-fx', fn: (hostId === 'AEFT') ? 'ae_discoverEffects' : 'tmDiscoverEffects', host: 'BOTH' },
        { id: 'tm-probe-verify-p1', fn: (hostId === 'AEFT') ? 'ae_verifyPhase1' : 'tmVerifyPhase1', host: 'BOTH' },
        { id: 'tm-probe-p3', fn: 'tmProbeP3', host: 'AEFT' },
        { id: 'tm-probe-p4', fn: 'tmProbeP4', host: 'AEFT' },
        { id: 'tm-probe-p5', fn: 'tmProbeP5', host: 'AEFT' },
        { id: 'tm-probe-p6', fn: 'tmProbeP6', host: 'AEFT' }
      ];
      for (var i = 0; i < probes.length; i++) {
        (function (p) {
          var btn = el(p.id);
          if (!btn) return;
          if (hostId !== 'BROWSER' && p.host !== 'BOTH' && p.host !== hostId) btn.hidden = true;
          btn.addEventListener('click', function () {
            var liveHost = TM.host.getHostId();
            var fnName = p.fn;
            if (p.id === 'tm-probe-discover-fx') fnName = (liveHost === 'AEFT') ? 'ae_discoverEffects' : 'tmDiscoverEffects';
            if (p.id === 'tm-probe-verify-p1') fnName = (liveHost === 'AEFT') ? 'ae_verifyPhase1' : 'tmVerifyPhase1';
            TM.host.callHost(fnName, {}, function (res) {
              if (p.id === 'tm-probe-p0' && res && res.ok && res.clip) {
                TM.capabilities.recordProbe('PPRO', res.clip);
              }
              if (p.id === 'tm-probe-discover-fx' && res && res.ok) {
                TM.capabilities.recordProbe(liveHost === 'AEFT' ? 'AEFT' : 'PPRO', res);
              }
              TM.diagnostics.log('Probe ' + p.id.replace('tm-probe-', '').toUpperCase(), res);
            });
          });
        }(probes[i]));
      }
    }
  };
}(window));
