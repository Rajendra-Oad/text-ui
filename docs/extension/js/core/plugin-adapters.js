(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var discovery = TM.pluginDiscovery || safeReq('./plugin-discovery.js');
  var evaluator = TM.evaluator || safeReq('./evaluator.js');

  // Abstract normalized animation channels -> candidate plugin parameter matchNames / aliases.
  // Never hardcodes property indices; always resolves against host-discovered parameter descriptors.
  var PLUGIN_PARAM_SPECS = {
    's_shake': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        shakeIntensity: {
          matchNames: ['Amplitude', 'S_Shake-Amplitude', 'amplitude'],
          aliases: ['Amplitude', 'Shake Amount', 'Amount'],
          type: 'scalar',
          scale: 0.04, // 0..100 abstract intensity -> 0..4.0 Sapphire Amplitude
          min: 0,
          max: 16,
          required: true
        },
        shakeFrequency: {
          matchNames: ['Frequency', 'S_Shake-Frequency', 'frequency'],
          aliases: ['Frequency', 'Freq', 'Speed'],
          type: 'scalar',
          scale: 1,
          min: 0.1,
          max: 100
        },
        shakeAmpX: {
          matchNames: ['X Rel Amp', 'X Amplitude', 'x_rel_amp'],
          aliases: ['X Rel Amp', 'X Amplitude', 'Horiz Amp', 'X Shake Amp'],
          type: 'scalar',
          scale: 0.02,
          min: 0,
          max: 10
        },
        shakeAmpY: {
          matchNames: ['Y Rel Amp', 'Y Amplitude', 'y_rel_amp'],
          aliases: ['Y Rel Amp', 'Y Amplitude', 'Vert Amp', 'Y Shake Amp'],
          type: 'scalar',
          scale: 0.02,
          min: 0,
          max: 10
        },
        shakeTilt: {
          matchNames: ['Tilt Rel Amp', 'Z Angle', 'Rotate Amp', 'tilt_rel_amp'],
          aliases: ['Tilt Rel Amp', 'Z Rel Amp', 'Tilt Amp', 'Rotation Amp'],
          type: 'scalar',
          scale: 0.15,
          min: 0,
          max: 45
        },
        seed: {
          matchNames: ['Seed', 'Random Seed', 'seed'],
          aliases: ['Seed', 'Random Seed'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 100000
        }
      }
    },

    's_glow': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        glowIntensity: {
          matchNames: ['Brightness', 'Glow Brightness', 'brightness'],
          aliases: ['Brightness', 'Glow Brightness', 'Intensity', 'Glow Intensity'],
          type: 'scalar',
          scale: 0.035, // 0..100 -> 0..3.5
          min: 0,
          max: 25,
          required: true
        },
        glowRadius: {
          matchNames: ['Glow Width', 'Width', 'glow_width'],
          aliases: ['Glow Width', 'Width', 'Radius'],
          type: 'scalar',
          scale: 0.004, // px/abstract -> Sapphire normalized width
          min: 0,
          max: 2
        },
        glowColor: {
          matchNames: ['Color', 'Glow Color', 'color'],
          aliases: ['Color', 'Glow Color', 'Tint Color'],
          type: 'color'
        },
        glowThreshold: {
          matchNames: ['Threshold', 'threshold'],
          aliases: ['Threshold'],
          type: 'scalar',
          scale: 0.01,
          min: 0,
          max: 1
        }
      }
    },

    's_blur': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        blurAmount: {
          matchNames: ['Blur Rel', 'Blur Amount', 'Amount', 'Blur Width', 'blur_width'],
          aliases: ['Blur Width', 'Blur Amount', 'Blur Rel', 'Amount'],
          type: 'scalar',
          scale: 0.0025,
          min: 0,
          max: 5,
          required: true
        }
      }
    },

    's_blurDirectional': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        blurAmount: {
          matchNames: ['Blur Length', 'Amount', 'Blur', 'blur_length'],
          aliases: ['Blur Length', 'Amount', 'Blur'],
          type: 'scalar',
          scale: 0.002,
          min: 0,
          max: 5,
          required: true
        },
        blurDirection: {
          matchNames: ['Angle', 'Direction', 'angle'],
          aliases: ['Angle', 'Direction'],
          type: 'angle',
          scale: 1,
          min: -360,
          max: 360
        }
      }
    },

    's_blurMotion': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        blurAmount: {
          matchNames: ['Scale', 'Zoom', 'Blur Amount', 'Amount'],
          aliases: ['Blur Amount', 'Amount', 'To Z Dist'],
          type: 'scalar',
          scale: 0.02,
          min: -10,
          max: 10,
          required: true
        }
      }
    },

    's_flicker': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        flickerIntensity: {
          matchNames: ['Rand Amp', 'Random Amp', 'Amplitude', 'rand_amp'],
          aliases: ['Rand Amp', 'Random Amp', 'Amplitude', 'Flicker Amp'],
          type: 'scalar',
          scale: 0.01,
          min: 0,
          max: 5,
          required: true
        },
        seed: {
          matchNames: ['Seed', 'Random Seed'],
          aliases: ['Seed', 'Random Seed'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 100000
        }
      }
    },

    's_rays': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        glowIntensity: {
          matchNames: ['Rays Bright', 'Brightness', 'rays_bright'],
          aliases: ['Rays Bright', 'Brightness', 'Intensity'],
          type: 'scalar',
          scale: 0.03,
          min: 0,
          max: 20,
          required: true
        },
        glowRadius: {
          matchNames: ['Rays Length', 'Length', 'rays_length'],
          aliases: ['Rays Length', 'Length'],
          type: 'scalar',
          scale: 0.008,
          min: 0,
          max: 2
        }
      }
    },

    's_distort': {
      vendor: 'Boris FX',
      suite: 'sapphire',
      channels: {
        distortionAmount: {
          matchNames: ['Amount', 'BlurAmount', 'amount'],
          aliases: ['Amount', 'Distort Amount'],
          type: 'scalar',
          scale: 0.005,
          min: -10,
          max: 10,
          required: true
        }
      }
    },

    // --- Continuum Parameter Specs ---
    'bcc_videoGlitch': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        glitchIntensity: {
          matchNames: ['Glitch Amount', 'Master Amount', 'Intensity', 'Amount'],
          aliases: ['Glitch Amount', 'Master Amount', 'Amount', 'Intensity'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 200,
          required: true
        },
        rgbSeparation: {
          matchNames: ['Color Split', 'RGB Offset', 'Chromatic Aberration', 'RGB Separation'],
          aliases: ['Color Split', 'RGB Offset', 'Chromatic Aberration', 'RGB Separation', 'Channel Split'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 200
        },
        distortionAmount: {
          matchNames: ['Horizontal Offset', 'Horiz Offset', 'Displacement', 'Block Offset'],
          aliases: ['Horizontal Offset', 'Horiz Offset', 'Displacement', 'Block Displacement'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 500
        },
        seed: {
          matchNames: ['Random Seed', 'Seed'],
          aliases: ['Random Seed', 'Seed'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 100000
        }
      }
    },

    'bcc_glow': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        glowIntensity: {
          matchNames: ['Intensity', 'Glow Intensity', 'Master Intensity'],
          aliases: ['Intensity', 'Glow Intensity', 'Brightness'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 500,
          required: true
        },
        glowRadius: {
          matchNames: ['Blur', 'Glow Radius', 'Radius', 'Blur Radius'],
          aliases: ['Blur', 'Glow Radius', 'Radius', 'Glow Width'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 300
        },
        glowColor: {
          matchNames: ['Glow Color', 'Color', 'Tint'],
          aliases: ['Glow Color', 'Color', 'Tint'],
          type: 'color'
        },
        glowThreshold: {
          matchNames: ['Threshold'],
          aliases: ['Threshold'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 255
        }
      }
    },

    'bcc_gaussianBlur': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        blurAmount: {
          matchNames: ['Blur', 'Horizontal Blur', 'Bluriness'],
          aliases: ['Blur', 'Horizontal Blur', 'Blur Amount'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 500,
          required: true
        }
      }
    },

    'bcc_directionalBlur': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        blurAmount: {
          matchNames: ['Amount', 'Blur Amount', 'Blur Length'],
          aliases: ['Amount', 'Blur Amount', 'Blur Length'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 500,
          required: true
        },
        blurDirection: {
          matchNames: ['Angle', 'Direction'],
          aliases: ['Angle', 'Direction'],
          type: 'angle',
          scale: 1,
          min: -360,
          max: 360
        }
      }
    },

    'bcc_radialBlur': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        blurAmount: {
          matchNames: ['Amount', 'Blur Amount'],
          aliases: ['Amount', 'Blur Amount', 'Distance'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 400,
          required: true
        }
      }
    },

    'bcc_lensBlur': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        blurAmount: {
          matchNames: ['Iris Scale', 'Blur Amount', 'Radius'],
          aliases: ['Iris Scale', 'Blur Amount', 'Radius'],
          type: 'scalar',
          scale: 0.6,
          min: 0,
          max: 200,
          required: true
        }
      }
    },

    'bcc_lightSweep': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        lightSweepPosition: {
          matchNames: ['Center', 'Sweep Center', 'Position'],
          aliases: ['Center', 'Sweep Center', 'Position', 'Effect Center'],
          type: 'point2d',
          required: true
        },
        highlightIntensity: {
          matchNames: ['Sweep Intensity', 'Light Intensity', 'Intensity'],
          aliases: ['Sweep Intensity', 'Light Intensity', 'Intensity'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 400
        },
        glowColor: {
          matchNames: ['Light Color', 'Sweep Color', 'Color'],
          aliases: ['Light Color', 'Sweep Color', 'Color'],
          type: 'color'
        }
      }
    },

    'bcc_lightRays': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        glowIntensity: {
          matchNames: ['Ray Brightness', 'Brightness', 'Intensity'],
          aliases: ['Ray Brightness', 'Brightness', 'Intensity'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 400,
          required: true
        },
        glowRadius: {
          matchNames: ['Ray Length', 'Length'],
          aliases: ['Ray Length', 'Length'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 400
        }
      }
    },

    'bcc_turbulence': {
      vendor: 'Boris FX',
      suite: 'continuum',
      channels: {
        distortionAmount: {
          matchNames: ['Displacement', 'Amount', 'Scale'],
          aliases: ['Displacement', 'Amount'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 500,
          required: true
        }
      }
    },

    // --- Generic Installed Effects ---
    'deep_glow_2': {
      vendor: 'MediaCore / aescripts',
      suite: 'other',
      channels: {
        glowIntensity: {
          matchNames: ['Exposure', 'Intensity'],
          aliases: ['Exposure', 'Intensity'],
          type: 'scalar',
          scale: 0.025,
          min: 0,
          max: 10,
          required: true
        },
        glowRadius: {
          matchNames: ['Radius'],
          aliases: ['Radius'],
          type: 'scalar',
          scale: 3,
          min: 0,
          max: 2000
        },
        glowColor: {
          matchNames: ['Tint', 'Glow Color', 'Color'],
          aliases: ['Tint', 'Glow Color', 'Color'],
          type: 'color'
        }
      }
    },

    'glitchify': {
      vendor: 'AE Third-Party',
      suite: 'other',
      channels: {
        glitchIntensity: {
          matchNames: ['Glitch', 'Amount', 'Master'],
          aliases: ['Glitch', 'Amount', 'Master'],
          type: 'scalar',
          scale: 1,
          min: 0,
          max: 100,
          required: true
        }
      }
    },

    'displacer_pro': {
      vendor: 'Plugin Everything',
      suite: 'other',
      channels: {
        distortionAmount: {
          matchNames: ['Translate X', 'Displacement', 'Max Offset'],
          aliases: ['Translate X', 'Displacement'],
          type: 'scalar',
          scale: 1,
          min: -1000,
          max: 1000,
          required: true
        }
      }
    }
  };

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[\s_\-\.:\(\)]+/g, '');
  }

  function validateParamValue(paramDesc, specType, rawValue) {
    var actualType = (paramDesc && paramDesc.valueType) || specType;
    if (actualType === 'custom' || actualType === 'no_value' || actualType === 'unsupported') {
      return { valid: false, reason: 'Parameter uses custom/unsupported binary property type and cannot be written safely.' };
    }
    var isArr = Object.prototype.toString.call(rawValue) === '[object Array]';

    if (actualType === 'point2d') {
      if (!isArr || rawValue.length < 2 || typeof rawValue[0] !== 'number' || typeof rawValue[1] !== 'number') {
        return { valid: false, reason: 'Vector dimension mismatch: expected 2D array [x, y] for ' + (paramDesc ? paramDesc.displayName : 'property') };
      }
      return { valid: true, value: [Number(rawValue[0]), Number(rawValue[1])] };
    }
    if (actualType === 'point3d') {
      if (!isArr || rawValue.length < 2) {
        return { valid: false, reason: 'Vector dimension mismatch: expected 3D array [x, y, z].' };
      }
      return { valid: true, value: [Number(rawValue[0]), Number(rawValue[1]), Number(rawValue[2] !== undefined ? rawValue[2] : 0)] };
    }
    if (actualType === 'color') {
      if (typeof rawValue === 'string' && /^#[0-9a-fA-F]{6}$/i.test(rawValue) && evaluator && evaluator.hexToNormalizedRgba) {
        return { valid: true, value: evaluator.hexToNormalizedRgba(rawValue), hex: rawValue.toUpperCase() };
      }
      if (isArr && rawValue.length >= 3) {
        return { valid: true, value: rawValue.slice(0, 4) };
      }
      return { valid: false, reason: 'Color format mismatch: expected #RRGGBB or RGBA vector.' };
    }
    if (actualType === 'bool') {
      if (isArr) return { valid: false, reason: 'Cannot write vector array to boolean parameter.' };
      return { valid: true, value: rawValue ? 1 : 0 };
    }
    if (actualType === 'enum') {
      if (isArr) return { valid: false, reason: 'Cannot write vector array to enumeration parameter.' };
      if (paramDesc && paramDesc.enumOptions && paramDesc.enumOptions.length) {
        if (typeof rawValue === 'string') {
          var idx = paramDesc.enumOptions.indexOf(rawValue);
          if (idx === -1) return { valid: false, reason: 'Invalid enumeration option "' + rawValue + '".' };
          return { valid: true, value: idx + 1 };
        }
      }
      var enumNum = Number(rawValue);
      if (!isFinite(enumNum)) return { valid: false, reason: 'Invalid enumeration index.' };
      return { valid: true, value: Math.round(enumNum) };
    }

    // scalar or angle
    if (isArr || typeof rawValue === 'object') {
      return { valid: false, reason: 'Type mismatch: cannot write array/object into scalar parameter ' + (paramDesc ? paramDesc.displayName : '') };
    }
    var n = Number(rawValue);
    if (!isFinite(n)) return { valid: false, reason: 'Non-finite numeric value.' };
    var min = (paramDesc && typeof paramDesc.min === 'number') ? paramDesc.min : null;
    var max = (paramDesc && typeof paramDesc.max === 'number') ? paramDesc.max : null;
    if (min !== null && n < min) n = min;
    if (max !== null && n > max) n = max;
    return { valid: true, value: Number(n.toFixed(4)) };
  }

  function matchDiscoveredParam(spec, discoveredParams) {
    if (!discoveredParams || !discoveredParams.length) return null;
    var i, c, p;
    var candidates = (spec.matchNames || []).concat(spec.aliases || []);
    // 1. Exact or normalized matchName check first (independent of numeric property index)
    for (c = 0; c < candidates.length; c++) {
      var nc = norm(candidates[c]);
      for (i = 0; i < discoveredParams.length; i++) {
        p = discoveredParams[i];
        if (p.matchName && (p.matchName === candidates[c] || norm(p.matchName) === nc)) {
          return p;
        }
      }
    }
    // 2. Display name / alias check (localized or renamed parameter lookup)
    for (c = 0; c < candidates.length; c++) {
      var na = norm(candidates[c]);
      for (i = 0; i < discoveredParams.length; i++) {
        p = discoveredParams[i];
        if (p.displayName && norm(p.displayName) === na) {
          return p;
        }
      }
    }
    return null;
  }

  function resolveParameters(pluginId, discoveredParams, abstractChannelNames) {
    var pluginSpec = PLUGIN_PARAM_SPECS[pluginId];
    if (!pluginSpec) {
      return { ok: false, resolved: {}, missingRequired: abstractChannelNames || [], errors: ['No adapter parameter specification defined for "' + pluginId + '".'] };
    }
    var rec = discovery ? discovery.getRecord(pluginId) : null;
    if (rec && rec.proprietaryUI) {
      return { ok: false, resolved: {}, missingRequired: abstractChannelNames || [], errors: [rec.displayName + ' uses a proprietary internal UI and does not expose reliable ExtendScript keyframeable parameters.'] };
    }

    var resolved = {};
    var missingRequired = [];
    var errors = [];
    var channels = abstractChannelNames && abstractChannelNames.length ? abstractChannelNames : Object.keys(pluginSpec.channels);

    for (var i = 0; i < channels.length; i++) {
      var ch = channels[i];
      var chSpec = pluginSpec.channels[ch];
      if (!chSpec) continue;

      var matched = discoveredParams ? matchDiscoveredParam(chSpec, discoveredParams) : null;
      if (discoveredParams && !matched) {
        if (chSpec.required) {
          missingRequired.push(ch);
          errors.push('Required channel "' + ch + '" could not be matched dynamically in host parameters for ' + pluginId + '.');
        }
        continue;
      }
      if (matched && (matched.valueType === 'custom' || matched.valueType === 'no_value')) {
        if (chSpec.required) missingRequired.push(ch);
        errors.push('Parameter "' + matched.displayName + '" is type "' + matched.valueType + '" and cannot be automated safely.');
        continue;
      }
      if (matched && matched.keyframeSupport === false) {
        if (chSpec.required) missingRequired.push(ch);
        errors.push('Parameter "' + matched.displayName + '" does not support keyframing in host.');
        continue;
      }

      resolved[ch] = {
        channel: ch,
        matchName: matched ? matched.matchName : chSpec.matchNames[0],
        displayName: matched ? matched.displayName : chSpec.aliases[0],
        matchNames: chSpec.matchNames.slice(),
        aliases: chSpec.aliases.slice(),
        discoveredIndex: matched ? matched.index : null,
        valueType: matched ? matched.valueType : chSpec.type,
        scale: chSpec.scale !== undefined ? chSpec.scale : 1,
        min: (matched && typeof matched.min === 'number') ? matched.min : chSpec.min,
        max: (matched && typeof matched.max === 'number') ? matched.max : chSpec.max,
        enumOptions: matched ? matched.enumOptions : null
      };
    }

    return {
      ok: missingRequired.length === 0 && Object.keys(resolved).length > 0,
      resolved: resolved,
      missingRequired: missingRequired,
      errors: errors
    };
  }

  function convertChannelValue(ch, val, targetSpec, hostContext) {
    if (ch === 'glowColor') {
      if (typeof val === 'string') return validateParamValue({ valueType: 'color', displayName: targetSpec.displayName }, 'color', val);
      return validateParamValue({ valueType: 'color' }, 'color', val);
    }
    if (ch === 'lightSweepPosition' && typeof val === 'number') {
      // Normalized 0..1 sweep progress across layer -> [x, 0.5] normalized or layer px
      var p = Math.max(-0.2, Math.min(1.2, val));
      var w = (hostContext && hostContext.frameWidth) || 1920;
      var h = (hostContext && hostContext.frameHeight) || 1080;
      var pt = (hostContext && hostContext.hostId === 'PPRO')
        ? [Number((0.5 + (p - 0.5) * 0.7).toFixed(4)), 0.5]
        : [Math.round(w * p), Math.round(h * 0.5)];
      return validateParamValue({ valueType: 'point2d', displayName: targetSpec.displayName }, 'point2d', pt);
    }
    if (typeof val !== 'number') {
      return validateParamValue({ valueType: targetSpec.valueType, displayName: targetSpec.displayName }, targetSpec.valueType, val);
    }
    var scaled = val * (targetSpec.scale !== undefined ? targetSpec.scale : 1);
    return validateParamValue(targetSpec, targetSpec.valueType, scaled);
  }

  function buildPluginPropertyPlan(pluginId, channelKeyframes, inspectedParams, hostContext) {
    var chNames = Object.keys(channelKeyframes || {});
    var res = resolveParameters(pluginId, inspectedParams, chNames);
    if (!res.ok) {
      return {
        ok: false,
        pluginId: pluginId,
        errors: res.errors,
        missingRequired: res.missingRequired,
        properties: []
      };
    }

    var rec = discovery ? discovery.getRecord(pluginId) : null;
    var hostId = (hostContext && hostContext.hostId) || 'PPRO';
    var propsOut = [];
    var writeErrors = [];

    for (var ch in res.resolved) {
      if (!Object.prototype.hasOwnProperty.call(res.resolved, ch)) continue;
      var srcKfs = channelKeyframes[ch];
      if (!srcKfs || !srcKfs.length) continue;
      var target = res.resolved[ch];
      var outKfs = [];
      for (var i = 0; i < srcKfs.length; i++) {
        var kf = srcKfs[i];
        var vCheck = convertChannelValue(ch, kf.value !== undefined ? kf.value : kf.hex, target, hostContext);
        if (!vCheck.valid) {
          writeErrors.push(ch + ': ' + vCheck.reason);
          break;
        }
        outKfs.push({
          tSec: kf.tSec,
          value: vCheck.value,
          interpolation: kf.interpolation || 'linear',
          bezier: kf.bezier || null
        });
      }
      if (outKfs.length) {
        propsOut.push({
          channel: ch,
          matchName: target.matchName,
          displayName: target.displayName,
          matchNames: target.matchNames,
          aliases: target.aliases,
          valueType: target.valueType,
          min: target.min,
          max: target.max,
          keyframes: outKfs
        });
      }
    }

    return {
      ok: writeErrors.length === 0 && propsOut.length > 0,
      pluginId: pluginId,
      vendor: rec ? rec.vendor : 'Third-Party',
      displayName: (rec && rec.runtimeDisplayNames[hostId]) || (rec && rec.displayName) || pluginId,
      matchName: (rec && rec.runtimeMatchNames[hostId]) || (rec && rec.matchNameCandidates && rec.matchNameCandidates[0]) || pluginId,
      matchNameCandidates: rec && rec.matchNameCandidates ? rec.matchNameCandidates.slice() : [pluginId],
      properties: propsOut,
      errors: writeErrors
    };
  }

  // Evaluate candidate plugin availability & select backend (Section 4.8 & 4.9)
  function selectBackend(preset, options, hostId) {
    options = options || {};
    hostId = hostId || 'PPRO';
    var pref = String(options.backendPreference || 'auto').toLowerCase();
    var allowFallback = options.allowFallback !== false;

    if (!preset) {
      return {
        executable: false,
        selectedBackend: 'native',
        backendLabel: 'Native Adobe',
        fallbackUsed: false,
        fallbackQuality: 'Equivalent',
        statusLabel: 'No Preset',
        performanceCost: 'lightweight',
        warnings: []
      };
    }

    var strategies = preset.pluginStrategies || [];
    var fb = preset.nativeFallback || {};
    var fbQuality = fb.quality || 'Equivalent';
    var fbLabel = fb.label || 'Native Adobe Effects / Keyframes';
    var baseCost = preset.performanceCost || 'lightweight';
    var hasNativePrimary = !!(preset.requiredEffects && preset.requiredEffects.length > 0);
    var isPluginPrimary = strategies.length > 0 && !hasNativePrimary;

    if (!strategies.length || pref === 'native') {
      var isNativeFallback = isPluginPrimary || (pref === 'native' && strategies.length > 0 && fbQuality !== 'Equivalent');
      return {
        executable: true,
        selectedBackend: 'native',
        backendLabel: isNativeFallback ? ('Native Fallback (' + fbQuality + ')') : 'Native Adobe',
        suite: 'native',
        pluginId: null,
        fallbackUsed: isNativeFallback,
        fallbackQuality: strategies.length ? fbQuality : 'Equivalent',
        fallbackReason: isNativeFallback ? fbLabel : null,
        statusLabel: isNativeFallback ? ('Native Fallback (' + fbQuality + ')') : 'Native Adobe',
        performanceCost: baseCost,
        warnings: isNativeFallback && fbQuality === 'Partial Approximation' && fb.limitations ? [fb.limitations] : []
      };
    }

    // Filter strategies compatible with host and requested preference
    var summary = discovery ? discovery.getSummary(hostId) : { runtimeProbed: false };
    var runtimeProbed = !!summary.runtimeProbed;

    function pickBest(suiteFilter) {
      var fallbackCandidate = null;
      for (var i = 0; i < strategies.length; i++) {
        var st = strategies[i];
        if (st.hosts && st.hosts.indexOf(hostId) === -1) continue;
        if (suiteFilter && st.suite !== suiteFilter) continue;
        var rec = discovery ? discovery.getRecord(st.pluginId) : null;
        if (!rec || rec.proprietaryUI || rec.kind !== 'third_party') continue;
        var rtOk = !!rec.runtimeAvailable[hostId];
        var diskOk = !!rec.diskDetected;
        if (rtOk) return { strategy: st, record: rec, runtimeAvailable: true, diskDetected: diskOk };
        if (diskOk && !runtimeProbed && !fallbackCandidate) {
          fallbackCandidate = { strategy: st, record: rec, runtimeAvailable: false, diskDetected: true };
        }
      }
      return fallbackCandidate;
    }

    var picked = null;
    if (pref === 'sapphire' || pref === 'continuum' || pref === 'other') {
      picked = pickBest(pref);
      if (!picked) {
        if (!allowFallback) {
          return {
            executable: false,
            selectedBackend: 'blocked',
            backendLabel: pref.toUpperCase() + ' Unavailable',
            suite: pref,
            pluginId: null,
            fallbackUsed: false,
            fallbackQuality: 'Unsupported',
            blockedReason: 'Requested "' + pref + '" plugin is not available in ' + hostId + ' and Automatic Native Fallback is disabled.',
            statusLabel: 'Plugin Missing (Fallback Disabled)',
            performanceCost: baseCost,
            warnings: []
          };
        }
        var fbAllowed = fb.supported !== false && !(fb.hosts && fb.hosts.indexOf(hostId) === -1);
        if (!fbAllowed) {
          return {
            executable: false,
            selectedBackend: 'unsupported',
            backendLabel: 'Unsupported',
            suite: pref,
            pluginId: null,
            fallbackUsed: false,
            fallbackQuality: 'Unsupported',
            blockedReason: 'No native fallback is supported for "' + preset.name + '" on ' + hostId + '.',
            statusLabel: 'Unsupported',
            performanceCost: baseCost,
            warnings: []
          };
        }
        var warnList = ['Requested ' + pref + ' plugin is unavailable; using Native Fallback (' + fbQuality + ': ' + fbLabel + ').'];
        if (fb.limitations) warnList.push(fb.limitations);
        return {
          executable: true,
          selectedBackend: 'native',
          backendLabel: 'Native Fallback (' + fbQuality + ')',
          suite: 'native',
          pluginId: null,
          fallbackUsed: true,
          fallbackQuality: fbQuality,
          fallbackReason: fbLabel,
          statusLabel: 'Fallback: ' + fbQuality,
          performanceCost: baseCost,
          warnings: warnList
        };
      }
    } else {
      // Auto mode (Section 4.8): prefer verified/runtime-detected plugin when beneficial; otherwise Native
      picked = pickBest(null);
      if (picked && !picked.runtimeAvailable) {
        // Before live runtime probe, prefer verified Native in Auto mode for maximum reliability unless plugin runtime was already confirmed!
        if (fb.supported !== false) picked = null;
      }
      if (!picked) {
        return {
          executable: true,
          selectedBackend: 'native',
          backendLabel: 'Native Adobe' + (isPluginPrimary && fb.supported ? (' (' + fbQuality + ')') : ''),
          suite: 'native',
          pluginId: null,
          fallbackUsed: isPluginPrimary,
          fallbackQuality: fbQuality,
          fallbackReason: isPluginPrimary ? fbLabel : null,
          statusLabel: isPluginPrimary ? ('Native (' + fbQuality + ')') : 'Native Adobe',
          performanceCost: baseCost,
          warnings: (isPluginPrimary && fb.limitations) ? [fb.limitations] : []
        };
      }
    }

    var rec = picked.record;
    var cost = rec.performanceCost || baseCost;
    var warnings = [];
    if (!picked.runtimeAvailable) {
      warnings.push(rec.displayName + ' detected on disk (not yet runtime-verified in host); host will validate before applying.');
    }
    if (cost === 'heavy' || cost === 'very-heavy') {
      warnings.push('Performance Notice (' + cost.toUpperCase() + '): ' + rec.displayName + ' increases render time on Core i3 / 8 GB RAM systems.');
    }

    return {
      executable: true,
      selectedBackend: picked.strategy.suite,
      backendLabel: rec.suiteName + ' (' + rec.displayName + ')',
      suite: picked.strategy.suite,
      pluginId: rec.id,
      displayName: rec.runtimeDisplayNames[hostId] || rec.displayName,
      matchName: rec.runtimeMatchNames[hostId] || rec.matchNameCandidates[0],
      matchNameCandidates: rec.matchNameCandidates.slice(),
      runtimeConfirmed: picked.runtimeAvailable,
      verified: !!rec.verified[hostId],
      fallbackUsed: false,
      fallbackQuality: 'Plugin',
      fallbackIfMissing: allowFallback ? { quality: fbQuality, label: fbLabel, supported: fb.supported !== false } : null,
      statusLabel: rec.verified[hostId] ? 'Verified Plugin' : (picked.runtimeAvailable ? 'Runtime Detected' : 'Detected on Disk'),
      performanceCost: cost,
      warnings: warnings
    };
  }

  var adapters = {
    sapphire: {
      id: 'sapphire',
      name: 'Boris FX Sapphire Adapter',
      vendor: 'Boris FX',
      supportsPlugin: function (id) { return /^s_/.test(String(id || '')); },
      resolveParameters: resolveParameters,
      buildPropertyPlan: buildPluginPropertyPlan
    },
    continuum: {
      id: 'continuum',
      name: 'Boris FX Continuum Adapter',
      vendor: 'Boris FX',
      supportsPlugin: function (id) { return /^bcc_/.test(String(id || '')); },
      resolveParameters: resolveParameters,
      buildPropertyPlan: buildPluginPropertyPlan
    },
    other: {
      id: 'other',
      name: 'Generic Third-Party Effect Adapter',
      vendor: 'Various',
      supportsPlugin: function (id) { return !!PLUGIN_PARAM_SPECS[id] && !/^s_|^bcc_/.test(String(id || '')); },
      resolveParameters: resolveParameters,
      buildPropertyPlan: buildPluginPropertyPlan
    }
  };

  var api = {
    PLUGIN_PARAM_SPECS: PLUGIN_PARAM_SPECS,
    adapters: adapters,
    validateParamValue: validateParamValue,
    resolveParameters: resolveParameters,
    buildPluginPropertyPlan: buildPluginPropertyPlan,
    selectBackend: selectBackend
  };

  TM.pluginAdapters = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
