(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var easing = TM.easing || safeReq('./easing.js');
  var evaluator = TM.evaluator || safeReq('./evaluator.js');
  var adapters = TM.pluginAdapters || safeReq('./plugin-adapters.js');

  var SUPPORTED_FPS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];

  function normalizeFps(rawFps) {
    var f = Number(rawFps);
    if (!isFinite(f) || f <= 0) return 30;
    if (Math.abs(f - 23.976) < 0.01) return 24000 / 1001;
    if (Math.abs(f - 29.97) < 0.015) return 30000 / 1001;
    if (Math.abs(f - 59.94) < 0.02) return 60000 / 1001;
    return f;
  }

  function quantizeToFrame(sec, fps) {
    var rate = normalizeFps(fps);
    return Math.round(sec * rate) / rate;
  }

  function dedupKeyframes(list, fps) {
    if (!list || !list.length) return [];
    var rate = normalizeFps(fps);
    var minFrameGap = 1 / rate;
    list.sort(function (a, b) { return a.tSec - b.tSec; });
    var out = [list[0]];
    for (var i = 1; i < list.length; i++) {
      var prev = out[out.length - 1];
      if (Math.abs(list[i].tSec - prev.tSec) < minFrameGap * 0.45) {
        out[out.length - 1] = list[i];
      } else {
        out.push(list[i]);
      }
    }
    return out;
  }

  function isSimpleTwoStop(pts) {
    return pts && pts.length === 2 && pts[0].t === 0 && pts[1].t === 1;
  }

  function sampleColorTrack(pts, winStart, winDur, easeSpec, fps) {
    if (!pts || !pts.length) return [];
    var sampleTimes = [];
    for (var i = 0; i < pts.length; i++) sampleTimes.push(pts[i].t);
    var grid = [0, 0.25, 0.5, 0.75, 1];
    for (var g = 0; g < grid.length; g++) {
      if (sampleTimes.indexOf(grid[g]) === -1) sampleTimes.push(grid[g]);
    }
    sampleTimes.sort(function (a, b) { return a - b; });

    var out = [];
    for (var s = 0; s < sampleTimes.length; s++) {
      var p = sampleTimes[s];
      var ep = easing.evaluate(easeSpec, p);
      var hex = evaluator.sampleTrackLinear(pts, ep, '#FFFFFF');
      var rgba = evaluator.hexToNormalizedRgba(hex);
      var rgb255 = evaluator.parseHexColor(hex);
      out.push({
        tSec: quantizeToFrame(winStart + p * winDur, fps),
        value: rgba,
        hex: hex,
        rgb255: [rgb255.r, rgb255.g, rgb255.b, 255],
        interpolation: s === 0 || s === sampleTimes.length - 1 ? 'linear' : 'linear'
      });
    }
    return out;
  }

  function resolveConfiguredInterp(baseInterp, kfOpts) {
    if (!kfOpts || !kfOpts.interpolation || kfOpts.interpolation === 'autoBezier') {
      return baseInterp;
    }
    if (kfOpts.interpolation === 'hold') return 'hold';
    if (kfOpts.interpolation === 'linear') return 'linear';
    if (kfOpts.interpolation === 'continuous') return 'continuous';
    return baseInterp;
  }

  function sampleKeyListAtSec(list, tSec, fallback) {
    if (!list || !list.length) return fallback;
    if (tSec <= list[0].tSec) return Number(list[0].value);
    for (var i = 1; i < list.length; i++) {
      if (tSec <= list[i].tSec) {
        var a = list[i - 1], b = list[i];
        if (b.tSec === a.tSec) return Number(b.value);
        return Number(a.value) + (Number(b.value) - Number(a.value)) * ((tSec - a.tSec) / (b.tSec - a.tSec));
      }
    }
    return Number(list[list.length - 1].value);
  }

  function applyWiggleToTracks(finalTracks, plan, params, fps) {
    if (!params || !params.wiggleEnabled || !evaluator || typeof evaluator.computeWiggleOffset !== 'function') return;
    var wigAmp = Math.max(0, Number(params.wiggleAmp) || 8);
    if (wigAmp <= 0) return;
    var wigFreq = Math.max(0.5, Number(params.wiggleFreq) || 4);
    var wins = (plan && plan.windows && plan.windows.length)
      ? plan.windows
      : [{ startSec: 0, endSec: Math.max(0.4, (plan && plan.totalDuration) || 0.65), kind: (plan && plan.phase) || 'in' }];
    var wigX = [], wigY = [], wigR = [];
    for (var wi = 0; wi < wins.length; wi++) {
      var win = wins[wi];
      var wStart = win.startSec || 0;
      var wEnd = Math.max(wStart + 0.08, win.endSec || (wStart + 0.65));
      var wSpan = Math.max(0.08, wEnd - wStart);
      var steps = Math.max(8, Math.min(28, Math.round(wSpan * Math.min(24, fps))));
      for (var s = 0; s <= steps; s++) {
        var wt = wStart + (s / steps) * wSpan;
        var qt = quantizeToFrame(wt, fps);
        var wo = evaluator.computeWiggleOffset(wt - wStart, wSpan, wigAmp, wigFreq, win.kind === 'loop');
        var bx = finalTracks.posX ? sampleKeyListAtSec(finalTracks.posX, qt, 0) : 0;
        var by = finalTracks.posY ? sampleKeyListAtSec(finalTracks.posY, qt, 0) : 0;
        var br = finalTracks.rotation ? sampleKeyListAtSec(finalTracks.rotation, qt, 0) : 0;
        wigX.push({ tSec: qt, value: Number((bx + wo.dx).toFixed(4)), interpolation: 'linear' });
        wigY.push({ tSec: qt, value: Number((by + wo.dy).toFixed(4)), interpolation: 'linear' });
        wigR.push({ tSec: qt, value: Number((br + wo.dRot).toFixed(4)), interpolation: 'linear' });
      }
    }
    finalTracks.posX = dedupKeyframes(wigX, fps);
    finalTracks.posY = dedupKeyframes(wigY, fps);
    finalTracks.rotation = dedupKeyframes(wigR, fps);
  }

  function applyEaseInfluenceToBezier(bezier, kfOpts) {
    if (!bezier || bezier.length !== 4) return bezier;
    if (!kfOpts || kfOpts.easeInfluence === undefined || kfOpts.easeInfluence === null) return bezier;
    var inf = Math.max(1, Math.min(99, Number(kfOpts.easeInfluence)));
    if (!isFinite(inf)) return bezier;
    if (Math.abs(inf - 33) < 0.5) return bezier;
    var pull = Math.max(0.05, Math.min(0.95, inf / 100));
    var x1 = Math.max(0.02, Math.min(0.98, Number((pull).toFixed(3))));
    var x2 = Math.max(0.02, Math.min(0.98, Number((1 - pull).toFixed(3))));
    return [x1, bezier[1], x2, bezier[3]];
  }

  function sampleTrackForWindow(pts, winStart, winDur, easeSpec, fps, hostId, fallbackVal, trackName, kfOpts) {
    if (!pts || !pts.length) return [];
    if (trackName === 'color' || trackName === 'glowColor') {
      return sampleColorTrack(pts, winStart, winDur, easeSpec, fps);
    }

    var effectiveSpec = (kfOpts && kfOpts.interpolation === 'linear') ? easing.parseSpec('linear') : easeSpec;
    var bezier = applyEaseInfluenceToBezier(easing.getBezierHandles(effectiveSpec), kfOpts);
    var complex = easing.isComplexOscillatory(effectiveSpec.id);
    var simple = isSimpleTwoStop(pts);
    var hasExplicitEase = !!(kfOpts && kfOpts.easeInfluence !== undefined && isFinite(Number(kfOpts.easeInfluence)));
    var easeInfVal = hasExplicitEase ? Math.max(1, Math.min(99, Number(kfOpts.easeInfluence))) : undefined;
    if (hasExplicitEase && Math.abs(easeInfVal - 33) >= 0.5 && bezier && !complex && (!kfOpts || kfOpts.interpolation !== 'linear')) {
      effectiveSpec = easing.parseSpec({ bezier: bezier });
    }

    if (hostId === 'AEFT' && simple && bezier && !complex && (!kfOpts || kfOpts.interpolation !== 'hold')) {
      var aeBaseInterp = resolveConfiguredInterp(effectiveSpec.id === 'linear' ? 'linear' : 'bezier', kfOpts);
      var k0 = { tSec: quantizeToFrame(winStart, fps), value: pts[0].v, interpolation: aeBaseInterp, bezier: bezier };
      var k1 = { tSec: quantizeToFrame(winStart + winDur, fps), value: pts[1].v, interpolation: aeBaseInterp, bezier: bezier };
      if (easeInfVal !== undefined) {
        k0.easeInfluence = easeInfVal;
        k1.easeInfluence = easeInfVal;
      }
      return [k0, k1];
    }

    var out = [];
    if (kfOpts && kfOpts.interpolation === 'hold') {
      var holdSteps = Math.max(4, Math.min(24, Math.round(winDur * 15)));
      for (var hs = 0; hs <= holdSteps; hs++) {
        var hp = hs / holdSteps;
        var hep = easing.evaluate(effectiveSpec, hp);
        out.push({
          tSec: quantizeToFrame(winStart + hp * winDur, fps),
          value: Number(evaluator.sampleTrackLinear(pts, hep, fallbackVal).toFixed(4)),
          interpolation: 'hold'
        });
      }
      return out;
    }

    var extraStops = [];
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].t > 0 && pts[i].t < 1) extraStops.push(pts[i].t);
    }

    var sampled = easing.sampleAdaptive(
      effectiveSpec,
      function (ep) { return evaluator.sampleTrackLinear(pts, ep, fallbackVal); },
      winDur,
      fps,
      {
        simpleLinear: simple && effectiveSpec.id === 'linear',
        extraStops: extraStops,
        tolerance: 0.004,
        maxSamples: 32
      }
    );

    var rawInterp = (effectiveSpec.id === 'linear') ? 'linear' : (sampled.length > 2 ? 'linear' : 'bezier');
    var interp = resolveConfiguredInterp(rawInterp, kfOpts);
    for (var s = 0; s < sampled.length; s++) {
      var entry = {
        tSec: quantizeToFrame(winStart + sampled[s].t * winDur, fps),
        value: Number(sampled[s].v.toFixed(4)),
        interpolation: interp
      };
      if (easeInfVal !== undefined && (interp === 'bezier' || interp === 'continuous')) {
        entry.easeInfluence = easeInfVal;
      }
      out.push(entry);
    }
    return out;
  }

  function synthesizeNativePluginFallbacks(preset, finalTracks, params, fps, backendDecision) {
    if (!backendDecision || backendDecision.selectedBackend !== 'native') return;
    var seed = Number(params && params.seed !== undefined ? params.seed : 1337) || 1337;

    // 1. Seeded Shake fallback (Position X/Y + Rotation keyframes when S_Shake is not used)
    if (finalTracks.shakeIntensity && finalTracks.shakeIntensity.length) {
      var sKeys = finalTracks.shakeIntensity;
      var tStart = sKeys[0].tSec;
      var tEnd = sKeys[sKeys.length - 1].tSec;
      var span = Math.max(0.08, tEnd - tStart);
      var freqKeys = finalTracks.shakeFrequency;
      var sampleN = Math.min(20, Math.max(10, Math.round(span * 24)));
      var genX = [], genY = [], genR = [];
      for (var i = 0; i <= sampleN; i++) {
        var u = i / sampleN;
        var tSec = quantizeToFrame(tStart + u * span, fps);
        var inten = evaluator.sampleTrackLinear(
          sKeys.map(function (k) { return { t: (k.tSec - tStart) / span, v: k.value }; }),
          u,
          0
        );
        var freqVal = (freqKeys && freqKeys.length) ? freqKeys[0].value : 14;
        var sh = evaluator.computeSeededShakeAt(u, inten, freqVal, seed);
        genX.push({ tSec: tSec, value: sh.dx, interpolation: 'linear' });
        genY.push({ tSec: tSec, value: sh.dy, interpolation: 'linear' });
        genR.push({ tSec: tSec, value: sh.dRot, interpolation: 'linear' });
      }
      if (!finalTracks.posX) finalTracks.posX = dedupKeyframes(genX, fps);
      if (!finalTracks.posY) finalTracks.posY = dedupKeyframes(genY, fps);
      if (!finalTracks.rotation) finalTracks.rotation = dedupKeyframes(genR, fps);
    }

    // 2. Glitch Hit fallback (Horizontal text-local jitter + opacity flicker — NO fake RGB split)
    if (finalTracks.glitchIntensity && finalTracks.glitchIntensity.length && !finalTracks.posX) {
      var gKeys = finalTracks.glitchIntensity;
      var gStart = gKeys[0].tSec;
      var gEnd = gKeys[gKeys.length - 1].tSec;
      var gSpan = Math.max(0.08, gEnd - gStart);
      var rnd = evaluator.mulberry32(seed + 77);
      var gx = [{ tSec: quantizeToFrame(gStart, fps), value: 0, interpolation: 'linear' }];
      var gSteps = 8;
      for (var gs = 1; gs < gSteps; gs++) {
        var gu = gs / gSteps;
        var env = 1 - gu;
        var mag = (rnd() * 2 - 1) * 42 * env;
        gx.push({ tSec: quantizeToFrame(gStart + gu * gSpan, fps), value: Number(mag.toFixed(2)), interpolation: 'linear' });
      }
      gx.push({ tSec: quantizeToFrame(gEnd, fps), value: 0, interpolation: 'linear' });
      finalTracks.posX = dedupKeyframes(gx, fps);
    }
  }

  function buildPluginOperationsAndStripSuperseded(preset, finalTracks, params, hostContext, backendDecision) {
    var pluginOps = [];
    var superseded = {};
    if (!backendDecision || !backendDecision.pluginId || !adapters) {
      return { pluginOps: pluginOps, superseded: superseded };
    }
    var pId = backendDecision.pluginId;
    var spec = adapters.PLUGIN_PARAM_SPECS[pId];
    if (!spec) return { pluginOps: pluginOps, superseded: superseded };

    var chTracks = {};
    var seed = Number(params && params.seed !== undefined ? params.seed : 1337) || 1337;
    var firstT = 0;
    var tk, k;
    for (tk in finalTracks) {
      if (Object.prototype.hasOwnProperty.call(finalTracks, tk) && finalTracks[tk] && finalTracks[tk].length) {
        firstT = finalTracks[tk][0].tSec;
        break;
      }
    }

    if (spec.channels.shakeIntensity && finalTracks.shakeIntensity) {
      chTracks.shakeIntensity = finalTracks.shakeIntensity;
      if (spec.channels.shakeFrequency && finalTracks.shakeFrequency) chTracks.shakeFrequency = finalTracks.shakeFrequency;
      if (spec.channels.seed) chTracks.seed = [{ tSec: firstT, value: seed, interpolation: 'linear' }];
      superseded.shake = true;
    }
    if (spec.channels.glowIntensity && (finalTracks.glowIntensity || finalTracks.highlightIntensity)) {
      chTracks.glowIntensity = finalTracks.glowIntensity || finalTracks.highlightIntensity;
      if (spec.channels.glowRadius && finalTracks.glowRadius) chTracks.glowRadius = finalTracks.glowRadius;
      if (spec.channels.glowColor && finalTracks.glowColor) chTracks.glowColor = finalTracks.glowColor;
      superseded.glow = true;
    }
    if (spec.channels.blurAmount) {
      if (pId === 's_blurDirectional' || pId === 'bcc_directionalBlur') {
        if (finalTracks.dirBlurLength) {
          chTracks.blurAmount = finalTracks.dirBlurLength;
          superseded.directionalBlur = true;
        }
        if (spec.channels.blurDirection && finalTracks.dirBlurAngle) chTracks.blurDirection = finalTracks.dirBlurAngle;
      } else if (pId === 'bcc_radialBlur' || pId === 's_blurMotion') {
        if (finalTracks.radialBlur) {
          chTracks.blurAmount = finalTracks.radialBlur;
          superseded.radialBlur = true;
        } else if (finalTracks.dirBlurLength) {
          chTracks.blurAmount = finalTracks.dirBlurLength;
          superseded.directionalBlur = true;
        }
      } else if (finalTracks.blur) {
        chTracks.blurAmount = finalTracks.blur;
        superseded.gaussianBlur = true;
      }
    }
    if (spec.channels.glitchIntensity && finalTracks.glitchIntensity) {
      chTracks.glitchIntensity = finalTracks.glitchIntensity;
      if (spec.channels.rgbSeparation && finalTracks.rgbSeparation) chTracks.rgbSeparation = finalTracks.rgbSeparation;
      if (spec.channels.distortionAmount && finalTracks.distortionAmount) chTracks.distortionAmount = finalTracks.distortionAmount;
      if (spec.channels.seed) chTracks.seed = [{ tSec: firstT, value: seed, interpolation: 'linear' }];
      superseded.glitch = true;
      superseded.distortion = true;
    } else if (spec.channels.distortionAmount && finalTracks.distortionAmount) {
      chTracks.distortionAmount = finalTracks.distortionAmount;
      superseded.distortion = true;
    }
    if (spec.channels.lightSweepPosition && finalTracks.lightSweepPosition) {
      chTracks.lightSweepPosition = finalTracks.lightSweepPosition;
      if (spec.channels.highlightIntensity && finalTracks.highlightIntensity) chTracks.highlightIntensity = finalTracks.highlightIntensity;
      if (spec.channels.glowColor && finalTracks.glowColor) chTracks.glowColor = finalTracks.glowColor;
      superseded.lightSweep = true;
    }
    if (spec.channels.flickerIntensity && finalTracks.flickerIntensity) {
      chTracks.flickerIntensity = finalTracks.flickerIntensity;
      if (spec.channels.seed) chTracks.seed = [{ tSec: firstT, value: seed, interpolation: 'linear' }];
    }

    var built = adapters.buildPluginPropertyPlan(
      pId,
      chTracks,
      (hostContext && hostContext.inspectedPluginParams && hostContext.inspectedPluginParams[pId]) || null,
      hostContext
    );

    if (built && built.ok) {
      pluginOps.push({
        pluginId: pId,
        suite: backendDecision.suite,
        vendor: built.vendor,
        displayName: built.displayName,
        matchName: built.matchName,
        matchNameCandidates: built.matchNameCandidates,
        properties: built.properties,
        fallbackIfMissing: backendDecision.fallbackIfMissing || null,
        runtimeConfirmed: !!backendDecision.runtimeConfirmed,
        isThirdParty: true
      });
    } else if (built && built.errors && built.errors.length) {
      pluginOps.push({
        pluginId: pId,
        suite: backendDecision.suite,
        displayName: backendDecision.displayName || pId,
        matchName: backendDecision.matchName || pId,
        matchNameCandidates: backendDecision.matchNameCandidates || [pId],
        properties: [],
        errors: built.errors,
        fallbackIfMissing: backendDecision.fallbackIfMissing || null,
        isThirdParty: true
      });
    }

    return { pluginOps: pluginOps, superseded: superseded };
  }

  function buildEffectOperations(preset, finalTracks, params, hostContext, superseded) {
    superseded = superseded || {};
    var ops = [];
    var usesCrop = !!(finalTracks.cropTop || finalTracks.cropBottom || finalTracks.cropLeft || finalTracks.cropRight);
    var usesStationaryMask = !!(preset && preset.channelDefaults && preset.channelDefaults.stationaryMask);

    if (usesStationaryMask) {
      // Processing order critical: Transform moves pixels BEFORE stationary Crop/Mask clips them.
      ops.push({ effectId: 'transform', role: 'pixel-offset-before-clip', required: true, processingIndex: 0 });
      ops.push({ effectId: 'crop', role: 'stationary-clip-boundary', required: true, processingIndex: 1 });
    } else if (usesCrop) {
      ops.push({ effectId: 'crop', role: 'symmetric-wipe', required: true, processingIndex: 0 });
    }

    if (finalTracks.blur && !superseded.gaussianBlur) {
      ops.push({ effectId: 'gaussianBlur', role: 'blur', required: true, processingIndex: 2 });
    }
    if (finalTracks.dirBlurLength && !superseded.directionalBlur) {
      ops.push({ effectId: 'directionalBlur', role: 'directional-blur', required: true, processingIndex: 2 });
    }
    if (finalTracks.radialBlur && !superseded.radialBlur) {
      ops.push({ effectId: 'radialBlur', role: 'radial-blur', required: false, processingIndex: 2 });
    }
    if (finalTracks.wipeCompletion) {
      ops.push({ effectId: 'linearWipe', role: 'wipe', required: true, processingIndex: 3 });
    }
    if ((finalTracks.tilt3d || finalTracks.swivel3d)) {
      ops.push({ effectId: 'basic3d', role: 'simulated-3d-tilt-swivel', required: true, processingIndex: 3 });
    }
    if (finalTracks.distortionAmount && !superseded.distortion && !finalTracks.glitchIntensity) {
      ops.push({ effectId: 'turbulentDisplace', role: 'organic-distortion', required: true, processingIndex: 3 });
    }
    if ((finalTracks.shadowOpacity || finalTracks.shadowDistance) && !finalTracks.glowIntensity) {
      ops.push({ effectId: 'dropShadow', role: 'peel-shadow', required: false, processingIndex: 4 });
    }
    if ((finalTracks.glowIntensity || finalTracks.highlightIntensity) && !superseded.glow && !superseded.lightSweep) {
      if ((hostContext && hostContext.hostId) === 'AEFT') {
        ops.push({ effectId: 'glow', role: 'native-glow', required: true, processingIndex: 4 });
      } else if (!preset || preset.id !== 'kinetic-flash') {
        ops.push({ effectId: 'dropShadow', role: 'approx-glow-shadow', required: false, approximation: true, processingIndex: 4 });
      }
    }
    if (finalTracks.color) {
      if ((hostContext && hostContext.hostId) === 'AEFT') {
        ops.push({ effectId: 'textAnimator', role: 'native-fill-color', required: true, processingIndex: 4 });
      } else {
        ops.push({
          effectId: 'tint',
          role: 'approx-white-color-tint',
          required: false,
          approximation: true,
          processingIndex: 4
        });
      }
    }
    return ops;
  }

  function resolveBoundsOrigin(hostContext) {
    var cx = 0.5, cy = 0.5;
    if (hostContext && hostContext.textAnchorNorm && hostContext.textAnchorNorm.length >= 2) {
      cx = Math.max(0.05, Math.min(0.95, Number(hostContext.textAnchorNorm[0]) || 0.5));
      cy = Math.max(0.05, Math.min(0.95, Number(hostContext.textAnchorNorm[1]) || 0.5));
    }
    return [cx, cy];
  }

  function applyBoundsAwareAdjustments(preset, finalTracks, params, hostContext, resFactor) {
    var W = Math.max(1, Number(hostContext.frameWidth) || 1920);
    var H = Math.max(1, Number(hostContext.frameHeight) || 1080);
    var origin = resolveBoundsOrigin(hostContext);
    var cx = origin[0], cy = origin[1];
    var maskDir = (params && params.maskDirection) || 'center';

    // 1. Offscreen Whip Swipe computes distance relative to sequence frame + optional text bounds
    var hasOffscreen = !!(preset && preset.capabilities && preset.capabilities.offscreenTravel);
    var userDistSet = params && params.distance !== undefined && params.distance !== '' && isFinite(Number(params.distance));
    if (hasOffscreen && !userDistSet) {
      var tb = hostContext.textBounds;
      var autoTravelX = tb && tb.width ? Math.round((W / 2) + (tb.width / 2) + 80) : Math.round(W * 0.62);
      var autoTravelY = tb && tb.height ? Math.round((H / 2) + (tb.height / 2) + 80) : Math.round(H * 0.62);
      if (finalTracks.posX) {
        var maxX = 0;
        for (var ix = 0; ix < finalTracks.posX.length; ix++) maxX = Math.max(maxX, Math.abs(finalTracks.posX[ix].value));
        if (maxX > 0) {
          for (var jx = 0; jx < finalTracks.posX.length; jx++) {
            finalTracks.posX[jx].value = Number(((finalTracks.posX[jx].value / maxX) * autoTravelX).toFixed(4));
          }
        }
      }
      if (finalTracks.posY) {
        var maxY = 0;
        for (var iy = 0; iy < finalTracks.posY.length; iy++) maxY = Math.max(maxY, Math.abs(finalTracks.posY[iy].value));
        if (maxY > 0) {
          for (var jy = 0; jy < finalTracks.posY.length; jy++) {
            finalTracks.posY[jy].value = Number(((finalTracks.posY[jy].value / maxY) * autoTravelY).toFixed(4));
          }
        }
      }
    } else {
      // Scale baseline 1080p spatial offsets cleanly
      if (finalTracks.posX) {
        for (var kx = 0; kx < finalTracks.posX.length; kx++) finalTracks.posX[kx].value = Number((finalTracks.posX[kx].value * resFactor).toFixed(4));
      }
      if (finalTracks.posY) {
        for (var ky = 0; ky < finalTracks.posY.length; ky++) finalTracks.posY[ky].value = Number((finalTracks.posY[ky].value * resFactor).toFixed(4));
      }
    }

    if (finalTracks.anchorX) {
      for (var ax = 0; ax < finalTracks.anchorX.length; ax++) finalTracks.anchorX[ax].value = Number((finalTracks.anchorX[ax].value * resFactor).toFixed(4));
    }
    if (finalTracks.anchorY) {
      for (var ay = 0; ay < finalTracks.anchorY.length; ay++) finalTracks.anchorY[ay].value = Number((finalTracks.anchorY[ay].value * resFactor).toFixed(4));
    }

    // 2. Center center-origin reveals on actual text center [cx, cy] rather than blindly 50/50 frame center
    if (maskDir === 'center') {
      if (finalTracks.cropTop && finalTracks.cropBottom) {
        var topPeak = Number((cy * 100).toFixed(2));
        var botPeak = Number(((1 - cy) * 100).toFixed(2));
        for (var ct = 0; ct < finalTracks.cropTop.length; ct++) {
          finalTracks.cropTop[ct].value = Number(((finalTracks.cropTop[ct].value / 50) * topPeak).toFixed(2));
        }
        for (var cb = 0; cb < finalTracks.cropBottom.length; cb++) {
          finalTracks.cropBottom[cb].value = Number(((finalTracks.cropBottom[cb].value / 50) * botPeak).toFixed(2));
        }
      }
      if (finalTracks.cropLeft && finalTracks.cropRight) {
        var leftPeak = Number((cx * 100).toFixed(2));
        var rightPeak = Number(((1 - cx) * 100).toFixed(2));
        for (var cl = 0; cl < finalTracks.cropLeft.length; cl++) {
          finalTracks.cropLeft[cl].value = Number(((finalTracks.cropLeft[cl].value / 50) * leftPeak).toFixed(2));
        }
        for (var cr = 0; cr < finalTracks.cropRight.length; cr++) {
          finalTracks.cropRight[cr].value = Number(((finalTracks.cropRight[cr].value / 50) * rightPeak).toFixed(2));
        }
      }
    }
  }

  function mapScopeToBasedOn(scope) {
    if (scope === 'word') return 3; // Words
    if (scope === 'line') return 4; // Lines
    if (scope === 'character' || scope === 'letter') return 2; // Characters Excluding Spaces
    return 1; // Characters (used when range/keyword specifies index)
  }

  function hexToRgba01(hex) {
    if (!hex) return [1, 1, 1, 1];
    return evaluator.hexToNormalizedRgba(hex);
  }

  function buildAEAnimatorPlan(preset, finalTracks, granularPlan, params, hostContext) {
    if (!granularPlan) return null;
    var scope = granularPlan.scope;
    var order = granularPlan.order || 'forward';
    var basedOn = mapScopeToBasedOn(scope);
    var pp = granularPlan.proceduralParams || {};
    var pMode = granularPlan.proceduralMode;
    var unitCount = Math.max(1, granularPlan.segmentation.unitCount || 1);
    var durTotal = Math.max(0.1, granularPlan.totalDuration);
    var firstDelay = granularPlan.delay || 0;
    var unitDur = granularPlan.unitDuration || 0.45;
    var staggerSec = granularPlan.staggerSec || 0.04;
    var W = Math.max(1, Number(hostContext.frameWidth) || 1920);
    var H = Math.max(1, Number(hostContext.frameHeight) || 1080);
    var resFactor = Math.min(W, H) / 1080;

    var animators = [];
    var extraActions = [];
    var singleStart = firstDelay;
    var singleEnd = Math.max(singleStart + 0.05, firstDelay + (unitCount - 1) * staggerSec + unitDur);

    if (pMode === 'typewriter' || pMode === 'reverse-typewriter') {
      var isRev = pMode === 'reverse-typewriter' || granularPlan.phase === 'out';
      var typeSpan = Math.max(0.1, (unitCount - 1) * staggerSec + 0.04);
      animators.push({
        name: 'TM_' + preset.id,
        ownedBy: 'TextMotion',
        properties: { opacity: 0 },
        selector: {
          kind: 'range',
          rangeUnits: 1,
          basedOn: scope === 'word' ? 3 : 1, // Character-by-character including/excl. spaces cleanly
          shape: 1, // Square
          smoothness: 0,
          randomizeOrder: order === 'random' ? 1 : 0,
          randomSeed: granularPlan.seed || 1337,
          propName: isRev ? 'end' : 'start',
          keys: isRev
            ? [{ tSec: firstDelay, value: 100 }, { tSec: firstDelay + typeSpan, value: 0 }]
            : [{ tSec: firstDelay, value: 0 }, { tSec: firstDelay + typeSpan, value: 100 }]
        }
      });
      if (granularPlan.phase === 'in-out' && preset.id === 'typewriter-erase') {
        var outStart = Math.max(firstDelay + typeSpan + 0.25, durTotal - typeSpan);
        animators.push({
          name: 'TM_' + preset.id + '_Erase',
          ownedBy: 'TextMotion',
          properties: { opacity: 0 },
          selector: {
            kind: 'range',
            rangeUnits: 1,
            basedOn: scope === 'word' ? 3 : 1,
            shape: 1,
            smoothness: 0,
            propName: 'end',
            keys: [{ tSec: outStart, value: 100 }, { tSec: outStart + typeSpan, value: 0 }]
          }
        });
      }
      return {
        mode: 'text-animator',
        scope: scope,
        basedOn: basedOn,
        unitCount: unitCount,
        animators: animators,
        extraActions: extraActions
      };
    }

    if (pMode === 'wave') {
      var waveProps = {};
      if (pp.waveDirection === 'left' || pp.waveDirection === 'right') {
        waveProps.pos3d = [Math.round(pp.amplitude * resFactor * (pp.waveDirection === 'right' ? 1 : -1)), 0, 0];
      } else {
        waveProps.pos3d = [0, Math.round(pp.amplitude * resFactor), 0];
      }
      if (pp.waveRotation) waveProps.rotation = pp.waveRotation;
      if (pp.waveScale) waveProps.scale3d = [100 + pp.waveScale, 100 + pp.waveScale, 100];
      animators.push({
        name: 'TM_wave_flow',
        ownedBy: 'TextMotion',
        properties: waveProps,
        selector: {
          kind: 'expressible',
          basedOn: basedOn,
          expression: 'var amp = Math.sin(2 * Math.PI * ' + pp.frequency.toFixed(3) + ' * (time - inPoint) - (textIndex - 1) * ' + pp.phaseOffset.toFixed(3) + '); amp * 100;'
        }
      });
      return { mode: 'text-animator-expression', scope: scope, basedOn: basedOn, unitCount: unitCount, animators: animators, extraActions: extraActions };
    }

    if (pMode === 'scramble') {
      extraActions.push({
        kind: 'sourceTextExpression',
        seed: granularPlan.seed || 1337,
        scrambleFreq: pp.scrambleFreq || 20,
        charPool: pp.charPool,
        staggerSec: staggerSec,
        charDuration: unitDur,
        preserveWhitespace: !!pp.preserveWhitespace,
        preservePunctuation: !!pp.preservePunctuation
      });
      if (finalTracks.opacity && finalTracks.opacity.length) {
        animators.push({
          name: 'TM_scramble_fade',
          ownedBy: 'TextMotion',
          properties: { opacity: finalTracks.opacity[0].value },
          selector: {
            kind: 'range', rangeUnits: 1, basedOn: 2, shape: 2, smoothness: 100,
            propName: 'offset',
            keys: [{ tSec: firstDelay, value: -100 }, { tSec: singleEnd, value: 100 }]
          }
        });
      }
      return { mode: 'source-text-expression', scope: scope, basedOn: 2, unitCount: unitCount, animators: animators, extraActions: extraActions };
    }

    if (pMode === 'kinetic-flash') {
      var kfPairs = [];
      var emphIndices = [];
      for (var kfi = 0; kfi < granularPlan.schedules.length; kfi++) {
        var ksc = granularPlan.schedules[kfi];
        kfPairs.push('[' + ksc.startSec.toFixed(4) + ',' + ksc.endSec.toFixed(4) + ']');
        if (ksc.isEmphasized) emphIndices.push(kfi);
      }
      var kfBlur = pp.blurIntensity !== undefined ? pp.blurIntensity : 5;
      var kfOvershoot = pp.scaleOvershoot !== undefined ? pp.scaleOvershoot : 105;
      var kfFlashCol = hexToRgba01(pp.flashColor || '#FFFFFF');
      var kfAccentCol = hexToRgba01(pp.highlightColor || '#F2B33D');
      var kfBaseExpr = 'var w=[' + kfPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ';

      // 1) Base reveal (Opacity 0, Scale 94%, Blur 5px) -> fast ease-out to sharp
      animators.push({
        name: 'TM_kinetic-flash_Reveal',
        ownedBy: 'TextMotion',
        properties: { opacity: 0, scale3d: [94, 94, 100], blur: [kfBlur, kfBlur] },
        selector: {
          kind: 'expressible',
          basedOn: basedOn,
          expression: kfBaseExpr + 'if(i<0||i>=w.length){0;}else{var s=w[i][0],e=w[i][1],p=(t-s)/Math.max(0.01,e-s);if(p<=0)100;else if(p>=1)0;else{var u=Math.min(1,p/0.6667);(1-(1-Math.pow(1-u,3)))*100;}}'
        }
      });

      // 2) Brief bright flash fill color peaking at Frame 2 (p=0.3333) and clearing by Frame 6
      animators.push({
        name: 'TM_kinetic-flash_Flash',
        ownedBy: 'TextMotion',
        properties: { fillColor: kfFlashCol },
        selector: {
          kind: 'expressible',
          basedOn: basedOn,
          expression: kfBaseExpr + 'if(i<0||i>=w.length){0;}else{var s=w[i][0],e=w[i][1],p=(t-s)/Math.max(0.01,e-s);if(p<=0||p>=1)0;else if(p<=0.3333)(p/0.3333)*100;else((1-p)/0.6667)*100;}'
        }
      });

      // 3) Scale overshoot peaking at Frame 2 and settling cleanly by Frame 4
      if (kfOvershoot > 100) {
        animators.push({
          name: 'TM_kinetic-flash_Overshoot',
          ownedBy: 'TextMotion',
          properties: { scale3d: [kfOvershoot, kfOvershoot, 100] },
          selector: {
            kind: 'expressible',
            basedOn: basedOn,
            expression: kfBaseExpr + 'if(i<0||i>=w.length){0;}else{var s=w[i][0],e=w[i][1],p=(t-s)/Math.max(0.01,e-s);if(p<=0||p>=0.6667)0;else if(p<=0.3333)(p/0.3333)*100;else((0.6667-p)/0.3333)*100;}'
          }
        });
      }

      // 4) Emphasized keyword accent fill & scale (140-220%)
      if (emphIndices.length > 0) {
        var kwSc = Math.max(140, Math.min(220, pp.keywordScalePct || 165));
        animators.push({
          name: 'TM_kinetic-flash_Emphasis',
          ownedBy: 'TextMotion',
          properties: { fillColor: kfAccentCol, scale3d: [kwSc, kwSc, 100] },
          selector: {
            kind: 'expressible',
            basedOn: basedOn,
            expression: 'var k=[' + emphIndices.join(',') + ']; var i=textIndex-1; var hit=0; for(var j=0;j<k.length;j++){if(k[j]===i){hit=100;break;}} hit;'
          }
        });
      }

      // 5) Optional phrase-level exit fade
      if (granularPlan.phase === 'in-out' && granularPlan.schedules.length && granularPlan.schedules[0].outStartSec !== null) {
        var kfOutStart = granularPlan.schedules[0].outStartSec;
        var kfOutEnd = granularPlan.schedules[0].outEndSec;
        animators.push({
          name: 'TM_kinetic-flash_Out',
          ownedBy: 'TextMotion',
          properties: { opacity: 0 },
          selector: {
            kind: 'expressible',
            basedOn: basedOn,
            expression: 'var t=time-inPoint; var s=' + kfOutStart.toFixed(4) + ',e=' + kfOutEnd.toFixed(4) + '; if(t<=s)0;else if(t>=e)100;else((t-s)/Math.max(0.005,e-s))*100;'
          }
        });
      }

      return {
        mode: 'text-animator-expression',
        scope: scope,
        basedOn: basedOn,
        unitCount: unitCount,
        animators: animators,
        extraActions: extraActions,
        glowNote: 'ADBE Glo2 bloom is layer-level in After Effects (not a per-word Text Animator property).'
      };
    }

    if (pMode === 'count-up') {
      extraActions.push({
        kind: 'countUpExpression',
        delaySec: firstDelay,
        durationSec: Math.max(0.1, unitDur)
      });
      if (finalTracks.opacity && finalTracks.opacity.length) {
        animators.push({
          name: 'TM_number-count-up_Fade',
          ownedBy: 'TextMotion',
          properties: { opacity: finalTracks.opacity[0].value },
          selector: {
            kind: 'range', rangeUnits: 1, basedOn: 2, shape: 2, smoothness: 100,
            propName: 'offset',
            keys: [{ tSec: firstDelay, value: -100 }, { tSec: firstDelay + Math.max(0.05, unitDur * 0.25), value: 100 }]
          }
        });
      }
      return { mode: 'source-text-expression', scope: 'full', basedOn: 2, unitCount: 1, animators: animators, extraActions: extraActions };
    }

    if (pMode === 'active-word-box') {
      var bxPairs = [];
      for (var bi = 0; bi < granularPlan.schedules.length; bi++) {
        var bsc = granularPlan.schedules[bi];
        bxPairs.push('[' + bsc.startSec.toFixed(3) + ',' + bsc.endSec.toFixed(3) + ']');
      }
      var bxProps = { fillColor: hexToRgba01(pp.highlightColor || '#F2B33D') };
      if (pp.activeScale && pp.activeScale !== 100) {
        bxProps.scale3d = [pp.activeScale, pp.activeScale, 100];
      }
      animators.push({
        name: 'TM_word-highlight-sweep_Fill',
        ownedBy: 'TextMotion',
        properties: bxProps,
        selector: {
          kind: 'expressible',
          basedOn: 3,
          expression: 'var w=[' + bxPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; if(i>=0 && i<w.length && t>=w[i][0] && t<=w[i][1]) 100; else 0;'
        }
      });
      return {
        mode: 'text-animator-expression',
        scope: 'word',
        basedOn: 3,
        unitCount: unitCount,
        animators: animators,
        extraActions: extraActions,
        boxNote: 'Moving rounded box behind each word requires a Shape Layer (sourceRectAtTime) or AE MOGRT; Text Animator applies per-word fill color.'
      };
    }

    if (pMode === 'alternating-slide') {
      var distX = finalTracks.posX ? Math.abs(Math.round(finalTracks.posX[0].value)) : Math.round(120 * resFactor);
      var altPairs = [];
      for (var ai = 0; ai < granularPlan.schedules.length; ai++) {
        var asc = granularPlan.schedules[ai];
        altPairs.push('[' + asc.startSec.toFixed(4) + ',' + asc.endSec.toFixed(4) + ']');
      }
      animators.push({
        name: 'TM_line-stack',
        ownedBy: 'TextMotion',
        properties: { pos3d: [-distX, 0, 0], opacity: 0 },
        selector: {
          kind: 'expressible',
          basedOn: basedOn,
          expression: 'var w=[' + altPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; if(i<0||i>=w.length){0;}else{var s=w[i][0],e=w[i][1],p=Math.max(0,Math.min(1,(t-s)/Math.max(0.01,e-s)));var r=1-Math.pow(1-p,3);var dir=(i%2===0)?1:-1;(1-r)*100*dir;}'
        }
      });
      return { mode: 'text-animator-expression', scope: scope, basedOn: basedOn, unitCount: unitCount, animators: animators, extraActions: extraActions };
    }

    if (pMode === 'active-word') {
      var winPairs = [];
      for (var si = 0; si < granularPlan.schedules.length; si++) {
        var sc = granularPlan.schedules[si];
        winPairs.push('[' + sc.startSec.toFixed(3) + ',' + sc.endSec.toFixed(3) + ']');
      }
      var activeProps = { fillColor: hexToRgba01(pp.highlightColor || '#FFD400') };
      if (pp.activeScale && pp.activeScale !== 100) {
        activeProps.scale3d = [pp.activeScale, pp.activeScale, 100];
      }
      if (pp.strokeWidth > 0) {
        activeProps.strokeWidth = pp.strokeWidth;
        activeProps.strokeColor = [0, 0, 0, 1];
      }
      var exprBody =
        'var w=[' + winPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ' +
        'if(i>=0 && i<w.length && t>=w[i][0] && t<=w[i][1]) 100; else 0;';
      animators.push({
        name: 'TM_' + preset.id + '_Highlight',
        ownedBy: 'TextMotion',
        properties: activeProps,
        selector: { kind: 'expressible', basedOn: 3, expression: exprBody }
      });
      if (preset.id === 'karaoke-glow' && pp.inactiveOpacity < 100) {
        var passedExpr =
          'var w=[' + winPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ' +
          'if(i>=0 && i<w.length && t < w[i][0]) ' + (100 - pp.inactiveOpacity) + '; else 0;';
        animators.push({
          name: 'TM_karaoke_DimFuture',
          ownedBy: 'TextMotion',
          properties: { opacity: 0 },
          selector: { kind: 'expressible', basedOn: 3, expression: passedExpr }
        });
      }
      return { mode: 'text-animator-expression', scope: 'word', basedOn: 3, unitCount: unitCount, animators: animators, extraActions: extraActions };
    }

    // Standard multi-property Text Animator builder (Word Cascade, Letter Wave, Random Pop, Blue-to-White, Phase 1/2 granular)
    var initProps = {};
    if (finalTracks.posX || finalTracks.posY) {
      initProps.pos3d = [
        finalTracks.posX ? Math.round(finalTracks.posX[0].value) : 0,
        finalTracks.posY ? Math.round(finalTracks.posY[0].value) : 0,
        0
      ];
    }
    if (finalTracks.scale || finalTracks.scaleX || finalTracks.scaleY) {
      var sx0 = finalTracks.scaleX ? finalTracks.scaleX[0].value : (finalTracks.scale ? finalTracks.scale[0].value : 100);
      var sy0 = finalTracks.scaleY ? finalTracks.scaleY[0].value : (finalTracks.scale ? finalTracks.scale[0].value : 100);
      initProps.scale3d = [sx0, sy0, 100];
    }
    if (finalTracks.rotation) initProps.rotation = finalTracks.rotation[0].value;
    if (pMode === 'random-pop' && pp.rotJitterDeg) initProps.rotation = pp.rotJitterDeg;
    if (finalTracks.opacity) initProps.opacity = finalTracks.opacity[0].value;
    if (finalTracks.color && finalTracks.color.length) {
      initProps.fillColor = finalTracks.color[0].value;
    }
    if (finalTracks.blur && finalTracks.blur.length) {
      initProps.blur = [finalTracks.blur[0].value, finalTracks.blur[0].value];
    }
    if (finalTracks.tracking && finalTracks.tracking.length) {
      initProps.tracking = finalTracks.tracking[0].value;
    }

    var selSpec = {
      kind: (order === 'center-out' || order === 'outside-in' || order === 'alternating' || scope === 'range' || scope === 'keyword' || granularPlan.usingWordTimestamps) ? 'expressible' : 'range',
      rangeUnits: 1,
      basedOn: basedOn,
      shape: 2, // Ramp Up
      smoothness: 100,
      randomizeOrder: order === 'random' ? 1 : 0,
      randomSeed: granularPlan.seed || 1337,
      propName: 'offset'
    };

    if (selSpec.kind === 'expressible') {
      // Build exact rank/timestamp expression so markers, word timings, and custom orders match Preview 1:1
      var targetHint = '';
      if (scope === 'range' || scope === 'keyword') {
        var maskFlags = [];
        for (var tIdx = 0; tIdx < granularPlan.segmentation.tokens.length; tIdx++) {
          var tok = granularPlan.segmentation.tokens[tIdx];
          if (!tok.isWhitespace) maskFlags.push(tok.animatable ? 1 : 0);
        }
        targetHint = 'var m=[' + maskFlags.join(',') + ']; if(i<0||i>=m.length||!m[i]) {0;} else {';
      } else {
        targetHint = '{';
      }
      if (granularPlan.usingWordTimestamps) {
        var wPairs = [];
        for (var wIdx = 0; wIdx < granularPlan.schedules.length; wIdx++) {
          var wSc = granularPlan.schedules[wIdx];
          wPairs.push('[' + wSc.startSec.toFixed(4) + ',' + wSc.endSec.toFixed(4) + ']');
        }
        selSpec.expression =
          'var w=[' + wPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ' +
          targetHint +
          'var pair=(i>=0&&i<w.length)?w[i]:null; ' +
          'if(!pair){0;}else{var dur=Math.max(0.02,pair[1]-pair[0]); ' +
          'var p=1 - Math.max(0, Math.min(1, (t-pair[0])/dur)); p * 100;}}';
      } else {
        var ranksArr = [];
        for (var rIdx = 0; rIdx < granularPlan.schedules.length; rIdx++) {
          ranksArr.push(granularPlan.schedules[rIdx].rank);
        }
        selSpec.expression =
          'var r=[' + ranksArr.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ' +
          targetHint +
          'var s=r[i]*' + staggerSec.toFixed(4) + '+' + firstDelay.toFixed(4) + '; ' +
          'var p=1 - Math.max(0, Math.min(1, (t-s)/' + Math.max(0.02, unitDur).toFixed(4) + ')); ' +
          'p * 100;}';
      }
    } else if (order === 'reverse') {
      selSpec.shape = 3; // Ramp Down
      selSpec.keys = [{ tSec: firstDelay, value: 100 }, { tSec: singleEnd, value: -100 }];
    } else {
      selSpec.keys = [{ tSec: firstDelay, value: -100 }, { tSec: singleEnd, value: 100 }];
    }

    animators.push({
      name: 'TM_' + preset.id,
      ownedBy: 'TextMotion',
      properties: initProps,
      selector: selSpec
    });

    // Optional separate Out animator for In+Out staggered phase
    if (granularPlan.phase === 'in-out' && granularPlan.schedules.length && granularPlan.schedules[0].outStartSec !== null) {
      var oStart = granularPlan.schedules[0].outStartSec;
      var oEnd = oStart + (unitCount - 1) * staggerSec + (granularPlan.outUnitDuration || unitDur);
      animators.push({
        name: 'TM_' + preset.id + '_Out',
        ownedBy: 'TextMotion',
        properties: { opacity: 0, pos3d: [0, 32 * resFactor, 0] },
        selector: {
          kind: 'range',
          rangeUnits: 1,
          basedOn: basedOn,
          shape: 3,
          smoothness: 100,
          randomizeOrder: order === 'random' ? 1 : 0,
          randomSeed: granularPlan.seed || 1337,
          propName: 'offset',
          keys: [{ tSec: oStart, value: 100 }, { tSec: oEnd, value: -100 }]
        }
      });
    }

    if (pp.wordHighlightEnabled && pMode !== 'active-word' && granularPlan.schedules && granularPlan.schedules.length) {
      var hlPairs = [];
      for (var hsi = 0; hsi < granularPlan.schedules.length; hsi++) {
        var hsc = granularPlan.schedules[hsi];
        hlPairs.push('[' + hsc.startSec.toFixed(3) + ',' + hsc.endSec.toFixed(3) + ']');
      }
      var hlExpr =
        'var w=[' + hlPairs.join(',') + ']; var i=textIndex-1; var t=time-inPoint; ' +
        'if(i>=0 && i<w.length && t>=w[i][0] && t<=w[i][1]) 100; else 0;';
      animators.push({
        name: 'TM_WordHighlight',
        ownedBy: 'TextMotion',
        properties: { fillColor: hexToRgba01(pp.highlightColor || '#FFD400') },
        selector: { kind: 'expressible', basedOn: basedOn, expression: hlExpr }
      });
    }

    return {
      mode: (selSpec.kind === 'expressible' || animators.length > 1) ? 'text-animator-expression' : 'text-animator',
      scope: scope,
      basedOn: basedOn,
      unitCount: unitCount,
      animators: animators,
      extraActions: extraActions
    };
  }

  function buildMultiClipPlan(granularPlan, params) {
    if (!granularPlan || !granularPlan.segmentation) return null;
    var seg = granularPlan.segmentation;
    var items = [];
    for (var i = 0; i < seg.units.length; i++) {
      var u = seg.units[i];
      var sc = granularPlan.schedules[i] || { delay: u.delay, startSec: u.delay, endSec: u.delay + granularPlan.unitDuration };
      items.push({
        id: u.id,
        text: u.text,
        charRange: u.charRange,
        lineIndex: u.lineIndex,
        wordIndex: u.wordIndex,
        delaySec: sc.startSec,
        durationSec: granularPlan.unitDuration
      });
    }
    return {
      scope: granularPlan.scope,
      expectedClipCount: items.length,
      layoutWarning: 'Split clips preserve original typography JSON where readable, but Premiere ExtendScript cannot compute glyph kerning widths for proportional fonts; manual X adjustment may be required for character splits.',
      units: items
    };
  }

  function generate(preset, params, hostContext) {
    hostContext = hostContext || {};
    params = params || {};
    var hostId = hostContext.hostId || 'PPRO';
    var fps = normalizeFps(hostContext.fps || 30);
    var W = Math.max(1, Number(hostContext.frameWidth) || 1920);
    var H = Math.max(1, Number(hostContext.frameHeight) || 1080);
    var resFactor = Math.min(W, H) / 1080;
    var scope = (params.scope || hostContext.scope || 'full');
    if (scope === 'letter') scope = 'character';

    var plan = evaluator.buildPhasePlan(preset, params, hostContext.clipDurationSec);
    var kfOpts = {
      interpolation: params.keyframeInterpolation || (params.keyframes && params.keyframes.interpolation) || 'autoBezier',
      easeInfluence: params.keyframeEase !== undefined ? Number(params.keyframeEase) : (params.keyframes && params.keyframes.easeInfluence !== undefined ? Number(params.keyframes.easeInfluence) : undefined)
    };
    var rawTracks = {};
    var k;

    function pushAll(trackName, keys) {
      if (!keys || !keys.length) return;
      if (!rawTracks[trackName]) rawTracks[trackName] = [];
      for (var i = 0; i < keys.length; i++) rawTracks[trackName].push(keys[i]);
    }

    for (var w = 0; w < plan.windows.length; w++) {
      var win = plan.windows[w];
      var tr = win.tracks || {};
      var winDur = Math.max(0.05, win.endSec - win.startSec);

      if (win.kind === 'loop') {
        var cDur = Math.max(0.08, win.cycleDur || winDur);
        var cycles = Math.max(1, win.cycles || Math.floor(winDur / cDur));
        for (var c = 0; c < cycles; c++) {
          var cStart = win.startSec + c * cDur;
          for (k in tr) {
            if (Object.prototype.hasOwnProperty.call(tr, k) && tr[k]) {
              var loopCh = evaluator.getChannelForTrack(k, win);
              var loopSubStart = cStart + loopCh.startPct * cDur;
              var loopSubDur = Math.max(0.03, (loopCh.endPct - loopCh.startPct) * cDur);
              pushAll(k, sampleTrackForWindow(tr[k], loopSubStart, loopSubDur, loopCh.easeSpec, fps, hostId, 0, k, kfOpts));
            }
          }
        }
      } else {
        for (k in tr) {
          if (Object.prototype.hasOwnProperty.call(tr, k) && tr[k]) {
            var ch = evaluator.getChannelForTrack(k, win);
            var subStart = win.startSec + ch.startPct * winDur;
            var subDur = Math.max(0.03, (ch.endPct - ch.startPct) * winDur);
            pushAll(k, sampleTrackForWindow(tr[k], subStart, subDur, ch.easeSpec, fps, hostId, 0, k, kfOpts));
          }
        }
      }
    }

    var rate = normalizeFps(fps);
    var maxClipSec = (hostContext.clipDurationSec !== undefined && isFinite(Number(hostContext.clipDurationSec)) && Number(hostContext.clipDurationSec) > 0)
      ? Math.min(Number(hostContext.clipDurationSec), Math.floor(Number(hostContext.clipDurationSec) * rate + 1e-6) / rate)
      : null;

    var finalTracks = {};
    var keyCount = 0;
    for (k in rawTracks) {
      if (!Object.prototype.hasOwnProperty.call(rawTracks, k)) continue;
      if (maxClipSec !== null) {
        for (var mki = 0; mki < rawTracks[k].length; mki++) {
          if (rawTracks[k][mki].tSec > maxClipSec) rawTracks[k][mki].tSec = maxClipSec;
          if (rawTracks[k][mki].tSec < 0) rawTracks[k][mki].tSec = 0;
        }
      }
      var deduped = dedupKeyframes(rawTracks[k], fps);
      finalTracks[k] = deduped;
      keyCount += deduped.length;
    }

    var liveAdapters = adapters || TM.pluginAdapters;
    var backendDecision = liveAdapters ? liveAdapters.selectBackend(preset, params, hostId) : null;

    synthesizeNativePluginFallbacks(preset, finalTracks, params, fps, backendDecision);
    applyWiggleToTracks(finalTracks, plan, params, fps);
    applyBoundsAwareAdjustments(preset, finalTracks, params, hostContext, resFactor);

    var plugBundle = buildPluginOperationsAndStripSuperseded(preset, finalTracks, params, hostContext, backendDecision);
    var effectOps = buildEffectOperations(preset, finalTracks, params, hostContext, plugBundle.superseded);
    var maskDir = (params && params.maskDirection) || 'center';
    var anchorNorm = resolveBoundsOrigin(hostContext);

    var isGranular = (scope !== 'full') || !!(preset && preset.proceduralMode);
    var granularPlan = isGranular
      ? evaluator.buildGranularPlan(preset, hostContext.sourceText || params.previewText || 'Text Motion', scope, params, hostContext.clipDurationSec)
      : null;

    var warnings = plan.warnings.slice();
    if (backendDecision && backendDecision.warnings && backendDecision.warnings.length) {
      for (var bw = 0; bw < backendDecision.warnings.length; bw++) {
        if (warnings.indexOf(backendDecision.warnings[bw]) === -1) warnings.push(backendDecision.warnings[bw]);
      }
    }
    if (granularPlan && granularPlan.warnings && granularPlan.warnings.length) {
      for (var gw = 0; gw < granularPlan.warnings.length; gw++) {
        if (warnings.indexOf(granularPlan.warnings[gw]) === -1) warnings.push(granularPlan.warnings[gw]);
      }
    }

    var aeAnimatorPlan = (hostId === 'AEFT' && granularPlan)
      ? buildAEAnimatorPlan(preset, finalTracks, granularPlan, params, hostContext)
      : null;
    var multiClipPlan = (hostId === 'PPRO' && granularPlan && params.pproStrategy === 'multi-clip')
      ? buildMultiClipPlan(granularPlan, params)
      : null;

    var totalDur = granularPlan ? granularPlan.totalDuration : plan.totalDuration;
    if (aeAnimatorPlan && aeAnimatorPlan.animators) {
      keyCount = 0;
      for (var ai = 0; ai < aeAnimatorPlan.animators.length; ai++) {
        var selObj = aeAnimatorPlan.animators[ai].selector;
        keyCount += (selObj && selObj.keys) ? selObj.keys.length : 1;
      }
    }

    if (finalTracks.tracking && hostId === 'PPRO') {
      warnings.push('Tracking Fade uses Scale Width + Opacity approximation in Premiere Pro (native per-glyph tracking is supported in After Effects Text Animators).');
    }
    if (preset && preset.id === 'kinetic-flash' && hostId === 'PPRO') {
      warnings.push('Per-word flash fill color and Glow are unsupported natively in Premiere Pro 2023. Applied whole-clip Opacity, Scale, and Gaussian Blur without substituting Drop Shadow; use After Effects or an AE MOGRT for per-word flash fill and Glow.');
    }
    var bgWordMeta = null;
    if (params.bgWord && String(params.bgWord).trim()) {
      bgWordMeta = {
        text: String(params.bgWord).trim(),
        opacity: Math.max(0, Math.min(40, Number(params.bgWordOpacity !== undefined ? params.bgWordOpacity : 10))),
        scale: Math.max(120, Math.min(480, Number(params.bgWordScale !== undefined ? params.bgWordScale : 280)))
      };
      if (hostId === 'PPRO') {
        warnings.push('Background typography layer is preview/AE-only; Premiere Pro cannot create a new text graphic layer via ExtendScript.');
      }
    }
    if (finalTracks.tracking && !granularPlan && hostId === 'AEFT') {
      // Trigger AE Text Animator even when full-text scope is selected for Tracking Fade
      aeAnimatorPlan = buildAEAnimatorPlan(preset, finalTracks, evaluator.buildGranularPlan(preset, hostContext.sourceText || params.previewText || 'Hello World', 'character', params, hostContext.clipDurationSec), params, hostContext);
    }

    return {
      schemaVersion: 5,
      presetId: preset ? preset.id : 'custom',
      presetName: preset ? preset.name : 'Custom',
      hostId: hostId,
      scope: scope,
      fps: Number(fps.toFixed(3)),
      frame: [W, H],
      phase: plan.phase,
      totalDuration: totalDur,
      warnings: warnings,
      keyframeCount: keyCount,
      tracks: finalTracks,
      effectOperations: effectOps,
      pluginOperations: plugBundle.pluginOps,
      backend: backendDecision,
      performanceCost: backendDecision ? backendDecision.performanceCost : (preset && preset.performanceCost) || 'lightweight',
      aeAnimatorPlan: aeAnimatorPlan,
      multiClipPlan: multiClipPlan,
      granularMeta: granularPlan ? {
        unitCount: granularPlan.segmentation.unitCount,
        order: granularPlan.order,
        staggerSec: granularPlan.staggerSec,
        unitDuration: granularPlan.unitDuration,
        usingWordTimestamps: granularPlan.usingWordTimestamps,
        proceduralMode: granularPlan.proceduralMode
      } : null,
      stationaryMask: !!(preset && preset.channelDefaults && preset.channelDefaults.stationaryMask),
      maskMeta: {
        kind: preset && preset.channelDefaults ? (preset.channelDefaults.maskKind || null) : null,
        direction: maskDir,
        feather: params && params.feather !== undefined ? Number(params.feather) : (preset && preset.channelDefaults ? preset.channelDefaults.feather || 0 : 0),
        boundaryPct: params && params.maskBoundaryPct !== undefined ? Number(params.maskBoundaryPct) : null,
        anchorNorm: anchorNorm
      },
      typography: params.typography || null,
      spacing: params.spacing || null,
      layout: params.layout || null,
      backgroundWord: bgWordMeta,
      keyframes: {
        interpolation: kfOpts.interpolation,
        inDuration: Number((plan.inDuration || 0.65).toFixed(3)),
        outDuration: Number((plan.outDuration || 0.65).toFixed(3)),
        easeInfluence: kfOpts.easeInfluence !== undefined ? kfOpts.easeInfluence : 33
      },
      motionBlur: {
        enabled: !!params.motionBlurEnabled,
        shutterAngle: isFinite(Number(params.shutterAngle)) ? Math.max(0, Math.min(360, Number(params.shutterAngle))) : 180
      },
      plan: plan
    };
  }

  var api = {
    SUPPORTED_FPS: SUPPORTED_FPS,
    normalizeFps: normalizeFps,
    quantizeToFrame: quantizeToFrame,
    generate: generate
  };

  TM.keyframeGen = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
