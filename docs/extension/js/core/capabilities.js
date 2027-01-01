(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  // Build constant rendered in header/diagnostics so stale CEP deploys are immediately visible.
  TM.BUILD_VERSION = '1.1.1';
  TM.BUILD_DATE = '2027-01-01';

  var runtimeState = {
    PPRO: {
      verifiedEffects: {},
      discoveryProbed: false,
      vectorMotionVerified: false,
      timebaseVerified: false,
      lastProbeAt: null
    },
    AEFT: {
      verifiedEffects: {},
      discoveryProbed: false,
      textAnimatorVerified: false,
      lastProbeAt: null
    }
  };

  var CAPS = {
    PPRO: {
      hostId: 'PPRO',
      hostLabel: 'Premiere Pro',
      badgeClass: 'ppro',
      supportsNativeKeyframes: true,
      supportsPositionAlign: true,
      supportsMogrtImport: true,
      supportsMogrtExport: false,
      supportsPerCharKeyframe: false,
      supportsTemporalEaseHandles: false,
      supportedScopes: {
        full: { supported: true, strategy: 'native-clip', indicator: 'Native Whole Graphic', status: 'Implemented — Host Testing Required', label: 'Entire Text (Clip)' },
        character: { supported: false, strategy: 'mogrt', indicator: 'MOGRT', status: 'MOGRT / Multi-Clip Required', label: 'Character' },
        word: { supported: false, strategy: 'mogrt', indicator: 'MOGRT', status: 'MOGRT / Multi-Clip Required', label: 'Word' },
        line: { supported: false, strategy: 'mogrt', indicator: 'MOGRT', status: 'MOGRT / Multi-Clip Required', label: 'Line' },
        sentence: { supported: false, strategy: 'mogrt', indicator: 'MOGRT', status: 'MOGRT Required', label: 'Sentence' },
        paragraph: { supported: false, strategy: 'mogrt', indicator: 'MOGRT', status: 'MOGRT Required', label: 'Paragraph' },
        range: { supported: false, strategy: 'unsupported', indicator: 'Unsupported', status: 'Unsupported', label: 'Char Range' },
        keyword: { supported: false, strategy: 'unsupported', indicator: 'Unsupported', status: 'Unsupported', label: 'Keyword' }
      },
      targetingOptions: [
        { id: 'full', label: 'All', supported: true },
        { id: 'letter', label: 'Letter', supported: true, requiresStrategy: true },
        { id: 'word', label: 'Word', supported: true, requiresStrategy: true },
        { id: 'line', label: 'Line', supported: true, requiresStrategy: true }
      ],
      hiddenTargetingNote: 'Premiere Pro native graphics animate whole-clip unless MOGRT or Multi-Clip strategy is chosen.',
      supportsStackReorder: false,
      supportsStackRemove: false,
      supportsStackEnable: false,
      supportsStackDuplicate: false,
      supportsNativePresetWrite: false,
      notes: 'Native keyframes operate on Vector Motion / Motion & Opacity plus discovered native effects (Gaussian Blur, Directional Blur, Crop, Transform, Tint approx).'
    },
    AEFT: {
      hostId: 'AEFT',
      hostLabel: 'After Effects',
      badgeClass: 'aeft',
      supportsNativeKeyframes: true,
      supportsPositionAlign: true,
      supportsMogrtImport: false,
      supportsMogrtExport: true,
      supportsPerCharKeyframe: true,
      supportsTemporalEaseHandles: true,
      supportedScopes: {
        full: { supported: true, strategy: 'layer-transform', indicator: 'Native Whole Graphic', status: 'Implemented — Host Testing Required', label: 'Entire Text' },
        character: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Character' },
        word: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Word' },
        line: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Line' },
        sentence: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Sentence' },
        paragraph: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Paragraph' },
        range: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Char Range' },
        keyword: { supported: true, strategy: 'text-animator', indicator: 'Native Text Animator', status: 'Implemented — Host Testing Required', label: 'Keyword' }
      },
      targetingOptions: [
        { id: 'full', label: 'All', supported: true },
        { id: 'letter', label: 'Letter', supported: true },
        { id: 'word', label: 'Word', supported: true },
        { id: 'line', label: 'Line', supported: true }
      ],
      hiddenTargetingNote: 'After Effects executes Character, Word, Line, Range & Keyword animations via native Text Animators & Selectors.',
      supportsStackReorder: false,
      supportsStackRemove: false,
      supportsStackEnable: false,
      supportsStackDuplicate: false,
      supportsNativePresetWrite: false,
      notes: 'Uses Layer Transform keyframes (Phase 1) & Text Animators; exports self-contained .mogrt templates.'
    },
    BROWSER: {
      hostId: 'BROWSER',
      hostLabel: 'Browser Preview',
      badgeClass: '',
      supportsNativeKeyframes: false,
      supportsPositionAlign: false,
      supportsMogrtImport: false,
      supportsMogrtExport: false,
      supportsPerCharKeyframe: false,
      supportsTemporalEaseHandles: false,
      supportedScopes: {
        full: { supported: true, strategy: 'preview', status: 'Preview Only', label: 'Entire Text' },
        character: { supported: true, strategy: 'preview', status: 'Preview Only', label: 'Character' },
        word: { supported: true, strategy: 'preview', status: 'Preview Only', label: 'Word' },
        line: { supported: true, strategy: 'preview', status: 'Preview Only', label: 'Line' }
      },
      targetingOptions: [
        { id: 'full', label: 'Entire Text', supported: true },
        { id: 'letter', label: 'Character', supported: true },
        { id: 'word', label: 'Word', supported: true }
      ],
      hiddenTargetingNote: 'Running in browser preview. Open inside Premiere Pro or After Effects to apply animations.',
      supportsStackReorder: false,
      supportsStackRemove: false,
      supportsStackEnable: false,
      supportsStackDuplicate: false,
      supportsNativePresetWrite: false,
      notes: 'Running outside Adobe CEP host; host calls are disabled.'
    }
  };

  function normScopeId(scope) {
    if (scope === 'letter') return 'character';
    return scope || 'full';
  }

  TM.capabilities = {
    get: function (hostId) {
      return CAPS[hostId] || CAPS.BROWSER;
    },
    getRuntimeState: function (hostId) {
      return runtimeState[hostId] || null;
    },
    recordProbe: function (hostId, probeData) {
      if (!runtimeState[hostId] || !probeData) return;
      runtimeState[hostId].lastProbeAt = Date.now();
      if (probeData.hasVectorMotion !== undefined) runtimeState[hostId].vectorMotionVerified = !!probeData.hasVectorMotion;
      if (probeData.effects && typeof probeData.effects === 'object') {
        runtimeState[hostId].discoveryProbed = true;
        for (var ek in probeData.effects) {
          if (Object.prototype.hasOwnProperty.call(probeData.effects, ek)) {
            runtimeState[hostId].verifiedEffects[ek] = !!probeData.effects[ek].available;
          }
        }
        if (TM.effectRegistry && TM.effectRegistry.recordHostDiscovery) {
          TM.effectRegistry.recordHostDiscovery(hostId, probeData);
        }
      }
      if ((probeData.plugins || probeData.thirdPartyEffects || probeData.candidates) && TM.pluginDiscovery && TM.pluginDiscovery.recordRuntimeDiscovery) {
        TM.pluginDiscovery.recordRuntimeDiscovery(hostId, probeData);
      }
      if (probeData.verifiedEffects && typeof probeData.verifiedEffects === 'object') {
        runtimeState[hostId].discoveryProbed = true;
        for (var k in probeData.verifiedEffects) {
          if (Object.prototype.hasOwnProperty.call(probeData.verifiedEffects, k)) {
            runtimeState[hostId].verifiedEffects[k] = probeData.verifiedEffects[k];
          }
        }
      }
    },
    canTarget: function (hostId, targetId) {
      var c = this.get(hostId);
      for (var i = 0; i < c.targetingOptions.length; i++) {
        if (c.targetingOptions[i].id === targetId && c.targetingOptions[i].supported) return true;
      }
      return false;
    },
    validatePresetForHost: function (preset, scope, hostId, options) {
      options = options || {};
      var caps = this.get(hostId);
      var sId = normScopeId(scope);
      if (!preset) {
        return { executable: false, executionIndicator: 'Unsupported', statusLabel: 'No Preset', statusKind: 'neutral', reason: 'Select an animation preset.', warnings: [] };
      }
      if (hostId === 'BROWSER') {
        return { executable: false, executionIndicator: 'Preview Only', statusLabel: 'Preview Only', statusKind: 'neutral', reason: 'Standalone browser mode cannot write to Adobe hosts.', warnings: [] };
      }
      if (preset.hosts && preset.hosts.indexOf(hostId) === -1) {
        return { executable: false, executionIndicator: 'Unsupported', statusLabel: 'Unsupported on ' + hostId, statusKind: 'err', reason: preset.name + ' is not supported on ' + caps.hostLabel + '.', warnings: [] };
      }

      if (hostId === 'PPRO') {
        var pproStrategy = options.pproStrategy || (sId === 'full' ? 'whole-graphic' : (options.mogrtFile ? 'mogrt' : 'whole-graphic'));
        var pMode = preset.proceduralMode;
        var requiresUnitAnim = (pMode === 'typewriter' || pMode === 'reverse-typewriter' || pMode === 'scramble' || pMode === 'wave' || pMode === 'active-word' || pMode === 'active-word-box' || pMode === 'count-up');

        if (pproStrategy === 'mogrt') {
          if (!options.mogrtFile && !preset.mogrtTemplateId) {
            return {
              executable: false,
              executionIndicator: 'MOGRT',
              statusLabel: 'MOGRT Required',
              statusKind: 'warn',
              reason: 'Select or export an AE-authored .mogrt template from Presets > MOGRT Templates to execute "' + preset.name + '" with per-unit controls in Premiere Pro.',
              warnings: []
            };
          }
          return {
            executable: true,
            executionIndicator: 'MOGRT',
            statusLabel: 'MOGRT Ready (Confirm Required)',
            statusKind: 'ok',
            reason: 'Executes via parameterized AE-exported MOGRT in Premiere Pro (requires confirmation before timeline insertion).',
            warnings: []
          };
        }

        if (pproStrategy === 'multi-clip') {
          if (sId !== 'character' && sId !== 'word' && sId !== 'line') {
            return {
              executable: false,
              executionIndicator: 'Unsupported',
              statusLabel: 'Unsupported Scope',
              statusKind: 'warn',
              reason: 'Multi-clip duplication only supports Character, Word, or Line splits.',
              warnings: []
            };
          }
          return {
            executable: true,
            executionIndicator: 'Multi-Clip',
            statusLabel: 'Multi-Clip (Confirm Required)',
            statusKind: 'warn',
            reason: 'Duplicates editable text graphic per ' + sId + ' on empty upper video tracks (requires JSON Source Text & user confirmation; original clip stays intact).',
            warnings: ['Premiere multi-clip split preserves styling where Source Text is JSON-readable; manual X adjustment may be needed for proportional fonts.']
          };
        }

        if (requiresUnitAnim) {
          return {
            executable: false,
            executionIndicator: 'Preview Only',
            statusLabel: 'MOGRT Required on PPRO',
            statusKind: 'warn',
            reason: '"' + preset.name + '" requires per-unit / expression capabilities unavailable via whole-clip Premiere keyframes. Switch Strategy to AE MOGRT or use After Effects.',
            warnings: []
          };
        }
        if (sId !== 'full') {
          var canFallbackFull = !preset.scopes || preset.scopes.indexOf('full') !== -1 || preset.id === 'word-cascade' || preset.id === 'letter-wave' || preset.id === 'random-pop';
          if (!canFallbackFull) {
            return {
              executable: false,
              executionIndicator: 'Unsupported',
              statusLabel: 'MOGRT / Multi-Clip Required',
              statusKind: 'warn',
              reason: caps.hostLabel + ' cannot animate "' + sId + '" natively inside a single graphic. Choose MOGRT or Multi-Clip.',
              warnings: []
            };
          }
          return {
            executable: true,
            executionIndicator: 'Native Whole Graphic',
            statusLabel: 'Whole-Graphic Fallback (Not ' + sId + ')',
            statusKind: 'warn',
            reason: 'Premiere Pro native keyframes animate the entire graphic clip as one unit (not true ' + sId + '-level stagger unless using MOGRT or Multi-Clip).',
            warnings: ['Premiere Whole Graphic mode applies animation to the whole clip; switch to MOGRT or Multi-Clip for independent ' + sId + ' timing.']
          };
        }
      }

      var scopeInfo = (caps.supportedScopes && caps.supportedScopes[sId]) || { supported: false, status: 'Unsupported', indicator: 'Unsupported' };
      if (!scopeInfo.supported && !preset.isAEBuilder) {
        return {
          executable: false,
          executionIndicator: scopeInfo.indicator || 'Unsupported',
          statusLabel: scopeInfo.status,
          statusKind: 'warn',
          reason: caps.hostLabel + ' does not support "' + sId + '" scope natively for this preset.',
          warnings: []
        };
      }

      var liveAdapters = TM.pluginAdapters;
      if (!liveAdapters) {
        try { liveAdapters = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./plugin-adapters.js') : null; } catch (ePa) { liveAdapters = null; }
      }
      var backendInfo = liveAdapters ? liveAdapters.selectBackend(preset, options, hostId) : null;
      if (backendInfo && !backendInfo.executable) {
        return {
          executable: false,
          executionIndicator: 'Unavailable',
          statusLabel: backendInfo.statusLabel || 'Plugin Unavailable',
          statusKind: 'err',
          reason: backendInfo.blockedReason || 'Selected effect backend is unavailable.',
          backend: backendInfo,
          warnings: backendInfo.warnings || []
        };
      }

      var execIndicator = hostId === 'AEFT'
        ? (sId === 'full' && !preset.isAEBuilder && !preset.proceduralMode ? 'Native Whole Graphic' : 'Native Text Animator')
        : 'Native Whole Graphic';
      if (backendInfo && backendInfo.suite && backendInfo.suite !== 'native') {
        execIndicator = backendInfo.suite === 'sapphire' ? 'Sapphire' : (backendInfo.suite === 'continuum' ? 'Continuum' : 'Plugin');
      }

      var reqFx = (preset.hostRequiredEffects && preset.hostRequiredEffects[hostId]) || preset.requiredEffects || [];
      if (backendInfo && backendInfo.pluginId) {
        // Plugin replaces native blur effect when plugin handles blur
        reqFx = reqFx.filter(function (fxId) {
          return fxId !== 'gaussianBlur' && fxId !== 'directionalBlur' && fxId !== 'radialBlur';
        });
      }
      var rtState = runtimeState[hostId];
      var fxReg = TM.effectRegistry;
      if (!fxReg) {
        try { fxReg = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./effect-registry.js') : null; } catch (eFx) { fxReg = null; }
      }
      var missingFx = [];
      var allRuntimeConfirmed = reqFx.length > 0 && rtState && rtState.discoveryProbed;

      for (var i = 0; i < reqFx.length; i++) {
        var fxId = reqFx[i];
        var def = fxReg ? fxReg.getById(fxId) : null;
        if (def && def.hosts && def.hosts[hostId] && def.hosts[hostId].supported === false) {
          missingFx.push(fxId + ' (unsupported on ' + hostId + ')');
          continue;
        }
        if (rtState && rtState.discoveryProbed) {
          if (rtState.verifiedEffects[fxId] === false) {
            missingFx.push(fxId + ' (missing in running ' + hostId + ')');
          } else if (rtState.verifiedEffects[fxId] !== true) {
            allRuntimeConfirmed = false;
          }
        } else {
          allRuntimeConfirmed = false;
        }
      }

      if (missingFx.length > 0) {
        return {
          executable: false,
          executionIndicator: 'Unsupported',
          statusLabel: 'Effect Missing',
          statusKind: 'err',
          reason: 'Required native effect unavailable: ' + missingFx.join(', ') + '.',
          warnings: []
        };
      }

      var warnings = (backendInfo && backendInfo.warnings) ? backendInfo.warnings.slice() : [];
      if (hostId === 'PPRO' && preset.id === 'kinetic-flash') {
        warnings.push('Premiere Pro 2023 executes whole-clip Opacity, Scale, and Gaussian Blur natively. Per-word flash fill color and Glow are unsupported natively in Premiere (no Drop Shadow substitution is applied). Use After Effects or an AE-exported MOGRT for full per-word flash fill and glow.');
        return {
          executable: true,
          executionIndicator: execIndicator,
          statusLabel: 'Partially Supported (No Per-Word Glow/Fill)',
          statusKind: 'warn',
          reason: 'Opacity, Scale, and Gaussian Blur are native in Premiere Pro. Per-word fill flash color and Glow require After Effects Text Animators or an AE MOGRT.',
          backend: backendInfo,
          warnings: warnings
        };
      }
      if (hostId === 'AEFT' && preset.id === 'kinetic-flash') {
        warnings.push('After Effects animates per-word Opacity, Scale, Blur, Flash Fill Color, and Emphasis via native Text Animators; ADBE Glo2 bloom is layer-level in AE.');
      }
      if (hostId === 'AEFT' && preset.id === 'word-highlight-sweep') {
        warnings.push('After Effects Text Animators apply per-word highlight fill color; a moving rounded pill box behind each word requires a Shape Layer (sourceRectAtTime) or an AE MOGRT.');
      }
      if (hostId === 'PPRO' && preset.id === 'line-stack') {
        warnings.push('Premiere Pro native keyframes animate the whole clip from the left; alternating line-by-line entry requires After Effects or Multi-Clip/MOGRT.');
      }
      if (hostId === 'PPRO' && (preset.id === 'blue-to-white-blur-reveal' || preset.id === 'chatgpt-color-flow')) {
        warnings.push('Premiere Pro executes Y position, Gaussian Blur, and Opacity natively; fill color uses optional Tint approximation or requires an AE MOGRT for per-character fill color.');
        return {
          executable: true,
          executionIndicator: execIndicator,
          statusLabel: allRuntimeConfirmed ? 'Partially Supported (No Native Fill)' : 'Partially Supported',
          statusKind: 'warn',
          reason: 'Position, Gaussian Blur, and Opacity are supported. Arbitrary per-unit Source Text fill color is unavailable in Premiere natively.',
          backend: backendInfo,
          warnings: warnings
        };
      }

      if (backendInfo && backendInfo.pluginId) {
        return {
          executable: true,
          executionIndicator: execIndicator,
          statusLabel: backendInfo.verified ? 'Verified Plugin' : (backendInfo.runtimeConfirmed ? 'Runtime Detected' : 'Implemented — Host Testing Required'),
          statusKind: backendInfo.verified ? 'ok' : (backendInfo.runtimeConfirmed ? 'ok' : 'warn'),
          reason: 'Selected backend: ' + backendInfo.backendLabel + '.',
          backend: backendInfo,
          warnings: warnings
        };
      }

      if (reqFx.length > 0) {
        var label = allRuntimeConfirmed
          ? ((backendInfo && backendInfo.fallbackUsed) ? 'Verified Native Fallback' : 'Verified Native')
          : 'Implemented — Host Testing Required';
        return {
          executable: true,
          executionIndicator: execIndicator,
          statusLabel: label,
          statusKind: allRuntimeConfirmed ? 'ok' : ((backendInfo && backendInfo.fallbackQuality === 'Partial Approximation') ? 'warn' : 'neutral'),
          reason: allRuntimeConfirmed
            ? ('All required effects verified in running ' + caps.hostLabel + ' session.')
            : ('Native plan ready (' + reqFx.join(', ') + '); host effect availability verified upon execution.'),
          backend: backendInfo,
          warnings: warnings
        };
      }

      if (backendInfo && backendInfo.fallbackUsed) {
        return {
          executable: true,
          executionIndicator: execIndicator,
          statusLabel: backendInfo.fallbackQuality === 'Partial Approximation' ? 'Partially Supported' : backendInfo.statusLabel,
          statusKind: backendInfo.fallbackQuality === 'Partial Approximation' ? 'warn' : 'ok',
          reason: 'Using Native Fallback (' + backendInfo.fallbackQuality + '): ' + (backendInfo.fallbackReason || 'Native keyframes') + '.',
          backend: backendInfo,
          warnings: warnings
        };
      }

      if (hostId === 'PPRO' && !preset.isAEBuilder) {
        return {
          executable: true,
          executionIndicator: 'Native Whole Graphic',
          statusLabel: (rtState && rtState.vectorMotionVerified) ? 'Verified Native' : 'Implemented — Host Testing Required',
          statusKind: 'ok',
          reason: 'Ready to apply via Premiere keyframe engine with readback verification.',
          backend: backendInfo,
          warnings: warnings
        };
      }
      return {
        executable: true,
        executionIndicator: execIndicator,
        statusLabel: 'Implemented — Host Testing Required',
        statusKind: 'ok',
        reason: preset.isAEBuilder ? 'Ready to build AE Text Animator layer.' : ('Ready to apply ' + execIndicator + ' on selected AE layer(s).'),
        backend: backendInfo,
        warnings: warnings
      };
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TM.capabilities;
  }
}(typeof window !== 'undefined' ? window : globalThis));
