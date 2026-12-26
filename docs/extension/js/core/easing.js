(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function clamp01(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t;
  }

  // Exact cubic-bezier(x1, y1, x2, y2) solver (Newton-Raphson + bisection fallback).
  function sampleCubicBezierY(x, x1, y1, x2, y2) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (x1 === y1 && x2 === y2) return x;

    function bezierCoord(t, p1, p2) {
      var u = 1 - t;
      return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
    }
    function bezierDeriv(t, p1, p2) {
      var u = 1 - t;
      return 3 * u * u * p1 + 6 * u * t * (p2 - p1) + 3 * t * t * (1 - p2);
    }

    var t = x;
    var lo = 0;
    var hi = 1;
    var i, err, d;
    for (i = 0; i < 8; i++) {
      err = bezierCoord(t, x1, x2) - x;
      if (Math.abs(err) < 1e-6) break;
      if (err < 0) lo = t;
      else hi = t;
      d = bezierDeriv(t, x1, x2);
      if (Math.abs(d) > 1e-6) {
        var next = t - err / d;
        if (next > lo && next < hi) t = next;
        else t = 0.5 * (lo + hi);
      } else {
        t = 0.5 * (lo + hi);
      }
    }
    for (i = 0; i < 16 && Math.abs(bezierCoord(t, x1, x2) - x) > 1e-6; i++) {
      err = bezierCoord(t, x1, x2) - x;
      if (err < 0) lo = t;
      else hi = t;
      t = 0.5 * (lo + hi);
    }
    return bezierCoord(t, y1, y2);
  }

  function bounceOutVal(x) {
    var n1 = 7.5625;
    var d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) { x -= 1.5 / d1; return n1 * x * x + 0.75; }
    if (x < 2.5 / d1) { x -= 2.25 / d1; return n1 * x * x + 0.9375; }
    x -= 2.625 / d1;
    return n1 * x * x + 0.984375;
  }

  function springVal(t, strength, damping) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var k = Math.max(20, Math.min(600, Number(strength) || 180));
    var c = Math.max(2, Math.min(40, Number(damping) || 14));
    var omega = Math.sqrt(k);
    var zeta = c / (2 * omega);
    var raw;
    if (zeta < 0.98) {
      var wd = omega * Math.sqrt(1 - zeta * zeta);
      raw = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
    } else {
      raw = 1 - Math.exp(-omega * t) * (1 + omega * t);
    }
    // Normalize tail smoothly so raw(1) maps cleanly to exact 1.0
    var tailBlend = Math.pow(t, 6);
    return raw * (1 - tailBlend) + 1 * tailBlend;
  }

  var ALIAS_MAP = {
    linear: 'linear',
    easein: 'cubicIn',
    easeout: 'cubicOut',
    easeinout: 'cubicInOut',
    ease: 'cubicInOut',
    smooth: 'cubicOut',
    signature: 'quintOut',
    easeoutquint: 'quintOut',
    sine: 'sineInOut',
    sinein: 'sineIn',
    sineout: 'sineOut',
    sineinout: 'sineInOut',
    quad: 'quadOut',
    quadratic: 'quadOut',
    quadin: 'quadIn',
    quadout: 'quadOut',
    quadinout: 'quadInOut',
    quadraticin: 'quadIn',
    quadraticout: 'quadOut',
    quadraticinout: 'quadInOut',
    cubic: 'cubicOut',
    cubicin: 'cubicIn',
    cubicout: 'cubicOut',
    cubicinout: 'cubicInOut',
    quart: 'quartOut',
    quartic: 'quartOut',
    quartin: 'quartIn',
    quartout: 'quartOut',
    quartinout: 'quartInOut',
    quarticin: 'quartIn',
    quarticout: 'quartOut',
    quarticinout: 'quartInOut',
    quint: 'quintOut',
    quintic: 'quintOut',
    quintin: 'quintIn',
    quintout: 'quintOut',
    quintinout: 'quintInOut',
    quinticin: 'quintIn',
    quinticout: 'quintOut',
    quinticinout: 'quintInOut',
    expo: 'expoOut',
    exponential: 'expoOut',
    expoin: 'expoIn',
    expoout: 'expoOut',
    expoinout: 'expoInOut',
    exponentialin: 'expoIn',
    exponentialout: 'expoOut',
    exponentialinout: 'expoInOut',
    circ: 'circOut',
    circular: 'circOut',
    circin: 'circIn',
    circout: 'circOut',
    circinout: 'circInOut',
    circularin: 'circIn',
    circularout: 'circOut',
    circularinout: 'circInOut',
    back: 'backOut',
    overshoot: 'backOut',
    backin: 'backIn',
    backout: 'backOut',
    backinout: 'backInOut',
    elastic: 'elasticOut',
    elasticin: 'elasticIn',
    elasticout: 'elasticOut',
    elasticinout: 'elasticInOut',
    bounce: 'bounceOut',
    bouncein: 'bounceIn',
    bounceout: 'bounceOut',
    bounceinout: 'bounceInOut',
    spring: 'spring',
    custom: 'cubicBezier',
    cubicbezier: 'cubicBezier'
  };

  var UI_OPTIONS = [
    { id: 'linear', label: 'Linear' },
    { id: 'sineIn', label: 'Sine In' },
    { id: 'sineOut', label: 'Sine Out' },
    { id: 'sineInOut', label: 'Sine In Out' },
    { id: 'quadIn', label: 'Quadratic In' },
    { id: 'quadOut', label: 'Quadratic Out' },
    { id: 'quadInOut', label: 'Quadratic In Out' },
    { id: 'cubicIn', label: 'Ease In (Cubic)' },
    { id: 'cubicOut', label: 'Ease Out (Cubic)' },
    { id: 'cubicInOut', label: 'Ease In Out (Cubic)' },
    { id: 'quartOut', label: 'Quartic Out' },
    { id: 'quintOut', label: 'Quintic Out' },
    { id: 'expoIn', label: 'Exponential In' },
    { id: 'expoOut', label: 'Exponential Out' },
    { id: 'expoInOut', label: 'Exponential In Out' },
    { id: 'circOut', label: 'Circular Out' },
    { id: 'backIn', label: 'Back In' },
    { id: 'backOut', label: 'Back / Overshoot' },
    { id: 'elasticOut', label: 'Elastic' },
    { id: 'bounceOut', label: 'Bounce' },
    { id: 'spring', label: 'Spring' },
    { id: 'cubicBezier', label: 'Custom Bezier' }
  ];

  // Single-segment cubic Bezier approximations/exact equivalents for native AE temporal ease.
  var BEZIER_MAP = {
    linear: [0, 0, 1, 1],
    sineIn: [0.12, 0, 0.39, 0],
    sineOut: [0.61, 1, 0.88, 1],
    sineInOut: [0.37, 0, 0.63, 1],
    quadIn: [0.11, 0, 0.5, 0],
    quadOut: [0.5, 1, 0.89, 1],
    quadInOut: [0.45, 0, 0.55, 1],
    cubicIn: [0.32, 0, 0.67, 0],
    cubicOut: [0.33, 1, 0.68, 1],
    cubicInOut: [0.65, 0, 0.35, 1],
    quartIn: [0.5, 0, 0.75, 0],
    quartOut: [0.25, 1, 0.5, 1],
    quartInOut: [0.76, 0, 0.24, 1],
    quintIn: [0.64, 0, 0.78, 0],
    quintOut: [0.22, 1, 0.36, 1],
    quintInOut: [0.83, 0, 0.17, 1],
    expoIn: [0.7, 0, 0.84, 0],
    expoOut: [0.16, 1, 0.3, 1],
    expoInOut: [0.87, 0, 0.13, 1],
    circIn: [0.55, 0, 1, 0.45],
    circOut: [0, 0.55, 0.45, 1],
    circInOut: [0.85, 0, 0.15, 1],
    backIn: [0.36, 0, 0.66, -0.56],
    backOut: [0.34, 1.56, 0.64, 1],
    backInOut: [0.68, -0.6, 0.32, 1.6]
  };

  function parseSpec(easeInput, opts) {
    opts = opts || {};
    var spec = {
      id: 'cubicOut',
      bezier: null,
      overshoot: opts.overshoot !== undefined ? Number(opts.overshoot) : 1.70158,
      springStrength: opts.springStrength !== undefined ? Number(opts.springStrength) : 180,
      damping: opts.damping !== undefined ? Number(opts.damping) : 14
    };

    if (easeInput && typeof easeInput === 'object') {
      if (easeInput.bezier && easeInput.bezier.length === 4) {
        spec.id = 'cubicBezier';
        spec.bezier = [
          clamp01(Number(easeInput.bezier[0])),
          Number(easeInput.bezier[1]),
          clamp01(Number(easeInput.bezier[2])),
          Number(easeInput.bezier[3])
        ];
      } else {
        var dir = easeInput.direction ? String(easeInput.direction) : '';
        var raw = String(easeInput.type || easeInput.id || 'cubicOut') + dir;
        var norm = raw.toLowerCase().replace(/[^a-z]/g, '');
        spec.id = ALIAS_MAP[norm] || 'cubicOut';
      }
      if (easeInput.overshoot !== undefined) spec.overshoot = Number(easeInput.overshoot);
      if (easeInput.springStrength !== undefined) spec.springStrength = Number(easeInput.springStrength);
      if (easeInput.damping !== undefined) spec.damping = Number(easeInput.damping);
      return spec;
    }

    var str = String(easeInput || 'cubicOut');
    var m = str.match(/cubic-bezier\(\s*([-.\d]+)\s*,\s*([-.\d]+)\s*,\s*([-.\d]+)\s*,\s*([-.\d]+)\s*\)/i);
    if (m) {
      spec.id = 'cubicBezier';
      spec.bezier = [clamp01(Number(m[1])), Number(m[2]), clamp01(Number(m[3])), Number(m[4])];
      return spec;
    }

    var key = str.toLowerCase().replace(/[^a-z]/g, '');
    spec.id = ALIAS_MAP[key] || 'cubicOut';
    if (spec.id === 'cubicBezier' && opts.bezier && opts.bezier.length === 4) {
      spec.bezier = [clamp01(Number(opts.bezier[0])), Number(opts.bezier[1]), clamp01(Number(opts.bezier[2])), Number(opts.bezier[3])];
    }
    return spec;
  }

  function evaluateId(id, t, spec) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var u, s, c2, c4, c5;
    switch (id) {
      case 'linear': return t;
      case 'sineIn': return 1 - Math.cos((t * Math.PI) / 2);
      case 'sineOut': return Math.sin((t * Math.PI) / 2);
      case 'sineInOut': return -(Math.cos(Math.PI * t) - 1) / 2;
      case 'quadIn': return t * t;
      case 'quadOut': u = 1 - t; return 1 - u * u;
      case 'quadInOut': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      case 'cubicIn': return t * t * t;
      case 'cubicOut': u = 1 - t; return 1 - u * u * u;
      case 'cubicInOut': return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      case 'quartIn': return t * t * t * t;
      case 'quartOut': u = 1 - t; return 1 - u * u * u * u;
      case 'quartInOut': return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
      case 'quintIn': return t * t * t * t * t;
      case 'quintOut': u = 1 - t; return 1 - u * u * u * u * u;
      case 'quintInOut': return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
      case 'expoIn': return Math.pow(2, 10 * t - 10);
      case 'expoOut': return 1 - Math.pow(2, -10 * t);
      case 'expoInOut': return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
      case 'circIn': return 1 - Math.sqrt(1 - t * t);
      case 'circOut': return Math.sqrt(1 - (t - 1) * (t - 1));
      case 'circInOut': return t < 0.5
        ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2
        : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2;
      case 'backIn':
        s = isFinite(spec.overshoot) ? spec.overshoot : 1.70158;
        return (s + 1) * t * t * t - s * t * t;
      case 'backOut':
        s = isFinite(spec.overshoot) ? spec.overshoot : 1.70158;
        u = t - 1;
        return 1 + (s + 1) * u * u * u + s * u * u;
      case 'backInOut':
        s = isFinite(spec.overshoot) ? spec.overshoot : 1.70158;
        c2 = s * 1.525;
        return t < 0.5
          ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
          : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
      case 'elasticIn':
        c4 = (2 * Math.PI) / 3;
        return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4);
      case 'elasticOut':
        c4 = (2 * Math.PI) / 3;
        return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
      case 'elasticInOut':
        c5 = (2 * Math.PI) / 4.5;
        return t < 0.5
          ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
          : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1;
      case 'bounceIn': return 1 - bounceOutVal(1 - t);
      case 'bounceOut': return bounceOutVal(t);
      case 'bounceInOut': return t < 0.5
        ? (1 - bounceOutVal(1 - 2 * t)) / 2
        : (1 + bounceOutVal(2 * t - 1)) / 2;
      case 'spring':
        return springVal(t, spec.springStrength, spec.damping);
      case 'cubicBezier':
        if (spec.bezier) return sampleCubicBezierY(t, spec.bezier[0], spec.bezier[1], spec.bezier[2], spec.bezier[3]);
        return evaluateId('cubicOut', t, spec);
      default:
        u = 1 - t;
        return 1 - u * u * u;
    }
  }

  function evaluate(easeInput, t, opts) {
    var ct = clamp01(Number(t) || 0);
    if (ct === 0) return 0;
    if (ct === 1) return 1;
    var spec = parseSpec(easeInput, opts);
    return evaluateId(spec.id, ct, spec);
  }

  function isComplexOscillatory(id) {
    return id === 'spring' || id === 'elasticIn' || id === 'elasticOut' || id === 'elasticInOut' ||
      id === 'bounceIn' || id === 'bounceOut' || id === 'bounceInOut';
  }

  function getBezierHandles(easeInput, opts) {
    var spec = parseSpec(easeInput, opts);
    if (spec.id === 'cubicBezier' && spec.bezier) return spec.bezier.slice();
    if (spec.id === 'backOut' && Math.abs(spec.overshoot - 1.70158) > 0.05) return null;
    return BEZIER_MAP[spec.id] ? BEZIER_MAP[spec.id].slice() : null;
  }

  // Adaptive error-bounded sampling of normalized progress -> value function over [0, 1].
  // Always preserves t=0 and t=1 exact endpoints and prevents duplicate frame timestamps.
  function sampleAdaptive(easeInput, evalFn, durationSec, fps, options) {
    options = options || {};
    var spec = parseSpec(easeInput, options);
    var dur = Math.max(0.05, Number(durationSec) || 0.6);
    var rate = Math.max(10, Number(fps) || 30);
    var tol = Math.max(0.0005, Number(options.tolerance) || 0.004);
    var totalFrames = Math.max(1, Math.round(dur * rate));
    var maxSamples = Math.min(options.maxSamples || 36, totalFrames + 1);
    var minStepT = 1 / totalFrames;

    // Linear 2-point fast path when caller marks track as simple 2-stop linear.
    if (spec.id === 'linear' && options.simpleLinear) {
      return [
        { t: 0, v: evalFn(0) },
        { t: 1, v: evalFn(1) }
      ];
    }

    var seedCount = isComplexOscillatory(spec.id)
      ? Math.min(maxSamples, Math.max(8, Math.ceil(dur * 16)))
      : Math.min(maxSamples, Math.max(4, (options.extraStops && options.extraStops.length) ? 6 : 4));

    var tSet = { '0': true, '1': true };
    var i;
    for (i = 1; i < seedCount; i++) {
      tSet[String(i / seedCount)] = true;
    }
    if (options.extraStops && options.extraStops.length) {
      for (i = 0; i < options.extraStops.length; i++) {
        var st = clamp01(Number(options.extraStops[i]));
        tSet[String(st)] = true;
      }
    }

    var tList = [];
    for (var k in tSet) {
      if (Object.prototype.hasOwnProperty.call(tSet, k)) tList.push(Number(k));
    }
    tList.sort(function (a, b) { return a - b; });

    function valDiff(a, b) {
      if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b);
      if (a && b && typeof a.length === 'number') {
        var mx = 0;
        for (var idx = 0; idx < a.length; idx++) {
          mx = Math.max(mx, Math.abs(Number(a[idx]) - Number(b[idx])));
        }
        return mx;
      }
      return 0;
    }

    function interpVal(a, b, f) {
      if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * f;
      if (a && b && typeof a.length === 'number') {
        var out = [];
        for (var idx = 0; idx < a.length; idx++) {
          out.push(Number(a[idx]) + (Number(b[idx]) - Number(a[idx])) * f);
        }
        return out;
      }
      return a;
    }

    // Estimate amplitude scale for relative error tolerance
    var vStart = evalFn(0);
    var vEnd = evalFn(1);
    var vMid = evalFn(evaluateId(spec.id, 0.5, spec));
    var span = Math.max(1, valDiff(vStart, vEnd), valDiff(vStart, vMid), valDiff(vMid, vEnd));
    var absTol = span * tol;

    var samples = [];
    for (i = 0; i < tList.length; i++) {
      samples.push({ t: tList[i], v: evalFn(evaluateId(spec.id, tList[i], spec)) });
    }

    // Adaptive refinement passes up to maxSamples
    var changed = true;
    var guard = 0;
    while (changed && samples.length < maxSamples && guard < 6) {
      changed = false;
      guard++;
      var next = [samples[0]];
      for (i = 1; i < samples.length; i++) {
        var a = samples[i - 1];
        var b = samples[i];
        if (next.length + (samples.length - i) < maxSamples && (b.t - a.t) > minStepT * 1.5) {
          var mt = 0.5 * (a.t + b.t);
          var mv = evalFn(evaluateId(spec.id, mt, spec));
          var lin = interpVal(a.v, b.v, 0.5);
          if (valDiff(mv, lin) > absTol) {
            next.push({ t: mt, v: mv });
            changed = true;
          }
        }
        next.push(b);
      }
      samples = next;
    }

    // Frame-quantize interior timestamps and deduplicate same-frame collisions
    var dedup = [samples[0]];
    var lastFrame = 0;
    for (i = 1; i < samples.length - 1; i++) {
      var frame = Math.round(samples[i].t * totalFrames);
      if (frame > lastFrame && frame < totalFrames) {
        dedup.push({ t: frame / totalFrames, v: evalFn(evaluateId(spec.id, frame / totalFrames, spec)) });
        lastFrame = frame;
      }
    }
    dedup.push({ t: 1, v: evalFn(1) });
    return dedup;
  }

  var api = {
    UI_OPTIONS: UI_OPTIONS,
    normalizeName: function (name, opts) { return parseSpec(name, opts).id; },
    parseSpec: parseSpec,
    evaluate: evaluate,
    getBezierHandles: getBezierHandles,
    isComplexOscillatory: isComplexOscillatory,
    sampleAdaptive: sampleAdaptive
  };

  TM.easing = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
