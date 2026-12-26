(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function audit(opts) {
    opts = opts || {};
    var registry = opts.registry || TM.registry || (typeof require === 'function' ? require('./animation-registry.js') : null);
    var schema = opts.schema || TM.schema || (typeof require === 'function' ? require('./preset-schema.js') : null);
    var evaluator = opts.evaluator || TM.evaluator || (typeof require === 'function' ? require('./evaluator.js') : null);
    var plugDisc = opts.pluginDiscovery || TM.pluginDiscovery || (typeof require === 'function' ? require('./plugin-discovery.js') : null);
    var plugAdapters = opts.pluginAdapters || TM.pluginAdapters || (typeof require === 'function' ? require('./plugin-adapters.js') : null);

    var presets = registry ? registry.getAll() : [];
    var spec60 = (registry && registry.SPEC_60_MAPPING) || [];
    var validChannels = (schema && schema.VALID_CHANNELS) || {};
    var validCatalogPlugins = (plugDisc && plugDisc.CANDIDATE_CATALOG) || {};

    var issues = {
      missingIds: [],
      duplicateIds: [],
      duplicateNames: [],
      invalidSchemaVersions: [],
      missingCategories: [],
      invalidChannels: [],
      missingDefaults: [],
      invalidDurations: [],
      invalidScopes: [],
      missingFallbacks: [],
      missingPreviews: [],
      invalidPluginDeps: [],
      conflictingPropertyWrites: [],
      invalidPhaseBoundaries: []
    };

    var seenIds = {};
    var seenNames = {};
    var byId = {};
    var entries = [];
    var validScopes = { full: 1, character: 1, word: 1, line: 1, sentence: 1, paragraph: 1, range: 1, keyword: 1 };

    for (var i = 0; i < presets.length; i++) {
      var p = presets[i];
      if (!p || !p.id) {
        issues.missingIds.push({ index: i, name: p ? p.name : 'unknown' });
        continue;
      }
      if (seenIds[p.id]) {
        issues.duplicateIds.push(p.id);
      } else {
        seenIds[p.id] = true;
      }
      byId[p.id] = p;

      var normNm = String(p.name || '').trim().toLowerCase();
      if (!normNm) {
        issues.missingIds.push({ index: i, id: p.id, reason: 'missing name' });
      } else if (seenNames[normNm]) {
        issues.duplicateNames.push({ id: p.id, name: p.name, conflictsWith: seenNames[normNm] });
      } else {
        seenNames[normNm] = p.id;
      }

      if (!p.schemaVersion || p.schemaVersion < 1) {
        issues.invalidSchemaVersions.push(p.id);
      }
      if (!p.category || typeof p.category !== 'string') {
        issues.missingCategories.push(p.id);
      }
      if (!p.defaultEasing || !(p.defaultDuration > 0)) {
        issues.missingDefaults.push(p.id);
      }
      if (!isFinite(p.defaultDuration) || p.defaultDuration <= 0 || p.defaultDuration > 30) {
        issues.invalidDurations.push(p.id);
      }

      if (!p.scopes || !p.scopes.length) {
        issues.invalidScopes.push(p.id);
      } else {
        for (var s = 0; s < p.scopes.length; s++) {
          if (!validScopes[p.scopes[s]]) issues.invalidScopes.push(p.id + ':' + p.scopes[s]);
        }
      }

      if (p.channels) {
        for (var ck in p.channels) {
          if (Object.prototype.hasOwnProperty.call(p.channels, ck) && !validChannels[ck]) {
            issues.invalidChannels.push(p.id + ':' + ck);
          }
        }
      }

      // Check conflicting keyframe stops at exact same normalized t with distinct values
      var phasesToCheck = ['in', 'loop', 'out'];
      for (var phIdx = 0; phIdx < phasesToCheck.length; phIdx++) {
        var phName = phasesToCheck[phIdx];
        var phTracks = p.keyframes && p.keyframes[phName];
        if (!phTracks) continue;
        for (var trkName in phTracks) {
          if (!Object.prototype.hasOwnProperty.call(phTracks, trkName)) continue;
          var arr = phTracks[trkName];
          for (var si = 1; si < arr.length; si++) {
            if (Math.abs(arr[si].t - arr[si - 1].t) < 1e-6 && arr[si].v !== arr[si - 1].v) {
              issues.conflictingPropertyWrites.push(p.id + '.' + phName + '.' + trkName + '@t=' + arr[si].t);
            }
          }
        }
      }

      // Validate optional plugin strategies exist in discovery catalog & declare native fallback
      if (p.pluginStrategies && p.pluginStrategies.length) {
        if (!p.nativeFallback) {
          issues.missingFallbacks.push(p.id);
        }
        for (var ps = 0; ps < p.pluginStrategies.length; ps++) {
          var st = p.pluginStrategies[ps];
          if (!validCatalogPlugins[st.pluginId]) {
            issues.invalidPluginDeps.push(p.id + ':' + st.pluginId);
          }
        }
      }

      // Validate phase boundary construction & evaluator execution
      var previewSupported = true;
      if (evaluator) {
        try {
          var testPhase = (p.phases && p.phases.indexOf('in') !== -1) ? 'in' : (p.defaultPhase || 'loop');
          var plan = evaluator.buildPhasePlan(p, { phase: testPhase });
          for (var wi = 1; wi < plan.windows.length; wi++) {
            if (plan.windows[wi].startSec < plan.windows[wi - 1].endSec - 1e-4) {
              issues.invalidPhaseBoundaries.push(p.id + ' overlap');
            }
          }
          if (plan.windows.length) {
            var midState = evaluator.evaluateAtTime(plan, plan.totalDuration * 0.5);
            if (!midState) previewSupported = false;
          }
        } catch (eEv) {
          previewSupported = false;
          issues.invalidPhaseBoundaries.push(p.id + ':' + eEv.message);
        }
      }
      if (!previewSupported) issues.missingPreviews.push(p.id);

      var pproBackend = plugAdapters ? plugAdapters.selectBackend(p, { backendPreference: 'auto' }, 'PPRO') : null;
      var aeBackend = plugAdapters ? plugAdapters.selectBackend(p, { backendPreference: 'auto' }, 'AEFT') : null;

      entries.push({
        id: p.id,
        name: p.name,
        category: p.category,
        schemaVersion: p.schemaVersion,
        hosts: p.hosts,
        scopes: p.scopes,
        phases: p.phases,
        defaultDuration: p.defaultDuration,
        defaultStagger: p.defaultStagger,
        defaultEasing: p.defaultEasing,
        properties: p.properties,
        requiredEffects: p.requiredEffects,
        optionalPlugins: p.optionalPlugins,
        nativeFallback: p.nativeFallback ? p.nativeFallback.label : 'Native Keyframes',
        fallbackQuality: p.nativeFallback ? p.nativeFallback.quality : 'Equivalent',
        performanceCost: p.performanceCost,
        pproStatus: pproBackend ? pproBackend.statusLabel : 'Native',
        aeStatus: aeBackend ? aeBackend.statusLabel : 'Native',
        previewFidelity: (p.previewConfig && p.previewConfig.fidelity) || 'exact'
      });
    }

    // Compare against the Original 60-Animation Specification
    var spec60Coverage = [];
    var missingFromSpec60 = [];
    for (var m = 0; m < spec60.length; m++) {
      var item = spec60[m];
      var target = byId[item.id] || null;
      spec60Coverage.push({
        num: item.num,
        specName: item.name,
        specCategory: item.category,
        presetId: item.id,
        present: !!target,
        resolvedName: target ? target.name : null
      });
      if (!target) missingFromSpec60.push(item);
    }

    var totalErrors = 0;
    for (var ik in issues) {
      if (Object.prototype.hasOwnProperty.call(issues, ik)) {
        totalErrors += issues[ik].length;
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      buildVersion: TM.BUILD_VERSION || '0.8.0-p5',
      summary: {
        totalUniquePresets: presets.length,
        spec60Total: spec60.length,
        spec60Covered: spec60.length - missingFromSpec60.length,
        missingFromSpec60Count: missingFromSpec60.length,
        totalValidationErrors: totalErrors
      },
      issues: issues,
      missingFromSpec60: missingFromSpec60,
      spec60Coverage: spec60Coverage,
      presets: entries
    };
  }

  var api = { audit: audit };
  TM.catalogValidator = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
