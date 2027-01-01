(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var SCHEMA_VERSION = 5;
  var VALID_COSTS = { lightweight: true, moderate: true, heavy: true, 'very-heavy': true };
  var VALID_CHANNELS = {
    position: true,
    transform: true,
    scale: true,
    rotation: true,
    opacity: true,
    tracking: true,
    skew: true,
    perspective: true,
    blur: true,
    glow: true,
    color: true,
    stroke: true,
    shadow: true,
    mask: true,
    distortion: true,
    shake: true,
    rgbSeparation: true,
    glitch: true
  };
  var VALID_PHASES = { 'in': true, hold: true, loop: true, out: true, 'in-out': true };
  var VALID_SCOPES = {
    full: true,
    character: true,
    word: true,
    line: true,
    sentence: true,
    paragraph: true,
    range: true,
    keyword: true
  };

  function isArray(v) {
    return Object.prototype.toString.call(v) === '[object Array]';
  }

  function normalizeColorHex(v) {
    if (typeof v === 'string') {
      var s = v.replace(/^\s+|\s+$/g, '');
      if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
      if (/^#[0-9a-fA-F]{3}$/.test(s)) {
        return ('#' + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2) + s.charAt(3) + s.charAt(3)).toUpperCase();
      }
      return null;
    }
    if (isArray(v) && v.length >= 3) {
      var scale = (v[0] <= 1 && v[1] <= 1 && v[2] <= 1) ? 255 : 1;
      function hex2(n) {
        var c = Math.max(0, Math.min(255, Math.round(Number(n) * scale)));
        var h = c.toString(16).toUpperCase();
        return h.length < 2 ? '0' + h : h;
      }
      return '#' + hex2(v[0]) + hex2(v[1]) + hex2(v[2]);
    }
    return null;
  }

  function cloneStops(arr, trackName) {
    if (!isArray(arr)) return null;
    var isColor = trackName === 'color' || trackName === 'startColor' || trackName === 'endColor' || trackName === 'glowColor';
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      if (!arr[i] || typeof arr[i].t !== 'number') continue;
      if (isColor) {
        var hex = normalizeColorHex(arr[i].v);
        if (!hex) continue;
        out.push({ t: Math.max(0, Math.min(1, arr[i].t)), v: hex });
      } else {
        if (typeof arr[i].v !== 'number' || !isFinite(arr[i].v)) continue;
        out.push({ t: Math.max(0, Math.min(1, arr[i].t)), v: arr[i].v });
      }
    }
    out.sort(function (a, b) { return a.t - b.t; });
    return out.length ? out : null;
  }

  function cloneTracks(tracks) {
    if (!tracks || typeof tracks !== 'object') return {};
    var out = {}, k, stops;
    for (k in tracks) {
      if (Object.prototype.hasOwnProperty.call(tracks, k) && tracks[k]) {
        stops = cloneStops(tracks[k], k);
        if (stops) out[k] = stops;
      }
    }
    return out;
  }

  function cloneChannels(rawChannels) {
    var out = {};
    if (!rawChannels || typeof rawChannels !== 'object') return out;
    for (var k in rawChannels) {
      if (!Object.prototype.hasOwnProperty.call(rawChannels, k) || !VALID_CHANNELS[k]) continue;
      var ch = rawChannels[k];
      if (!ch || typeof ch !== 'object') continue;
      var s = typeof ch.startPct === 'number' ? Math.max(0, Math.min(0.95, ch.startPct)) : 0;
      var e = typeof ch.endPct === 'number' ? Math.max(s + 0.05, Math.min(1, ch.endPct)) : 1;
      out[k] = {
        startPct: s,
        endPct: e,
        ease: ch.ease || null,
        effectId: ch.effectId || null,
        processingOrderHint: ch.processingOrderHint || null
      };
    }
    return out;
  }

  function inferPropertiesFromTracks(tracks, outTracks) {
    var set = {}, list = [];
    function scan(tr) {
      if (!tr) return;
      for (var k in tr) {
        if (Object.prototype.hasOwnProperty.call(tr, k) && tr[k] && !set[k]) {
          set[k] = true;
          list.push(k);
        }
      }
    }
    scan(tracks);
    scan(outTracks);
    return list;
  }

  function inferControlsFromTracks(props, easingId) {
    var ctrls = ['duration', 'delay', 'easing', 'intensity'];
    var hasX = props.indexOf('posX') !== -1;
    var hasY = props.indexOf('posY') !== -1;
    if (hasX || hasY) ctrls.push('direction', 'distance');
    if (props.indexOf('scale') !== -1 || props.indexOf('scaleX') !== -1 || props.indexOf('scaleY') !== -1) {
      ctrls.push('scale');
    }
    if (props.indexOf('rotation') !== -1 || props.indexOf('tilt3d') !== -1 || props.indexOf('swivel3d') !== -1) ctrls.push('rotation');
    if (props.indexOf('tracking') !== -1) ctrls.push('tracking');
    if (props.indexOf('skewX') !== -1) ctrls.push('intensity');
    if (props.indexOf('shadowOpacity') !== -1 || props.indexOf('shadowDistance') !== -1) ctrls.push('shadow');
    if (props.indexOf('blur') !== -1 || props.indexOf('radialBlur') !== -1) ctrls.push('blurIntensity');
    if (props.indexOf('dirBlurLength') !== -1) ctrls.push('blurIntensity', 'blurAngle');
    if (props.indexOf('cropTop') !== -1 || props.indexOf('cropBottom') !== -1 ||
        props.indexOf('cropLeft') !== -1 || props.indexOf('cropRight') !== -1 ||
        props.indexOf('maskClipping') !== -1 || props.indexOf('wipeCompletion') !== -1) {
      ctrls.push('maskDirection', 'feather');
    }
    if (props.indexOf('color') !== -1) ctrls.push('startColor', 'endColor');
    if (props.indexOf('glowIntensity') !== -1 || props.indexOf('glowRadius') !== -1 || props.indexOf('glowColor') !== -1) {
      ctrls.push('glowIntensity', 'glowRadius', 'glowColor');
    }
    if (props.indexOf('shakeIntensity') !== -1 || props.indexOf('shakeFrequency') !== -1) {
      ctrls.push('shakeIntensity', 'shakeFrequency', 'seed');
    }
    if (props.indexOf('rgbSeparation') !== -1 || props.indexOf('glitchIntensity') !== -1 || props.indexOf('distortionAmount') !== -1) {
      ctrls.push('glitchIntensity', 'rgbSeparation', 'distortionAmount', 'seed');
    }
    if (props.indexOf('lightSweepPosition') !== -1 || props.indexOf('highlightIntensity') !== -1) {
      ctrls.push('highlightIntensity', 'sweepAngle', 'glowColor');
    }
    if (easingId && /back|overshoot|elastic|bounce/i.test(easingId)) ctrls.push('overshoot');
    if (easingId && /spring/i.test(easingId)) ctrls.push('springStrength', 'damping');
    return ctrls;
  }

  function validate(preset) {
    var errors = [];
    if (!preset || typeof preset !== 'object') {
      return { valid: false, errors: ['Preset must be an object.'] };
    }
    if (!preset.id || typeof preset.id !== 'string') errors.push('Missing string id.');
    if (!preset.name || typeof preset.name !== 'string') errors.push('Missing string name.');
    if (!preset.category || typeof preset.category !== 'string') errors.push('Missing string category.');

    var dur = Number(preset.defaultDuration !== undefined ? preset.defaultDuration : preset.duration);
    if (!isFinite(dur) || dur <= 0) errors.push('defaultDuration must be > 0.');

    var cost = String(preset.performanceCost || 'lightweight').toLowerCase();
    if (!VALID_COSTS[cost]) errors.push('Invalid performanceCost: ' + cost);

    if (preset.scopes && isArray(preset.scopes)) {
      for (var s = 0; s < preset.scopes.length; s++) {
        if (!VALID_SCOPES[preset.scopes[s]]) errors.push('Invalid scope: ' + preset.scopes[s]);
      }
    }
    if (preset.phases && isArray(preset.phases)) {
      for (var p = 0; p < preset.phases.length; p++) {
        if (!VALID_PHASES[preset.phases[p]]) errors.push('Invalid phase: ' + preset.phases[p]);
      }
    }
    var tracks = (preset.keyframes && (preset.keyframes['in'] || preset.keyframes.loop || preset.keyframes.out)) || preset.tracks;
    if (!preset.isAEBuilder && (!tracks || typeof tracks !== 'object')) {
      errors.push('Missing keyframes tracks.');
    }
    return { valid: errors.length === 0, errors: errors };
  }

  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var anchor = raw.anchor || (raw.phases && raw.phases[0]) || 'start';
    var defaultPhase = (anchor === 'end') ? 'out' : (anchor === 'loop' ? 'loop' : 'in');
    var easing = raw.defaultEasing || raw.ease || raw.easing || 'cubicOut';
    var dur = Number(raw.defaultDuration !== undefined ? raw.defaultDuration : raw.duration);
    if (!isFinite(dur) || dur <= 0) dur = 0.6;

    var kfIn = raw.keyframes && raw.keyframes['in'] ? cloneTracks(raw.keyframes['in']) : (defaultPhase === 'in' ? cloneTracks(raw.tracks) : {});
    var kfLoop = raw.keyframes && raw.keyframes.loop ? cloneTracks(raw.keyframes.loop) : (defaultPhase === 'loop' ? cloneTracks(raw.tracks) : {});
    var kfOut = raw.keyframes && raw.keyframes.out ? cloneTracks(raw.keyframes.out) : (defaultPhase === 'out' ? cloneTracks(raw.tracks) : {});

    // Auto-derive clean mirrored Out phase if preset only authored In tracks (and supports In+Out)
    var phases = isArray(raw.phases) && raw.phases.length ? raw.phases.slice() : null;
    if (!phases) {
      if (defaultPhase === 'loop') phases = ['loop'];
      else if (defaultPhase === 'out') phases = ['out'];
      else phases = ['in', 'out', 'in-out'];
    }

    var primaryTracks = Object.keys(kfIn).length ? kfIn : (Object.keys(kfLoop).length ? kfLoop : kfOut);
    var props = isArray(raw.properties) && raw.properties.length
      ? raw.properties.slice()
      : inferPropertiesFromTracks(primaryTracks, kfOut);

    var controls = isArray(raw.controls) && raw.controls.length
      ? raw.controls.slice()
      : inferControlsFromTracks(props, easing);
    if (phases.indexOf('loop') !== -1 && controls.indexOf('loopCount') === -1) {
      controls.push('loopCount');
    }

    var scopes = isArray(raw.scopes) && raw.scopes.length
      ? raw.scopes.slice()
      : (raw.target ? [raw.target === 'letter' ? 'character' : raw.target] : ['full']);
    if (scopes.length > 1 || Number(raw.defaultStagger) > 0) {
      if (controls.indexOf('stagger') === -1) controls.push('stagger');
      if (controls.indexOf('order') === -1) controls.push('order');
    }

    var hosts = isArray(raw.hosts) && raw.hosts.length
      ? raw.hosts.slice()
      : (raw.isAEBuilder ? ['AEFT'] : ['PPRO', 'AEFT']);

    var reqFx = isArray(raw.requiredEffects) ? raw.requiredEffects.slice() : [];
    var optPlug = isArray(raw.optionalPlugins) ? raw.optionalPlugins.slice() : [];
    var plugStrategies = isArray(raw.pluginStrategies) ? raw.pluginStrategies.slice() : [];
    var tags = isArray(raw.tags) ? raw.tags.slice() : [raw.category || 'entrance'];
    var channels = cloneChannels(raw.channels);
    var hostCompat = (raw.hostCompatibility && typeof raw.hostCompatibility === 'object') ? raw.hostCompatibility : null;
    var channelDefaults = (raw.channelDefaults && typeof raw.channelDefaults === 'object') ? raw.channelDefaults : {};

    return {
      schemaVersion: SCHEMA_VERSION,
      id: String(raw.id),
      name: String(raw.name),
      category: String(raw.category || 'entrance'),
      tags: tags,
      description: String(raw.description || ''),
      hosts: hosts,
      scopes: scopes,
      defaultScope: raw.defaultScope || null,
      phases: phases,
      defaultPhase: defaultPhase,
      anchor: anchor,
      defaultDuration: dur,
      duration: dur,
      defaultStagger: Number(raw.defaultStagger !== undefined ? raw.defaultStagger : (raw.stagger || 0)) || 0,
      defaultWordStagger: Number(raw.defaultWordStagger !== undefined ? raw.defaultWordStagger : (raw.wordStagger || 0.1)) || 0.1,
      defaultOrder: String(raw.defaultOrder || 'forward'),
      proceduralMode: raw.proceduralMode || null,
      proceduralDefaults: (raw.proceduralDefaults && typeof raw.proceduralDefaults === 'object') ? raw.proceduralDefaults : {},
      aeAnimatorStrategy: (raw.aeAnimatorStrategy && typeof raw.aeAnimatorStrategy === 'object') ? raw.aeAnimatorStrategy : null,
      mogrtTemplateId: raw.mogrtTemplateId || null,
      defaultEasing: easing,
      ease: easing,
      properties: props,
      keyframes: {
        'in': kfIn,
        loop: kfLoop,
        out: kfOut
      },
      tracks: primaryTracks,
      channels: channels,
      channelDefaults: channelDefaults,
      processingOrder: isArray(raw.processingOrder) ? raw.processingOrder.slice() : [],
      requiredEffects: reqFx,
      hostRequiredEffects: (raw.hostRequiredEffects && typeof raw.hostRequiredEffects === 'object') ? raw.hostRequiredEffects : null,
      hostOptionalEffects: (raw.hostOptionalEffects && typeof raw.hostOptionalEffects === 'object') ? raw.hostOptionalEffects : null,
      optionalPlugins: optPlug,
      pluginStrategies: plugStrategies,
      nativeFallback: raw.nativeFallback || null,
      backendOptions: isArray(raw.backendOptions) ? raw.backendOptions.slice() : ['auto', 'native'],
      outPresetId: raw.outPresetId || null,
      loopPresetId: raw.loopPresetId || null,
      savedConfig: (raw.savedConfig && typeof raw.savedConfig === 'object') ? raw.savedConfig : null,
      controls: controls,
      performanceCost: VALID_COSTS[raw.performanceCost] ? raw.performanceCost : 'lightweight',
      previewConfig: raw.previewConfig || { fidelity: reqFx.length ? 'approximate' : 'exact' },
      executionStrategy: raw.executionStrategy || {
        PPRO: raw.isAEBuilder ? 'mogrt' : 'native-keyframes',
        AEFT: raw.isAEBuilder ? 'text-animator' : 'layer-keyframes'
      },
      hostCompatibility: hostCompat,
      capabilities: raw.capabilities || {
        requiresWordTimestamps: false,
        supportsShortClipAutoFit: true,
        requiresNonUniformScale: props.indexOf('scaleX') !== -1 || props.indexOf('scaleY') !== -1,
        requiresBounds: false
      },
      isAEBuilder: !!raw.isAEBuilder,
      motionBlur: !!raw.motionBlur
    };
  }

  var api = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    VALID_CHANNELS: VALID_CHANNELS,
    normalizeColorHex: normalizeColorHex,
    validate: validate,
    normalize: normalize
  };

  TM.schema = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
