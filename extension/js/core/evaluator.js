(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var easing = TM.easing || safeReq('./easing.js');

  var TRACK_CHANNEL_MAP = {
    posX: 'transform',
    posY: 'transform',
    scale: 'transform',
    scaleX: 'transform',
    scaleY: 'transform',
    rotation: 'transform',
    anchorX: 'transform',
    anchorY: 'transform',
    tracking: 'tracking',
    skewX: 'skew',
    tilt3d: 'perspective',
    swivel3d: 'perspective',
    shadowOpacity: 'shadow',
    shadowDistance: 'shadow',
    shadowSoftness: 'shadow',
    strokeWidth: 'stroke',
    opacity: 'opacity',
    blur: 'blur',
    dirBlurLength: 'blur',
    dirBlurAngle: 'blur',
    radialBlur: 'blur',
    color: 'color',
    cropTop: 'mask',
    cropBottom: 'mask',
    cropLeft: 'mask',
    cropRight: 'mask',
    cropFeather: 'mask',
    wipeCompletion: 'mask',
    wipeAngle: 'mask',
    wipeFeather: 'mask',
    maskOffsetY: 'mask',
    maskFeather: 'mask',
    maskClipping: 'mask',
    distortAmount: 'distortion',
    distortionAmount: 'distortion',
    glowIntensity: 'glow',
    glowRadius: 'glow',
    glowColor: 'glow',
    glowThreshold: 'glow',
    lightSweepPosition: 'glow',
    highlightIntensity: 'glow',
    shakeIntensity: 'shake',
    shakeFrequency: 'shake',
    shakeAmpX: 'shake',
    shakeAmpY: 'shake',
    shakeTilt: 'shake',
    flickerIntensity: 'opacity',
    glitchIntensity: 'glitch',
    rgbSeparation: 'glitch'
  };

  function clamp01(v) {
    if (v <= 0) return 0;
    if (v >= 1) return 1;
    return v;
  }

  var NAMED_CSS_COLORS = {
    black: '#000000', silver: '#C0C0C0', gray: '#808080', grey: '#808080', white: '#FFFFFF',
    maroon: '#800000', red: '#FF0000', purple: '#800080', fuchsia: '#FF00FF', magenta: '#FF00FF',
    green: '#008000', lime: '#00FF00', olive: '#808000', yellow: '#FFFF00', navy: '#000080',
    blue: '#0000FF', teal: '#008080', aqua: '#00FFFF', cyan: '#00FFFF', orange: '#FFA500',
    indigo: '#4B0082', violet: '#EE82EE', pink: '#FFC0CB', gold: '#FFD700', coral: '#FF7F50',
    crimson: '#DC143C', skyblue: '#87CEEB', rebeccapurple: '#663399'
  };

  function parseCssAngleDeg(token) {
    var s = String(token || '0').trim().toLowerCase();
    if (s.slice(-4) === 'turn') return (parseFloat(s) || 0) * 360;
    if (s.slice(-3) === 'rad') return (parseFloat(s) || 0) * (180 / Math.PI);
    if (s.slice(-4) === 'grad') return (parseFloat(s) || 0) * 0.9;
    return parseFloat(s) || 0;
  }

  function parseCssAlpha(token) {
    if (token === undefined || token === null || token === '') return 1;
    var s = String(token).trim();
    if (s.slice(-1) === '%') return clamp01((parseFloat(s) || 0) / 100);
    return clamp01(parseFloat(s));
  }

  function linearToSrgb255(c) {
    var v = clamp01(c);
    var gamma = (v <= 0.0031308) ? (12.92 * v) : (1.055 * Math.pow(v, 1 / 2.4) - 0.055);
    return Math.max(0, Math.min(255, Math.round(gamma * 255)));
  }

  function srgb255ToLinear(c255) {
    var v = clamp01(c255 / 255);
    return (v <= 0.04045) ? (v / 12.92) : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function oklabToRgb255(L, a, b) {
    var l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    var m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    var s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    var l = l_ * l_ * l_;
    var m = m_ * m_ * m_;
    var s = s_ * s_ * s_;
    var lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    var lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    var lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
    return { r: linearToSrgb255(lr), g: linearToSrgb255(lg), b: linearToSrgb255(lb) };
  }

  function rgbToOklch(r, g, b) {
    var lr = srgb255ToLinear(r);
    var lg = srgb255ToLinear(g);
    var lb = srgb255ToLinear(b);
    var l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    var m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    var s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    var a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var bv = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    var C = Math.sqrt(a * a + bv * bv);
    var H = C > 1e-5 ? ((Math.atan2(bv, a) * 180 / Math.PI) + 360) % 360 : 0;
    return { L: Number(L.toFixed(4)), C: Number(C.toFixed(4)), h: Number(H.toFixed(1)) };
  }

  function hslToRgb255(hDeg, sPct, lPct) {
    var h = (((Number(hDeg) || 0) % 360) + 360) % 360;
    var s = clamp01(Number(sPct) / 100);
    var l = clamp01(Number(lPct) / 100);
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r1 = 0, g1 = 0, b1 = 0;
    if (h < 60) { r1 = c; g1 = x; }
    else if (h < 120) { r1 = x; g1 = c; }
    else if (h < 180) { g1 = c; b1 = x; }
    else if (h < 240) { g1 = x; b1 = c; }
    else if (h < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }
    return {
      r: Math.round((r1 + m) * 255),
      g: Math.round((g1 + m) * 255),
      b: Math.round((b1 + m) * 255)
    };
  }

  function splitCssFuncArgs(rawArgs) {
    var slashIdx = rawArgs.indexOf('/');
    var alphaPart = slashIdx !== -1 ? rawArgs.slice(slashIdx + 1).trim() : null;
    var body = (slashIdx !== -1 ? rawArgs.slice(0, slashIdx) : rawArgs).trim();
    var parts = body.indexOf(',') !== -1 ? body.split(',') : body.split(/\s+/);
    var clean = [];
    for (var i = 0; i < parts.length; i++) {
      var tok = parts[i].trim();
      if (tok) clean.push(tok);
    }
    return { args: clean, alphaPart: alphaPart };
  }

  function buildParsedColorResult(r, g, b, a, rawInput) {
    var cr = Math.max(0, Math.min(255, Math.round(r)));
    var cg = Math.max(0, Math.min(255, Math.round(g)));
    var cb = Math.max(0, Math.min(255, Math.round(b)));
    var ca = clamp01(a === undefined ? 1 : Number(a));
    if (!isFinite(ca)) ca = 1;
    var hex = rgbToHex(cr, cg, cb);
    var a255 = Math.round(ca * 255).toString(16).toUpperCase();
    if (a255.length < 2) a255 = '0' + a255;
    var rgbCss = ca < 0.999 ? ('rgba(' + cr + ', ' + cg + ', ' + cb + ', ' + Number(ca.toFixed(3)) + ')') : hex;
    return {
      ok: true,
      r: cr, g: cg, b: cb, a: Number(ca.toFixed(3)),
      hex: hex,
      hex8: hex + a255,
      css: rgbCss,
      raw: rawInput ? String(rawInput).trim() : rgbCss,
      oklch: rgbToOklch(cr, cg, cb)
    };
  }

  function parseCssColor(input) {
    if (typeof input !== 'string') return { ok: false };
    var raw = input.trim();
    if (!raw) return { ok: false };
    var lower = raw.toLowerCase();

    if (NAMED_CSS_COLORS[lower]) {
      var nc = parseHexColor(NAMED_CSS_COLORS[lower]);
      return buildParsedColorResult(nc.r, nc.g, nc.b, 1, raw);
    }
    if (lower === 'transparent') {
      return buildParsedColorResult(0, 0, 0, 0, 'rgba(0, 0, 0, 0)');
    }

    var hm = lower.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
    if (hm && (raw.charAt(0) === '#' || /^[0-9a-f]{6}$/i.test(lower))) {
      var s = hm[1];
      if (s.length === 3 || s.length === 4) {
        var r3 = parseInt(s.charAt(0) + s.charAt(0), 16);
        var g3 = parseInt(s.charAt(1) + s.charAt(1), 16);
        var b3 = parseInt(s.charAt(2) + s.charAt(2), 16);
        var a3 = s.length === 4 ? (parseInt(s.charAt(3) + s.charAt(3), 16) / 255) : 1;
        return buildParsedColorResult(r3, g3, b3, a3, '#' + s.toUpperCase());
      }
      if (s.length === 6 || s.length === 8) {
        return buildParsedColorResult(
          parseInt(s.slice(0, 2), 16),
          parseInt(s.slice(2, 4), 16),
          parseInt(s.slice(4, 6), 16),
          s.length === 8 ? (parseInt(s.slice(6, 8), 16) / 255) : 1,
          '#' + s.toUpperCase()
        );
      }
    }

    var fnM = lower.match(/^([a-z-]+)\((.+)\)$/);
    if (fnM) {
      var fnName = fnM[1];
      var parsedArgs = splitCssFuncArgs(fnM[2]);
      var args = parsedArgs.args;
      var aVal = parsedArgs.alphaPart !== null ? parseCssAlpha(parsedArgs.alphaPart) : (args.length >= 4 ? parseCssAlpha(args[3]) : 1);

      if ((fnName === 'rgb' || fnName === 'rgba') && args.length >= 3) {
        var parseChan = function (tok) {
          return tok.slice(-1) === '%' ? (parseFloat(tok) || 0) * 2.55 : (parseFloat(tok) || 0);
        };
        return buildParsedColorResult(parseChan(args[0]), parseChan(args[1]), parseChan(args[2]), aVal, raw);
      }
      if ((fnName === 'hsl' || fnName === 'hsla') && args.length >= 3) {
        var hRgb = hslToRgb255(parseCssAngleDeg(args[0]), parseFloat(args[1]) || 0, parseFloat(args[2]) || 0);
        return buildParsedColorResult(hRgb.r, hRgb.g, hRgb.b, aVal, raw);
      }
      if (fnName === 'oklch' && args.length >= 3) {
        var L = args[0].slice(-1) === '%' ? (parseFloat(args[0]) || 0) / 100 : (parseFloat(args[0]) || 0);
        var C = Math.max(0, args[1].slice(-1) === '%' ? (parseFloat(args[1]) || 0) * 0.004 : (parseFloat(args[1]) || 0));
        var hRad = parseCssAngleDeg(args[2]) * Math.PI / 180;
        var okRgb = oklabToRgb255(clamp01(L), C * Math.cos(hRad), C * Math.sin(hRad));
        return buildParsedColorResult(okRgb.r, okRgb.g, okRgb.b, aVal, raw);
      }
      if (fnName === 'oklab' && args.length >= 3) {
        var oL = args[0].slice(-1) === '%' ? (parseFloat(args[0]) || 0) / 100 : (parseFloat(args[0]) || 0);
        var oa = args[1].slice(-1) === '%' ? (parseFloat(args[1]) || 0) * 0.004 : (parseFloat(args[1]) || 0);
        var ob = args[2].slice(-1) === '%' ? (parseFloat(args[2]) || 0) * 0.004 : (parseFloat(args[2]) || 0);
        var obRgb = oklabToRgb255(clamp01(oL), oa, ob);
        return buildParsedColorResult(obRgb.r, obRgb.g, obRgb.b, aVal, raw);
      }
      if (fnName === 'color' && args.length >= 4 && args[0] === 'srgb') {
        var sVal = parsedArgs.alphaPart !== null ? parseCssAlpha(parsedArgs.alphaPart) : 1;
        return buildParsedColorResult((parseFloat(args[1]) || 0) * 255, (parseFloat(args[2]) || 0) * 255, (parseFloat(args[3]) || 0) * 255, sVal, raw);
      }
    }

    return { ok: false };
  }

  function parseHexColor(hex) {
    if (typeof hex !== 'string') return { r: 255, g: 255, b: 255, a: 1 };
    var s = hex.replace(/^#/, '');
    if (s.length === 3) {
      s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) {
      return {
        r: parseInt(s.slice(0, 2), 16),
        g: parseInt(s.slice(2, 4), 16),
        b: parseInt(s.slice(4, 6), 16),
        a: 1
      };
    }
    var cssParsed = parseCssColor(hex);
    if (cssParsed && cssParsed.ok) {
      return { r: cssParsed.r, g: cssParsed.g, b: cssParsed.b, a: cssParsed.a };
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }

  function rgbToHex(r, g, b) {
    function hex2(n) {
      var c = Math.max(0, Math.min(255, Math.round(n)));
      var h = c.toString(16).toUpperCase();
      return h.length < 2 ? '0' + h : h;
    }
    return '#' + hex2(r) + hex2(g) + hex2(b);
  }

  function interpolateColorHex(hexA, hexB, f) {
    var t = clamp01(f);
    var a = parseHexColor(hexA);
    var b = parseHexColor(hexB);
    var alpha = (a.a !== undefined ? a.a : 1) + ((b.a !== undefined ? b.a : 1) - (a.a !== undefined ? a.a : 1)) * t;
    var r = a.r + (b.r - a.r) * t;
    var g = a.g + (b.g - a.g) * t;
    var bv = a.b + (b.b - a.b) * t;
    if (alpha < 0.999) {
      return 'rgba(' + Math.round(r) + ', ' + Math.round(g) + ', ' + Math.round(bv) + ', ' + Number(alpha.toFixed(3)) + ')';
    }
    return rgbToHex(r, g, bv);
  }

  function hexToNormalizedRgba(hex) {
    var c = parseHexColor(hex);
    return [
      Number((c.r / 255).toFixed(4)),
      Number((c.g / 255).toFixed(4)),
      Number((c.b / 255).toFixed(4)),
      c.a !== undefined ? Number(clamp01(c.a).toFixed(4)) : 1
    ];
  }

  function sampleTrackLinear(pts, t, fallback) {
    if (!pts || !pts.length) return fallback;
    if (t <= pts[0].t) return pts[0].v;
    for (var i = 1; i < pts.length; i++) {
      if (t <= pts[i].t) {
        var a = pts[i - 1];
        var b = pts[i];
        if (typeof a.v === 'string' || typeof b.v === 'string') {
          if (b.t === a.t) return b.v;
          return interpolateColorHex(String(a.v), String(b.v), (t - a.t) / (b.t - a.t));
        }
        if (b.t === a.t) return b.v;
        return a.v + (b.v - a.v) * ((t - a.t) / (b.t - a.t));
      }
    }
    return pts[pts.length - 1].v;
  }

  function mirrorOutTracks(inTracks) {
    var out = {}, k, src, arr, i;
    if (!inTracks) return out;
    for (k in inTracks) {
      if (Object.prototype.hasOwnProperty.call(inTracks, k) && inTracks[k]) {
        src = inTracks[k];
        arr = [];
        for (i = src.length - 1; i >= 0; i--) {
          arr.push({ t: Number((1 - src[i].t).toFixed(4)), v: src[i].v });
        }
        out[k] = arr;
      }
    }
    return out;
  }

  function mirrorChannelsForOut(channels) {
    if (!channels) return {};
    var out = {}, k;
    for (k in channels) {
      if (Object.prototype.hasOwnProperty.call(channels, k) && channels[k]) {
        var ch = channels[k];
        out[k] = {
          startPct: Number((1 - (typeof ch.endPct === 'number' ? ch.endPct : 1)).toFixed(4)),
          endPct: Number((1 - (typeof ch.startPct === 'number' ? ch.startPct : 0)).toFixed(4)),
          ease: ch.ease || null,
          effectId: ch.effectId || null
        };
      }
    }
    return out;
  }

  function applyDirectionAndIntensity(tracks, params, isOutWindow, isLoopWindow) {
    var mult = Math.max(0, Math.min(2, Number(params.intensity !== undefined ? params.intensity : 100) / 100));
    var distOverride = (params.distance !== undefined && params.distance !== '' && isFinite(Number(params.distance))) ? Number(params.distance) : null;
    var scaleOverride = (params.scale !== undefined && params.scale !== '' && isFinite(Number(params.scale))) ? Number(params.scale) : null;
    var rotOverride = (params.rotation !== undefined && params.rotation !== '' && isFinite(Number(params.rotation))) ? Number(params.rotation) : null;
    var blurOverride = (params.blurIntensity !== undefined && params.blurIntensity !== '' && isFinite(Number(params.blurIntensity))) ? Math.max(0, Number(params.blurIntensity)) : null;
    var angleOverride = (params.blurAngle !== undefined && params.blurAngle !== '' && isFinite(Number(params.blurAngle))) ? Number(params.blurAngle) : null;
    var featherOverride = (params.feather !== undefined && params.feather !== '' && isFinite(Number(params.feather))) ? Math.max(0, Number(params.feather)) : null;
    var startColorOverride = (params.startColor && typeof params.startColor === 'string' && parseCssColor(params.startColor).ok) ? parseCssColor(params.startColor).css : null;
    var endColorOverride = (params.endColor && typeof params.endColor === 'string' && parseCssColor(params.endColor).ok) ? parseCssColor(params.endColor).css : null;
    var glowColorOverride = (params.glowColor && typeof params.glowColor === 'string' && parseCssColor(params.glowColor).ok) ? parseCssColor(params.glowColor).css : null;
    var glowIntOverride = (params.glowIntensity !== undefined && params.glowIntensity !== '' && isFinite(Number(params.glowIntensity))) ? Math.max(0, Number(params.glowIntensity)) : null;
    var glowRadOverride = (params.glowRadius !== undefined && params.glowRadius !== '' && isFinite(Number(params.glowRadius))) ? Math.max(0, Number(params.glowRadius)) : null;
    var shakeIntOverride = (params.shakeIntensity !== undefined && params.shakeIntensity !== '' && isFinite(Number(params.shakeIntensity))) ? Math.max(0, Number(params.shakeIntensity)) : null;
    var shakeFreqOverride = (params.shakeFrequency !== undefined && params.shakeFrequency !== '' && isFinite(Number(params.shakeFrequency))) ? Math.max(0.5, Number(params.shakeFrequency)) : null;
    var trackingOverride = (params.tracking !== undefined && params.tracking !== '' && isFinite(Number(params.tracking))) ? Number(params.tracking) : null;
    var glitchIntOverride = (params.glitchIntensity !== undefined && params.glitchIntensity !== '' && isFinite(Number(params.glitchIntensity))) ? Math.max(0, Number(params.glitchIntensity)) : null;
    var rgbSepOverride = (params.rgbSeparation !== undefined && params.rgbSeparation !== '' && isFinite(Number(params.rgbSeparation))) ? Math.max(0, Number(params.rgbSeparation)) : null;
    var opacityCap = (params.opacity !== undefined && params.opacity !== '' && isFinite(Number(params.opacity))) ? Math.max(0, Math.min(100, Number(params.opacity))) : null;

    var hasExplicitDir = (params.direction !== undefined && params.direction !== null && params.direction !== '');
    var dir = hasExplicitDir ? String(params.direction) : '';
    var authoredDir = params.authoredDirection || null;
    var axisOverride = (params.axis === 'x' || params.axis === 'y') ? params.axis : null;
    var maskDir = params.maskDirection || 'center';

    var out = {}, k, arr, i, pt, val;
    for (k in tracks) {
      if (!Object.prototype.hasOwnProperty.call(tracks, k) || !tracks[k]) continue;
      arr = [];

      if (k === 'color' || k === 'glowColor') {
        var origFirst = tracks[k][0].v;
        var origLast = tracks[k][tracks[k].length - 1].v;
        if (k === 'glowColor' && glowColorOverride) {
          for (i = 0; i < tracks[k].length; i++) arr.push({ t: tracks[k][i].t, v: glowColorOverride });
          out[k] = arr;
          continue;
        }
        var sCol = isOutWindow ? (endColorOverride || origFirst) : (startColorOverride || origFirst);
        var eCol = isOutWindow ? (startColorOverride || origLast) : (endColorOverride || origLast);
        var customColors = (startColorOverride && startColorOverride !== origFirst) || (endColorOverride && endColorOverride !== origLast);
        for (i = 0; i < tracks[k].length; i++) {
          pt = tracks[k][i];
          val = customColors ? interpolateColorHex(sCol, eCol, pt.t) : pt.v;
          arr.push({ t: pt.t, v: val });
        }
        out[k] = arr;
        continue;
      }

      var maxBase = 0;
      for (var m = 0; m < tracks[k].length; m++) {
        maxBase = Math.max(maxBase, Math.abs(tracks[k][m].v));
      }

      for (i = 0; i < tracks[k].length; i++) {
        pt = tracks[k][i];
        val = pt.v;
        if (k === 'posX' || k === 'posY') {
          val = val * mult;
          if (distOverride !== null && maxBase > 0 && Math.abs(pt.v) > 0) {
            val = (pt.v / maxBase) * distOverride * mult;
          }
          if (isLoopWindow) {
            val = Math.max(-2400, Math.min(2400, val));
          }
        } else if (k === 'rotation' || k === 'tilt3d' || k === 'swivel3d' || k === 'skewX') {
          val = val * mult;
          if (rotOverride !== null && maxBase > 0 && Math.abs(pt.v) > 0) {
            val = (pt.v / maxBase) * rotOverride * mult;
          }
          if (isLoopWindow) {
            val = Math.max(-1440, Math.min(1440, val));
          }
        } else if (k === 'tracking') {
          val = (trackingOverride !== null && maxBase > 0 && Math.abs(pt.v) > 0) ? ((pt.v / maxBase) * trackingOverride * mult) : (val * mult);
        } else if (k === 'scale' || k === 'scaleX' || k === 'scaleY') {
          var delta = val - 100;
          if (scaleOverride !== null && Math.abs(delta) > 0) {
            delta = delta * (scaleOverride / 100);
          }
          val = 100 + delta * mult;
          if (isLoopWindow) {
            val = Math.max(10, Math.min(400, val));
          }
        } else if (k === 'blur' || k === 'dirBlurLength' || k === 'radialBlur') {
          if (blurOverride !== null && maxBase > 0) {
            val = (pt.v / maxBase) * blurOverride * mult;
          } else {
            val = val * mult;
          }
          val = Math.max(0, val);
        } else if (k === 'dirBlurAngle') {
          if (angleOverride !== null) {
            val = angleOverride;
          } else if (hasExplicitDir) {
            if (dir === 'left' || dir === 'right') {
              val = 90;
            } else if (dir === 'up' || dir === 'down') {
              val = 0;
            }
          }
        } else if (k === 'cropFeather' || k === 'wipeFeather' || k === 'maskFeather') {
          if (featherOverride !== null) {
            val = featherOverride;
          }
        } else if (k === 'opacity' && opacityCap !== null) {
          val = val * (opacityCap / 100);
        } else if (k === 'glowIntensity' || k === 'highlightIntensity') {
          val = (glowIntOverride !== null && maxBase > 0) ? ((pt.v / maxBase) * glowIntOverride * mult) : (val * mult);
          val = Math.max(0, val);
        } else if (k === 'glowRadius') {
          val = (glowRadOverride !== null && maxBase > 0) ? ((pt.v / maxBase) * glowRadOverride * mult) : (val * mult);
          val = Math.max(0, val);
        } else if (k === 'shakeIntensity') {
          val = (shakeIntOverride !== null && maxBase > 0) ? ((pt.v / maxBase) * shakeIntOverride * mult) : (val * mult);
          val = Math.max(0, val);
        } else if (k === 'shakeFrequency') {
          val = shakeFreqOverride !== null ? shakeFreqOverride : val;
        } else if (k === 'glitchIntensity' || k === 'distortionAmount') {
          val = (glitchIntOverride !== null && maxBase > 0) ? ((pt.v / maxBase) * glitchIntOverride * mult) : (val * mult);
          val = Math.max(0, val);
        } else if (k === 'rgbSeparation') {
          val = (rgbSepOverride !== null && maxBase > 0) ? ((pt.v / maxBase) * rgbSepOverride * mult) : (val * mult);
          val = Math.max(0, val);
        }
        arr.push({ t: pt.t, v: Number(val.toFixed(4)) });
      }
      out[k] = arr;
    }

    // Exact screen-space direction travel math:
    //   up: (0,-1), down: (0,+1), left: (-1,0), right: (+1,0)
    //   In:  start = -d * L, end = (0,0)
    //   Out: start = (0,0),  end = +d * L
    var DIR_VEC = {
      up:    { x: 0, y: -1 },
      down:  { x: 0, y:  1 },
      left:  { x: -1, y: 0 },
      right: { x:  1, y: 0 }
    };

    if (isLoopWindow && axisOverride) {
      if (axisOverride === 'x' && out.posY && !out.posX) {
        out.posX = out.posY;
        delete out.posY;
      } else if (axisOverride === 'y' && out.posX && !out.posY) {
        out.posY = out.posX;
        delete out.posX;
      }
    } else if (!isLoopWindow && hasExplicitDir && DIR_VEC[dir] && (out.posX || out.posY)) {
      // Exact 2D rotation of authored travel vector onto target vector.
      // Preserves paired X/Y (diagonal/arc) tracks as well as single-axis tracks.
      var X = out.posX, Y = out.posY;
      var from = DIR_VEC[authoredDir];
      if (!from) {
        var at = function (a) { return (a && a.length) ? a[isOutWindow ? a.length - 1 : 0].v : 0; };
        var horiz = !Y || (X && Math.abs(at(X)) >= Math.abs(at(Y)));
        var refAxisVal = at(horiz ? X : Y);
        var sign = (isOutWindow ? 1 : -1) * (refAxisVal < 0 ? -1 : 1);
        from = horiz ? { x: sign, y: 0 } : { x: 0, y: sign };
      }
      var to = DIR_VEC[dir];
      var cos = from.x * to.x + from.y * to.y;
      var sin = from.x * to.y - from.y * to.x;
      if (!(cos === 1 && sin === 0)) {
        if (X && Y) {
          var tSet = {}, ts = [];
          for (var xi = 0; xi < X.length; xi++) { if (!tSet[X[xi].t]) { tSet[X[xi].t] = true; ts.push(X[xi].t); } }
          for (var yi = 0; yi < Y.length; yi++) { if (!tSet[Y[yi].t]) { tSet[Y[yi].t] = true; ts.push(Y[yi].t); } }
          ts.sort(function (a, b) { return a - b; });
          var rxArr = [], ryArr = [];
          for (var ti = 0; ti < ts.length; ti++) {
            var tv = ts[ti];
            var vx = sampleTrackLinear(X, tv, 0);
            var vy = sampleTrackLinear(Y, tv, 0);
            rxArr.push({ t: tv, v: Number((vx * cos - vy * sin).toFixed(4)) || 0 });
            ryArr.push({ t: tv, v: Number((vx * sin + vy * cos).toFixed(4)) || 0 });
          }
          out.posX = rxArr;
          out.posY = ryArr;
        } else {
          var times = function (a, f) { return a && a.map(function (p) { return { t: p.t, v: Number((p.v * f).toFixed(4)) || 0 }; }); };
          var nx = sin ? times(Y, -sin) : times(X, cos);
          var ny = sin ? times(X, sin) : times(Y, cos);
          delete out.posX; delete out.posY;
          if (nx) out.posX = nx;
          if (ny) out.posY = ny;
        }
      }
    }

    // Rotation mirroring for explicit spin/tilt direction
    if (params.rotDirection === 'ccw' && out.rotation) {
      out.rotation = out.rotation.map(function (p) { return { t: p.t, v: Number((-p.v).toFixed(4)) }; });
    }

    // Mask origin / direction handling for Letterbox Wipe & Curtain Reveal
    if ((out.cropTop && out.cropBottom) && maskDir !== 'center') {
      if (maskDir === 'top') {
        out.cropTop = [{ t: 0, v: 0 }, { t: 1, v: 0 }];
        out.cropBottom = isOutWindow ? [{ t: 0, v: 0 }, { t: 1, v: 100 }] : [{ t: 0, v: 100 }, { t: 1, v: 0 }];
      } else if (maskDir === 'bottom') {
        out.cropBottom = [{ t: 0, v: 0 }, { t: 1, v: 0 }];
        out.cropTop = isOutWindow ? [{ t: 0, v: 0 }, { t: 1, v: 100 }] : [{ t: 0, v: 100 }, { t: 1, v: 0 }];
      }
    }
    if ((out.cropLeft && out.cropRight) && maskDir !== 'center') {
      if (maskDir === 'left') {
        out.cropLeft = [{ t: 0, v: 0 }, { t: 1, v: 0 }];
        out.cropRight = isOutWindow ? [{ t: 0, v: 0 }, { t: 1, v: 100 }] : [{ t: 0, v: 100 }, { t: 1, v: 0 }];
      } else if (maskDir === 'right') {
        out.cropRight = [{ t: 0, v: 0 }, { t: 1, v: 0 }];
        out.cropLeft = isOutWindow ? [{ t: 0, v: 0 }, { t: 1, v: 100 }] : [{ t: 0, v: 100 }, { t: 1, v: 0 }];
      }
    }

    return out;
  }

  function resolveEaseSpec(preset, params, overrideEase) {
    if (params && params.keyframeInterpolation === 'linear') {
      return easing.parseSpec('linear');
    }
    var baseEase = overrideEase || (params && params.easing) || (params && params.ease) || (preset && (preset.defaultEasing || preset.ease)) || 'cubicOut';
    var intensityMult = (params && params.intensity !== undefined && params.intensity !== '' && isFinite(Number(params.intensity)))
      ? Math.max(0, Math.min(2, Number(params.intensity) / 100))
      : 1;
    var rawOvershoot = (params && params.overshoot !== undefined && params.overshoot !== '' && isFinite(Number(params.overshoot)))
      ? Number(params.overshoot)
      : undefined;
    var scaledOvershoot = rawOvershoot !== undefined
      ? Math.max(0, rawOvershoot * intensityMult)
      : (intensityMult !== 1 ? Math.max(0, 1.70158 * intensityMult) : undefined);
    var spec = easing.parseSpec(baseEase, {
      overshoot: scaledOvershoot,
      springStrength: params && params.springStrength,
      damping: params && params.damping,
      bezier: params && params.bezier
    });
    if (params && params.keyframeEase !== undefined && params.keyframeEase !== null && isFinite(Number(params.keyframeEase))) {
      var inf = Math.max(1, Math.min(99, Number(params.keyframeEase)));
      if (Math.abs(inf - 33) >= 0.5 && (!easing.isComplexOscillatory || !easing.isComplexOscillatory(spec.id))) {
        var handles = easing.getBezierHandles ? easing.getBezierHandles(spec) : null;
        if (handles && handles.length === 4) {
          var pull = Math.max(0.05, Math.min(0.95, inf / 100));
          spec = easing.parseSpec({
            bezier: [
              Math.max(0.02, Math.min(0.98, Number(pull.toFixed(3)))),
              handles[1],
              Math.max(0.02, Math.min(0.98, Number((1 - pull).toFixed(3)))),
              handles[3]
            ]
          });
        }
      }
    }
    return spec;
  }

  function resolveWindowChannels(preset, params, isOutWindow) {
    var baseChannels = (preset && preset.channels) || {};
    var explicitOutEase = isOutWindow && params && (params.outEase || params.outEasing);
    var userHasCustomEase = !!(explicitOutEase || (params && params.easing && preset && params.easing !== preset.defaultEasing));
    var src = isOutWindow ? mirrorChannelsForOut(baseChannels) : baseChannels;
    var out = {}, k;
    for (k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k) && src[k]) {
        var c = src[k];
        var chEase = explicitOutEase
          ? explicitOutEase
          : (userHasCustomEase ? params.easing : (c.ease || (preset && preset.defaultEasing) || 'cubicOut'));
        out[k] = {
          startPct: typeof c.startPct === 'number' ? c.startPct : 0,
          endPct: typeof c.endPct === 'number' ? c.endPct : 1,
          ease: chEase,
          easeSpec: resolveEaseSpec(preset, params, chEase)
        };
      }
    }
    return out;
  }

  function getChannelForTrack(trackName, win) {
    if (win && win.over && win.over[trackName]) return win.over[trackName];
    var chName = TRACK_CHANNEL_MAP[trackName] || 'transform';
    if (win.channels && win.channels[chName]) return win.channels[chName];
    return { startPct: 0, endPct: 1, easeSpec: win.easeSpec };
  }

  function evaluateChannelProgress(channel, normalizedWinProgress, win) {
    var pIn = clamp01(normalizedWinProgress);
    if (win && win.keyframeInterpolation === 'hold') {
      var spanSec = (win.kind === 'loop' && win.cycleDur) ? win.cycleDur : Math.max(0.05, (win.endSec || 0.6) - (win.startSec || 0));
      var steps = Math.max(4, Math.min(24, Math.round(spanSec * 15)));
      pIn = pIn >= 0.999 ? 1 : (Math.floor(pIn * steps) / steps);
    }
    var s = typeof channel.startPct === 'number' ? channel.startPct : 0;
    var e = typeof channel.endPct === 'number' ? channel.endPct : 1;
    var span = Math.max(0.001, e - s);
    var localP = clamp01((pIn - s) / span);
    if (win && win.keyframeInterpolation === 'linear') {
      return localP;
    }
    return easing.evaluate(channel.easeSpec, localP);
  }

  // Optional user movement layer baked onto the plan so preview, PPRO, and AE share one source of truth.
  // Supports slide, damped spring (configurable damping/oscillations/ease), scale, rotate, blur, fade,
  // crop masks (wipe-left/right/up/down, letterbox, curtain + feather), and independent per-unit stagger.
  var SPRING_PRESET_TUNING = {
    springOut:    { damping: 4.2, oscillations: 3.0 },
    springSnappy: { damping: 6.0, oscillations: 2.0 },
    springBouncy: { damping: 2.6, oscillations: 5.0 },
    springSoft:   { damping: 5.2, oscillations: 2.5 }
  };

  function evaluateMovementOffset(m, p, len, isOut, isLoop, spec) {
    if (isLoop) return Math.sin(Math.PI * p);
    var md = Math.max(0.05, Math.min(len, Number(m.duration) || len));
    var u = clamp01((p * len - (isOut ? len - md : 0)) / md);
    if (m.type === 'spring') {
      var spPreset = SPRING_PRESET_TUNING[m.ease || ''] || null;
      var rawDamp = (m.damping !== undefined && m.damping !== '' && isFinite(Number(m.damping))) ? Number(m.damping) : (spPreset ? spPreset.damping : 4.2);
      var rawOsc = (m.oscillations !== undefined && m.oscillations !== '' && isFinite(Number(m.oscillations))) ? Number(m.oscillations) : (spPreset ? spPreset.oscillations : 3.0);
      var damp = Math.max(1.2, Math.min(12, rawDamp));
      var osc = Math.max(1, Math.min(8, rawOsc));
      var su = isOut ? (1 - u) : u;
      return Math.exp(-damp * su) * Math.cos(osc * Math.PI * su) * (1 - su);
    }
    var e = easing.evaluate(spec, u);
    return isOut ? e : (1 - e);
  }

  function applyMovement(win, movement) {
    var m = movement && movement[win.kind];
    if (!m) return;
    var isLoop = win.kind === 'loop', isOut = win.kind === 'out';
    var len = Math.max(0.05, isLoop ? win.cycleDur : (win.endSec - win.startSec));
    var spec = easing.parseSpec(m.ease || 'cubicOut');
    var linear = easing.parseSpec('linear');
    var origTracks = {};
    for (var ok in win.tracks) {
      if (Object.prototype.hasOwnProperty.call(win.tracks, ok)) origTracks[ok] = win.tracks[ok];
    }
    var tracks = Object.assign({}, origTracks);
    var over = {};
    var moveOnlyTracks = {};
    var off = function (p) { return evaluateMovementOffset(m, p, len, isOut, isLoop, spec); };
    function bake(name, base, fn) {
      var src = origTracks[name];
      var ch = src && getChannelForTrack(name, win);
      var pts = [];
      var mPts = [];
      for (var i = 0; i <= 40; i++) {
        var p = i / 40;
        var v = src ? sampleTrackLinear(src, evaluateChannelProgress(ch, p, win), base) : base;
        var combined = fn(v, p);
        pts.push({ t: p, v: Number(combined.toFixed(4)) });
        mPts.push({ t: p, v: Number(fn(base, p).toFixed(4)) });
      }
      tracks[name] = pts;
      moveOnlyTracks[name] = mPts;
      over[name] = { startPct: 0, endPct: 1, easeSpec: linear };
    }

    var dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[m.dir || 'up'] || [0, -1];
    var dist = (m.distance === undefined || m.distance === '' || !isFinite(Number(m.distance))) ? 60 : Number(m.distance);
    if (m.type === 'slide' || m.type === 'spring') {
      ['posX', 'posY'].forEach(function (name, axis) {
        if (!dirVec[axis]) return;
        bake(name, 0, function (v, p) {
          var disp = isLoop ? Math.sin(2 * Math.PI * p) : (isOut ? 1 : -1) * off(p);
          return v + dirVec[axis] * dist * disp;
        });
      });
    }
    var mScale = Number(m.scale);
    if (isFinite(mScale) && mScale > 0 && mScale !== 100) {
      var sNames = (origTracks.scaleX || origTracks.scaleY) ? ['scaleX', 'scaleY'] : ['scale'];
      sNames.forEach(function (name) {
        bake(name, 100, function (v, p) { return v * (1 + (mScale / 100 - 1) * off(p)); });
      });
    }
    var mRot = Number(m.rotate);
    if (isFinite(mRot) && mRot !== 0) {
      bake('rotation', 0, function (v, p) { return v + mRot * off(p); });
    }
    var mBlur = Number(m.blur);
    if (isFinite(mBlur) && mBlur > 0) {
      bake('blur', 0, function (v, p) { return Math.max(0, v + mBlur * off(p)); });
    }
    if (m.fade) {
      bake('opacity', 100, function (v, p) { return v * (1 - clamp01(off(p))); });
    }

    // Mask wipe / letterbox / curtain controls (shared across Preview, PPRO Crop, and AE Mask)
    var maskMode = m.mask || 'none';
    if (maskMode && maskMode !== 'none') {
      var feather = Math.max(0, Math.min(100, Number(m.maskFeather) || 0));
      var cropVal = function (p, maxPct) { return Math.max(0, Math.min(100, clamp01(off(p)) * maxPct)); };
      if (maskMode === 'wipe-right') {
        var wrTrack = isOut ? 'cropLeft' : 'cropRight';
        bake(wrTrack, 0, function (v, p) { return Math.max(v, cropVal(p, 100)); });
      } else if (maskMode === 'wipe-left') {
        var wlTrack = isOut ? 'cropRight' : 'cropLeft';
        bake(wlTrack, 0, function (v, p) { return Math.max(v, cropVal(p, 100)); });
      } else if (maskMode === 'wipe-down') {
        var wdTrack = isOut ? 'cropTop' : 'cropBottom';
        bake(wdTrack, 0, function (v, p) { return Math.max(v, cropVal(p, 100)); });
      } else if (maskMode === 'wipe-up') {
        var wuTrack = isOut ? 'cropBottom' : 'cropTop';
        bake(wuTrack, 0, function (v, p) { return Math.max(v, cropVal(p, 100)); });
      } else if (maskMode === 'letterbox') {
        bake('cropTop', 0, function (v, p) { return Math.max(v, cropVal(p, 50)); });
        bake('cropBottom', 0, function (v, p) { return Math.max(v, cropVal(p, 50)); });
      } else if (maskMode === 'curtain') {
        bake('cropLeft', 0, function (v, p) { return Math.max(v, cropVal(p, 50)); });
        bake('cropRight', 0, function (v, p) { return Math.max(v, cropVal(p, 50)); });
      }
      if (feather > 0) {
        tracks.cropFeather = [{ t: 0, v: feather }, { t: 1, v: feather }];
        moveOnlyTracks.cropFeather = [{ t: 0, v: feather }, { t: 1, v: feather }];
        over.cropFeather = { startPct: 0, endPct: 1, easeSpec: linear };
      }
    }

    var hasMoveStagger = (m.stagger !== undefined && m.stagger !== '' && isFinite(Number(m.stagger)) && Number(m.stagger) >= 0);
    if (Object.keys(over).length) {
      win.presetTracksBeforeMove = origTracks;
      win.moveOnlyTracks = moveOnlyTracks;
      win.moveMeta = {
        type: m.type || 'none',
        dir: m.dir || 'up',
        mask: maskMode,
        maskFeather: Number(m.maskFeather) || 0,
        staggerSec: hasMoveStagger ? (Number(m.stagger) / 1000) : null,
        damping: m.damping !== undefined && m.damping !== '' ? Number(m.damping) : undefined,
        oscillations: m.oscillations !== undefined && m.oscillations !== '' ? Number(m.oscillations) : undefined
      };
      win.tracks = tracks;
      win.over = over;
    }
  }

  // Builds a valid non-overlapping timing plan across In, Hold, Loop, and Out phases.
  function buildPhasePlan(preset, params, clipDurationSec) {
    params = params || {};
    var phase = params.phase || (preset && preset.defaultPhase) || 'in';
    var speed = Math.max(0.25, Math.min(4, Number(params.speed) || 1));
    var inDurInput = params.inDuration !== undefined ? params.inDuration : (params.duration !== undefined ? params.duration : (preset && (preset.defaultDuration || preset.duration)) || 0.6);
    var baseDur = Math.max(0.1, Number(inDurInput) / speed);
    var outDurInput = params.outDuration !== undefined ? params.outDuration : (params.duration !== undefined ? params.duration : inDurInput);
    var outDurReq = Math.max(0.1, Number(outDurInput) / speed);
    var kfInterp = params.keyframeInterpolation || (params.keyframes && params.keyframes.interpolation) || 'autoBezier';
    var kfEase = params.keyframeEase !== undefined ? Number(params.keyframeEase) : ((params.keyframes && params.keyframes.easeInfluence !== undefined) ? Number(params.keyframes.easeInfluence) : 33);
    var delayReq = Math.max(0, Number(params.delay) || 0);
    var loopCount = Math.max(1, Math.round(Number(params.loopCount) || 1));
    var warnings = [];

    var inTracksRaw = (preset && preset.keyframes && preset.keyframes['in']) || (preset && preset.tracks) || {};
    var outSourcePreset = (params.outPreset && typeof params.outPreset === 'object') ? params.outPreset : preset;
    var loopSourcePreset = (params.loopPreset && typeof params.loopPreset === 'object') ? params.loopPreset : preset;

    var loopTracksRaw = (loopSourcePreset && loopSourcePreset.keyframes && loopSourcePreset.keyframes.loop && Object.keys(loopSourcePreset.keyframes.loop).length)
      ? loopSourcePreset.keyframes.loop
      : ((loopSourcePreset && loopSourcePreset.tracks) || inTracksRaw);
    var hasAuthoredOut = !!(outSourcePreset && outSourcePreset.keyframes && outSourcePreset.keyframes.out && Object.keys(outSourcePreset.keyframes.out).length);
    var outRawSrc = hasAuthoredOut
      ? outSourcePreset.keyframes.out
      : mirrorOutTracks((outSourcePreset && outSourcePreset.keyframes && outSourcePreset.keyframes['in']) || (outSourcePreset && outSourcePreset.tracks) || inTracksRaw);

    var famMod = TM.families || safeReq('./animation-families.js');
    var inParams = params;
    var outParams = params;
    if (famMod && typeof famMod.getAuthoredDirection === 'function') {
      var inAuthDir = params.authoredDirection || (preset && preset.id ? famMod.getAuthoredDirection(preset.id) : null);
      // Only reuse the preset's authored direction for Out when Out was explicitly authored.
      // When Out is mirrored from In via mirrorOutTracks, let applyDirectionAndIntensity infer
      // the actual mirrored travel direction from outRawSrc!
      var outAuthDir = params.outAuthoredDirection || (hasAuthoredOut && outSourcePreset && outSourcePreset.id ? famMod.getAuthoredDirection(outSourcePreset.id) : null);
      if (inAuthDir && params.authoredDirection !== inAuthDir) {
        inParams = Object.assign({}, params, { authoredDirection: inAuthDir });
      }
      if (outAuthDir && params.authoredDirection !== outAuthDir) {
        outParams = Object.assign({}, params, { authoredDirection: outAuthDir });
      } else if (!hasAuthoredOut && params.authoredDirection) {
        outParams = Object.assign({}, params, { authoredDirection: null });
      }
    }

    var inTracks = applyDirectionAndIntensity(inTracksRaw, inParams, false, false);
    var loopTracks = applyDirectionAndIntensity(loopTracksRaw, inParams, false, true);
    var outTracks = applyDirectionAndIntensity(outRawSrc, outParams, true, false);
    var outEaseOverride = (params.outEase || params.outEasing) || null;
    var easeSpec = resolveEaseSpec(preset, params, null);
    var outEaseSpec = resolveEaseSpec(outSourcePreset, params, outEaseOverride);
    var inChannels = resolveWindowChannels(preset, params, false);
    var outChannels = resolveWindowChannels(outSourcePreset, params, true);
    var hasCombinedLoop = !!(params.loopPreset && params.loopPreset.id && (phase === 'in' || phase === 'in-out'));
    if (params.loopPreset && loopSourcePreset.phases && loopSourcePreset.phases.indexOf('loop') === -1) {
      warnings.push('Preset "' + loopSourcePreset.name + '" is not marked loop-capable; loop combination may look discontinuous.');
    }

    var clipDur = (clipDurationSec !== undefined && isFinite(Number(clipDurationSec)) && Number(clipDurationSec) > 0)
      ? Number(clipDurationSec)
      : null;

    var windows = [];
    var delay = delayReq;
    var inDur = baseDur;
    var outDur = outDurReq;
    var hasExplicitHold = params.holdDuration !== undefined && params.holdDuration !== null && params.holdDuration !== '' && isFinite(Number(params.holdDuration));
    var holdDur = hasExplicitHold ? Math.max(0.02, Number(params.holdDuration)) : 0.4;
    var midGap = hasCombinedLoop ? Math.max(holdDur, baseDur * loopCount) : holdDur;
    var loopDur = baseDur * loopCount;
    var totalDur = clipDur || (delay + (phase === 'in-out' ? (inDur + midGap + outDur) : (phase === 'loop' ? loopDur : (inDur + (hasCombinedLoop ? Math.max(0.4, baseDur * loopCount) : 0)))));

    if (clipDur !== null) {
      var minBuf = 0.02;
      if (phase === 'in') {
        if (delay >= clipDur - 0.05) {
          delay = Math.max(0, clipDur * 0.1);
          warnings.push('Delay exceeded clip duration; adjusted delay to ' + delay.toFixed(2) + 's without altering clip.');
        }
        if (delay + inDur > clipDur) {
          inDur = Math.max(0.08, clipDur - delay);
          warnings.push('Clip is shorter than preset duration; scaled entrance to ' + inDur.toFixed(2) + 's.');
        }
      } else if (phase === 'out') {
        if (delay >= clipDur - 0.05) {
          delay = 0;
          warnings.push('Exit end-offset exceeded clip duration; set offset to 0s.');
        }
        if (delay + outDur > clipDur) {
          outDur = Math.max(0.08, clipDur - delay);
          warnings.push('Clip is shorter than exit duration; scaled exit to ' + outDur.toFixed(2) + 's.');
        }
      } else if (phase === 'in-out') {
        if (delay + inDur + outDur > clipDur - minBuf) {
          if (delay > 0 && inDur + outDur <= clipDur - minBuf) {
            delay = Math.max(0, clipDur - inDur - outDur - minBuf);
            warnings.push('Reduced delay to prevent In/Out overlap on short clip.');
          } else {
            delay = 0;
            var avail = Math.max(0.16, clipDur - minBuf);
            var sum = inDur + outDur;
            inDur = (inDur / sum) * avail;
            outDur = (outDur / sum) * avail;
            warnings.push('Short clip auto-fit: scaled In (' + inDur.toFixed(2) + 's) and Out (' + outDur.toFixed(2) + 's) to prevent keyframe overlap.');
          }
        }
      } else if (phase === 'loop') {
        if (delay >= clipDur) delay = 0;
        loopDur = Math.max(0.1, clipDur - delay);
      }
      totalDur = clipDur;
    }

    if (phase === 'in') {
      windows.push({ kind: 'in', startSec: delay, endSec: delay + inDur, tracks: inTracks, easeSpec: easeSpec, channels: inChannels });
      if (hasCombinedLoop && totalDur - (delay + inDur) > 0.14) {
        var cLoopStart = delay + inDur + 0.02;
        var cLoopSpan = totalDur - cLoopStart;
        var cCycDur = Math.max(0.15, Number(loopSourcePreset.defaultDuration) || 1.2);
        windows.push({
          kind: 'loop',
          startSec: cLoopStart,
          endSec: totalDur,
          cycleDur: cCycDur,
          cycles: Math.max(1, Math.floor(cLoopSpan / cCycDur)),
          tracks: loopTracks,
          easeSpec: resolveEaseSpec(loopSourcePreset, params, null),
          channels: resolveWindowChannels(loopSourcePreset, params, false)
        });
      }
    } else if (phase === 'out') {
      var outStart = Math.max(0, totalDur - outDur - delay);
      windows.push({ kind: 'out', startSec: outStart, endSec: outStart + outDur, tracks: outTracks, easeSpec: outEaseSpec, channels: outChannels });
    } else if (phase === 'in-out') {
      windows.push({ kind: 'in', startSec: delay, endSec: delay + inDur, tracks: inTracks, easeSpec: easeSpec, channels: inChannels });
      var secondStart = Math.max(delay + inDur + 0.02, totalDur - outDur);
      if (hasCombinedLoop && secondStart - (delay + inDur) > 0.18) {
        var midLoopStart = delay + inDur + 0.02;
        var midLoopEnd = secondStart - 0.02;
        var midCycDur = Math.max(0.15, Number(loopSourcePreset.defaultDuration) || 1.2);
        windows.push({
          kind: 'loop',
          startSec: midLoopStart,
          endSec: midLoopEnd,
          cycleDur: midCycDur,
          cycles: Math.max(1, Math.floor((midLoopEnd - midLoopStart) / midCycDur)),
          tracks: loopTracks,
          easeSpec: resolveEaseSpec(loopSourcePreset, params, null),
          channels: resolveWindowChannels(loopSourcePreset, params, false)
        });
      }
      windows.push({ kind: 'out', startSec: secondStart, endSec: secondStart + outDur, tracks: outTracks, easeSpec: outEaseSpec, channels: outChannels });
    } else if (phase === 'loop') {
      var cycleDur = baseDur;
      var cycles = clipDur ? Math.max(1, Math.floor((totalDur - delay) / cycleDur)) : loopCount;
      var actualEnd = clipDur ? Math.min(totalDur, delay + Math.max(cycleDur, cycles * cycleDur)) : (delay + cycles * cycleDur);
      windows.push({
        kind: 'loop',
        startSec: delay,
        endSec: actualEnd,
        cycleDur: cycleDur,
        cycles: cycles,
        tracks: loopTracks,
        easeSpec: easeSpec,
        channels: inChannels
      });
    } else {
      windows.push({ kind: 'hold', startSec: 0, endSec: totalDur, tracks: {}, easeSpec: easeSpec, channels: {} });
    }

    return {
      presetId: preset ? preset.id : 'custom',
      phase: phase,
      totalDuration: totalDur,
      delay: delay,
      inDuration: inDur,
      holdDuration: holdDur,
      outDuration: outDur,
      keyframeInterpolation: kfInterp,
      keyframeEase: kfEase,
      seed: Number(params.seed !== undefined ? params.seed : 1337) || 1337,
      windows: windows.map(function (w) {
        w.seed = Number(params.seed !== undefined ? params.seed : 1337) || 1337;
        w.keyframeInterpolation = kfInterp;
        w.keyframeEase = kfEase;
        applyMovement(w, params.movement);
        return w;
      }),
      easeSpec: easeSpec,
      outEaseSpec: outEaseSpec,
      warnings: warnings,
      stationaryMask: !!(preset && preset.channelDefaults && preset.channelDefaults.stationaryMask),
      maskBoundaryPct: params.maskBoundaryPct !== undefined ? Number(params.maskBoundaryPct) : null
    };
  }

  function computeWiggleOffset(tSec, spanDur, amp, freq, isLoop) {
    var amplitude = Math.max(0, Number(amp) || 0);
    if (amplitude <= 0.01) return { dx: 0, dy: 0, dRot: 0 };
    var hz = Math.max(0.5, Number(freq) || 4);
    var wt = Math.max(0, Number(tSec) || 0);
    var env = 1;
    if (!isLoop && spanDur && spanDur > 0.05) {
      var u = clamp01(wt / spanDur);
      env = Math.sin(u * Math.PI);
      env = Math.pow(Math.max(0, env), 0.35);
    }
    var phaseA = wt * hz * Math.PI * 2;
    return {
      dx: Number((Math.sin(phaseA) * amplitude * env).toFixed(3)),
      dy: Number((Math.cos(phaseA * 1.37 + 0.8) * amplitude * 0.65 * env).toFixed(3)),
      dRot: Number((Math.sin(phaseA * 0.85 + 1.4) * Math.min(8, amplitude * 0.14) * env).toFixed(3))
    };
  }

  function evaluateWindow(win, localSec) {
    var dur = Math.max(0.001, win.endSec - win.startSec);
    var p;
    if (win.kind === 'loop') {
      var cDur = Math.max(0.05, win.cycleDur || dur);
      var mod = ((localSec % cDur) + cDur) % cDur;
      p = clamp01(mod / cDur);
    } else {
      p = clamp01(localSec / dur);
    }

    var tr = win.tracks || {};
    function evalTrack(trackName, fallback) {
      if (!tr[trackName]) return fallback;
      var ch = getChannelForTrack(trackName, win);
      var ep = evaluateChannelProgress(ch, p, win);
      return sampleTrackLinear(tr[trackName], ep, fallback);
    }

    var shakeInt = evalTrack('shakeIntensity', 0);
    var shakeFreq = evalTrack('shakeFrequency', 14);
    var seedVal = (win && win.seed !== undefined) ? win.seed : 1337;
    var shakeOffsets = (shakeInt > 0.001) ? computeSeededShakeAt(p, shakeInt, shakeFreq, seedVal) : { dx: 0, dy: 0, dRot: 0 };

    return {
      posX: evalTrack('posX', 0) + shakeOffsets.dx,
      posY: evalTrack('posY', 0) + shakeOffsets.dy,
      scaleX: tr.scaleX ? evalTrack('scaleX', 100) : evalTrack('scale', 100),
      scaleY: tr.scaleY ? evalTrack('scaleY', 100) : evalTrack('scale', 100),
      rotation: evalTrack('rotation', 0) + shakeOffsets.dRot,
      anchorX: evalTrack('anchorX', 0),
      anchorY: evalTrack('anchorY', 0),
      opacity: evalTrack('opacity', 100),
      blur: evalTrack('blur', 0),
      dirBlurLength: evalTrack('dirBlurLength', 0),
      dirBlurAngle: evalTrack('dirBlurAngle', 90),
      radialBlur: evalTrack('radialBlur', 0),
      color: tr.color ? evalTrack('color', '#FFFFFF') : null,
      cropTop: evalTrack('cropTop', 0),
      cropBottom: evalTrack('cropBottom', 0),
      cropLeft: evalTrack('cropLeft', 0),
      cropRight: evalTrack('cropRight', 0),
      cropFeather: evalTrack('cropFeather', 0),
      wipeCompletion: evalTrack('wipeCompletion', 0),
      wipeAngle: evalTrack('wipeAngle', 90),
      wipeFeather: evalTrack('wipeFeather', 0),
      maskFeather: evalTrack('maskFeather', 0),
      maskClipping: tr.maskClipping ? evalTrack('maskClipping', 0) : 0,
      shakeIntensity: shakeInt,
      shakeFrequency: shakeFreq,
      glowIntensity: evalTrack('glowIntensity', 0),
      glowRadius: evalTrack('glowRadius', 0),
      glowColor: tr.glowColor ? evalTrack('glowColor', '#38BDF8') : null,
      flickerIntensity: evalTrack('flickerIntensity', 0),
      glitchIntensity: evalTrack('glitchIntensity', 0),
      rgbSeparation: evalTrack('rgbSeparation', 0),
      distortionAmount: evalTrack('distortionAmount', 0),
      tracking: evalTrack('tracking', 0),
      skewX: evalTrack('skewX', 0),
      tilt3d: evalTrack('tilt3d', 0),
      swivel3d: evalTrack('swivel3d', 0),
      shadowOpacity: evalTrack('shadowOpacity', 0),
      shadowDistance: evalTrack('shadowDistance', 0),
      shadowSoftness: evalTrack('shadowSoftness', 0),
      lightSweepPosition: tr.lightSweepPosition ? evalTrack('lightSweepPosition', -1) : -1,
      highlightIntensity: evalTrack('highlightIntensity', 0)
    };
  }

  function evaluateAtTime(plan, timeSec) {
    var t = Math.max(0, Math.min(plan.totalDuration, Number(timeSec) || 0));
    var state = {
      posX: 0, posY: 0, scaleX: 100, scaleY: 100, rotation: 0, anchorX: 0, anchorY: 0, opacity: 100,
      blur: 0, dirBlurLength: 0, dirBlurAngle: 90, radialBlur: 0, color: null,
      cropTop: 0, cropBottom: 0, cropLeft: 0, cropRight: 0, cropFeather: 0,
      wipeCompletion: 0, wipeAngle: 90, wipeFeather: 0, maskFeather: 0, maskClipping: 0,
      shakeIntensity: 0, shakeFrequency: 14, glowIntensity: 0, glowRadius: 0, glowColor: null,
      flickerIntensity: 0, glitchIntensity: 0, rgbSeparation: 0, distortionAmount: 0,
      tracking: 0, skewX: 0, tilt3d: 0, swivel3d: 0, shadowOpacity: 0, shadowDistance: 0, shadowSoftness: 0,
      lightSweepPosition: -1, highlightIntensity: 0
    };
    var wins = plan.windows || [];
    if (!wins.length) return state;

    for (var i = 0; i < wins.length; i++) {
      var w = wins[i];
      if (t <= w.startSec) {
        return evaluateWindow(w, 0);
      }
      if (t <= w.endSec || i === wins.length - 1) {
        return evaluateWindow(w, t - w.startSec);
      }
      if (t > w.endSec && i + 1 < wins.length && t < wins[i + 1].startSec) {
        return evaluateWindow(w, w.endSec - w.startSec);
      }
    }
    return state;
  }

  var api = {
    TRACK_CHANNEL_MAP: TRACK_CHANNEL_MAP,
    parseHexColor: parseHexColor,
    rgbToHex: rgbToHex,
    interpolateColorHex: interpolateColorHex,
    hexToNormalizedRgba: hexToNormalizedRgba,
    getChannelForTrack: getChannelForTrack,
    evaluateChannelProgress: evaluateChannelProgress,
    sampleTrackLinear: sampleTrackLinear,
    mirrorOutTracks: mirrorOutTracks,
    buildPhasePlan: buildPhasePlan,
    evaluateWindow: evaluateWindow,
    evaluateAtTime: evaluateAtTime,
    mulberry32: mulberry32,
    computeOrderRanks: computeOrderRanks,
    computeWiggleOffset: computeWiggleOffset,
    scrambleCharAt: scrambleCharAt,
    buildGranularPlan: buildGranularPlan,
    evaluateUnitAtTime: evaluateUnitAtTime,
    computeSeededShakeAt: computeSeededShakeAt
  };

  function computeSeededShakeAt(normP, intensity, freq, seed) {
    var p = Math.max(0, Math.min(1, Number(normP) || 0));
    var inten = Math.max(0, Number(intensity) || 0);
    if (inten <= 0.001) return { dx: 0, dy: 0, dRot: 0 };
    var f = Math.max(1, Number(freq) || 14);
    var s = Number(seed) || 1337;
    var ph1 = (s * 1.37) % (Math.PI * 2);
    var ph2 = (s * 2.91) % (Math.PI * 2);
    var ph3 = (s * 4.13) % (Math.PI * 2);
    var pxAmp = inten * 0.42;
    var dx = pxAmp * (Math.sin(p * f * Math.PI * 2 + ph1) * 0.68 + Math.cos(p * f * 1.73 * Math.PI * 2 + ph2) * 0.32);
    var dy = pxAmp * 0.72 * (Math.cos(p * f * 1.31 * Math.PI * 2 + ph2) * 0.65 + Math.sin(p * f * 2.09 * Math.PI * 2 + ph3) * 0.35);
    var dRot = (inten * 0.065) * Math.sin(p * f * 1.17 * Math.PI * 2 + ph3);
    if (p >= 0.999) { dx = 0; dy = 0; dRot = 0; }
    return { dx: Number(dx.toFixed(3)), dy: Number(dy.toFixed(3)), dRot: Number(dRot.toFixed(3)) };
  }

  function mulberry32(seed) {
    var a = (Number(seed) || 1337) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul ? Math.imul(a ^ (a >>> 15), 1 | a) : ((a ^ (a >>> 15)) * (1 | a));
      t = (t + (Math.imul ? Math.imul(t ^ (t >>> 7), 61 | t) : ((t ^ (t >>> 7)) * (61 | t)))) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function computeOrderRanks(count, orderMode, seed, customOrder) {
    var ranks = [], i;
    if (count <= 0) return ranks;
    orderMode = String(orderMode || 'forward').toLowerCase();

    if (orderMode === 'custom' && Object.prototype.toString.call(customOrder) === '[object Array]' && customOrder.length > 0) {
      var used = {};
      var seq = [];
      for (i = 0; i < customOrder.length; i++) {
        var idx = Math.floor(Number(customOrder[i]));
        if (idx >= 0 && idx < count && !used[idx]) {
          used[idx] = true;
          seq.push(idx);
        }
      }
      for (i = 0; i < count; i++) {
        if (!used[i]) seq.push(i);
      }
      for (i = 0; i < count; i++) ranks[seq[i]] = i;
      return ranks;
    }

    if (orderMode === 'reverse') {
      for (i = 0; i < count; i++) ranks.push(count - 1 - i);
      return ranks;
    }

    if (orderMode === 'center-out' || orderMode === 'center_outward' || orderMode === 'center') {
      var mid = (count - 1) / 2;
      var centerPairs = [];
      for (i = 0; i < count; i++) centerPairs.push({ i: i, d: Math.abs(i - mid) });
      centerPairs.sort(function (a, b) { return a.d !== b.d ? (a.d - b.d) : (a.i - b.i); });
      for (i = 0; i < count; i++) ranks[centerPairs[i].i] = i;
      return ranks;
    }

    if (orderMode === 'outside-in' || orderMode === 'outside_inward') {
      var mid2 = (count - 1) / 2;
      var edgePairs = [];
      for (i = 0; i < count; i++) edgePairs.push({ i: i, d: Math.abs(i - mid2) });
      edgePairs.sort(function (a, b) { return b.d !== a.d ? (b.d - a.d) : (a.i - b.i); });
      for (i = 0; i < count; i++) ranks[edgePairs[i].i] = i;
      return ranks;
    }

    if (orderMode === 'alternating') {
      var pos = 0;
      for (i = 0; i < count; i += 2) ranks[i] = pos++;
      for (i = 1; i < count; i += 2) ranks[i] = pos++;
      return ranks;
    }

    if (orderMode === 'random') {
      var indices = [];
      for (i = 0; i < count; i++) indices.push(i);
      var rnd = mulberry32(seed || 1337);
      for (i = count - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }
      for (i = 0; i < count; i++) ranks[indices[i]] = i;
      return ranks;
    }

    // Default: forward
    for (i = 0; i < count; i++) ranks.push(i);
    return ranks;
  }

  function scrambleCharAt(origChar, unitIndex, stepIdx, seed, charPool, preserveWs, preservePunct) {
    if (preserveWs !== false && /^\s+$/.test(origChar)) return origChar;
    if (preservePunct !== false && /^[\.,!?;:'"\(\)\[\]\-\u2014\u2013\u2026\/@#\$%\^&\*_+=<>~`|।]+$/.test(origChar)) return origChar;
    var pool = String(charPool || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*');
    if (!pool.length) pool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var h = ((Number(seed) || 1337) ^ ((unitIndex + 1) * 73856093) ^ ((stepIdx + 1) * 19349663)) >>> 0;
    h = (Math.imul ? Math.imul(h ^ (h >>> 13), 0x5bd1e995) : ((h ^ (h >>> 13)) * 1540483477)) >>> 0;
    return pool.charAt(h % pool.length);
  }

  function resolveStaggerSec(preset, scope, params) {
    if (params && params.staggerMs !== undefined && params.staggerMs !== '' && isFinite(Number(params.staggerMs))) {
      return Math.max(0, Number(params.staggerMs) / 1000);
    }
    if (params && params.staggerSec !== undefined && isFinite(Number(params.staggerSec))) {
      return Math.max(0, Number(params.staggerSec));
    }
    if (params && params.stagger !== undefined && params.stagger !== '' && isFinite(Number(params.stagger))) {
      var raw = Number(params.stagger);
      // Treat > 1.5 as milliseconds, <= 1.5 as seconds
      return raw > 1.5 ? (raw / 1000) : Math.max(0, raw);
    }
    if (scope === 'word' || scope === 'line') {
      return (preset && preset.defaultWordStagger !== undefined) ? preset.defaultWordStagger : 0.08;
    }
    return (preset && preset.defaultStagger !== undefined) ? preset.defaultStagger : 0.04;
  }

  function matchCaptionWordTiming(unit, captionWords, idx) {
    if (!captionWords || !captionWords.length) return null;
    var w = captionWords[idx];
    if (w && unit.charRange && w.charRange && w.charRange[0] === unit.charRange[0]) return w;
    var cleanU = String(unit.text || '').toLowerCase();
    for (var i = 0; i < captionWords.length; i++) {
      if (captionWords[i] && captionWords[i].charRange && unit.charRange &&
          captionWords[i].charRange[0] <= unit.charRange[0] && captionWords[i].charRange[1] >= unit.charRange[1]) {
        return captionWords[i];
      }
    }
    if (w && String(w.word || '').toLowerCase() === cleanU) return w;
    return w || null;
  }

  function formatCountUpText(src, progress) {
    var p = clamp01(progress);
    return String(src || '').replace(/-?\d[\d,]*(?:\.\d+)?/g, function (match) {
      var hasComma = match.indexOf(',') !== -1;
      var dotIdx = match.indexOf('.');
      var decimals = dotIdx !== -1 ? (match.length - dotIdx - 1) : 0;
      var target = parseFloat(match.replace(/,/g, ''));
      if (!isFinite(target)) return match;
      var val = target * p;
      var formatted = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
      if (hasComma) {
        var parts = formatted.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        formatted = parts.join('.');
      }
      return formatted;
    });
  }

  function pickContrastInk(hex) {
    var c = parseHexColor(hex || '#F2B33D');
    var lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
    return lum > 0.58 ? '#111111' : '#FFFFFF';
  }

  function cleanEmphasisToken(raw) {
    return String(raw || '')
      .replace(/^[\s.,!?;:'"()\[\]{}\-\u2014\u2013\u2026]+|[\s.,!?;:'"()\[\]{}\-\u2014\u2013\u2026]+$/g, '')
      .toLowerCase();
  }

  function parseEmphasisSet(raw) {
    var set = {};
    var parts = String(raw || '').split(/[,;\r\n]+/);
    for (var i = 0; i < parts.length; i++) {
      var tok = cleanEmphasisToken(parts[i]);
      if (tok) set[tok] = true;
    }
    return set;
  }

  function buildGranularPlan(preset, sourceText, scope, params, clipDurationSec) {
    params = params || {};
    var segmentation = TM.segmentation || safeReq('./text-segmentation.js');
    var normScope = (scope === 'letter') ? 'character' : (scope || 'full');
    var segOpts = {
      rangeStart: params.rangeStart,
      rangeEnd: params.rangeEnd,
      keyword: params.keyword,
      caseSensitive: params.caseSensitive,
      layoutLines: params.layoutLines,
      layoutUnits: params.layoutUnits,
      textCase: params.textCase || (params.typography && params.typography.textCase) || (params.typography && params.typography.allCaps ? 'uppercase' : 'original'),
      maxWordsPerLine: params.maxWordsPerLine !== undefined ? params.maxWordsPerLine : (params.layout && params.layout.maxWordsPerLine),
      autoWrap: params.autoWrap !== undefined ? !!params.autoWrap : !!(params.layout && params.layout.autoWrap),
      aspectRatio: params.aspectRatio || (params.layout && params.layout.aspectRatio) || '16:9'
    };
    var segResult = segmentation
      ? segmentation.segment(sourceText || '', normScope, segOpts)
      : { sourceText: String(sourceText || ''), scope: normScope, tokens: [], units: [], unitCount: 0, graphemeCount: 0 };

    var phase = params.phase || (preset && preset.defaultPhase) || 'in';
    var speed = Math.max(0.25, Math.min(4, Number(params.speed) || 1));
    var procMode = preset ? preset.proceduralMode : null;
    var procDefs = (preset && preset.proceduralDefaults) || {};
    var seed = Number(params.seed !== undefined ? params.seed : (procDefs.seed || 1337));
    var orderMode = params.order || (preset && preset.defaultOrder) || 'forward';
    var delayReq = Math.max(0, Number(params.delay) || 0);
    var loopCount = Math.max(1, Math.round(Number(params.repeatCount !== undefined ? params.repeatCount : params.loopCount) || 1));
    var rawUnitDurInput = (phase === 'out' && params.outDuration !== undefined)
      ? params.outDuration
      : ((phase !== 'out' && params.inDuration !== undefined) ? params.inDuration : (params.duration !== undefined ? params.duration : (preset && (preset.defaultDuration || preset.duration)) || 0.45));
    var baseDur = Math.max(0.05, Number(rawUnitDurInput) / speed);
    var defaultExitDur = (procMode === 'kinetic-flash' && procDefs.exitDuration !== undefined) ? procDefs.exitDuration : rawUnitDurInput;
    var rawOutUnitDurInput = (params.outDuration !== undefined && params.outDuration !== '') ? params.outDuration : defaultExitDur;
    var outUnitDur = (procMode === 'kinetic-flash' && Number(rawOutUnitDurInput) === 0) ? 0 : Math.max(0.05, Number(rawOutUnitDurInput) / speed);
    var hasExplicitHold = params.holdDuration !== undefined && params.holdDuration !== null && params.holdDuration !== '' && isFinite(Number(params.holdDuration));
    var holdGapReq = hasExplicitHold ? Math.max(0.02, Number(params.holdDuration)) : 0.35;

    var staggerSec = resolveStaggerSec(preset, normScope, params) / speed;
    if ((procMode === 'typewriter' || procMode === 'reverse-typewriter') && !params.staggerMs && !params.staggerSec) {
      var cps = Math.max(1, Number(params.typingSpeed || procDefs.typingSpeed || 18)) * speed;
      staggerSec = 1 / cps;
      baseDur = Math.max(0.03, Math.min(0.08, 1 / cps));
    }
    if (params.overlap !== undefined && isFinite(Number(params.overlap)) && params.staggerMs === undefined && params.staggerSec === undefined) {
      var ov = Math.max(0, Math.min(0.95, Number(params.overlap) / 100));
      staggerSec = baseDur * (1 - ov);
    }

    var warnings = [];
    var unitCount = Math.max(1, segResult.unitCount);
    var ranks = computeOrderRanks(segResult.unitCount, orderMode, seed, params.customOrder);

    var clipDur = (clipDurationSec !== undefined && isFinite(Number(clipDurationSec)) && Number(clipDurationSec) > 0)
      ? Number(clipDurationSec)
      : null;

    var basePlan = buildPhasePlan(preset, params, null);
    var captionWords = (params.captionTimings && params.captionTimings.words) || (Object.prototype.toString.call(params.captionTimings) === '[object Array]' ? params.captionTimings : null);
    var usingWordTimestamps = !!(captionWords && captionWords.length && normScope === 'word');
    if (preset && preset.capabilities && preset.capabilities.requiresWordTimestamps && !usingWordTimestamps) {
      warnings.push('No word-level caption timestamps provided; falling back to uniform sequential word stagger (do not treat as speech-synced).');
    }

    // Build per-unit schedules
    var schedules = [];
    var unitDur = baseDur;
    var effectiveStagger = (normScope === 'full') ? 0 : staggerSec;
    var holdExtra = (procMode === 'typewriter' && procDefs.cursorHoldSec)
      ? (hasExplicitHold ? holdGapReq : Number(procDefs.cursorHoldSec))
      : 0;
    var span = delayReq + (unitCount - 1) * effectiveStagger + unitDur + holdExtra;
    var outStartOffset = 0;

    if (procMode === 'wave') {
      var freq = Math.max(0.1, Number(params.frequency || procDefs.frequency || 1.2) * speed);
      var loopDur = Math.max(0.4, Number(params.loopDuration || params.duration || (preset && preset.defaultDuration) || 2.0) / speed);
      span = loopDur * loopCount;
      var cycles = span * freq;
      if (Math.abs(cycles - Math.round(cycles)) > 0.05) {
        warnings.push('Wave cycles (' + cycles.toFixed(2) + ') are non-integer for seamless looping; adjust Frequency or Loop Duration for a clean seam.');
      }
    } else if (phase === 'in-out') {
      var singleSpan = (unitCount - 1) * effectiveStagger + unitDur;
      var outSpan = procMode === 'kinetic-flash' ? outUnitDur : ((unitCount - 1) * effectiveStagger + outUnitDur);
      outStartOffset = delayReq + singleSpan + holdGapReq;
      span = outStartOffset + outSpan;
    }

    if (clipDur !== null && procMode !== 'wave' && !usingWordTimestamps && span > clipDur) {
      var targetSpan = Math.max(0.16, clipDur - 0.02);
      var ratio = targetSpan / Math.max(0.05, span - delayReq);
      var delayAdj = Math.min(delayReq, clipDur * 0.1);
      var scaleR = Math.max(0.15, (clipDur - delayAdj - 0.02) / Math.max(0.05, span - delayReq));
      effectiveStagger = effectiveStagger * scaleR;
      unitDur = Math.max(0.04, unitDur * scaleR);
      outUnitDur = Math.max(0.04, outUnitDur * scaleR);
      if (phase === 'in-out') outStartOffset = delayAdj + (unitCount - 1) * effectiveStagger + unitDur + Math.max(0.02, holdGapReq * scaleR);
      span = clipDur;
      delayReq = delayAdj;
      warnings.push('Staggered animation span exceeded clip duration (' + clipDur.toFixed(2) + 's); scaled unit duration/stagger proportionally (auto-scale ' + ratio.toFixed(2) + 'x).');
    } else if (clipDur !== null) {
      span = clipDur;
    }

    var emphasisSet = parseEmphasisSet(params.emphasisWords !== undefined && params.emphasisWords !== '' ? params.emphasisWords : (procDefs.emphasisWords || params.keyword || ''));
    var rndRot = mulberry32(seed + 7919);
    for (var ui = 0; ui < segResult.units.length; ui++) {
      var u = segResult.units[ui];
      var rank = ranks[ui] !== undefined ? ranks[ui] : ui;
      var uStart = delayReq + rank * effectiveStagger;
      var uEnd = uStart + unitDur;
      var tsNote = null;

      if (usingWordTimestamps) {
        var matched = matchCaptionWordTiming(u, captionWords, ui);
        if (matched) {
          uStart = Math.max(0, Number(matched.startTime));
          uEnd = Math.max(uStart + 0.05, Number(matched.endTime));
          tsNote = { estimated: !!matched.estimated, speaker: matched.speaker || null, confidence: matched.confidence };
          span = Math.max(span, uEnd);
        }
      }

      var rotSign = (rndRot() * 2 - 1);
      u.delay = Number(uStart.toFixed(4));
      u.duration = Number((uEnd - uStart).toFixed(4));

      var phraseOutStart = (phase === 'in-out')
        ? Number((procMode === 'kinetic-flash' ? outStartOffset : (outStartOffset + rank * effectiveStagger)).toFixed(4))
        : null;
      var phraseOutEnd = (phase === 'in-out')
        ? Number((phraseOutStart + outUnitDur).toFixed(4))
        : null;
      var isEmph = !!emphasisSet[cleanEmphasisToken(u.text)];

      schedules.push({
        unitId: u.id,
        unitIndex: ui,
        rank: rank,
        startSec: u.delay,
        endSec: Number(uEnd.toFixed(4)),
        outStartSec: phraseOutStart,
        outEndSec: phraseOutEnd,
        isEmphasized: isEmph,
        randomRotFactor: rotSign,
        captionMeta: tsNote
      });
    }

    if (usingWordTimestamps && clipDur !== null) span = clipDur;

    var overlapPct = unitDur > 0 ? Math.max(0, Math.min(99, Math.round((1 - effectiveStagger / unitDur) * 100))) : 0;
    var heavyCount = segResult.unitCount >= 150;
    if (heavyCount) {
      warnings.push('Large text unit count (' + segResult.unitCount + ' units); AE native selectors recommended over per-unit keyframes.');
    }

    return {
      presetId: preset ? preset.id : 'custom',
      scope: normScope,
      phase: phase,
      order: orderMode,
      seed: seed,
      segmentation: segResult,
      schedules: schedules,
      unitDuration: Number(unitDur.toFixed(4)),
      outUnitDuration: Number(outUnitDur.toFixed(4)),
      holdDuration: Number(holdGapReq.toFixed(4)),
      staggerSec: Number(effectiveStagger.toFixed(4)),
      overlapPct: overlapPct,
      totalDuration: Number(Math.max(0.1, span).toFixed(4)),
      delay: delayReq,
      speed: speed,
      basePlan: basePlan,
      proceduralMode: procMode,
      proceduralParams: {
        amplitude: Number(params.amplitude !== undefined ? params.amplitude : (procDefs.amplitude || 16)),
        frequency: Number(params.frequency !== undefined ? params.frequency : (procDefs.frequency || 1.2)) * speed,
        phaseOffset: Number(params.phaseOffset !== undefined ? params.phaseOffset : (procDefs.phaseOffset || 0.55)),
        waveDirection: params.direction || procDefs.direction || 'up',
        waveScale: Number(params.waveScale !== undefined ? params.waveScale : (procDefs.waveScale || 0)),
        waveRotation: Number(params.waveRotation !== undefined ? params.waveRotation : (procDefs.waveRotation || 0)),
        typingSpeed: Number(params.typingSpeed || procDefs.typingSpeed || 18) * speed,
        showCursor: params.showCursor !== undefined ? !!params.showCursor : !!procDefs.showCursor,
        cursorChar: params.cursorChar || procDefs.cursorChar || '|',
        cursorBlinkHz: Number(params.cursorBlinkHz || procDefs.cursorBlinkHz || 2.0),
        reverseErase: procMode === 'reverse-typewriter' || !!params.reverseErase,
        charPool: params.charPool || procDefs.charPool || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*',
        scrambleFreq: Number(params.scrambleFreq || procDefs.scrambleFreq || 20),
        preserveWhitespace: params.preserveWhitespace !== undefined ? !!params.preserveWhitespace : true,
        preservePunctuation: params.preservePunctuation !== undefined ? !!params.preservePunctuation : true,
        baseColor: (params.baseColor || params.startColor || procDefs.baseColor || (params.typography && params.typography.color) || '#FFFFFF').toUpperCase(),
        highlightColor: (params.highlightColor || params.endColor || procDefs.highlightColor || '#FFD400').toUpperCase(),
        wordHighlightEnabled: (procMode === 'active-word') || !!params.wordHighlightEnabled || !!(params.layout && params.layout.wordHighlightEnabled),
        inactiveOpacity: Number(params.inactiveOpacity !== undefined ? params.inactiveOpacity : (procDefs.inactiveOpacity !== undefined ? procDefs.inactiveOpacity : 100)),
        activeScale: Number(params.activeScale !== undefined ? params.activeScale : (procDefs.activeScale || 108)),
        glowIntensity: Number(params.glowIntensity !== undefined ? params.glowIntensity : (procDefs.glowIntensity || 0)),
        glowRadius: Number(params.glowRadius !== undefined ? params.glowRadius : (procDefs.glowRadius || 12)),
        smoothHighlight: params.smoothHighlight !== undefined ? !!params.smoothHighlight : !!procDefs.smoothHighlight,
        rotJitterDeg: Number(params.rotation !== undefined ? params.rotation : (procDefs.rotJitterDeg || 8)),
        strokeWidth: Number(params.strokeWidth !== undefined ? params.strokeWidth : (procDefs.strokeWidth || 0)),
        shadow: Number(params.shadow !== undefined ? params.shadow : (procDefs.shadow || 0)),
        flashColor: (params.flashColor || params.glowColor || procDefs.flashColor || '#FFFFFF').toUpperCase(),
        flashIntensity: Math.max(0, Math.min(100, Number(params.flashIntensity !== undefined ? params.flashIntensity : (params.glowIntensity !== undefined ? params.glowIntensity : (procDefs.flashIntensity !== undefined ? procDefs.flashIntensity : 90))))),
        blurIntensity: Math.max(0, Number(params.blurIntensity !== undefined ? params.blurIntensity : (procDefs.blurIntensity !== undefined ? procDefs.blurIntensity : 5))),
        scaleOvershoot: Math.max(100, Math.min(140, Number(params.scale !== undefined && Number(params.scale) > 100 ? params.scale : (procDefs.scaleOvershoot || 105)))),
        keywordScalePct: Math.max(100, Math.min(220, Number(params.keywordScalePct !== undefined ? params.keywordScalePct : (procDefs.keywordScalePct || 165)))),
        emphasisWords: String(params.emphasisWords !== undefined ? params.emphasisWords : (procDefs.emphasisWords || '')),
        bgWord: String(params.bgWord !== undefined ? params.bgWord : (procDefs.bgWord || '')).trim(),
        bgWordOpacity: Math.max(0, Math.min(40, Number(params.bgWordOpacity !== undefined ? params.bgWordOpacity : (procDefs.bgWordOpacity !== undefined ? procDefs.bgWordOpacity : 10)))),
        bgWordScale: Math.max(120, Math.min(480, Number(params.bgWordScale !== undefined ? params.bgWordScale : (procDefs.bgWordScale !== undefined ? procDefs.bgWordScale : 280)))),
        repeatCount: loopCount,
        direction: String(params.direction || 'none')
      },
      usingWordTimestamps: usingWordTimestamps,
      warnings: warnings
    };
  }

  function evaluateUnitAtTime(granularPlan, schedIndex, timeSec, tokenObj) {
    var sched = granularPlan.schedules[schedIndex];
    var t = Math.max(0, Number(timeSec) || 0);
    var st = {
      posX: 0, posY: 0, scaleX: 100, scaleY: 100, rotation: 0, anchorX: 0, anchorY: 0,
      opacity: 100, blur: 0, color: null, glowIntensity: 0, glowRadius: 0,
      visible: true, displayText: tokenObj ? tokenObj.text : ''
    };
    if (!sched) return st;

    var mode = granularPlan.proceduralMode;
    var pp = granularPlan.proceduralParams || {};

    if (mode === 'wave') {
      var ang = 2 * Math.PI * pp.frequency * t - sched.unitIndex * pp.phaseOffset;
      var sVal = Math.sin(ang);
      if (pp.waveDirection === 'left' || pp.waveDirection === 'right') {
        st.posX = pp.amplitude * sVal * (pp.waveDirection === 'right' ? 1 : -1);
      } else {
        st.posY = pp.amplitude * sVal;
      }
      if (pp.waveRotation) st.rotation = pp.waveRotation * Math.cos(ang);
      if (pp.waveScale) {
        var scW = 100 + pp.waveScale * sVal;
        st.scaleX = scW;
        st.scaleY = scW;
      }
      return st;
    }

    if (mode === 'typewriter' || mode === 'reverse-typewriter') {
      var isRev = (mode === 'reverse-typewriter' || granularPlan.phase === 'out');
      if (isRev) {
        var cutTimeRev = sched.startSec;
        st.visible = (t < cutTimeRev);
        st.opacity = st.visible ? 100 : 0;
      } else if (granularPlan.phase === 'in-out' && sched.outStartSec !== null && t >= sched.outStartSec) {
        st.visible = (t < sched.outEndSec);
        st.opacity = st.visible ? 100 : 0;
      } else {
        st.visible = (t >= sched.startSec);
        st.opacity = st.visible ? 100 : 0;
      }
      return st;
    }

    if (mode === 'scramble') {
      if (t < sched.startSec) {
        st.opacity = granularPlan.basePlan && granularPlan.basePlan.windows[0] && granularPlan.basePlan.windows[0].tracks.opacity ? 0 : 100;
        st.displayText = scrambleCharAt(st.displayText, sched.unitIndex, 0, granularPlan.seed, pp.charPool, pp.preserveWhitespace, pp.preservePunctuation);
        return st;
      }
      if (t >= sched.endSec) {
        return st; // Exact source character restored
      }
      var frac = clamp01((t - sched.startSec) / Math.max(0.01, sched.endSec - sched.startSec));
      var step = Math.floor(t * pp.scrambleFreq);
      st.displayText = scrambleCharAt(st.displayText, sched.unitIndex, step, granularPlan.seed, pp.charPool, pp.preserveWhitespace, pp.preservePunctuation);
      if (granularPlan.basePlan && granularPlan.basePlan.windows.length && granularPlan.basePlan.windows[0].tracks.blur) {
        var scWin = granularPlan.basePlan.windows[0];
        st.blur = evaluateWindow({ startSec: 0, endSec: 1, tracks: scWin.tracks, over: scWin.over, easeSpec: granularPlan.basePlan.easeSpec, channels: scWin.channels }, frac).blur;
      }
      return st;
    }

    if (mode === 'kinetic-flash') {
      var isEmph = !!sched.isEmphasized;
      var finalCol = isEmph ? (pp.highlightColor || '#F2B33D') : (pp.baseColor || '#FFFFFF');
      var flashCol = pp.flashColor || '#FFFFFF';
      var flashInt = pp.flashIntensity !== undefined ? pp.flashIntensity : 90;
      var glowRad = pp.glowRadius !== undefined ? pp.glowRadius : 18;
      var blurMax = pp.blurIntensity !== undefined ? pp.blurIntensity : 5;
      var startSc = isEmph ? 88 : 94;
      var peakSc = isEmph ? Math.min(130, (pp.scaleOvershoot || 105) + 3) : (pp.scaleOvershoot || 105);
      st.glowColor = flashCol;
      st.isEmphasized = isEmph;

      // Phrase-level exit (cut or 3-frame fade) while holding sharp up to exit cue
      if (granularPlan.phase === 'out') {
        var oDurOnly = Math.max(0, sched.endSec - sched.startSec);
        if (t < sched.startSec) {
          st.opacity = 100; st.color = finalCol;
        } else if (oDurOnly <= 0.015 || t >= sched.endSec) {
          st.opacity = 0; st.color = finalCol;
        } else {
          st.opacity = (1 - clamp01((t - sched.startSec) / oDurOnly)) * 100;
          st.color = finalCol;
        }
        return st;
      }

      if (granularPlan.phase === 'in-out' && sched.outStartSec !== null && t >= sched.outStartSec) {
        var oSpan = Math.max(0, sched.outEndSec - sched.outStartSec);
        if (oSpan <= 0.015 || t >= sched.outEndSec) {
          st.opacity = 0; st.color = finalCol;
        } else {
          st.opacity = (1 - clamp01((t - sched.outStartSec) / oSpan)) * 100;
          st.color = finalCol;
        }
        return st;
      }

      // Before reveal
      if (t <= sched.startSec) {
        st.opacity = 0;
        st.scaleX = startSc;
        st.scaleY = startSc;
        st.blur = blurMax;
        st.glowIntensity = 0;
        st.glowRadius = 0;
        st.color = flashCol;
        return st;
      }

      // Hold sharp after reveal completes (no continuous flickering)
      if (t >= sched.endSec) {
        st.opacity = 100;
        st.scaleX = 100;
        st.scaleY = 100;
        st.blur = 0;
        st.glowIntensity = 0;
        st.glowRadius = 0;
        st.color = finalCol;
        return st;
      }

      // Reveal curve: Frame 0 -> 2 (0..1/3), Frame 2 -> 4 (1/3..2/3), Frame 4 -> 6 (2/3..1)
      var kfSpan = Math.max(0.01, sched.endSec - sched.startSec);
      var kp = clamp01((t - sched.startSec) / kfSpan);
      var oneThird = 1 / 3;
      var twoThirds = 2 / 3;
      if (kp <= oneThird) {
        var s1 = clamp01(kp / oneThird);
        var e1 = 1 - Math.pow(1 - s1, 3); // Fast cubic ease-out entrance
        st.opacity = e1 * 100;
        var sc1 = startSc + (peakSc - startSc) * e1;
        st.scaleX = sc1;
        st.scaleY = sc1;
        st.blur = blurMax + (blurMax * 0.4 - blurMax) * e1;
        st.glowIntensity = flashInt * e1;
        st.glowRadius = glowRad * e1;
        st.color = flashCol;
      } else if (kp <= twoThirds) {
        var s2 = clamp01((kp - oneThird) / oneThird);
        var e2 = s2 * s2 * (3 - 2 * s2); // Smooth settle
        st.opacity = 100;
        var sc2 = peakSc + (100 - peakSc) * e2;
        st.scaleX = sc2;
        st.scaleY = sc2;
        st.blur = blurMax * 0.4 * (1 - e2);
        st.glowIntensity = flashInt + (flashInt * 0.3 - flashInt) * e2;
        st.glowRadius = glowRad + (glowRad * 0.55 - glowRad) * e2;
        st.color = interpolateColorHex(flashCol, finalCol, e2 * 0.55);
      } else {
        var s3 = clamp01((kp - twoThirds) / oneThird);
        var e3 = s3 * s3 * (3 - 2 * s3);
        st.opacity = 100;
        st.scaleX = 100;
        st.scaleY = 100;
        st.blur = 0;
        st.glowIntensity = flashInt * 0.3 * (1 - e3);
        st.glowRadius = glowRad * 0.55 * (1 - e3);
        st.color = interpolateColorHex(flashCol, finalCol, 0.55 + e3 * 0.45);
      }
      return st;
    }

    if (mode === 'count-up') {
      var cuDur = Math.max(0.05, sched.endSec - sched.startSec);
      var cuLin = t <= sched.startSec ? 0 : (t >= sched.endSec ? 1 : clamp01((t - sched.startSec) / cuDur));
      var cuEase = easing && granularPlan.basePlan ? easing.evaluate(granularPlan.basePlan.easeSpec, cuLin) : cuLin;
      st.displayText = formatCountUpText(tokenObj ? tokenObj.text : '', cuEase);
      st.opacity = cuLin < 0.25 ? (cuLin / 0.25) * 100 : 100;
      return st;
    }

    if (mode === 'active-word-box') {
      var boxActive = (t >= sched.startSec && t <= sched.endSec);
      if (boxActive) {
        var bp = clamp01((t - sched.startSec) / Math.max(0.02, sched.endSec - sched.startSec));
        var bSc = pp.activeScale ? (100 + Math.sin(bp * Math.PI) * (pp.activeScale - 100)) : 104;
        st.bgColor = pp.highlightColor || '#F2B33D';
        st.color = pickContrastInk(st.bgColor);
        st.scaleX = bSc;
        st.scaleY = bSc;
        st.opacity = 100;
      } else {
        st.bgColor = 'transparent';
        st.color = pp.baseColor || '#FFFFFF';
        st.opacity = pp.inactiveOpacity !== undefined ? pp.inactiveOpacity : 85;
      }
      return st;
    }

    if (mode === 'alternating-slide') {
      var altWin = (granularPlan.basePlan && granularPlan.basePlan.windows && granularPlan.basePlan.windows[0]) || null;
      if (altWin) {
        var altFrac = t <= sched.startSec ? 0 : (t >= sched.endSec ? 1 : clamp01((t - sched.startSec) / Math.max(0.01, sched.endSec - sched.startSec)));
        var altLocal = altFrac * Math.max(0.01, altWin.endSec - altWin.startSec);
        var altEval = evaluateWindow({
          kind: 'in',
          startSec: 0,
          endSec: Math.max(0.01, altWin.endSec - altWin.startSec),
          tracks: altWin.tracks,
          over: altWin.over,
          easeSpec: altWin.easeSpec,
          channels: altWin.channels,
          keyframeInterpolation: altWin.keyframeInterpolation,
          keyframeEase: altWin.keyframeEase
        }, altLocal);
        if (sched.unitIndex % 2 === 1) {
          altEval.posX = -altEval.posX;
        }
        altEval.visible = true;
        altEval.displayText = tokenObj ? tokenObj.text : '';
        return altEval;
      }
    }

    if (mode === 'active-word') {
      // Hormozi Pop / Karaoke Glow: active highlight within [startSec, endSec]
      var winIn = granularPlan.basePlan.windows[0];
      var isActive = (t >= sched.startSec && t <= sched.endSec);
      var hasPassed = (t > sched.endSec);
      if (isActive) {
        var wp = clamp01((t - sched.startSec) / Math.max(0.02, sched.endSec - sched.startSec));
        var evaluated = evaluateWindow({ kind: 'in', startSec: 0, endSec: 1, tracks: winIn.tracks, over: winIn.over, easeSpec: winIn.easeSpec, channels: winIn.channels, keyframeInterpolation: winIn.keyframeInterpolation, keyframeEase: winIn.keyframeEase }, wp);
        st.scaleX = (winIn.tracks.scale || winIn.tracks.scaleX) ? evaluated.scaleX : (pp.activeScale ? (100 + Math.sin(wp * Math.PI) * (pp.activeScale - 100)) : 108);
        st.scaleY = st.scaleX;
        st.color = pp.highlightColor;
        st.opacity = 100;
        st.glowIntensity = pp.glowIntensity || (granularPlan.presetId === 'karaoke-glow' ? 35 : 0);
        st.glowRadius = pp.glowRadius || 12;
      } else {
        st.color = pp.baseColor;
        st.opacity = (granularPlan.presetId === 'karaoke-glow' && !hasPassed) ? pp.inactiveOpacity : (hasPassed && granularPlan.presetId === 'karaoke-glow' ? 100 : pp.inactiveOpacity);
        if (granularPlan.presetId === 'hormozi-pop') st.opacity = 100;
      }
      return st;
    }

    // Standard multi-channel keyframes shifted into this unit's [startSec, endSec] / In+Out windows
    var wins = granularPlan.basePlan.windows || [];
    if (!wins.length) return st;
    var activeWin = wins[0];
    var localSec = 0;

    if (granularPlan.phase === 'in-out' && wins.length >= 2 && sched.outStartSec !== null) {
      if (t >= sched.outStartSec) {
        activeWin = wins[wins.length - 1];
        localSec = Math.min(sched.outEndSec - sched.outStartSec, t - sched.outStartSec);
      } else if (t >= sched.endSec) {
        activeWin = wins[0];
        localSec = wins[0].endSec - wins[0].startSec;
      } else if (t <= sched.startSec) {
        activeWin = wins[0];
        localSec = 0;
      } else {
        activeWin = wins[0];
        var fIn = clamp01((t - sched.startSec) / Math.max(0.01, sched.endSec - sched.startSec));
        localSec = fIn * (wins[0].endSec - wins[0].startSec);
      }
    } else {
      if (t <= sched.startSec) localSec = 0;
      else if (t >= sched.endSec) localSec = activeWin.endSec - activeWin.startSec;
      else {
        var fracU = clamp01((t - sched.startSec) / Math.max(0.01, sched.endSec - sched.startSec));
        localSec = fracU * (activeWin.endSec - activeWin.startSec);
      }
    }

    // Support independent movement stagger on word/letter scopes when moveMeta.staggerSec is explicitly set.
    var activeMoveMeta = activeWin.moveMeta || null;
    var evalWinDur = Math.max(0.01, activeWin.endSec - activeWin.startSec);
    var useSplitMove = !!(activeMoveMeta && activeMoveMeta.staggerSec !== null && activeWin.presetTracksBeforeMove && activeWin.moveOnlyTracks);
    var evalOut;
    if (useSplitMove) {
      var baseEval = evaluateWindow({
        kind: activeWin.kind || 'in',
        startSec: 0,
        endSec: evalWinDur,
        tracks: activeWin.presetTracksBeforeMove,
        easeSpec: activeWin.easeSpec,
        channels: activeWin.channels,
        keyframeInterpolation: activeWin.keyframeInterpolation,
        keyframeEase: activeWin.keyframeEase
      }, localSec);
      var mDelay = activeWin.startSec + sched.rank * activeMoveMeta.staggerSec;
      var mEnd = mDelay + evalWinDur;
      var mLocal = t <= mDelay ? 0 : (t >= mEnd ? evalWinDur : ((t - mDelay) / evalWinDur) * evalWinDur);
      var mEval = evaluateWindow({
        kind: activeWin.kind || 'in',
        startSec: 0,
        endSec: evalWinDur,
        tracks: activeWin.moveOnlyTracks,
        over: activeWin.over,
        easeSpec: activeWin.easeSpec,
        channels: activeWin.channels,
        keyframeInterpolation: activeWin.keyframeInterpolation,
        keyframeEase: activeWin.keyframeEase
      }, mLocal);
      evalOut = Object.assign({}, baseEval);
      if (activeWin.moveOnlyTracks.posX) evalOut.posX = baseEval.posX + mEval.posX;
      if (activeWin.moveOnlyTracks.posY) evalOut.posY = baseEval.posY + mEval.posY;
      if (activeWin.moveOnlyTracks.scale) {
        var ms = mEval.scaleX / 100;
        evalOut.scaleX = baseEval.scaleX * ms;
        evalOut.scaleY = baseEval.scaleY * ms;
      }
      if (activeWin.moveOnlyTracks.scaleX) evalOut.scaleX = baseEval.scaleX * (mEval.scaleX / 100);
      if (activeWin.moveOnlyTracks.scaleY) evalOut.scaleY = baseEval.scaleY * (mEval.scaleY / 100);
      if (activeWin.moveOnlyTracks.rotation) evalOut.rotation = baseEval.rotation + mEval.rotation;
      if (activeWin.moveOnlyTracks.blur) evalOut.blur = Math.max(0, baseEval.blur + mEval.blur);
      if (activeWin.moveOnlyTracks.opacity) evalOut.opacity = baseEval.opacity * (mEval.opacity / 100);
      if (activeWin.moveOnlyTracks.cropTop) evalOut.cropTop = Math.max(baseEval.cropTop || 0, mEval.cropTop || 0);
      if (activeWin.moveOnlyTracks.cropBottom) evalOut.cropBottom = Math.max(baseEval.cropBottom || 0, mEval.cropBottom || 0);
      if (activeWin.moveOnlyTracks.cropLeft) evalOut.cropLeft = Math.max(baseEval.cropLeft || 0, mEval.cropLeft || 0);
      if (activeWin.moveOnlyTracks.cropRight) evalOut.cropRight = Math.max(baseEval.cropRight || 0, mEval.cropRight || 0);
      if (activeWin.moveOnlyTracks.cropFeather) evalOut.cropFeather = mEval.cropFeather;
    } else {
      evalOut = evaluateWindow({
        kind: activeWin.kind || 'in',
        startSec: 0,
        endSec: evalWinDur,
        tracks: activeWin.tracks,
        over: activeWin.over,
        easeSpec: activeWin.easeSpec,
        channels: activeWin.channels,
        keyframeInterpolation: activeWin.keyframeInterpolation,
        keyframeEase: activeWin.keyframeEase
      }, localSec);
    }

    if (mode === 'random-pop' && pp.rotJitterDeg) {
      var uP = clamp01((t - sched.startSec) / Math.max(0.01, sched.endSec - sched.startSec));
      evalOut.rotation = sched.randomRotFactor * pp.rotJitterDeg * (1 - easing.evaluate(activeWin.easeSpec, uP));
    }

    if (pp.wordHighlightEnabled && !evalOut.color) {
      var hlStart = sched.startSec;
      var hlEnd = sched.endSec;
      if (t >= hlStart && t <= hlEnd && (sched.outStartSec === null || t < sched.outStartSec)) {
        evalOut.color = pp.highlightColor;
      }
    }

    evalOut.visible = true;
    evalOut.displayText = tokenObj ? tokenObj.text : '';
    return evalOut;
  }

  TM.color = {
    parse: parseCssColor,
    toHex: rgbToHex,
    toOklch: rgbToOklch,
    toNormalizedRgba: hexToNormalizedRgba
  };

  TM.evaluator = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
