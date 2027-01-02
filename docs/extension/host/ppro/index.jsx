// Text Motion Native — Premiere Pro 2023+ Host (ES3, single self-contained file).

if (typeof JSON === 'undefined') { JSON = {}; }
if (typeof JSON.stringify !== 'function') {
  (function () {
    function q(s) {
      return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
        .replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"';
    }
    JSON.stringify = function (v) {
      var t = typeof v, i, out;
      if (v === null || t === 'undefined' || t === 'function') { return 'null'; }
      if (t === 'number') { return isFinite(v) ? String(v) : 'null'; }
      if (t === 'boolean') { return String(v); }
      if (t === 'string') { return q(v); }
      if (v instanceof Array) {
        out = [];
        for (i = 0; i < v.length; i++) { out.push(JSON.stringify(v[i])); }
        return '[' + out.join(',') + ']';
      }
      out = [];
      for (var k in v) {
        if (v.hasOwnProperty(k) && typeof v[k] !== 'function') { out.push(q(k) + ':' + JSON.stringify(v[k])); }
      }
      return '{' + out.join(',') + '}';
    };
  })();
}
if (typeof JSON.parse !== 'function') {
  JSON.parse = function (s) {
    var chk = s.replace(/\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g, '@')
      .replace(/"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g, ']')
      .replace(/(?:^|:|,)(?:\s*\[)+/g, '');
    if (!/^[\],:{}\s]*$/.test(chk)) { throw new Error('Invalid JSON'); }
    return eval('(' + s + ')');
  };
}

function tmJsonParse(s) {
  try { return JSON.parse(String(s)); } catch (e0) { return eval('(' + String(s) + ')'); }
}
function tmClean(value) { return String(value === undefined || value === null ? '' : value).replace(/[\r\n|]/g, ' '); }
function tmOk(data) {
  var o = { ok: true }, k;
  if (data) { for (k in data) { if (data.hasOwnProperty(k)) { o[k] = data[k]; } } }
  return JSON.stringify(o);
}
function tmErr(message, code, extra) {
  var o = { ok: false, code: code || 'HOST_ERROR', message: String(message), error: String(message) };
  if (extra) { for (var k in extra) { if (extra.hasOwnProperty(k)) { o[k] = extra[k]; } } }
  return JSON.stringify(o);
}

var TM = {};
// Confirmed on Premiere 23.6.0: ComponentParam key times are measured from clip.inPoint.seconds.
TM.TIME_BASE = 'inpoint';
TM.EASE_SAMPLES = 12;
TM.REF = 1080;

TM.normEase = function (name) {
  if (!name) { return 'linear'; }
  var s = String(name).toLowerCase().replace(/[^a-z]/g, '');
  if (s === 'spring') { return 'spring'; }
  if (s === 'easeoutquint' || s === 'quint' || s === 'quintout' || s === 'signature') { return 'easeOutQuint'; }
  if (s === 'smooth' || s === 'easeout' || s === 'cubicout') { return 'easeOut'; }
  if (s === 'ease' || s === 'easeinout' || s === 'cubicinout') { return 'easeInOut'; }
  if (s === 'easein' || s === 'cubicin') { return 'easeIn'; }
  if (s === 'overshoot' || s === 'backout') { return 'overshoot'; }
  if (s === 'elastic' || s === 'elasticout') { return 'elastic'; }
  if (s === 'bounce' || s === 'bounceout') { return 'bounce'; }
  return 'linear';
};

TM.ease = {
  linear: function (x) { return x; },
  easeIn: function (x) { return x * x * x; },
  easeOut: function (x) { var y = 1 - x; return 1 - y * y * y; },
  easeOutQuint: function (x) { var y = 1 - x; return 1 - y * y * y * y * y; },
  easeInOut: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  overshoot: function (x) { var c1 = 1.70158, c3 = c1 + 1, y = x - 1; return 1 + c3 * y * y * y + c1 * y * y; },
  spring: function (x) { if (x <= 0) return 0; if (x >= 1) return 1; return 1 - Math.exp(-6 * x) * Math.cos(10 * x); },
  elastic: function (x) { if (x <= 0) return 0; if (x >= 1) return 1; return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
  bounce: function (x) {
    var n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) { x -= 1.5 / d1; return n1 * x * x + 0.75; }
    if (x < 2.5 / d1) { x -= 2.25 / d1; return n1 * x * x + 0.9375; }
    x -= 2.625 / d1; return n1 * x * x + 0.984375;
  }
};

TM.mkTime = function (sec) { var t = new Time(); t.seconds = sec; return t; };

TM.isArr = function (v) {
  return v && typeof v === 'object' && typeof v.length === 'number';
};

TM.cloneVal = function (v) {
  if (!TM.isArr(v)) { return v; }
  var out = [];
  for (var i = 0; i < v.length; i++) { out.push(v[i]); }
  return out;
};

TM.findComp = function (clip, names) {
  var i, j;
  if (!clip || !clip.components || !names) { return null; }
  // Pass 1: Language-independent matchName lookup across all components
  for (j = 0; j < names.length; j++) {
    for (i = 0; i < clip.components.numItems; i++) {
      if (clip.components[i].matchName && clip.components[i].matchName === names[j]) {
        return clip.components[i];
      }
    }
  }
  // Pass 2: Display name fallback (localized/legacy hosts or minimal mocks)
  for (j = 0; j < names.length; j++) {
    for (i = 0; i < clip.components.numItems; i++) {
      if (clip.components[i].displayName === names[j]) {
        return clip.components[i];
      }
    }
  }
  return null;
};

TM.findProp = function (comp, name) {
  if (!comp || !comp.properties) { return null; }
  var i;
  for (i = 0; i < comp.properties.numItems; i++) {
    if (comp.properties[i].matchName && comp.properties[i].matchName === name) {
      return comp.properties[i];
    }
  }
  for (i = 0; i < comp.properties.numItems; i++) {
    if (comp.properties[i].displayName === name) {
      return comp.properties[i];
    }
  }
  return null;
};

TM.findPropAny = function (comp, names) {
  if (!comp || !comp.properties || !names) { return null; }
  var i, j;
  // Pass 1: matchName priority (non-English Premiere safe)
  for (j = 0; j < names.length; j++) {
    for (i = 0; i < comp.properties.numItems; i++) {
      if (comp.properties[i].matchName && comp.properties[i].matchName === names[j]) {
        return comp.properties[i];
      }
    }
  }
  // Pass 2: displayName fallback
  for (j = 0; j < names.length; j++) {
    for (i = 0; i < comp.properties.numItems; i++) {
      if (comp.properties[i].displayName === names[j]) {
        return comp.properties[i];
      }
    }
  }
  return null;
};

TM.findPropByMatchOrIndex = function (comp, names, idx, validatorFn) {
  var p = TM.findPropAny(comp, names);
  if (p) { return p; }
  if (comp && comp.properties && idx >= 0 && idx < comp.properties.numItems) {
    var cand = comp.properties[idx];
    if (cand) {
      if (!validatorFn) { return cand; }
      try { if (validatorFn(cand)) { return cand; } } catch (eVal) {}
    }
  }
  return null;
};

TM.valueAt = function (pts, p) {
  if (p <= pts[0].t) { return pts[0].v; }
  for (var i = 1; i < pts.length; i++) {
    if (p <= pts[i].t) {
      var a = pts[i - 1], b = pts[i];
      if (b.t === a.t) { return b.v; }
      return a.v + (b.v - a.v) * ((p - a.t) / (b.t - a.t));
    }
  }
  return pts[pts.length - 1].v;
};

TM.keyTimes = function (prop) {
  var out = [], keys, i;
  try {
    if (!prop || !prop.isTimeVarying()) { return out; }
    keys = prop.getKeys();
    if (keys) {
      for (i = 0; i < keys.length; i++) { out.push(keys[i]); }
    }
  } catch (e) {}
  return out;
};

TM.restValue = function (prop, midSec) {
  var keys = TM.keyTimes(prop), i, best, bestD, d;
  if (keys.length === 0) { return TM.cloneVal(prop.getValue()); }
  best = keys[0]; bestD = Math.abs(keys[0].seconds - midSec);
  for (i = 1; i < keys.length; i++) {
    d = Math.abs(keys[i].seconds - midSec);
    if (d < bestD) { best = keys[i]; bestD = d; }
  }
  return TM.cloneVal(prop.getValueAtKey(best));
};

TM.classifyClip = function (clip) {
  var hasMGT = false, hasVector = false, hasText = false, hasGraphicGrp = false, isAdj = false;
  try { if (typeof clip.getMGTComponent === 'function' && clip.getMGTComponent()) { hasMGT = true; } } catch (eM) {}
  try { if (typeof clip.isAdjustmentLayer === 'function' && clip.isAdjustmentLayer()) { isAdj = true; } } catch (eA) {}
  if (clip && clip.components) {
    for (var i = 0; i < clip.components.numItems; i++) {
      var dn = String(clip.components[i].displayName || '');
      var mn = String(clip.components[i].matchName || '');
      if (mn.indexOf('VectorMotion') !== -1 || mn === 'AE.ADBE Vector Motion' || dn === 'Vector Motion') { hasVector = true; }
      if (mn.indexOf('GraphicText') !== -1 || mn === 'AE.ADBE Text' || dn === 'Text') { hasText = true; }
      if (mn.indexOf('GraphicGroup') !== -1 || dn === 'Graphic') { hasGraphicGrp = true; }
    }
  }
  var clipType = hasMGT ? 'mogrt' : ((hasText || hasGraphicGrp || hasVector) ? 'graphic' : (isAdj ? 'adjustment' : 'video'));
  return {
    clipType: clipType,
    isMOGRT: hasMGT,
    hasVectorMotion: hasVector,
    hasText: hasText,
    isAdjustment: isAdj
  };
};

TM.coerceVec2 = function (v) {
  if (TM.isArr(v) && v.length >= 2) {
    var x = Number(v[0]), y = Number(v[1]);
    if (isFinite(x) && isFinite(y)) { return [x, y]; }
  }
  if (typeof v === 'string') {
    var m = v.match(/^\s*([+\-]?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?)\s*[,;\s]\s*([+\-]?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?)/);
    if (m) {
      var sx = Number(m[1]), sy = Number(m[2]);
      if (isFinite(sx) && isFinite(sy)) { return [sx, sy]; }
    }
  }
  if (v && typeof v === 'object' && v.x !== undefined && v.y !== undefined) {
    var ox = Number(v.x), oy = Number(v.y);
    if (isFinite(ox) && isFinite(oy)) { return [ox, oy]; }
  }
  return null;
};

TM.isVec2Prop = function (prop) {
  try { return TM.coerceVec2(prop.getValue()) !== null; } catch (e) { return false; }
};

TM.isScalarProp = function (prop) {
  try {
    var v = prop.getValue();
    return (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v));
  } catch (e) { return false; }
};

TM.getProps = function (clip, preferVector) {
  var info = TM.classifyClip(clip);
  var useVector = (preferVector !== undefined) ? !!preferVector : (info.clipType === 'graphic' || info.clipType === 'mogrt');
  var vecNames = ['AE.ADBE Vector Motion', 'ADBE Vector Motion', 'Vector Motion', 'Vektorbewegung'];
  var motNames = ['AE.ADBE Motion', 'ADBE Motion', 'Motion', 'Bewegung'];
  var motionOrders = useVector ? [vecNames, motNames] : [motNames, vecNames];
  var posNames = ['AE.ADBE Motion-0001', 'AE.ADBE Vector Motion-0001', 'ADBE Position', 'Position'];
  var scaleNames = ['AE.ADBE Motion-0002', 'AE.ADBE Vector Motion-0002', 'ADBE Scale', 'Scale', 'Scale Height', 'Skalierung', 'Skalierungsh\u00f6he'];
  var scaleWidthNames = ['AE.ADBE Motion-0003', 'AE.ADBE Vector Motion-0003', 'Scale Width', 'Skalierungsbreite'];
  var uniformScaleNames = ['AE.ADBE Motion-0004', 'AE.ADBE Vector Motion-0004', 'Uniform Scale', 'Gleichm\u00e4\u00dfig skalieren'];
  var rotNames = ['AE.ADBE Motion-0005', 'AE.ADBE Vector Motion-0005', 'ADBE Rotate Z', 'Rotation', 'Drehung'];
  var anchorNames = ['AE.ADBE Motion-0006', 'AE.ADBE Vector Motion-0006', 'ADBE Anchor Point', 'Anchor Point', 'Ankerpunkt'];
  var opNames = ['AE.ADBE Opacity', 'ADBE Opacity', 'Opacity', 'Deckkraft'];
  var opPropNames = ['AE.ADBE Opacity-0001', 'ADBE Opacity', 'Opacity', 'Deckkraft'];
  var textCompNames = ['AE.ADBE GraphicText', 'AE.ADBE Text', 'Text'];

  var motion = null, posProp = null, motionName = '', motionMatchName = '', fallbackUsed = false;
  for (var mIdx = 0; mIdx < motionOrders.length; mIdx++) {
    var cand = TM.findComp(clip, motionOrders[mIdx]);
    if (!cand) { continue; }
    var candPos = TM.findPropByMatchOrIndex(cand, posNames, 0, TM.isVec2Prop);
    var posOk = false;
    if (candPos && TM.supportsKeyframes(candPos)) {
      try {
        if (TM.coerceVec2(TM.restValue(candPos, clip.inPoint ? clip.inPoint.seconds : 0)) !== null) {
          posOk = true;
        }
      } catch (ePv) {}
    }
    if (!motion) {
      motion = cand;
      posProp = candPos;
      motionName = String(cand.displayName || cand.matchName || 'Motion');
      motionMatchName = String(cand.matchName || '');
    }
    if (posOk) {
      if (mIdx > 0) { fallbackUsed = true; }
      motion = cand;
      posProp = candPos;
      motionName = String(cand.displayName || cand.matchName || 'Motion');
      motionMatchName = String(cand.matchName || '');
      break;
    }
  }
  var opComp = TM.findComp(clip, opNames);
  var textComp = TM.findComp(clip, textCompNames);
  var textPos = TM.findPropAny(textComp, posNames);
  var textAnchor = TM.findPropAny(textComp, anchorNames);
  return {
    motionCompName: motionName,
    motionMatchName: motionMatchName,
    motionFallbackUsed: fallbackUsed,
    clipType: info.clipType,
    hasVectorMotion: info.hasVectorMotion,
    motionComp: motion,
    opComp: opComp,
    textComp: textComp,
    textPos: textPos,
    textAnchor: textAnchor,
    pos: posProp || TM.findPropByMatchOrIndex(motion, posNames, 0, TM.isVec2Prop),
    scale: TM.findPropByMatchOrIndex(motion, scaleNames, 1, TM.isScalarProp),
    scaleWidth: TM.findPropByMatchOrIndex(motion, scaleWidthNames, 2, TM.isScalarProp),
    uniformScale: TM.findPropAny(motion, uniformScaleNames),
    rotation: TM.findPropByMatchOrIndex(motion, rotNames, 4, TM.isScalarProp),
    anchor: TM.findPropByMatchOrIndex(motion, anchorNames, 5, TM.isVec2Prop),
    opacity: TM.findPropByMatchOrIndex(opComp, opPropNames, 0, TM.isScalarProp)
  };
};

// Inspect all properties of an effect component matching matchNames, aliases, or canonical index
TM.resolveComponentProps = function (comp, propSpecs) {
  var resolved = {};
  if (!comp || !comp.properties || !propSpecs) { return resolved; }
  for (var key in propSpecs) {
    if (!propSpecs.hasOwnProperty(key)) { continue; }
    var spec = propSpecs[key];
    var found = null;
    if (spec.matchNames) {
      found = TM.findPropAny(comp, spec.matchNames);
    }
    if (!found && spec.aliases) {
      found = TM.findPropAny(comp, spec.aliases);
    }
    if (!found && spec.aliases) {
      // Case-insensitive substring fallback across discovered properties
      for (var pi = 0; pi < comp.properties.numItems && !found; pi++) {
        var dn = String(comp.properties[pi].displayName || '').toLowerCase();
        for (var ai = 0; ai < spec.aliases.length; ai++) {
          if (dn === String(spec.aliases[ai]).toLowerCase() || dn.indexOf(String(spec.aliases[ai]).toLowerCase()) !== -1) {
            found = comp.properties[pi];
            break;
          }
        }
      }
    }
    if (!found && spec.propIndex !== undefined && spec.propIndex >= 0 && spec.propIndex < comp.properties.numItems) {
      found = comp.properties[spec.propIndex];
    }
    if (found) { resolved[key] = found; }
  }
  return resolved;
};

TM.MANAGED_EFFECT_IDS = [
  'gaussianBlur', 'directionalBlur', 'radialBlur', 'transform', 'crop',
  'linearWipe', 'dropShadow', 'basic3d', 'turbulentDisplace', 'lumetriColor', 'tint'
];

TM.EFFECT_DEFS = {
  gaussianBlur: {
    matchNames: ['AE.ADBE Gaussian Blur 2', 'AE.ADBE Gaussian Blur', 'AE.ADBE Fast Blur'],
    displayNames: ['Gaussian Blur', 'Fast Blur', 'Gau\u00dfscher Weichzeichner', 'Flou gaussien', 'Desenfoque gaussiano'],
    props: {
      blurriness: { matchNames: ['AE.ADBE Gaussian Blur 2-0001', 'ADBE Gaussian Blur 2-0001', 'AE.ADBE Gaussian Blur-0001'], aliases: ['Blurriness', 'Blur', 'St\u00e4rke'], propIndex: 0, neutral: 0 },
      repeatEdgePixels: { matchNames: ['AE.ADBE Gaussian Blur 2-0003', 'ADBE Gaussian Blur 2-0003'], aliases: ['Repeat Edge Pixels', 'Kantenpixel wiederholen'], propIndex: 2 }
    }
  },
  directionalBlur: {
    matchNames: ['AE.ADBE Motion Blur', 'AE.ADBE Directional Blur'],
    displayNames: ['Directional Blur', 'Direktionaler Weichzeichner', 'Flou directionnel', 'Desenfoque direccional'],
    props: {
      direction: { matchNames: ['AE.ADBE Motion Blur-0001', 'ADBE Motion Blur-0001'], aliases: ['Direction', 'Angle', 'Richtung'], propIndex: 0 },
      blurLength: { matchNames: ['AE.ADBE Motion Blur-0002', 'ADBE Motion Blur-0002'], aliases: ['Blur Length', 'Length', 'Weichzeichnungsl\u00e4nge'], propIndex: 1, neutral: 0 }
    }
  },
  radialBlur: {
    matchNames: ['AE.ADBE Radial Blur'],
    displayNames: ['Radial Blur', 'Radialer Weichzeichner', 'Flou radial', 'Desenfoque radial'],
    props: {
      amount: { matchNames: ['AE.ADBE Radial Blur-0001'], aliases: ['Amount', 'St\u00e4rke'], propIndex: 0, neutral: 0 },
      center: { matchNames: ['AE.ADBE Radial Blur-0002'], aliases: ['Center', 'Mittelpunkt'], propIndex: 1 }
    }
  },
  transform: {
    matchNames: ['AE.ADBE Geometry2', 'AE.ADBE Transform'],
    displayNames: ['Transform', 'Transformieren', 'Transformation', 'Transformar'],
    props: {
      anchorPoint: { matchNames: ['AE.ADBE Geometry2-0001'], aliases: ['Anchor Point', 'Ankerpunkt'], propIndex: 0 },
      position: { matchNames: ['AE.ADBE Geometry2-0002'], aliases: ['Position'], propIndex: 1 },
      uniformScale: { matchNames: ['AE.ADBE Geometry2-0003'], aliases: ['Uniform Scale', 'Gleichm\u00e4\u00dfig skalieren'], propIndex: 2 },
      scaleHeight: { matchNames: ['AE.ADBE Geometry2-0004'], aliases: ['Scale Height', 'Scale', 'Skalierungsh\u00f6he', 'Skalierung'], propIndex: 3, neutral: 100 },
      scaleWidth: { matchNames: ['AE.ADBE Geometry2-0005'], aliases: ['Scale Width', 'Skalierungsbreite'], propIndex: 4, neutral: 100 },
      rotation: { matchNames: ['AE.ADBE Geometry2-0007'], aliases: ['Rotation', 'Drehung'], propIndex: 6, neutral: 0 },
      opacity: { matchNames: ['AE.ADBE Geometry2-0008'], aliases: ['Opacity', 'Deckkraft'], propIndex: 7, neutral: 100 }
    }
  },
  crop: {
    matchNames: ['AE.ADBE Crop', 'PR.ADBE Crop'],
    displayNames: ['Crop', 'Beschneiden', 'Recadrage', 'Recortar'],
    props: {
      left: { matchNames: ['AE.ADBE Crop-0001', 'ADBE Crop-0001'], aliases: ['Left', 'Links'], propIndex: 0, neutral: 0 },
      top: { matchNames: ['AE.ADBE Crop-0002', 'ADBE Crop-0002'], aliases: ['Top', 'Oben'], propIndex: 1, neutral: 0 },
      right: { matchNames: ['AE.ADBE Crop-0003', 'ADBE Crop-0003'], aliases: ['Right', 'Rechts'], propIndex: 2, neutral: 0 },
      bottom: { matchNames: ['AE.ADBE Crop-0004', 'ADBE Crop-0004'], aliases: ['Bottom', 'Unten'], propIndex: 3, neutral: 0 },
      edgeFeather: { matchNames: ['AE.ADBE Crop-0005', 'ADBE Crop-0005'], aliases: ['Edge Feather', 'Feather', 'Weiche Kante'], propIndex: 4, neutral: 0 }
    }
  },
  linearWipe: {
    matchNames: ['AE.ADBE Linear Wipe'],
    displayNames: ['Linear Wipe', 'Linearer \u00dcbergang', 'Balayage lin\u00e9aire', 'Barrido lineal'],
    props: {
      completion: { matchNames: ['AE.ADBE Linear Wipe-0001'], aliases: ['Transition Completion', 'Completion', '\u00dcbergangsabschluss'], propIndex: 0, neutral: 0 },
      wipeAngle: { matchNames: ['AE.ADBE Linear Wipe-0002'], aliases: ['Wipe Angle', 'Angle', 'Blendenwinkel'], propIndex: 1 },
      feather: { matchNames: ['AE.ADBE Linear Wipe-0003'], aliases: ['Feather', 'Weiche Kante'], propIndex: 2, neutral: 0 }
    }
  },
  dropShadow: {
    matchNames: ['AE.ADBE Drop Shadow'],
    displayNames: ['Drop Shadow', 'Schlagschatten', 'Ombre port\u00e9e', 'Sombra paralela'],
    props: {
      shadowColor: { matchNames: ['AE.ADBE Drop Shadow-0001'], aliases: ['Shadow Color', 'Schattenfarbe'], propIndex: 0 },
      opacity: { matchNames: ['AE.ADBE Drop Shadow-0002'], aliases: ['Opacity', 'Deckkraft'], propIndex: 1, neutral: 0 },
      direction: { matchNames: ['AE.ADBE Drop Shadow-0003'], aliases: ['Direction', 'Richtung'], propIndex: 2 },
      distance: { matchNames: ['AE.ADBE Drop Shadow-0004'], aliases: ['Distance', 'Abstand'], propIndex: 3, neutral: 0 },
      softness: { matchNames: ['AE.ADBE Drop Shadow-0005'], aliases: ['Softness', 'Weichheit'], propIndex: 4, neutral: 0 }
    }
  },
  basic3d: {
    matchNames: ['AE.ADBE Basic 3D'],
    displayNames: ['Basic 3D', 'Einfaches 3D', '3D simple', '3D b\u00e1sico'],
    props: {
      swivel: { matchNames: ['AE.ADBE Basic 3D-0001'], aliases: ['Swivel', 'Schwenken'], propIndex: 0, neutral: 0 },
      tilt: { matchNames: ['AE.ADBE Basic 3D-0002'], aliases: ['Tilt', 'Neigen'], propIndex: 1, neutral: 0 },
      distanceToImage: { matchNames: ['AE.ADBE Basic 3D-0003'], aliases: ['Distance to Image', 'Bildabstand'], propIndex: 2 }
    }
  },
  turbulentDisplace: {
    matchNames: ['AE.ADBE Turbulent Displace'],
    displayNames: ['Turbulent Displace', 'Turbulentes Versetzen', 'D\u00e9formation turbulente', 'Desplazamiento turbulento'],
    props: {
      amount: { matchNames: ['AE.ADBE Turbulent Displace-0002'], aliases: ['Amount', 'St\u00e4rke'], propIndex: 1, neutral: 0 },
      size: { matchNames: ['AE.ADBE Turbulent Displace-0003'], aliases: ['Size', 'Gr\u00f6\u00dfe'], propIndex: 2 },
      evolution: { matchNames: ['AE.ADBE Turbulent Displace-0006'], aliases: ['Evolution'], propIndex: 5 }
    }
  },
  lumetriColor: {
    matchNames: ['AE.ADBE Lumetri'],
    displayNames: ['Lumetri Color', 'Lumetri-Farbe', 'Couleur Lumetri', 'Color de Lumetri'],
    props: {
      temperature: { matchNames: ['AE.ADBE Lumetri-0008'], aliases: ['Temperature', 'Temperatur'], propIndex: 7 },
      tint: { matchNames: ['AE.ADBE Lumetri-0009'], aliases: ['Tint', 'Farbton'], propIndex: 8 },
      exposure: { matchNames: ['AE.ADBE Lumetri-0011'], aliases: ['Exposure', 'Belichtung'], propIndex: 10 }
    }
  },
  tint: {
    matchNames: ['AE.ADBE Tint'],
    displayNames: ['Tint', 'F\u00e4rben', 'Teinte', 'Matiz'],
    props: {
      mapBlackTo: { matchNames: ['AE.ADBE Tint-0001'], aliases: ['Map Black To', 'Schwarz abbilden auf'], propIndex: 0 },
      mapWhiteTo: { matchNames: ['AE.ADBE Tint-0002'], aliases: ['Map White To', 'Wei\u00df abbilden auf'], propIndex: 1 },
      amountToTint: { matchNames: ['AE.ADBE Tint-0003'], aliases: ['Amount to Tint', 'F\u00e4rbung'], propIndex: 2, neutral: 0 }
    }
  }
};

TM.managedEffectsByClip = TM.managedEffectsByClip || {};
TM.managedPropsByClip = TM.managedPropsByClip || {};

TM.clipKey = function (clip) {
  if (!clip) { return ''; }
  try { if (clip.nodeId) { return String(clip.nodeId); } } catch (e0) {}
  var st = (clip.start && typeof clip.start.seconds === 'number') ? Math.round(clip.start.seconds * 1000) : 0;
  return String(clip.name || 'clip') + '@' + st;
};

TM.recordManagedEffect = function (clip, effectId, matchName) {
  var key = TM.clipKey(clip);
  if (!key) { return; }
  var list = TM.managedEffectsByClip[key] || [];
  list.push({ effectId: effectId, matchName: String(matchName || '') });
  TM.managedEffectsByClip[key] = list;
};

TM.unrecordManagedEffect = function (clip, effectId) {
  var key = TM.clipKey(clip);
  var list = key ? TM.managedEffectsByClip[key] : null;
  if (!list || !list.length) { return; }
  var next = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].effectId !== effectId) { next.push(list[i]); }
  }
  TM.managedEffectsByClip[key] = next;
};

TM.hasTrackedManagedEffect = function (clip, effectId) {
  var key = TM.clipKey(clip);
  var list = key ? TM.managedEffectsByClip[key] : null;
  if (!list) { return false; }
  for (var i = 0; i < list.length; i++) {
    if (list[i].effectId === effectId) { return true; }
  }
  return false;
};

TM.compMatchesEffectId = function (comp, effectId) {
  var def = TM.EFFECT_DEFS[effectId];
  if (!comp || !def) { return false; }
  var mn = String(comp.matchName || '');
  var dn = String(comp.displayName || '');
  var j;
  for (j = 0; j < def.matchNames.length; j++) {
    if (mn && mn === def.matchNames[j]) { return true; }
  }
  for (j = 0; j < def.displayNames.length; j++) {
    if (dn === def.displayNames[j]) { return true; }
  }
  return false;
};

TM.resetManagedEffectComp = function (comp, effectId, snapshots) {
  var def = TM.EFFECT_DEFS[effectId];
  if (!comp || !def || !def.props) { return 0; }
  var resolved = TM.resolveComponentProps(comp, def.props);
  var cleared = 0;
  for (var k in def.props) {
    if (!def.props.hasOwnProperty(k)) { continue; }
    var spec = def.props[k];
    var pr = resolved[k];
    if (!pr) { continue; }
    var hasKeys = TM.keyTimes(pr).length > 0;
    if (!hasKeys && spec.neutral === undefined) { continue; }
    if (snapshots) {
      snapshots.push(TM.snapshotProp(pr, 'reset.' + effectId + '.' + k));
    }
    try {
      if (hasKeys) { pr.setTimeVarying(false); cleared++; }
      if (spec.neutral !== undefined) { pr.setValue(spec.neutral, true); }
    } catch (eRst) {}
  }
  return cleared;
};

TM.clearManagedEffects = function (clip, seq, skipMap, tryRemoveTracked, snapshots) {
  var clearedProps = 0, removedCount = 0;
  if (!clip || !clip.components) { return { clearedProps: 0, removedCount: 0 }; }
  var qeClip = tryRemoveTracked ? TM.findQEClip(clip, seq) : null;
  for (var ci = clip.components.numItems - 1; ci >= 0; ci--) {
    var comp = clip.components[ci];
    var matchedId = '';
    for (var mi = 0; mi < TM.MANAGED_EFFECT_IDS.length; mi++) {
      var candId = TM.MANAGED_EFFECT_IDS[mi];
      if (TM.compMatchesEffectId(comp, candId)) { matchedId = candId; break; }
    }
    if (!matchedId) { continue; }
    if (skipMap && skipMap[matchedId]) { continue; }

    var isTracked = TM.hasTrackedManagedEffect(clip, matchedId);
    var hasAnyKey = false;
    if (comp.properties) {
      for (var pi = 0; pi < comp.properties.numItems; pi++) {
        if (TM.keyTimes(comp.properties[pi]).length > 0) { hasAnyKey = true; break; }
      }
    }
    // Preserve untracked, un-keyframed user effects; remove tracked or neutralize animated ones
    if (!isTracked && !hasAnyKey) { continue; }

    var removed = false;
    if (tryRemoveTracked && isTracked && !snapshots) {
      try {
        if (qeClip && typeof qeClip.removeVideoEffectAt === 'function') {
          removed = !!qeClip.removeVideoEffectAt(ci);
        } else if (typeof comp.remove === 'function') {
          comp.remove();
          removed = true;
        }
      } catch (eRm) {}
      if (removed) {
        removedCount++;
        TM.unrecordManagedEffect(clip, matchedId);
        continue;
      }
    } else if (tryRemoveTracked && isTracked && snapshots) {
      // During transactional apply, reset neutral cleanly so rollback snapshots can fully restore on failure
      clearedProps += TM.resetManagedEffectComp(comp, matchedId, snapshots);
      continue;
    }
    clearedProps += TM.resetManagedEffectComp(comp, matchedId, snapshots);
  }
  return { clearedProps: clearedProps, removedCount: removedCount };
};

TM.enableQE = function () {
  try { app.enableQE(); } catch (e) {}
  return (typeof qe !== 'undefined' && qe && qe.project) ? qe : null;
};

TM.resolveNativeQEEffectCandidates = function (effectId) {
  var def = TM.EFFECT_DEFS[effectId];
  var q = TM.enableQE();
  var out = [];
  if (!def || !q) { return out; }
  var seen = {}, i, name, fx = null;
  // Pass 1: Language-independent matchName lookup
  for (i = 0; i < def.matchNames.length; i++) {
    name = def.matchNames[i];
    if (seen[name]) { continue; }
    seen[name] = true;
    try {
      fx = q.project.getVideoEffectByName(name);
      if (fx) { out.push({ resolvedName: name, qeEffect: fx }); }
    } catch (eMn) {}
  }
  // Pass 2: English and localized (DE/FR/ES) display name fallback
  for (i = 0; i < def.displayNames.length; i++) {
    name = def.displayNames[i];
    if (seen[name]) { continue; }
    seen[name] = true;
    try {
      fx = q.project.getVideoEffectByName(name);
      if (fx) { out.push({ resolvedName: name, qeEffect: fx }); }
    } catch (eLookup) {}
  }
  return out;
};

TM.resolveQEEffect = function (effectId) {
  var def = TM.EFFECT_DEFS[effectId];
  var q = TM.enableQE();
  if (!def || !q) { return { available: false, reason: !q ? 'QE_UNAVAILABLE' : 'UNKNOWN_EFFECT' }; }
  var cands = TM.resolveNativeQEEffectCandidates(effectId);
  if (cands.length > 0) {
    return { available: true, resolvedName: cands[0].resolvedName, qeEffect: cands[0].qeEffect };
  }
  return { available: false, reason: 'Effect "' + def.displayNames[0] + '" not returned by qe.project.getVideoEffectByName()' };
};

TM.findQEClip = function (clip, seq) {
  var q = TM.enableQE();
  if (!q || !clip) { return null; }
  var qSeq = null;
  try { qSeq = q.project.getActiveSequence(); } catch (e0) { return null; }
  if (!qSeq || !seq) { return null; }
  var targetStart = clip.start.seconds;
  var targetName = String(clip.name || '');
  var vTracks = qSeq.numVideoTracks;
  var t, i, track, item, timeMatch = null, bestDt = 999;
  for (t = 0; t < vTracks; t++) {
    try {
      track = qSeq.getVideoTrackAt(t);
      if (!track) { continue; }
      for (i = 0; i < track.numItems; i++) {
        item = track.getItemAt(i);
        if (!item) { continue; }
        var st = (item.start && typeof item.start.secs === 'number') ? item.start.secs : (item.start && typeof item.start.seconds === 'number' ? item.start.seconds : -9999);
        var dt = Math.abs(st - targetStart);
        // Safe tolerance > 1 frame at 23.976fps (0.0417s); match exact name first, else tightest start match
        if (dt <= 0.09) {
          if (!item.name || String(item.name) === targetName || !targetName) {
            return item;
          }
          if (dt < bestDt) {
            bestDt = dt;
            timeMatch = item;
          }
        }
      }
    } catch (eTr) {}
  }
  return timeMatch;
};

TM.findEffectComps = function (clip, effectId) {
  var def = TM.EFFECT_DEFS[effectId], out = [], i, j, k;
  if (!clip || !clip.components || !def) { return out; }
  // Pass 1: language-independent matchName match
  for (i = 0; i < clip.components.numItems; i++) {
    var comp = clip.components[i];
    var mn = String(comp.matchName || '');
    for (j = 0; j < def.matchNames.length; j++) {
      if (mn && mn === def.matchNames[j]) {
        out.push({ comp: comp, index: i, displayName: String(comp.displayName || ''), matchName: mn });
        break;
      }
    }
  }
  if (out.length > 0) { return out; }
  // Pass 2: localized/English displayName fallback
  for (i = 0; i < clip.components.numItems; i++) {
    var c2 = clip.components[i];
    var dn = String(c2.displayName || '');
    for (k = 0; k < def.displayNames.length; k++) {
      if (dn === def.displayNames[k]) {
        out.push({ comp: c2, index: i, displayName: dn, matchName: String(c2.matchName || '') });
        break;
      }
    }
  }
  return out;
};

TM.ensureEffect = function (clip, seq, effectId, reuseExisting, insertedLog) {
  var def = TM.EFFECT_DEFS[effectId];
  if (!def) { throw new Error('EFFECT_UNAVAILABLE: Unknown native effect "' + effectId + '"'); }
  var existing = TM.findEffectComps(clip, effectId);
  if (reuseExisting !== false && existing.length > 0) {
    var chosen = existing[0];
    return {
      comp: chosen.comp,
      componentIndex: chosen.index,
      inserted: false,
      reused: true,
      props: TM.resolveComponentProps(chosen.comp, def.props)
    };
  }

  var candidates = TM.resolveNativeQEEffectCandidates(effectId);
  if (!candidates.length) {
    throw new Error('EFFECT_UNAVAILABLE: Effect "' + def.displayNames[0] + '" not returned by qe.project.getVideoEffectByName()');
  }
  var qeClip = TM.findQEClip(clip, seq);
  if (!qeClip || typeof qeClip.addVideoEffect !== 'function') {
    throw new Error('QE_UNAVAILABLE: Could not locate corresponding QE video track item for "' + clip.name + '"');
  }

  var beforeCount = existing.length;
  var addedOk = false;
  var chosenName = '';
  var lastErr = '';
  var lastErrCode = 'EFFECT_INSERTION_FAILED';
  var after = [];
  for (var ci = 0; ci < candidates.length; ci++) {
    var cand = candidates[ci];
    try {
      addedOk = qeClip.addVideoEffect(cand.qeEffect);
    } catch (eAdd) {
      lastErr = 'addVideoEffect("' + cand.resolvedName + '") threw ' + eAdd;
      lastErrCode = 'EFFECT_INSERTION_FAILED';
      addedOk = false;
    }
    if (addedOk === false) {
      if (!lastErr) { lastErr = 'addVideoEffect("' + cand.resolvedName + '") returned false.'; lastErrCode = 'EFFECT_INSERTION_FAILED'; }
      continue;
    }
    // Mandatory DOM verification: never assume QE insertion succeeded without reading clip.components
    after = TM.findEffectComps(clip, effectId);
    if (after.length > beforeCount) {
      chosenName = cand.resolvedName;
      break;
    }
    lastErr = 'Inserted "' + cand.resolvedName + '" via QE, but TrackItem.components count stayed ' + beforeCount;
    lastErrCode = 'EFFECT_VERIFICATION_FAILED';
  }
  if (!chosenName) {
    throw new Error(lastErrCode + ': ' + (lastErr || def.displayNames[0]));
  }
  var addedEntry = after[after.length - 1];
  TM.recordManagedEffect(clip, effectId, addedEntry.matchName);
  if (insertedLog) {
    insertedLog.push({
      clip: clip,
      effectId: effectId,
      comp: addedEntry.comp,
      componentIndex: addedEntry.index,
      displayName: addedEntry.displayName,
      matchName: addedEntry.matchName,
      qeClip: qeClip
    });
  }
  return {
    comp: addedEntry.comp,
    componentIndex: addedEntry.index,
    inserted: true,
    reused: false,
    props: TM.resolveComponentProps(addedEntry.comp, def.props)
  };
};

TM.cleanupInsertedEffects = function (insertedLog) {
  var remaining = [];
  if (!insertedLog || !insertedLog.length) { return remaining; }
  for (var i = insertedLog.length - 1; i >= 0; i--) {
    var rec = insertedLog[i];
    var removed = false;
    try {
      if (rec.qeClip && typeof rec.qeClip.removeVideoEffectAt === 'function') {
        removed = !!rec.qeClip.removeVideoEffectAt(rec.componentIndex);
      } else if (rec.comp && typeof rec.comp.remove === 'function') {
        rec.comp.remove();
        removed = true;
      }
    } catch (eRm) {}
    if (!removed) {
      // Zero out newly inserted effect params by matchName/def so visuals stay neutral in any Premiere language
      TM.resetManagedEffectComp(rec.comp, rec.effectId, null);
      remaining.push(rec.displayName || rec.effectId);
    } else if (rec.clip && rec.effectId) {
      TM.unrecordManagedEffect(rec.clip, rec.effectId);
    }
  }
  return remaining;
};

TM.getSequenceFps = function (seq) {
  try {
    if (seq && typeof seq.getSettings === 'function') {
      var st = seq.getSettings();
      if (st && st.videoFrameRate && st.videoFrameRate.seconds > 0) {
        return Math.round((1 / st.videoFrameRate.seconds) * 1000) / 1000;
      }
    }
  } catch (e) {}
  return 30;
};

TM.supportsKeyframes = function (prop) {
  if (!prop) { return false; }
  try {
    if (typeof prop.areKeyframesSupported === 'function') {
      return !!prop.areKeyframesSupported();
    }
  } catch (e) {}
  return typeof prop.setTimeVarying === 'function' && typeof prop.addKey === 'function';
};

TM.snapshotProp = function (prop, label) {
  if (!prop) { return null; }
  var snap = { label: label || '', prop: prop, wasTimeVarying: false, value: null, keys: [] };
  try {
    snap.wasTimeVarying = !!prop.isTimeVarying();
    if (snap.wasTimeVarying) {
      var ks = TM.keyTimes(prop);
      for (var i = 0; i < ks.length; i++) {
        snap.keys.push({ sec: ks[i].seconds, val: TM.cloneVal(prop.getValueAtKey(ks[i])) });
      }
    } else {
      snap.value = TM.cloneVal(prop.getValue());
    }
  } catch (e) {}
  return snap;
};

TM.rollbackSnapshots = function (snaps) {
  for (var i = snaps.length - 1; i >= 0; i--) {
    var sn = snaps[i];
    if (!sn || !sn.prop) { continue; }
    try {
      var cur = TM.keyTimes(sn.prop);
      for (var k = 0; k < cur.length; k++) { sn.prop.removeKey(cur[k], true); }
      if (sn.wasTimeVarying && sn.keys.length > 0) {
        if (!sn.prop.isTimeVarying()) { sn.prop.setTimeVarying(true); }
        for (var j = 0; j < sn.keys.length; j++) {
          var tm = TM.mkTime(sn.keys[j].sec);
          sn.prop.addKey(tm);
          sn.prop.setValueAtKey(tm, sn.keys[j].val, true);
        }
      } else {
        sn.prop.setTimeVarying(false);
        if (sn.value !== null && sn.value !== undefined) {
          sn.prop.setValue(sn.value, true);
        }
      }
    } catch (eRb) {}
  }
};

TM.clearSlot = function (prop, slot, midSec, rest) {
  var keys = TM.keyTimes(prop), i, s, removed = 0;
  if (keys.length === 0) { return 0; }
  for (i = 0; i < keys.length; i++) {
    s = keys[i].seconds;
    if (slot === 'all' || (slot === 'start' && s <= midSec) || (slot === 'end' && s > midSec)) {
      prop.removeKey(keys[i], true);
      removed++;
    }
  }
  if (TM.keyTimes(prop).length === 0) {
    prop.setTimeVarying(false);
    prop.setValue(rest, true);
  }
  return removed;
};

TM.clearWindow = function (prop, minSec, maxSec, rest) {
  var keys = TM.keyTimes(prop), i, s, removed = 0;
  if (keys.length === 0) { return 0; }
  for (i = 0; i < keys.length; i++) {
    s = keys[i].seconds;
    if (s >= minSec - 0.015 && s <= maxSec + 0.015) {
      prop.removeKey(keys[i], true);
      removed++;
    }
  }
  if (TM.keyTimes(prop).length === 0) {
    prop.setTimeVarying(false);
    prop.setValue(rest, true);
  }
  return removed;
};

TM.interpCode = function (name) {
  if (name === 'hold') { return 4; }
  if (name === 'bezier' || name === 'autoBezier' || name === 'continuous') { return 5; }
  return 0; // Linear
};

TM.valsNear = function (a, b, tol) {
  if (TM.isArr(a) && TM.isArr(b)) {
    if (a.length !== b.length) { return false; }
    for (var i = 0; i < a.length; i++) {
      if (Math.abs(Number(a[i]) - Number(b[i])) > tol) { return false; }
    }
    return true;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= tol;
  }
  return true;
};

TM.verifyPropKeys = function (prop, expectedEntries, tol) {
  if (!expectedEntries || expectedEntries.length === 0) { return { ok: true, count: 0 }; }
  var actual = TM.keyTimes(prop);
  if (actual.length < expectedEntries.length) {
    return { ok: false, reason: 'Expected >= ' + expectedEntries.length + ' keyframes, found ' + actual.length };
  }
  // Check start and end expected entries exist and match readback values
  var checks = [expectedEntries[0], expectedEntries[expectedEntries.length - 1]];
  for (var c = 0; c < checks.length; c++) {
    var target = checks[c], matched = false;
    for (var i = 0; i < actual.length; i++) {
      if (Math.abs(actual[i].seconds - target.tAbs) <= 0.025) {
        var readVal = prop.getValueAtKey(actual[i]);
        if (TM.valsNear(readVal, target.val, tol)) {
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      return { ok: false, reason: 'Key readback mismatch near ' + target.tAbs.toFixed(3) + 's' };
    }
  }
  return { ok: true, count: actual.length };
};

TM.writeScheduledKeys = function (prop, entries) {
  if (!prop.isTimeVarying()) { prop.setTimeVarying(true); }
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    var tm = TM.mkTime(e.tAbs);
    prop.addKey(tm);
    prop.setValueAtKey(tm, e.val, true);
    if (typeof prop.setInterpolationTypeAtKey === 'function') {
      try { prop.setInterpolationTypeAtKey(tm, TM.interpCode(e.interpolation), true); } catch (eInt) {}
    }
  }
};

TM.trackValueAtTime = function (list, tSec, defVal) {
  if (!list || list.length === 0) { return defVal; }
  if (tSec <= list[0].tSec) { return list[0].value; }
  for (var i = 1; i < list.length; i++) {
    if (tSec <= list[i].tSec) {
      var a = list[i - 1], b = list[i];
      if (b.tSec === a.tSec) { return b.value; }
      return a.value + (b.value - a.value) * ((tSec - a.tSec) / (b.tSec - a.tSec));
    }
  }
  return list[list.length - 1].value;
};

TM.colorHexToPremiereColor = function (hex) {
  var s = String(hex || '#FFFFFF').replace(/^#/, '');
  if (s.length === 3) {
    s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
  }
  var r = parseInt(s.slice(0, 2), 16) || 0;
  var g = parseInt(s.slice(2, 4), 16) || 0;
  var b = parseInt(s.slice(4, 6), 16) || 0;
  return [255, r, g, b];
};

TM.applyScalarEffectTrack = function (prop, trackList, inSec, tol, clampMin, clampMax, scaleVal) {
  if (!prop || !TM.supportsKeyframes(prop)) {
    throw new Error('PROPERTY_NOT_KEYFRAMEABLE: Effect property is missing or does not support keyframes.');
  }
  var entries = [];
  for (var i = 0; i < trackList.length; i++) {
    var v = Number(trackList[i].value);
    if (!isFinite(v)) {
      throw new Error('PROPERTY_VALUE_INVALID: Non-finite scalar value on effect track.');
    }
    if (scaleVal !== undefined) { v = v * scaleVal; }
    if (clampMin !== undefined && v < clampMin) { v = clampMin; }
    if (clampMax !== undefined && v > clampMax) { v = clampMax; }
    entries.push({
      tAbs: inSec + trackList[i].tSec,
      val: Number(v.toFixed(4)),
      interpolation: trackList[i].interpolation || 'linear'
    });
  }
  TM.writeScheduledKeys(prop, entries);
  var vr = TM.verifyPropKeys(prop, entries, tol || 0.5);
  if (!vr.ok) {
    throw new Error('KEYFRAME_READBACK_FAILED: ' + vr.reason);
  }
  return entries.length;
};

TM.resolveAnchorNorm = function (P, restPos, W, H) {
  var mpVal = P && P.pos ? restPos : null;
  var tpVal = null;
  try { tpVal = P && P.textPos ? P.textPos.getValue() : null; } catch (eTp) {}
  var cx = 0.5, cy = 0.5;
  if (TM.isArr(mpVal)) {
    if (Math.abs(mpVal[0]) <= 2 && Math.abs(mpVal[1]) <= 2) {
      cx = mpVal[0]; cy = mpVal[1];
    } else if (W > 0 && H > 0) {
      cx = mpVal[0] / W; cy = mpVal[1] / H;
    }
  }
  // Only add inner Text.Position if normalized strictly inside (0.01..0.99); ignore [0,0] relative zero offsets
  if (TM.isArr(tpVal) && tpVal[0] > 0.01 && tpVal[0] < 0.99 && tpVal[1] > 0.01 && tpVal[1] < 0.99) {
    cx = cx + (tpVal[0] - 0.5);
    cy = cy + (tpVal[1] - 0.5);
  }
  return [
    Math.max(0.05, Math.min(0.95, Number(cx.toFixed(4)))),
    Math.max(0.05, Math.min(0.95, Number(cy.toFixed(4))))
  ];
};

TM.applyTextDesignToClip = function (clip, plan, snapshots, verifiedProps, partialNotices) {
  var typ = plan.typography || null;
  var sp = plan.spacing || null;
  var lay = plan.layout || null;
  if (!typ && !sp && !lay) { return; }

  var tComp = TM.findComp(clip, ['AE.ADBE GraphicText', 'AE.ADBE Text', 'Text']);
  var stProp = tComp ? TM.findPropAny(tComp, ['ADBE Text Document', 'Source Text', 'Quelltext']) : null;
  if (!stProp && clip && clip.components) {
    for (var ci = 0; ci < clip.components.numItems && !stProp; ci++) {
      var candC = clip.components[ci];
      var candP = TM.findPropAny(candC, ['ADBE Text Document', 'Source Text', 'Quelltext']);
      if (candP) { tComp = candC; stProp = candP; }
    }
  }
  if (!stProp) {
    if (typ || sp) {
      partialNotices.push('Premiere clip has no accessible Text -> Source Text component for typography/spacing updates.');
    }
    return;
  }

  var parsed = null;
  try {
    var raw = stProp.getValue();
    var rawStr = (typeof raw === 'string') ? raw : String(raw);
    var candObj = JSON.parse(rawStr);
    if (candObj && typeof candObj.textEditValue === 'string') { parsed = candObj; }
  } catch (eParse) {}

  if (parsed) {
    snapshots.push(TM.snapshotProp(stProp, 'text.sourceText'));
    var changedKeys = [];
    var skippedKeys = [];
    if (typ) {
      if (typ.fontPs && typ.fontPs !== 'system') {
        if (parsed.fontEditValue !== undefined) {
          parsed.fontEditValue = typ.fontPs;
          changedKeys.push('font');
        } else {
          skippedKeys.push('font');
        }
      }
      if (typ.fontSize !== undefined) {
        if (parsed.fontSizeEditValue !== undefined) {
          parsed.fontSizeEditValue = Number(typ.fontSize);
          changedKeys.push('fontSize');
        } else {
          skippedKeys.push('fontSize');
        }
      }
      if (typ.bold !== undefined) {
        if (parsed.fauxBold !== undefined) {
          parsed.fauxBold = !!typ.bold;
          changedKeys.push('bold');
        } else {
          skippedKeys.push('bold');
        }
      }
      if (typ.italic !== undefined) {
        if (parsed.fauxItalic !== undefined) {
          parsed.fauxItalic = !!typ.italic;
          changedKeys.push('italic');
        } else {
          skippedKeys.push('italic');
        }
      }
      var targetCase = (typ.textCase !== undefined)
        ? String(typ.textCase || 'original')
        : (typ.allCaps !== undefined ? (typ.allCaps ? 'uppercase' : 'original') : '');
      if (targetCase === 'uppercase') {
        if (parsed.allCaps !== undefined) {
          parsed.allCaps = true;
          changedKeys.push('allCaps');
        } else {
          skippedKeys.push('allCaps');
        }
      } else if (targetCase !== '') {
        if (typ.allCaps !== undefined && parsed.allCaps !== undefined) {
          parsed.allCaps = !!typ.allCaps;
          changedKeys.push('allCaps');
        }
        if (targetCase !== 'original' && plan.sourceText && parsed.textEditValue !== undefined) {
          parsed.textEditValue = String(plan.sourceText);
          changedKeys.push('textCase');
        }
      }
      if (typ.color) {
        partialNotices.push('Premiere Source Text JSON does not expose fill color natively here; adjust Text Color in Essential Graphics if needed.');
      }
      if (typ.underline) {
        partialNotices.push('Underline (mode/thickness) is not exposed natively in Premiere Source Text JSON (AE / Preview only).');
      }
      if (typ.strikethrough) {
        partialNotices.push('Strikethrough is not exposed natively in Premiere Source Text JSON (Preview only).');
      }
      if (typ.strokeEnabled && Number(typ.strokeWidth) > 0) {
        partialNotices.push('Text Stroke is not exposed natively in Premiere Source Text JSON (AE / Preview only).');
      }
    }
    if (sp) {
      if (sp.letterGap !== undefined) {
        if (parsed.tracking !== undefined) {
          parsed.tracking = Math.round(Number(sp.letterGap) * 10);
          changedKeys.push('tracking');
        } else {
          skippedKeys.push('tracking');
        }
      }
      if (sp.lineHeight !== undefined) {
        if (parsed.leading !== undefined) {
          var bSize = (typ && Number(typ.fontSize)) || 64;
          parsed.leading = Math.round(bSize * Number(sp.lineHeight));
          changedKeys.push('leading');
        } else {
          skippedKeys.push('leading');
        }
      }
      if (sp.wordGap !== undefined && Math.abs(Number(sp.wordGap)) > 0.5) {
        partialNotices.push('Word Gap is not exposed natively in Premiere Source Text JSON (Preview only).');
      }
    }
    if (lay && lay.alignment) {
      if (parsed.justification !== undefined) {
        parsed.justification = (lay.alignment === 'left') ? 0 : (lay.alignment === 'right' ? 1 : 2);
        changedKeys.push('alignment');
      } else {
        skippedKeys.push('alignment');
      }
    }
    if (lay && (Number(lay.maxWordsPerLine) > 0 || lay.autoWrap)) {
      partialNotices.push('Caption Auto-Wrap / Words-per-Line is previewed in panel and used for Multi-Clip split; Premiere single Source Text line breaks are edited in Essential Graphics.');
    }
    if (lay && lay.wordHighlightEnabled) {
      partialNotices.push('Active Word Highlight fill animation is not supported natively inside a single Premiere Source Text clip (AE / Preview / MOGRT only).');
    }
    if (changedKeys.length > 0) {
      stProp.setValue(JSON.stringify(parsed), true);
      verifiedProps.push('text.' + changedKeys.join(','));
    }
    if (skippedKeys.length > 0) {
      partialNotices.push('Premiere Source Text JSON omitted writable key(s) for: ' + skippedKeys.join(', ') + '.');
    }
  } else if (typ || sp) {
    partialNotices.push('Premiere stores Source Text in opaque binary on this graphic; apply font/spacing/alignment natively in Essential Graphics if JSON fields are unexposed.');
    if (typ && typ.underline) {
      partialNotices.push('Underline (mode/thickness) is not exposed natively in Premiere Source Text (AE / Preview only).');
    }
    if (typ && typ.strikethrough) {
      partialNotices.push('Strikethrough is not exposed natively in Premiere Source Text (Preview only).');
    }
    if (typ && typ.strokeEnabled && Number(typ.strokeWidth) > 0) {
      partialNotices.push('Text Stroke is not exposed natively in Premiere Source Text (AE / Preview only).');
    }
    if (sp && sp.wordGap !== undefined && Math.abs(Number(sp.wordGap)) > 0.5) {
      partialNotices.push('Word Gap is not exposed natively in Premiere Source Text (Preview only).');
    }
  }
};

TM.applyPlanToClip = function (clip, plan, mode, W, H, seq) {
  var clipDur = clip.end.seconds - clip.start.seconds;
  var inSec = TM.TIME_BASE === 'inpoint' ? clip.inPoint.seconds : clip.start.seconds;
  var mid = inSec + clipDur / 2;
  var tr = plan.tracks || {};
  var stationaryMask = !!plan.stationaryMask;

  var P = TM.getProps(clip);
  var hasPos = !!(tr.posX || tr.posY);
  var hasScale = !!(tr.scale || tr.scaleX || tr.scaleY);
  var hasNonUniform = !!(tr.scaleX && tr.scaleY && tr.scaleX.length && tr.scaleY.length);
  var hasRot = !!tr.rotation;
  var hasOpacity = !!tr.opacity;
  var hasBlur = !!tr.blur;
  var hasDirBlur = !!tr.dirBlurLength;
  var hasCrop = !!(tr.cropTop || tr.cropBottom || tr.cropLeft || tr.cropRight);
  var hasColor = !!tr.color;
  var pluginOps = (plan.pluginOperations && plan.pluginOperations.length) ? plan.pluginOperations : [];
  var hasPluginOps = pluginOps.length > 0;
  var effectOps = (plan.effectOperations && plan.effectOperations.length) ? plan.effectOperations : [];
  var needRadialBlur = !!tr.radialBlur;
  var isKineticFlash = String(plan.presetId || '') === 'kinetic-flash';
  var needGlowShadowApprox = !isKineticFlash && !!(tr.glowIntensity || tr.highlightIntensity);
  var needBasic3d = !!(tr.tilt3d || tr.swivel3d);
  var needLinearWipe = !!tr.wipeCompletion;
  var needTurbDisplace = !!(tr.distortionAmount && !tr.glitchIntensity);
  var needPeelShadow = !!(tr.shadowOpacity || tr.shadowDistance) && !needGlowShadowApprox;
  var needStaticShadow = !!(plan.typography && plan.typography.shadowEnabled && Number(plan.typography.shadowOpacity) > 0) && !needGlowShadowApprox && !needPeelShadow;
  for (var eoi = 0; eoi < effectOps.length; eoi++) {
    if (effectOps[eoi].effectId === 'radialBlur') { needRadialBlur = true; }
    if (!isKineticFlash && effectOps[eoi].effectId === 'dropShadow' && !needPeelShadow) { needGlowShadowApprox = true; }
    if (effectOps[eoi].effectId === 'basic3d') { needBasic3d = true; }
    if (effectOps[eoi].effectId === 'linearWipe') { needLinearWipe = true; }
    if (effectOps[eoi].effectId === 'turbulentDisplace') { needTurbDisplace = true; }
  }
  if (hasPluginOps) {
    for (var poi = 0; poi < pluginOps.length; poi++) {
      var pIdChk = String(pluginOps[poi].pluginId || '');
      if (/radial|blurmotion/i.test(pIdChk)) { needRadialBlur = false; }
      if (/glow|rays|glint|lightsweep/i.test(pIdChk)) { needGlowShadowApprox = false; }
      if (/displacer|distort|glitch/i.test(pIdChk)) { needTurbDisplace = false; }
    }
  }

  // When Mask Slide Up uses Transform effect above stationary Crop, Position runs on Transform rather than intrinsic Motion
  var intrinsicPosNeeded = hasPos && !stationaryMask;
  if (intrinsicPosNeeded && (!P.pos || !TM.supportsKeyframes(P.pos))) { throw new Error('Clip "' + clip.name + '" does not expose keyframeable Position.'); }
  if (hasScale && (!P.scale || !TM.supportsKeyframes(P.scale))) { throw new Error('Clip "' + clip.name + '" does not expose keyframeable Scale.'); }
  if (hasRot && (!P.rotation || !TM.supportsKeyframes(P.rotation))) { throw new Error('Clip "' + clip.name + '" does not expose keyframeable Rotation.'); }
  if (hasOpacity && (!P.opacity || !TM.supportsKeyframes(P.opacity))) { throw new Error('Clip "' + clip.name + '" does not expose keyframeable Opacity.'); }

  var snapshots = [];
  if (P.pos && intrinsicPosNeeded) { snapshots.push(TM.snapshotProp(P.pos, 'pos')); }
  if (P.scale) { snapshots.push(TM.snapshotProp(P.scale, 'scale')); }
  if (P.scaleWidth) { snapshots.push(TM.snapshotProp(P.scaleWidth, 'scaleWidth')); }
  if (P.uniformScale) { snapshots.push(TM.snapshotProp(P.uniformScale, 'uniformScale')); }
  if (P.rotation) { snapshots.push(TM.snapshotProp(P.rotation, 'rotation')); }
  if (P.opacity) { snapshots.push(TM.snapshotProp(P.opacity, 'opacity')); }

  var insertedEffects = [];
  var partialNotices = [];
  if (isKineticFlash) {
    partialNotices.push('Per-word flash fill color and Glow are unsupported natively in Premiere Pro 2023. Applied whole-clip Opacity, Scale, and Gaussian Blur without substituting Drop Shadow; use After Effects or an AE MOGRT for per-word flash fill and Glow.');
  }
  if (plan.backgroundWord && plan.backgroundWord.text) {
    partialNotices.push('Background typography layer is preview/AE-only; Premiere Pro cannot create a new text graphic layer via ExtendScript.');
  }
  var reusedEffects = [];
  var verifiedEffects = [];
  var phaseSlot = (plan.phase === 'out') ? 'end' : ((plan.phase === 'in-out' || plan.phase === 'loop') ? 'all' : 'start');

  try {
    var rawPos = P.pos ? TM.restValue(P.pos, mid) : [0.5, 0.5];
    var coercedPos = P.pos ? (TM.coerceVec2(rawPos) || null) : [0.5, 0.5];
    var rest = {
      pos: coercedPos || rawPos,
      scale: P.scale ? TM.restValue(P.scale, mid) : 100,
      scaleWidth: P.scaleWidth ? TM.restValue(P.scaleWidth, mid) : 100,
      rotation: P.rotation ? TM.restValue(P.rotation, mid) : 0,
      opacity: P.opacity ? TM.restValue(P.opacity, mid) : 100
    };
    var layoutAppliedStaticPos = false;
    var syncLayoutPos = !plan.layout || plan.layout.syncToClip !== false;
    if (syncLayoutPos && plan.layout && (plan.layout.explicitPosition || Number(plan.layout.posX) !== 0 || Number(plan.layout.posY) !== 0)) {
      var lx = Number(plan.layout.posX) || 0;
      var ly = Number(plan.layout.posY) || 0;
      var refW = (plan.layout.refWidth && Number(plan.layout.refWidth) > 0) ? Number(plan.layout.refWidth) : 1920;
      var refH = (plan.layout.refHeight && Number(plan.layout.refHeight) > 0) ? Number(plan.layout.refHeight) : 1080;
      var nx = (plan.layout.normX !== undefined && isFinite(Number(plan.layout.normX))) ? Number(plan.layout.normX) : (lx / refW);
      var ny = (plan.layout.normY !== undefined && isFinite(Number(plan.layout.normY))) ? Number(plan.layout.normY) : (ly / refH);
      var isPxBase = (TM.isArr(rest.pos) && (Math.abs(rest.pos[0]) > 10 || Math.abs(rest.pos[1]) > 10));
      rest.pos = isPxBase
        ? [Number((W * (0.5 + nx)).toFixed(2)), Number((H * (0.5 + ny)).toFixed(2))]
        : [Number((0.5 + nx).toFixed(5)), Number((0.5 + ny).toFixed(5))];
      if (!hasPos && P.pos) {
        if (snapshots.length === 0 || snapshots[0].label !== 'pos') {
          snapshots.push(TM.snapshotProp(P.pos, 'pos'));
        }
        try {
          if (P.pos.isTimeVarying()) { P.pos.setTimeVarying(false); }
          P.pos.setValue(rest.pos, true);
          layoutAppliedStaticPos = true;
        } catch (eLp) {}
      }
    }

    if (hasPos && !TM.coerceVec2(rest.pos)) {
      throw new Error('PROPERTY_VALUE_INVALID: Position resting value on "' + P.motionCompName + '" is not a 2D coordinate vector (got ' + typeof rawPos + ': ' + String(rawPos) + ').');
    }
    if (hasScale && TM.isArr(rest.scale)) { throw new Error('PROPERTY_VALUE_INVALID: Scale resting value is unexpectedly a vector; expected scalar.'); }

    if (mode === 'replace') {
      // Remove or neutralize Tyvani-managed effects not used by the incoming preset (prevents Blur/Crop piling)
      var skipFx = {};
      if (stationaryMask) { skipFx.transform = true; skipFx.crop = true; }
      else if (hasCrop) { skipFx.crop = true; }
      if (hasBlur) { skipFx.gaussianBlur = true; }
      if (hasDirBlur && !hasPluginDirectionalBlur(pluginOps)) { skipFx.directionalBlur = true; }
      if (needRadialBlur) { skipFx.radialBlur = true; }
      if (needGlowShadowApprox || needPeelShadow || needStaticShadow) { skipFx.dropShadow = true; }
      if (needLinearWipe) { skipFx.linearWipe = true; }
      if (needBasic3d) { skipFx.basic3d = true; }
      if (needTurbDisplace) { skipFx.turbulentDisplace = true; }
      if (hasColor) { skipFx.tint = true; }
      TM.clearManagedEffects(clip, seq, skipFx, true, snapshots);
    }

    // Ensure & verify required native effects BEFORE writing keyframes (strict processing order!)
    var fxHandles = {};
    if (stationaryMask) {
      // Mask Slide Up processing order: Transform (moving text) MUST sit ABOVE Crop (stationary boundary)
      var existingCrops = TM.findEffectComps(clip, 'crop');
      var existingTransforms = TM.findEffectComps(clip, 'transform');
      if (existingTransforms.length > 0 && existingCrops.length > 0 && existingTransforms[0].index > existingCrops[0].index) {
        throw new Error('EFFECT_ORDER_CONFLICT: Existing Crop effect sits above Transform. Remove or move Transform above Crop so the clipping boundary remains stationary.');
      }
      if (existingTransforms.length === 0 && existingCrops.length > 0) {
        throw new Error('EFFECT_ORDER_CONFLICT: Existing Crop sits before a newly appended Transform would render. Remove existing Crop first so Transform -> Crop order is preserved.');
      }
      fxHandles.transform = TM.ensureEffect(clip, seq, 'transform', true, insertedEffects);
      fxHandles.crop = TM.ensureEffect(clip, seq, 'crop', true, insertedEffects);
      if (fxHandles.transform.componentIndex > fxHandles.crop.componentIndex) {
        throw new Error('EFFECT_ORDER_CONFLICT: Transform component index (' + fxHandles.transform.componentIndex + ') must precede Crop (' + fxHandles.crop.componentIndex + ').');
      }
      if (fxHandles.transform.props.position) { snapshots.push(TM.snapshotProp(fxHandles.transform.props.position, 'fx.transform.position')); }
      if (fxHandles.crop.props.bottom) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.bottom, 'fx.crop.bottom')); }
      if (fxHandles.crop.props.edgeFeather) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.edgeFeather, 'fx.crop.edgeFeather')); }
    } else if (hasCrop) {
      fxHandles.crop = TM.ensureEffect(clip, seq, 'crop', true, insertedEffects);
      if (fxHandles.crop.props.left) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.left, 'fx.crop.left')); }
      if (fxHandles.crop.props.top) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.top, 'fx.crop.top')); }
      if (fxHandles.crop.props.right) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.right, 'fx.crop.right')); }
      if (fxHandles.crop.props.bottom) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.bottom, 'fx.crop.bottom')); }
      if (fxHandles.crop.props.edgeFeather) { snapshots.push(TM.snapshotProp(fxHandles.crop.props.edgeFeather, 'fx.crop.edgeFeather')); }
    }

    if (hasBlur) {
      fxHandles.gaussianBlur = TM.ensureEffect(clip, seq, 'gaussianBlur', true, insertedEffects);
      if (fxHandles.gaussianBlur.props.blurriness) { snapshots.push(TM.snapshotProp(fxHandles.gaussianBlur.props.blurriness, 'fx.gaussianBlur.blurriness')); }
      if (fxHandles.gaussianBlur.props.repeatEdgePixels) { snapshots.push(TM.snapshotProp(fxHandles.gaussianBlur.props.repeatEdgePixels, 'fx.gaussianBlur.repeatEdgePixels')); }
    }

    if (hasDirBlur && !hasPluginDirectionalBlur(pluginOps)) {
      fxHandles.directionalBlur = TM.ensureEffect(clip, seq, 'directionalBlur', true, insertedEffects);
      if (fxHandles.directionalBlur.props.direction) { snapshots.push(TM.snapshotProp(fxHandles.directionalBlur.props.direction, 'fx.dirBlur.direction')); }
      if (fxHandles.directionalBlur.props.blurLength) { snapshots.push(TM.snapshotProp(fxHandles.directionalBlur.props.blurLength, 'fx.dirBlur.blurLength')); }
    }

    if (needRadialBlur) {
      try {
        fxHandles.radialBlur = TM.ensureEffect(clip, seq, 'radialBlur', true, insertedEffects);
        if (fxHandles.radialBlur.props.amount) { snapshots.push(TM.snapshotProp(fxHandles.radialBlur.props.amount, 'fx.radialBlur.amount')); }
      } catch (eRb) {
        partialNotices.push('Native Radial Blur unavailable in Premiere QE (' + eRb + '); zoom scale curve still applied.');
      }
    }

    if (needGlowShadowApprox || needPeelShadow || needStaticShadow) {
      try {
        fxHandles.dropShadow = TM.ensureEffect(clip, seq, 'dropShadow', true, insertedEffects);
        if (fxHandles.dropShadow.props.opacity) { snapshots.push(TM.snapshotProp(fxHandles.dropShadow.props.opacity, 'fx.dropShadow.opacity')); }
        if (fxHandles.dropShadow.props.softness) { snapshots.push(TM.snapshotProp(fxHandles.dropShadow.props.softness, 'fx.dropShadow.softness')); }
        if (fxHandles.dropShadow.props.distance) { snapshots.push(TM.snapshotProp(fxHandles.dropShadow.props.distance, 'fx.dropShadow.distance')); }
        if (fxHandles.dropShadow.props.shadowColor) { snapshots.push(TM.snapshotProp(fxHandles.dropShadow.props.shadowColor, 'fx.dropShadow.color')); }
      } catch (eDs) {
        partialNotices.push('Drop Shadow effect unavailable (' + eDs + ').');
      }
    }

    if (needLinearWipe) {
      fxHandles.linearWipe = TM.ensureEffect(clip, seq, 'linearWipe', true, insertedEffects);
      if (fxHandles.linearWipe.props.completion) { snapshots.push(TM.snapshotProp(fxHandles.linearWipe.props.completion, 'fx.lw.completion')); }
      if (fxHandles.linearWipe.props.wipeAngle) { snapshots.push(TM.snapshotProp(fxHandles.linearWipe.props.wipeAngle, 'fx.lw.angle')); }
      if (fxHandles.linearWipe.props.feather) { snapshots.push(TM.snapshotProp(fxHandles.linearWipe.props.feather, 'fx.lw.feather')); }
    }

    if (needBasic3d) {
      fxHandles.basic3d = TM.ensureEffect(clip, seq, 'basic3d', true, insertedEffects);
      if (fxHandles.basic3d.props.tilt) { snapshots.push(TM.snapshotProp(fxHandles.basic3d.props.tilt, 'fx.b3d.tilt')); }
      if (fxHandles.basic3d.props.swivel) { snapshots.push(TM.snapshotProp(fxHandles.basic3d.props.swivel, 'fx.b3d.swivel')); }
    }

    if (needTurbDisplace) {
      fxHandles.turbulentDisplace = TM.ensureEffect(clip, seq, 'turbulentDisplace', true, insertedEffects);
      if (fxHandles.turbulentDisplace.props.amount) { snapshots.push(TM.snapshotProp(fxHandles.turbulentDisplace.props.amount, 'fx.td.amount')); }
      if (fxHandles.turbulentDisplace.props.size) { snapshots.push(TM.snapshotProp(fxHandles.turbulentDisplace.props.size, 'fx.td.size')); }
    }

    for (var fk in fxHandles) {
      if (fxHandles.hasOwnProperty(fk) && fxHandles[fk] && fxHandles[fk].reused) {
        reusedEffects.push(fk);
      }
    }

    var cleared = 0;
    if (mode === 'replace') {
      if (intrinsicPosNeeded && P.pos) { cleared += TM.clearSlot(P.pos, phaseSlot, mid, rest.pos); }
      if (P.scale) { cleared += TM.clearSlot(P.scale, phaseSlot, mid, rest.scale); }
      if (P.scaleWidth) { cleared += TM.clearSlot(P.scaleWidth, phaseSlot, mid, rest.scaleWidth); }
      if (P.rotation) { cleared += TM.clearSlot(P.rotation, phaseSlot, mid, rest.rotation); }
      if (P.opacity) { cleared += TM.clearSlot(P.opacity, phaseSlot, mid, rest.opacity); }
    } else if (mode === 'replace_props') {
      if (intrinsicPosNeeded && P.pos) { cleared += TM.clearSlot(P.pos, phaseSlot, mid, rest.pos); }
      if (hasScale && P.scale) { cleared += TM.clearSlot(P.scale, phaseSlot, mid, rest.scale); }
      if (hasRot && P.rotation) { cleared += TM.clearSlot(P.rotation, phaseSlot, mid, rest.rotation); }
      if (hasOpacity && P.opacity) { cleared += TM.clearSlot(P.opacity, phaseSlot, mid, rest.opacity); }
    } else {
      var wins = (plan.plan && plan.plan.windows) ? plan.plan.windows : [{ startSec: 0, endSec: clipDur }];
      for (var wIdx = 0; wIdx < wins.length; wIdx++) {
        var wMin = inSec + wins[wIdx].startSec;
        var wMax = inSec + wins[wIdx].endSec;
        if (intrinsicPosNeeded && P.pos) { cleared += TM.clearWindow(P.pos, wMin, wMax, rest.pos); }
        if (hasScale && P.scale) { cleared += TM.clearWindow(P.scale, wMin, wMax, rest.scale); }
        if (hasRot && P.rotation) { cleared += TM.clearWindow(P.rotation, wMin, wMax, rest.rotation); }
        if (hasOpacity && P.opacity) { cleared += TM.clearWindow(P.opacity, wMin, wMax, rest.opacity); }
      }
    }

    var verifiedProps = [];
    var totalKeysWritten = 0;
    if (layoutAppliedStaticPos) { verifiedProps.push('layout.position'); }
    TM.applyTextDesignToClip(clip, plan, snapshots, verifiedProps, partialNotices);

    if (hasPos) {
      var targetPosProp = stationaryMask ? fxHandles.transform.props.position : P.pos;
      if (!targetPosProp || !TM.supportsKeyframes(targetPosProp)) {
        throw new Error('PROPERTY_UNAVAILABLE: Target Position property (' + (stationaryMask ? 'Transform' : P.motionCompName) + ') not available or not keyframeable.');
      }
      var base = stationaryMask ? TM.restValue(targetPosProp, mid) : rest.pos;
      var units = (TM.isArr(base) && (Math.abs(base[0]) > 10 || Math.abs(base[1]) > 10)) ? 'px' : 'norm';
      if (stationaryMask && mode === 'replace') {
        cleared += TM.clearSlot(targetPosProp, phaseSlot, mid, base);
      }
      var pxList = tr.posX || [];
      var pyList = tr.posY || [];
      var tMap = {}, tArr = [], i;
      for (i = 0; i < pxList.length; i++) { tMap[String(pxList[i].tSec)] = pxList[i]; }
      for (i = 0; i < pyList.length; i++) { if (!tMap[String(pyList[i].tSec)]) { tMap[String(pyList[i].tSec)] = pyList[i]; } }
      for (var tk in tMap) { if (tMap.hasOwnProperty(tk)) { tArr.push(tMap[tk]); } }
      tArr.sort(function (a, b) { return a.tSec - b.tSec; });

      var posEntries = [];
      for (i = 0; i < tArr.length; i++) {
        var ts = tArr[i].tSec;
        var ox = TM.trackValueAtTime(pxList, ts, 0);
        var oy = TM.trackValueAtTime(pyList, ts, 0);
        var pVal = (units === 'px') ? [base[0] + ox, base[1] + oy] : [base[0] + ox / W, base[1] + oy / H];
        posEntries.push({ tAbs: inSec + ts, val: pVal, interpolation: tArr[i].interpolation || 'linear' });
      }
      TM.writeScheduledKeys(targetPosProp, posEntries);
      var pv = TM.verifyPropKeys(targetPosProp, posEntries, units === 'px' ? 1.0 : 0.01);
      if (!pv.ok) { throw new Error('KEYFRAME_READBACK_FAILED: Position verification failed: ' + pv.reason); }
      verifiedProps.push(stationaryMask ? 'transform.position' : 'position');
      totalKeysWritten += posEntries.length;
    }

    if (stationaryMask && fxHandles.crop) {
      var botProp = fxHandles.crop.props.bottom;
      if (!botProp) { throw new Error('PROPERTY_UNAVAILABLE: Crop.Bottom not found on inserted Crop component.'); }
      var cyAnchor = TM.resolveAnchorNorm(P, rest.pos, W, H)[1];
      var bPct = (plan.maskMeta && plan.maskMeta.boundaryPct !== null && isFinite(plan.maskMeta.boundaryPct))
        ? Math.max(0, Math.min(92, plan.maskMeta.boundaryPct))
        : Math.max(5, Math.min(88, Math.round((1 - (cyAnchor + 0.06)) * 100)));
      try { if (botProp.isTimeVarying()) { botProp.setTimeVarying(false); } } catch (eBt) {}
      botProp.setValue(bPct, true);
      if (Math.abs(Number(botProp.getValue()) - bPct) > 0.5) {
        throw new Error('KEYFRAME_READBACK_FAILED: Stationary Crop.Bottom verification failed.');
      }
      if (fxHandles.crop.props.edgeFeather && plan.maskMeta && isFinite(plan.maskMeta.feather)) {
        try { fxHandles.crop.props.edgeFeather.setValue(plan.maskMeta.feather, true); } catch (eFt) {}
      }
      verifiedEffects.push('crop');
      verifiedProps.push('crop.bottom(stationary=' + bPct + '%)');
    }

    if (hasCrop && fxHandles.crop) {
      var cropSides = [
        { track: tr.cropTop, prop: fxHandles.crop.props.top, name: 'crop.top' },
        { track: tr.cropBottom, prop: fxHandles.crop.props.bottom, name: 'crop.bottom' },
        { track: tr.cropLeft, prop: fxHandles.crop.props.left, name: 'crop.left' },
        { track: tr.cropRight, prop: fxHandles.crop.props.right, name: 'crop.right' }
      ];
      for (var cs = 0; cs < cropSides.length; cs++) {
        var side = cropSides[cs];
        if (!side.track) { continue; }
        if (!side.prop) { throw new Error('PROPERTY_UNAVAILABLE: Missing ' + side.name + ' on Crop component.'); }
        var restSide = TM.restValue(side.prop, mid);
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(side.prop, phaseSlot, mid, restSide); }
        totalKeysWritten += TM.applyScalarEffectTrack(side.prop, side.track, inSec, 0.5, 0, 100);
        verifiedProps.push(side.name);
      }
      if (tr.cropFeather && fxHandles.crop.props.edgeFeather) {
        var fVal = Number(tr.cropFeather[0].value) || 0;
        try { fxHandles.crop.props.edgeFeather.setValue(Math.max(0, Math.min(200, fVal)), true); } catch (eCf) {}
      }
      verifiedEffects.push('crop');
    }

    if (hasBlur && fxHandles.gaussianBlur) {
      var blurProp = fxHandles.gaussianBlur.props.blurriness;
      if (!blurProp) { throw new Error('PROPERTY_UNAVAILABLE: Gaussian Blur Blurriness property not resolved.'); }
      if (fxHandles.gaussianBlur.props.repeatEdgePixels) {
        try { fxHandles.gaussianBlur.props.repeatEdgePixels.setValue(1, true); } catch (eRe) {}
      }
      var restBlur = TM.restValue(blurProp, mid);
      if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(blurProp, phaseSlot, mid, restBlur); }
      totalKeysWritten += TM.applyScalarEffectTrack(blurProp, tr.blur, inSec, 0.75, 0, 3000);
      verifiedEffects.push('gaussianBlur');
      verifiedProps.push('gaussianBlur.blurriness');
    }

    if (needRadialBlur && fxHandles.radialBlur && tr.radialBlur) {
      var rbAmt = fxHandles.radialBlur.props.amount;
      if (rbAmt) {
        var restRb = TM.restValue(rbAmt, mid);
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(rbAmt, phaseSlot, mid, restRb); }
        totalKeysWritten += TM.applyScalarEffectTrack(rbAmt, tr.radialBlur, inSec, 1.0, 0, 100);
        verifiedEffects.push('radialBlur');
        verifiedProps.push('radialBlur.amount');
      }
    }

    if (needGlowShadowApprox && fxHandles.dropShadow) {
      var dsProps = fxHandles.dropShadow.props;
      var glowSrcTrack = tr.glowIntensity || tr.highlightIntensity;
      if (dsProps.distance) { try { dsProps.distance.setValue(0, true); } catch (eD0) {} }
      if (dsProps.shadowColor && tr.glowColor && tr.glowColor.length) {
        var gHex = String(tr.glowColor[0].hex || tr.glowColor[0].v || '#38BDF8');
        var gRgba = TM.colorHexToPremiereColor(gHex);
        try {
          if (typeof dsProps.shadowColor.setColorValue === 'function') { dsProps.shadowColor.setColorValue(gRgba[0], gRgba[1], gRgba[2], gRgba[3], true); }
        } catch (eGc) {}
      }
      if (dsProps.opacity && glowSrcTrack) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(dsProps.opacity, phaseSlot, mid, TM.restValue(dsProps.opacity, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(dsProps.opacity, glowSrcTrack, inSec, 1.0, 0, 100);
      }
      if (dsProps.softness && tr.glowRadius) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(dsProps.softness, phaseSlot, mid, TM.restValue(dsProps.softness, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(dsProps.softness, tr.glowRadius, inSec, 1.0, 0, 250);
      }
      verifiedEffects.push('dropShadow(glow-approx)');
      verifiedProps.push('dropShadow.glowApprox');
      partialNotices.push('Premiere native glow approximated using Drop Shadow (distance=0, radial softness); Sapphire S_Glow / Continuum BCC Glow recommended for full bloom.');
    }

    if (needPeelShadow && fxHandles.dropShadow) {
      var pDs = fxHandles.dropShadow.props;
      if (pDs.opacity && tr.shadowOpacity) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(pDs.opacity, phaseSlot, mid, TM.restValue(pDs.opacity, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(pDs.opacity, tr.shadowOpacity, inSec, 1.0, 0, 100);
      }
      if (pDs.distance && tr.shadowDistance) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(pDs.distance, phaseSlot, mid, TM.restValue(pDs.distance, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(pDs.distance, tr.shadowDistance, inSec, 1.0, 0, 500);
      }
      if (pDs.softness && tr.shadowSoftness) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(pDs.softness, phaseSlot, mid, TM.restValue(pDs.softness, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(pDs.softness, tr.shadowSoftness, inSec, 1.0, 0, 250);
      }
      verifiedEffects.push('dropShadow');
      verifiedProps.push('dropShadow.peel');
    } else if (needStaticShadow && fxHandles.dropShadow && plan.typography) {
      var sDs = fxHandles.dropShadow.props;
      var stTyp = plan.typography;
      if (sDs.shadowColor && stTyp.shadowColor) {
        var shRgba = TM.colorHexToPremiereColor(String(stTyp.shadowColor));
        try {
          if (typeof sDs.shadowColor.setColorValue === 'function') {
            sDs.shadowColor.setColorValue(shRgba[0], shRgba[1], shRgba[2], shRgba[3], true);
          }
        } catch (eShC) {}
      }
      if (sDs.opacity && stTyp.shadowOpacity !== undefined) {
        try {
          if (sDs.opacity.isTimeVarying()) { sDs.opacity.setTimeVarying(false); }
          sDs.opacity.setValue(Math.max(0, Math.min(100, Number(stTyp.shadowOpacity))), true);
        } catch (eShO) {}
      }
      if (sDs.distance && stTyp.shadowDistance !== undefined) {
        try {
          if (sDs.distance.isTimeVarying()) { sDs.distance.setTimeVarying(false); }
          sDs.distance.setValue(Math.max(0, Math.min(500, Number(stTyp.shadowDistance))), true);
        } catch (eShD) {}
      }
      if (sDs.softness && stTyp.shadowSoftness !== undefined) {
        try {
          if (sDs.softness.isTimeVarying()) { sDs.softness.setTimeVarying(false); }
          sDs.softness.setValue(Math.max(0, Math.min(250, Number(stTyp.shadowSoftness))), true);
        } catch (eShS) {}
      }
      verifiedEffects.push('dropShadow');
      verifiedProps.push('dropShadow.static');
    } else if (plan.typography && plan.typography.shadowEnabled && needGlowShadowApprox) {
      partialNotices.push('Drop Shadow slot was used for native glow approximation on this preset.');
    }

    if (needLinearWipe && fxHandles.linearWipe && tr.wipeCompletion) {
      var lwP = fxHandles.linearWipe.props;
      if (!lwP.completion) { throw new Error('PROPERTY_UNAVAILABLE: Linear Wipe Completion not found.'); }
      if (lwP.wipeAngle && tr.wipeAngle && tr.wipeAngle.length) {
        try { if (lwP.wipeAngle.isTimeVarying()) { lwP.wipeAngle.setTimeVarying(false); } lwP.wipeAngle.setValue(Number(tr.wipeAngle[0].value), true); } catch (eWa) {}
      }
      if (lwP.feather && tr.wipeFeather && tr.wipeFeather.length) {
        try { if (lwP.feather.isTimeVarying()) { lwP.feather.setTimeVarying(false); } lwP.feather.setValue(Math.max(0, Number(tr.wipeFeather[0].value)), true); } catch (eWf) {}
      }
      if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(lwP.completion, phaseSlot, mid, TM.restValue(lwP.completion, mid)); }
      totalKeysWritten += TM.applyScalarEffectTrack(lwP.completion, tr.wipeCompletion, inSec, 1.0, 0, 100);
      verifiedEffects.push('linearWipe');
      verifiedProps.push('linearWipe.completion');
    }

    if (needBasic3d && fxHandles.basic3d) {
      var b3Props = fxHandles.basic3d.props;
      if (tr.tilt3d && b3Props.tilt) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(b3Props.tilt, phaseSlot, mid, TM.restValue(b3Props.tilt, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(b3Props.tilt, tr.tilt3d, inSec, 1.0, -32768, 32768);
        verifiedProps.push('basic3d.tilt(simulated3d)');
      }
      if (tr.swivel3d && b3Props.swivel) {
        if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(b3Props.swivel, phaseSlot, mid, TM.restValue(b3Props.swivel, mid)); }
        totalKeysWritten += TM.applyScalarEffectTrack(b3Props.swivel, tr.swivel3d, inSec, 1.0, -32768, 32768);
        verifiedProps.push('basic3d.swivel(simulated3d)');
      }
      verifiedEffects.push('basic3d');
      partialNotices.push('Basic 3D executes simulated 3D perspective on flat Premiere clips.');
    }

    if (needTurbDisplace && fxHandles.turbulentDisplace && tr.distortionAmount) {
      var tdP = fxHandles.turbulentDisplace.props;
      if (!tdP.amount) { throw new Error('PROPERTY_UNAVAILABLE: Turbulent Displace Amount not found.'); }
      if (tdP.size) { try { if (tdP.size.isTimeVarying()) { tdP.size.setTimeVarying(false); } tdP.size.setValue(85, true); } catch (eTs) {} }
      if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(tdP.amount, phaseSlot, mid, TM.restValue(tdP.amount, mid)); }
      totalKeysWritten += TM.applyScalarEffectTrack(tdP.amount, tr.distortionAmount, inSec, 1.0, 0, 1000);
      verifiedEffects.push('turbulentDisplace');
      verifiedProps.push('turbulentDisplace.amount');
    }

    if (hasPluginOps) {
      totalKeysWritten += TM.applyPluginOperations(clip, seq, pluginOps, inSec, mode, phaseSlot, snapshots, insertedEffects, verifiedEffects, verifiedProps, partialNotices);
    }

    if (hasDirBlur && fxHandles.directionalBlur) {
      var dLenProp = fxHandles.directionalBlur.props.blurLength;
      var dAngProp = fxHandles.directionalBlur.props.direction;
      if (!dLenProp) { throw new Error('PROPERTY_UNAVAILABLE: Directional Blur Length property not resolved.'); }
      var restDlen = TM.restValue(dLenProp, mid);
      if (mode === 'replace' || mode === 'replace_props') { cleared += TM.clearSlot(dLenProp, phaseSlot, mid, restDlen); }
      if (dAngProp && tr.dirBlurAngle && tr.dirBlurAngle.length) {
        try {
          if (dAngProp.isTimeVarying()) { dAngProp.setTimeVarying(false); }
          dAngProp.setValue(Number(tr.dirBlurAngle[0].value), true);
        } catch (eAng) {}
      }
      totalKeysWritten += TM.applyScalarEffectTrack(dLenProp, tr.dirBlurLength, inSec, 1.0, 0, 1000);
      verifiedEffects.push('directionalBlur');
      verifiedProps.push('directionalBlur.blurLength');
    }

    if (hasColor) {
      // Premiere Source Text color is NOT natively keyframeable via ComponentParam.
      // Only use Tint as an honest approximation when endColor is white (#FFFFFF) and Tint is available in QE.
      var endHex = String(tr.color[tr.color.length - 1].hex || tr.color[tr.color.length - 1].v || '#FFFFFF').toUpperCase();
      var startHex = String(tr.color[0].hex || tr.color[0].v || '#2563EB').toUpperCase();
      var colorAppliedViaTint = false;
      if (endHex === '#FFFFFF') {
        try {
          var tintHandle = TM.ensureEffect(clip, seq, 'tint', true, insertedEffects);
          if (tintHandle && tintHandle.props.mapWhiteTo && tintHandle.props.amountToTint) {
            snapshots.push(TM.snapshotProp(tintHandle.props.mapWhiteTo, 'fx.tint.mapWhiteTo'));
            snapshots.push(TM.snapshotProp(tintHandle.props.amountToTint, 'fx.tint.amountToTint'));
            var rgbaC = TM.colorHexToPremiereColor(startHex);
            if (typeof tintHandle.props.mapWhiteTo.setColorValue === 'function') {
              tintHandle.props.mapWhiteTo.setColorValue(rgbaC[0], rgbaC[1], rgbaC[2], rgbaC[3], true);
            } else {
              tintHandle.props.mapWhiteTo.setValue(rgbaC, true);
            }
            var tintAmtTrack = (plan.phase === 'out')
              ? [{ tSec: tr.color[0].tSec, value: 0, interpolation: 'linear' }, { tSec: tr.color[tr.color.length - 1].tSec, value: 100, interpolation: 'linear' }]
              : [{ tSec: tr.color[0].tSec, value: 100, interpolation: 'linear' }, { tSec: tr.color[tr.color.length - 1].tSec, value: 0, interpolation: 'linear' }];
            totalKeysWritten += TM.applyScalarEffectTrack(tintHandle.props.amountToTint, tintAmtTrack, inSec, 1.0, 0, 100);
            colorAppliedViaTint = true;
            verifiedEffects.push('tint(approx)');
            verifiedProps.push('tint.amountToTint(approx)');
            partialNotices.push('Color approximated via Tint (Map White To=' + startHex + '); arbitrary Source Text fill color is unsupported natively in Premiere Pro.');
          }
        } catch (eTint) {
          partialNotices.push('Native fill color unavailable in Premiere Pro (' + eTint + '); applied blur, position, and opacity natively.');
        }
      } else {
        partialNotices.push('Native fill color transition (' + startHex + ' -> ' + endHex + ') is unavailable in Premiere Pro Source Text; applied blur, position, and opacity.');
      }
      if (!colorAppliedViaTint && partialNotices.length === 0) {
        partialNotices.push('Color transition is unavailable in Premiere Pro; applied blur, position, and opacity.');
      }
    }

    if (hasScale) {
      var sTrack = tr.scale || tr.scaleY || tr.scaleX;
      var scEntries = [];
      for (var si = 0; si < sTrack.length; si++) {
        scEntries.push({
          tAbs: inSec + sTrack[si].tSec,
          val: Number((rest.scale * (sTrack[si].value / 100)).toFixed(4)),
          interpolation: sTrack[si].interpolation || 'linear'
        });
      }
      TM.writeScheduledKeys(P.scale, scEntries);
      var sv = TM.verifyPropKeys(P.scale, scEntries, 0.25);
      if (!sv.ok) { throw new Error('Scale verification failed: ' + sv.reason); }
      verifiedProps.push('scale');
      totalKeysWritten += scEntries.length;

      if (hasNonUniform && P.scaleWidth && P.uniformScale) {
        try {
          var differs = false;
          for (var nu = 0; nu < tr.scaleX.length; nu++) {
            if (Math.abs(tr.scaleX[nu].value - TM.trackValueAtTime(tr.scaleY, tr.scaleX[nu].tSec, tr.scaleX[nu].value)) > 0.5) {
              differs = true; break;
            }
          }
          if (differs) {
            P.uniformScale.setValue(false, true);
            var swEntries = [];
            for (var wi = 0; wi < tr.scaleX.length; wi++) {
              swEntries.push({
                tAbs: inSec + tr.scaleX[wi].tSec,
                val: Number((rest.scaleWidth * (tr.scaleX[wi].value / 100)).toFixed(4)),
                interpolation: tr.scaleX[wi].interpolation || 'linear'
              });
            }
            TM.writeScheduledKeys(P.scaleWidth, swEntries);
            var swv = TM.verifyPropKeys(P.scaleWidth, swEntries, 0.25);
            if (swv.ok) { verifiedProps.push('scaleWidth'); totalKeysWritten += swEntries.length; }
          }
        } catch (eNu) {}
      }
    }

    if (hasRot) {
      var rEntries = [];
      for (var ri = 0; ri < tr.rotation.length; ri++) {
        rEntries.push({
          tAbs: inSec + tr.rotation[ri].tSec,
          val: Number((rest.rotation + tr.rotation[ri].value).toFixed(4)),
          interpolation: tr.rotation[ri].interpolation || 'linear'
        });
      }
      TM.writeScheduledKeys(P.rotation, rEntries);
      var rv = TM.verifyPropKeys(P.rotation, rEntries, 0.25);
      if (!rv.ok) { throw new Error('Rotation verification failed: ' + rv.reason); }
      verifiedProps.push('rotation');
      totalKeysWritten += rEntries.length;
    }

    if (hasOpacity) {
      var oEntries = [];
      for (var oi = 0; oi < tr.opacity.length; oi++) {
        var oScaled = (rest.opacity / 100) * tr.opacity[oi].value;
        oEntries.push({
          tAbs: inSec + tr.opacity[oi].tSec,
          val: Math.max(0, Math.min(100, Number(oScaled.toFixed(4)))),
          interpolation: tr.opacity[oi].interpolation || 'linear'
        });
      }
      TM.writeScheduledKeys(P.opacity, oEntries);
      var ov = TM.verifyPropKeys(P.opacity, oEntries, 0.5);
      if (!ov.ok) { throw new Error('Opacity verification failed: ' + ov.reason); }
      verifiedProps.push('opacity');
      totalKeysWritten += oEntries.length;
    }

    if (plan.motionBlur && plan.motionBlur.enabled) {
      var mbAngle = isFinite(Number(plan.motionBlur.shutterAngle)) ? Math.round(Number(plan.motionBlur.shutterAngle)) : 180;
      partialNotices.push('Motion Blur (shutter angle ' + mbAngle + '°) is AE / Preview only; Premiere native Motion does not expose comp shutter angle. Enable manually via Transform effect if desired.');
    }

    var clipIdKey = TM.clipKey(clip);
    if (clipIdKey) {
      var prevManaged = (mode === 'replace' || !TM.managedPropsByClip[clipIdKey]) ? {} : TM.managedPropsByClip[clipIdKey];
      var nextManaged = {};
      var mpk;
      for (mpk in prevManaged) {
        if (prevManaged.hasOwnProperty(mpk)) { nextManaged[mpk] = true; }
      }
      for (var vpi = 0; vpi < verifiedProps.length; vpi++) {
        var vpn = verifiedProps[vpi];
        if (vpn === 'position') { nextManaged.pos = true; }
        else if (vpn === 'scale') { nextManaged.scale = true; }
        else if (vpn === 'scaleWidth') { nextManaged.scaleWidth = true; }
        else if (vpn === 'rotation') { nextManaged.rotation = true; }
        else if (vpn === 'opacity') { nextManaged.opacity = true; }
      }
      TM.managedPropsByClip[clipIdKey] = nextManaged;
    }

    if (mode === 'replace') {
      var postFxRes = TM.clearManagedEffects(clip, seq, skipFx, true, null);
      if (postFxRes && postFxRes.removedCount > 0) {
        cleared += postFxRes.removedCount;
      }
    }

    return {
      clip: tmClean(clip.name),
      clipType: P.clipType,
      transformComponent: P.motionCompName,
      transformMatchName: P.motionMatchName || '',
      motionFallbackUsed: !!P.motionFallbackUsed,
      mode: mode,
      phase: plan.phase,
      timeBase: TM.TIME_BASE,
      animated: verifiedProps,
      effectsApplied: verifiedEffects,
      reusedEffects: reusedEffects,
      partialNotices: partialNotices,
      keyframeCount: totalKeysWritten,
      removedKeys: cleared,
      inPointSec: inSec,
      startSec: clip.start.seconds,
      endSec: clip.end.seconds,
      durationSec: clipDur,
      verified: true
    };
  } catch (errApply) {
    TM.rollbackSnapshots(snapshots);
    var remFx = TM.cleanupInsertedEffects(insertedEffects);
    var rbNote = remFx.length
      ? (' Incomplete rollback: keyframes/values restored, but inserted effect(s) [' + remFx.join(', ') + '] could not be removed automatically via Premiere DOM (parameters zeroed).')
      : ' All changes rolled back cleanly.';
    throw new Error(String(errApply) + rbNote);
  }
};

// Backwards-compatible legacy track applier (delegates to unified writer logic)
TM.writeKeys = function (prop, pts, easeName, t0, dur, makeValue) {
  var eKey = TM.normEase(easeName);
  var easeFn = TM.ease[eKey] || TM.ease.linear;
  var segs = (eKey === 'linear' && pts.length <= 2) ? 1 : TM.EASE_SAMPLES - 1;
  if (!prop.isTimeVarying()) { prop.setTimeVarying(true); }
  for (var i = 0; i <= segs; i++) {
    var p = i / segs;
    var tm = TM.mkTime(t0 + p * dur);
    prop.addKey(tm);
    prop.setValueAtKey(tm, makeValue(TM.valueAt(pts, easeFn(p))), true);
  }
};

TM.applyToClip = function (clip, preset, dur, mode, W, H) {
  var clipDur = clip.end.seconds - clip.start.seconds;
  var slot = (preset.anchor === 'end') ? 'end' : (preset.anchor === 'loop' ? 'all' : 'start');
  var startAfter = Math.max(0, Number(preset.startAfter) || 0);
  if (slot !== 'all' && dur > clipDur / 2) { dur = clipDur / 2; }
  if (slot === 'all' && dur > clipDur) { dur = clipDur; }
  var inSec = TM.TIME_BASE === 'inpoint' ? clip.inPoint.seconds : 0;
  var mid = inSec + clipDur / 2;
  var t0 = (slot === 'end') ? Math.max(inSec, inSec + clipDur - dur - startAfter) : Math.min(inSec + clipDur - dur, inSec + startAfter);
  var tr = preset.tracks || {};
  var f = Math.min(W, H) / TM.REF;

  var P = TM.getProps(clip);
  var touch = { pos: !!(tr.posX || tr.posY), scale: !!tr.scale, rotation: !!tr.rotation, opacity: !!tr.opacity };
  var name;
  for (name in touch) {
    if (touch[name] && !P[name]) { throw new Error('This clip has no "' + name + '" property'); }
  }
  var rest = {};
  for (name in P) {
    if (P[name] && typeof P[name].getValue === 'function') { rest[name] = TM.restValue(P[name], mid); }
  }
  var cleared = 0;
  for (name in P) {
    if (P[name] && typeof P[name].getKeys === 'function' && (mode === 'replace' || touch[name])) {
      cleared += TM.clearSlot(P[name], slot, mid, rest[name]);
    }
  }
  var used = [], easeName = preset.ease || preset.easing || 'easeOut';
  if (touch.pos) {
    var base = rest.pos;
    var units = (Math.abs(base[0]) > 10 || Math.abs(base[1]) > 10) ? 'px' : 'norm';
    var px = tr.posX || [{ t: 0, v: 0 }, { t: 1, v: 0 }];
    var py = tr.posY || [{ t: 0, v: 0 }, { t: 1, v: 0 }];
    var eKey = TM.normEase(easeName);
    var easeFn = TM.ease[eKey] || TM.ease.linear;
    var segs = (eKey === 'linear' && px.length <= 2 && py.length <= 2) ? 1 : TM.EASE_SAMPLES - 1;
    if (!P.pos.isTimeVarying()) { P.pos.setTimeVarying(true); }
    for (var i = 0; i <= segs; i++) {
      var p = i / segs;
      var ox = TM.valueAt(px, easeFn(p)) * f;
      var oy = TM.valueAt(py, easeFn(p)) * f;
      var v = (units === 'px') ? [base[0] + ox, base[1] + oy] : [base[0] + ox / W, base[1] + oy / H];
      var tm = TM.mkTime(t0 + p * dur);
      P.pos.addKey(tm);
      P.pos.setValueAtKey(tm, v, true);
    }
    used.push('position');
  }
  if (touch.scale) {
    TM.writeKeys(P.scale, tr.scale, easeName, t0, dur, function (v) { return rest.scale * v / 100; });
    used.push('scale');
  }
  if (touch.rotation) {
    TM.writeKeys(P.rotation, tr.rotation, easeName, t0, dur, function (v) { return rest.rotation + v; });
    used.push('rotation');
  }
  if (touch.opacity) {
    TM.writeKeys(P.opacity, tr.opacity, easeName, t0, dur, function (v) { return v; });
    used.push('opacity');
  }
  return { clip: clip.name, slot: slot, mode: mode, animated: used, removedKeys: cleared, startSec: t0, durationSec: dur };
};

TM.selection = function () {
  var seq = app.project ? app.project.activeSequence : null;
  if (!seq) { throw new Error('No active sequence. Open a sequence first.'); }
  return { seq: seq, sel: seq.getSelection() };
};

TM.readText = function (clip) {
  var comp = TM.findComp(clip, ['AE.ADBE GraphicText', 'AE.ADBE Text', 'Text']);
  var prop = TM.findPropAny(comp, ['ADBE Text Document', 'Source Text', 'Quelltext']);
  if (!prop && clip && clip.components) {
    for (var ci = 0; ci < clip.components.numItems && !prop; ci++) {
      var candC = clip.components[ci];
      var candP = TM.findPropAny(candC, ['ADBE Text Document', 'Source Text', 'Quelltext']);
      if (candP) { comp = candC; prop = candP; }
    }
  }
  if (!prop) { return { found: false, readable: false, text: '', componentName: '' }; }
  var v, s, i, text = '', run = '', best = '', c, readable = false, fromJson = false;
  try { v = prop.getValue(); } catch (e) { return { found: true, readable: false, text: '', componentName: comp ? String(comp.displayName || '') : '', error: String(e) }; }
  s = (typeof v === 'string') ? v : String(v);
  try {
    var o = JSON.parse(s);
    if (o && typeof o.textEditValue === 'string') { text = o.textEditValue; fromJson = true; readable = true; }
  } catch (e2) {}
  if (!fromJson) {
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c >= 32 && c !== 127 && !(c >= 128 && c < 160)) { run += s.charAt(i); }
      else { if (run.length > best.length) { best = run; } run = ''; }
    }
    if (run.length > best.length) { best = run; }
    text = best;
    readable = (best.length >= 2 && best.length >= s.length * 0.5);
  }
  return { found: true, readable: readable, text: readable ? text : '', componentName: comp ? String(comp.displayName || '') : '' };
};

TM.libraryPath = function () {
  var base = new Folder(Folder.myDocuments.fsName + '/TextMotion');
  if (!base.exists) { base.create(); }
  var tpl = new Folder(base.fsName + '/Templates');
  if (!tpl.exists) { tpl.create(); }
  return tpl.fsName.replace(/\\/g, '/');
};

function tmGetLibraryPath() {
  try { return tmOk({ path: TM.libraryPath() }); }
  catch (e) { return tmErr(e, 'LIB_PATH_FAILED'); }
}

function tmGetRuntimeInfo() {
  try {
    var seq = app.project ? app.project.activeSequence : null;
    return tmOk({
      host: 'PPRO',
      version: String(app.version || 'unknown'),
      sequence: seq ? tmClean(seq.name) : '',
      frame: seq ? [seq.frameSizeHorizontal, seq.frameSizeVertical] : null,
      fps: seq ? TM.getSequenceFps(seq) : 30,
      libraryPath: TM.libraryPath(),
      bridge: true
    });
  } catch (e) { return tmErr('Premiere host bridge failed: ' + e, 'BRIDGE_FAILED'); }
}

function tmGetSelection() {
  try {
    var s = TM.selection();
    var frame = [s.seq.frameSizeHorizontal, s.seq.frameSizeVertical];
    var fps = TM.getSequenceFps(s.seq);
    var sel = s.sel || [];
    var videoClips = 0, i, firstClip = null, clipsMeta = [];
    for (i = 0; i < sel.length; i++) {
      if (sel[i] && sel[i].mediaType !== 'Audio') {
        var cls = TM.classifyClip(sel[i]);
        if (!firstClip) { firstClip = sel[i]; }
        var clipAnc = [0.5, 0.5];
        try {
          if (videoClips < 50) {
            var clipP = TM.getProps(sel[i]);
            var clipMp = clipP.pos ? clipP.pos.getValue() : null;
            clipAnc = TM.resolveAnchorNorm(clipP, clipMp, frame[0], frame[1]);
          }
        } catch (eCa) {}
        var clipTxtObj = (videoClips < 50) ? TM.readText(sel[i]) : { readable: false, text: '' };
        videoClips++;
        clipsMeta.push({
          name: tmClean(sel[i].name),
          clipType: cls.clipType,
          hasVectorMotion: cls.hasVectorMotion,
          isMOGRT: cls.isMOGRT,
          durationSec: Number((sel[i].end.seconds - sel[i].start.seconds).toFixed(4)),
          inPointSec: Number(sel[i].inPoint.seconds.toFixed(4)),
          startSec: Number(sel[i].start.seconds.toFixed(4)),
          sourceText: clipTxtObj.readable ? clipTxtObj.text : '',
          textAnchorNorm: clipAnc,
          _textObj: clipTxtObj
        });
      }
    }
    if (videoClips === 0) {
      return tmOk({ selected: sel.length, graphics: 0, frame: frame, fps: fps, clips: [] });
    }
    var firstCls = TM.classifyClip(firstClip);
    var firstMeta = clipsMeta[0];
    var anchorNorm = firstMeta.textAnchorNorm || [0.5, 0.5];
    var firstText = firstMeta._textObj || TM.readText(firstClip);
    for (i = 0; i < clipsMeta.length; i++) { delete clipsMeta[i]._textObj; }
    return tmOk({
      selected: sel.length,
      graphics: videoClips,
      clip: tmClean(firstClip.name),
      clipType: firstCls.clipType,
      hasVectorMotion: firstCls.hasVectorMotion,
      isMOGRT: firstCls.isMOGRT,
      durationSec: Number((firstClip.end.seconds - firstClip.start.seconds).toFixed(4)),
      inPointSec: Number(firstClip.inPoint.seconds.toFixed(4)),
      startSec: Number(firstClip.start.seconds.toFixed(4)),
      frame: frame,
      fps: fps,
      textAnchorNorm: anchorNorm,
      text: firstText,
      clips: clipsMeta
    });
  } catch (e) { return tmErr(e, 'SELECTION_FAILED'); }
}

TM._lastSnapshot = null;

TM.offsetPlan = function (plan, offsetSec) {
  if (!plan || !(offsetSec > 0)) { return plan; }
  var out = {}, k;
  for (k in plan) {
    if (plan.hasOwnProperty(k)) { out[k] = plan[k]; }
  }
  var tracks = {};
  if (plan.tracks) {
    for (k in plan.tracks) {
      if (!plan.tracks.hasOwnProperty(k)) { continue; }
      var src = plan.tracks[k];
      if (!src || !src.length) { tracks[k] = src; continue; }
      var arr = [], i, item, copy, ik;
      for (i = 0; i < src.length; i++) {
        item = src[i];
        copy = {};
        for (ik in item) { if (item.hasOwnProperty(ik)) { copy[ik] = item[ik]; } }
        if (typeof copy.tSec === 'number') { copy.tSec = Number((copy.tSec + offsetSec).toFixed(4)); }
        arr.push(copy);
      }
      tracks[k] = arr;
    }
  }
  out.tracks = tracks;
  if (plan.plan && plan.plan.windows && plan.plan.windows.length) {
    var wins = [], wi, w, wc, wk;
    for (wi = 0; wi < plan.plan.windows.length; wi++) {
      w = plan.plan.windows[wi];
      wc = {};
      for (wk in w) { if (w.hasOwnProperty(wk)) { wc[wk] = w[wk]; } }
      if (typeof wc.startSec === 'number') { wc.startSec = wc.startSec + offsetSec; }
      if (typeof wc.endSec === 'number') { wc.endSec = wc.endSec + offsetSec; }
      wins.push(wc);
    }
    out.plan = { windows: wins };
  }
  return out;
};

TM.snapshotClipProps = function (clip) {
  var P = TM.getProps(clip);
  var names = ['pos', 'scale', 'scaleWidth', 'rotation', 'anchor', 'opacity'];
  var entries = [], i, pr, tv, val, kt, keys, ki;
  for (i = 0; i < names.length; i++) {
    pr = P[names[i]];
    if (!pr) { continue; }
    tv = false;
    try { tv = (typeof pr.isTimeVarying === 'function') ? !!pr.isTimeVarying() : false; } catch (eTv) {}
    val = null;
    try { val = pr.getValue(); } catch (eV) {}
    keys = [];
    if (tv) {
      kt = TM.keyTimes(pr);
      for (ki = 0; ki < kt.length; ki++) {
        try { keys.push({ t: kt[ki], v: pr.getValueAtKey(kt[ki]) }); } catch (eK) {}
      }
    }
    entries.push({ key: names[i], prop: pr, isTimeVarying: tv, value: val, keys: keys });
  }
  // Snapshot managed effect properties so Restore Previous also reverts effect keyframes/values
  try {
    if (clip && clip.components && clip.components.numItems) {
      var ci, comp, mi, matchedId, pi, ep, etv, eval0, ekt, ekeys, eki;
      for (ci = 0; ci < clip.components.numItems; ci++) {
        comp = clip.components[ci];
        matchedId = '';
        for (mi = 0; mi < TM.MANAGED_EFFECT_IDS.length; mi++) {
          if (TM.compMatchesEffectId(comp, TM.MANAGED_EFFECT_IDS[mi])) { matchedId = TM.MANAGED_EFFECT_IDS[mi]; break; }
        }
        if (!matchedId || !comp.properties) { continue; }
        for (pi = 0; pi < comp.properties.numItems; pi++) {
          ep = comp.properties[pi];
          if (!ep) { continue; }
          etv = false;
          try { etv = (typeof ep.isTimeVarying === 'function') ? !!ep.isTimeVarying() : false; } catch (eEtv) {}
          eval0 = null;
          try { eval0 = ep.getValue(); } catch (eEv) {}
          ekeys = [];
          if (etv) {
            ekt = TM.keyTimes(ep);
            for (eki = 0; eki < ekt.length; eki++) {
              try { ekeys.push({ t: ekt[eki], v: ep.getValueAtKey(ekt[eki]) }); } catch (eEk) {}
            }
          }
          entries.push({ key: 'fx:' + matchedId + ':' + pi, prop: ep, isTimeVarying: etv, value: eval0, keys: ekeys });
        }
      }
    }
  } catch (eFxSn) {}
  var fxNames = [];
  try {
    if (clip && clip.components && clip.components.numItems) {
      var fxi;
      for (fxi = 0; fxi < clip.components.numItems; fxi++) {
        fxNames.push(tmClean((clip.components[fxi] && clip.components[fxi].displayName) || (clip.components[fxi] && clip.components[fxi].matchName) || ''));
      }
    }
  } catch (eFxN) {}
  var nodeId = '';
  try { nodeId = clip && clip.nodeId ? String(clip.nodeId) : ''; } catch (eNid) {}
  return { name: tmClean(clip.name), key: TM.clipKey(clip), clipNodeId: nodeId, effectNames: fxNames, clip: clip, props: entries };
};

TM.snapshotFile = function () {
  try {
    if (typeof Folder === 'undefined' || typeof File === 'undefined' || !Folder.myDocuments) { return null; }
    var dir = new Folder(Folder.myDocuments.fsName + '/TextMotion');
    if (!dir.exists) { dir.create(); }
    return new File(dir.fsName + '/last-snapshot.json');
  } catch (eSf) { return null; }
};

TM.saveLastSnapshot = function (snap) {
  TM._lastSnapshot = snap;
  try {
    var f = TM.snapshotFile();
    if (!f || !snap || !snap.clips) { return; }
    var outClips = [], ci, c, outProps, pi, pr, outKeys, ki, kt;
    for (ci = 0; ci < snap.clips.length; ci++) {
      c = snap.clips[ci];
      if (!c) { continue; }
      outProps = [];
      for (pi = 0; pi < (c.props ? c.props.length : 0); pi++) {
        pr = c.props[pi];
        outKeys = [];
        for (ki = 0; ki < (pr.keys ? pr.keys.length : 0); ki++) {
          kt = pr.keys[ki].t;
          outKeys.push({ tSec: (kt && typeof kt.seconds === 'number') ? kt.seconds : Number(kt), v: pr.keys[ki].v });
        }
        outProps.push({ key: pr.key, isTimeVarying: !!pr.isTimeVarying, value: pr.value, keys: outKeys });
      }
      outClips.push({ name: c.name || '', key: c.key || '', clipNodeId: c.clipNodeId || '', effectNames: c.effectNames || [], props: outProps });
    }
    var payload = {
      version: 1,
      presetName: snap.presetName || '',
      time: snap.time || (new Date()).getTime(),
      clips: outClips
    };
    f.encoding = 'UTF-8';
    if (f.open('w')) { f.write(JSON.stringify(payload)); f.close(); }
  } catch (eSv) {}
};

TM.loadLastSnapshot = function () {
  if (TM._lastSnapshot && TM._lastSnapshot.clips && TM._lastSnapshot.clips.length) {
    return TM._lastSnapshot;
  }
  try {
    var f = TM.snapshotFile();
    if (!f || !f.exists) { return null; }
    f.encoding = 'UTF-8';
    if (!f.open('r')) { return null; }
    var raw = f.read();
    f.close();
    var parsed = JSON.parse(raw);
    if (parsed && parsed.clips && parsed.clips.length) {
      TM._lastSnapshot = parsed;
      return parsed;
    }
  } catch (eLd) {}
  return null;
};

TM.clearLastSnapshotFile = function () {
  try {
    var f = TM.snapshotFile();
    if (f && f.exists) { f.remove(); }
  } catch (eCl) {}
};

TM.findClipByNodeIdOrKey = function (nodeId, clipKey) {
  try {
    var seq = app && app.project ? app.project.activeSequence : null;
    if (!seq || !seq.videoTracks) { return null; }
    var ti, tr, ci, cl, cid, ckey;
    for (ti = 0; ti < seq.videoTracks.numTracks; ti++) {
      tr = seq.videoTracks[ti];
      if (!tr || !tr.clips) { continue; }
      for (ci = 0; ci < tr.clips.numItems; ci++) {
        cl = tr.clips[ci];
        if (!cl) { continue; }
        try { cid = cl.nodeId ? String(cl.nodeId) : ''; } catch (eC1) { cid = ''; }
        try { ckey = TM.clipKey(cl); } catch (eC2) { ckey = ''; }
        if ((nodeId && cid === nodeId) || (clipKey && ckey === clipKey)) { return cl; }
      }
    }
  } catch (eFind) {}
  return null;
};

function tmRestorePrevious() {
  try {
    var snap = TM.loadLastSnapshot();
    if (!snap || !snap.clips || !snap.clips.length) {
      return tmErr('No previous state saved yet. Apply an animation first.', 'NO_SNAPSHOT');
    }
    var restoredClips = 0, restoredProps = 0, failedProps = 0, missingClips = 0, ci, pi, entry, pr, ki, tObj;
    for (ci = 0; ci < snap.clips.length; ci++) {
      var cSnap = snap.clips[ci];
      if (!cSnap || !cSnap.props) { continue; }
      var liveClip = cSnap.clip || TM.findClipByNodeIdOrKey(cSnap.clipNodeId || '', cSnap.key || '');
      if (!liveClip) {
        missingClips++;
        continue;
      }
      var liveProps = null;
      try { liveProps = TM.motionProps(liveClip); } catch (eMp) { liveProps = null; }
      for (pi = 0; pi < cSnap.props.length; pi++) {
        entry = cSnap.props[pi];
        pr = entry.prop || (liveProps && liveProps[entry.key] ? liveProps[entry.key] : null);
        if (!pr) { failedProps++; continue; }
        try {
          if (entry.isTimeVarying && entry.keys && entry.keys.length > 0) {
            if (typeof pr.setTimeVarying === 'function') { pr.setTimeVarying(false); pr.setTimeVarying(true); }
            for (ki = 0; ki < entry.keys.length; ki++) {
              tObj = entry.keys[ki].t;
              if (!tObj && typeof entry.keys[ki].tSec === 'number' && typeof Time !== 'undefined') {
                tObj = new Time();
                tObj.seconds = entry.keys[ki].tSec;
              }
              if (!tObj) { continue; }
              pr.addKey(tObj);
              pr.setValueAtKey(tObj, entry.keys[ki].v, true);
            }
          } else {
            if (typeof pr.setTimeVarying === 'function') { pr.setTimeVarying(false); }
            if (entry.value !== null && entry.value !== undefined) {
              pr.setValue(entry.value, true);
            }
          }
          restoredProps++;
        } catch (eR) {
          failedProps++;
        }
      }
      if (cSnap.key && TM.managedPropsByClip[cSnap.key] && failedProps === 0) {
        delete TM.managedPropsByClip[cSnap.key];
      }
      restoredClips++;
    }
    if (missingClips > 0 && restoredClips === 0) {
      return tmErr('That clip can no longer be found. Nothing was changed.', 'CLIP_NOT_FOUND');
    }
    if (failedProps === 0 && missingClips === 0) {
      TM._lastSnapshot = null;
      TM.clearLastSnapshotFile();
    }
    return tmOk({
      restoredClips: restoredClips,
      restoredProps: restoredProps,
      failedProps: failedProps,
      missingClips: missingClips,
      snapshotKept: (failedProps > 0 || missingClips > 0)
    });
  } catch (e) { return tmErr(e, 'RESTORE_FAILED'); }
}

function tmGetMarkers() {
  try {
    var s = TM.selection();
    var out = [];
    var clipStart = (s.sel && s.sel.length && s.sel[0].start) ? s.sel[0].start.seconds : s.seq.getPlayerPosition().seconds;
    if (s.seq && s.seq.markers) {
      var mk = s.seq.markers.getFirstMarker();
      var guard = 0;
      while (mk && guard < 500) {
        guard++;
        var tSec = 0;
        try { tSec = (mk.start && typeof mk.start.seconds === 'number') ? mk.start.seconds : 0; } catch (eMs) {}
        out.push({ timeSec: Number(tSec.toFixed(4)), name: tmClean(mk.name || '') });
        try { mk = s.seq.markers.getNextMarker(mk); } catch (eMn) { mk = null; }
      }
    }
    out.sort(function (a, b) { return a.timeSec - b.timeSec; });
    return tmOk({ markers: out, clipStartSec: Number(clipStart.toFixed(4)), count: out.length });
  } catch (e) { return tmErr(e, 'MARKERS_FAILED'); }
}

function tmApplyAnimationPlan(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var plan = data.plan;
    if (!plan || !plan.tracks) { return tmErr('Animation plan tracks are required.', 'INVALID_PLAN'); }
    var targetPlans = (data.targetPlans && data.targetPlans.length) ? data.targetPlans : null;
    var mode = (data.mode === 'combine' || data.mode === 'replace_props') ? data.mode : 'replace';
    var clipStaggerSec = Number(data.clipStaggerSec);
    if (!isFinite(clipStaggerSec) || clipStaggerSec < 0) {
      clipStaggerSec = (Number(data.clipStaggerMs) || 0) / 1000;
    }
    if (!isFinite(clipStaggerSec) || clipStaggerSec < 0) { clipStaggerSec = 0; }
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a text or graphic clip on the timeline first.', 'NO_SELECTION'); }
    var W = s.seq.frameSizeHorizontal, H = s.seq.frameSizeVertical;
    var snapClips = [], si;
    for (si = 0; si < s.sel.length; si++) {
      if (s.sel[si] && s.sel[si].mediaType !== 'Audio') {
        try { snapClips.push(TM.snapshotClipProps(s.sel[si])); } catch (eSn) {}
      }
    }
    if (snapClips.length > 0) {
      TM.saveLastSnapshot({ clips: snapClips, presetName: (typeof plan !== 'undefined' && plan && (plan.presetName || plan.name || plan.presetId)) || (typeof p !== 'undefined' && p && (p.presetName || p.name || p.presetId)) || '', time: (new Date()).getTime() });
    }
    var results = [], failures = [], skipped = 0, targetIdx = 0;
    for (var i = 0; i < s.sel.length; i++) {
      var clip = s.sel[i];
      if (!clip || clip.mediaType === 'Audio') { skipped++; continue; }
      var clipPlan = (targetPlans && targetPlans[targetIdx]) ? targetPlans[targetIdx] : plan;
      if (clipStaggerSec > 0 && targetIdx > 0) {
        clipPlan = TM.offsetPlan(clipPlan, targetIdx * clipStaggerSec);
      }
      targetIdx++;
      try {
        results.push(TM.applyPlanToClip(clip, clipPlan, mode, W, H, s.seq));
      } catch (eClip) {
        failures.push({ clip: tmClean(clip.name), error: String(eClip) });
      }
    }
    if (results.length === 0) {
      return tmErr(failures.length ? failures[0].error : 'No video/graphic clips in selection.', 'APPLY_FAILED', { failures: failures });
    }
    return tmOk({
      presetId: plan.presetId || 'custom',
      applied: results.length,
      failed: failures.length,
      clipStaggerSec: clipStaggerSec,
      snapshotSaved: snapClips.length > 0,
      details: results,
      failures: failures,
      skippedAudio: skipped,
      verified: true
    });
  } catch (e) { return tmErr(e, 'APPLY_PLAN_FAILED'); }
}

function tmApplyPreset(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var preset = data.preset;
    if (!preset || !preset.tracks) { return tmErr('Preset tracks are required.', 'INVALID_PRESET'); }
    var mode = data.mode === 'combine' ? 'combine' : 'replace';
    var dur = Number(data.duration) || Number(preset.duration) || 0.6;
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a clip on the timeline first.', 'NO_SELECTION'); }
    var W = s.seq.frameSizeHorizontal, H = s.seq.frameSizeVertical;
    var results = [], skipped = 0;
    for (var i = 0; i < s.sel.length; i++) {
      var clip = s.sel[i];
      if (!clip || clip.mediaType === 'Audio') { skipped++; continue; }
      results.push(TM.applyToClip(clip, preset, dur, mode, W, H));
    }
    if (results.length === 0) { return tmErr('No video/graphic clips in the selection.', 'NO_VIDEO_CLIP'); }
    return tmOk({ preset: preset.id || 'custom', applied: results.length, details: results, skippedAudio: skipped });
  } catch (e) { return tmErr(e, 'APPLY_FAILED'); }
}

function tmAlignClips(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var h = data.h || null;
    var v = data.v || null;
    var target = data.target === 'selection' ? 'selection' : 'frame';
    var margin = (typeof data.margin === 'number' && isFinite(data.margin)) ? data.margin : 0.12;
    var s = TM.selection();
    var W = s.seq.frameSizeHorizontal, H = s.seq.frameSizeVertical;
    var clips = [], i;
    for (i = 0; i < s.sel.length; i++) {
      if (s.sel[i] && s.sel[i].mediaType !== 'Audio') { clips.push(s.sel[i]); }
    }
    if (clips.length === 0) { return tmErr('Select a video/graphic clip first.', 'NO_SELECTION'); }

    var refPos = null;
    if (target === 'selection') {
      var firstP = TM.getProps(clips[0]);
      if (!firstP.pos) { return tmErr('First selected clip has no Position property.', 'NO_POS'); }
      var firstMid = clips[0].inPoint.seconds + (clips[0].end.seconds - clips[0].start.seconds) / 2;
      refPos = TM.restValue(firstP.pos, firstMid);
    }

    var hNorm = { left: margin, center: 0.5, right: 1 - margin };
    var vNorm = { top: margin, middle: 0.5, bottom: 1 - margin };
    var updated = 0;

    if (data.distribute === 'h' || data.distribute === 'v') {
      if (clips.length < 3) { return tmErr('Select 3 or more video/graphic clips to distribute.', 'NEED_3_CLIPS'); }
      var axis = (data.distribute === 'h') ? 0 : 1;
      var entries = [], eIdx;
      for (eIdx = 0; eIdx < clips.length; eIdx++) {
        var ep = TM.getProps(clips[eIdx]);
        if (!ep.pos) { continue; }
        var emid = clips[eIdx].inPoint.seconds + (clips[eIdx].end.seconds - clips[eIdx].start.seconds) / 2;
        entries.push({ prop: ep.pos, cur: TM.restValue(ep.pos, emid) });
      }
      if (entries.length < 3) { return tmErr('Need 3 clips with Position property.', 'NEED_3_CLIPS'); }
      entries.sort(function (a, b) { return a.cur[axis] - b.cur[axis]; });
      var minVal = entries[0].cur[axis];
      var maxVal = entries[entries.length - 1].cur[axis];
      var step = (maxVal - minVal) / (entries.length - 1);
      for (eIdx = 1; eIdx < entries.length - 1; eIdx++) {
        var targetVal = minVal + step * eIdx;
        var ent = entries[eIdx];
        var dAxis = targetVal - ent.cur[axis];
        if (TM.keyTimes(ent.prop).length > 0) {
          var ek = TM.keyTimes(ent.prop), ki;
          for (ki = 0; ki < ek.length; ki++) {
            var ekv = ent.prop.getValueAtKey(ek[ki]);
            ent.prop.setValueAtKey(ek[ki], axis === 0 ? [ekv[0] + dAxis, ekv[1]] : [ekv[0], ekv[1] + dAxis], true);
          }
        } else {
          ent.prop.setValue(axis === 0 ? [targetVal, ent.cur[1]] : [ent.cur[0], targetVal], true);
        }
        updated++;
      }
      return tmOk({ aligned: updated, distribute: data.distribute });
    }

    for (i = 0; i < clips.length; i++) {
      var clip = clips[i];
      var P = TM.getProps(clip);
      if (!P.pos) { continue; }
      var mid = clip.inPoint.seconds + (clip.end.seconds - clip.start.seconds) / 2;
      var cur = TM.restValue(P.pos, mid);
      var units = (Math.abs(cur[0]) > 10 || Math.abs(cur[1]) > 10) ? 'px' : 'norm';
      var nx = cur[0], ny = cur[1];

      if (data.reset) {
        nx = units === 'px' ? W * 0.5 : 0.5;
        ny = units === 'px' ? H * 0.5 : 0.5;
      } else if (target === 'selection' && refPos) {
        if (h) { nx = refPos[0]; }
        if (v) { ny = refPos[1]; }
      } else {
        if (h && hNorm[h] !== undefined) { nx = units === 'px' ? W * hNorm[h] : hNorm[h]; }
        if (v && vNorm[v] !== undefined) { ny = units === 'px' ? H * vNorm[v] : vNorm[v]; }
      }

      if (TM.keyTimes(P.pos).length > 0) {
        var keys = TM.keyTimes(P.pos), dx = nx - cur[0], dy = ny - cur[1], k;
        for (k = 0; k < keys.length; k++) {
          var kv = P.pos.getValueAtKey(keys[k]);
          P.pos.setValueAtKey(keys[k], [kv[0] + dx, kv[1] + dy], true);
        }
      } else {
        P.pos.setValue([nx, ny], true);
      }
      updated++;
    }
    return tmOk({ aligned: updated, h: h, v: v, target: target });
  } catch (e) { return tmErr(e, 'ALIGN_FAILED'); }
}

function tmClearAnimation() {
  try {
    var s = TM.selection(), n = 0, clips = 0, fxCleared = 0, fxRemoved = 0, name;
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a clip on the timeline first.', 'NO_SELECTION'); }
    var snapClips = [], si;
    for (si = 0; si < s.sel.length; si++) {
      if (s.sel[si] && s.sel[si].mediaType !== 'Audio') {
        try { snapClips.push(TM.snapshotClipProps(s.sel[si])); } catch (eClSnap) {}
      }
    }
    if (snapClips.length > 0) {
      TM.saveLastSnapshot({ clips: snapClips, presetName: (typeof plan !== 'undefined' && plan && (plan.presetName || plan.name || plan.presetId)) || (typeof p !== 'undefined' && p && (p.presetName || p.name || p.presetId)) || '', time: (new Date()).getTime() });
    }
    for (var i = 0; i < s.sel.length; i++) {
      var clip = s.sel[i];
      if (!clip || clip.mediaType === 'Audio') { continue; }
      var inSec = TM.TIME_BASE === 'inpoint' ? clip.inPoint.seconds : 0;
      var mid = inSec + (clip.end.seconds - clip.start.seconds) / 2;
      var P = TM.getProps(clip);
      var cKey = TM.clipKey(clip);
      var managed = cKey ? TM.managedPropsByClip[cKey] : null;
      var hasManaged = false;
      if (managed) {
        var mk;
        for (mk in managed) { if (managed.hasOwnProperty(mk) && managed[mk]) { hasManaged = true; break; } }
      }
      var targets = hasManaged
        ? [
            managed.pos ? P.pos : null,
            managed.scale ? P.scale : null,
            managed.scaleWidth ? P.scaleWidth : null,
            managed.rotation ? P.rotation : null,
            managed.anchor ? P.anchor : null,
            managed.opacity ? P.opacity : null
          ]
        : [P.pos, P.scale, P.scaleWidth, P.rotation, P.anchor, P.opacity];
      for (name = 0; name < targets.length; name++) {
        var pr = targets[name];
        if (pr && TM.keyTimes(pr).length > 0) {
          var rest = TM.restValue(pr, mid);
          pr.setTimeVarying(false);
          pr.setValue(rest, true);
          n++;
        }
      }
      if (cKey && managed) { delete TM.managedPropsByClip[cKey]; }
      var fxRes = TM.clearManagedEffects(clip, s.seq, {}, true, null);
      fxCleared += fxRes.clearedProps;
      fxRemoved += fxRes.removedCount;
      clips++;
    }
    return tmOk({ clips: clips, propertiesCleared: n, effectsCleared: fxCleared, effectsRemoved: fxRemoved, snapshotSaved: snapClips.length > 0 });
  } catch (e) { return tmErr(e, 'CLEAR_FAILED'); }
}

function tmInspectClip() {
  try {
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a clip first.', 'NO_SELECTION'); }
    var clip = s.sel[0], comps = [];
    var cls = TM.classifyClip(clip);
    for (var i = 0; i < clip.components.numItems; i++) {
      var c = clip.components[i], props = [];
      for (var j = 0; j < c.properties.numItems; j++) {
        var p = c.properties[j], item = { name: p.displayName, matchName: p.matchName || '', keyframesSupported: TM.supportsKeyframes(p) };
        if (c.matchName !== 'AE.ADBE GraphicText' && c.matchName !== 'AE.ADBE Text' && c.displayName !== 'Text') { try { item.value = p.getValue(); } catch (e1) { item.value = 'n/a'; } }
        var kt = TM.keyTimes(p);
        if (kt.length > 0) {
          var secs = [];
          for (var k = 0; k < kt.length; k++) { secs.push(Math.round(kt[k].seconds * 1000) / 1000); }
          item.keySeconds = secs;
        }
        props.push(item);
      }
      comps.push({
        displayName: c.displayName,
        matchName: c.matchName || '',
        component: c.displayName,
        properties: props,
        props: props
      });
    }
    return tmOk({
      clip: tmClean(clip.name),
      clipType: cls.clipType,
      hasVectorMotion: cls.hasVectorMotion,
      fps: TM.getSequenceFps(s.seq),
      inPointSec: clip.inPoint.seconds,
      outPointSec: clip.outPoint.seconds,
      startSec: clip.start.seconds,
      endSec: clip.end.seconds,
      durationSec: clip.end.seconds - clip.start.seconds,
      text: TM.readText(clip),
      components: comps
    });
  } catch (e) { return tmErr(e, 'INSPECT_FAILED'); }
}

// Probe P0: Premiere 23.6 host capability & VectorMotion/Timebase probe
function tmProbeP0() {
  try {
    var s = TM.selection();
    var out = {
      probe: 'P0',
      version: String(app.version || 'unknown'),
      sequence: tmClean(s.seq.name),
      fps: TM.getSequenceFps(s.seq),
      frame: [s.seq.frameSizeHorizontal, s.seq.frameSizeVertical],
      qeAvailable: false,
      qeEffectsSample: 0
    };
    try {
      app.enableQE();
      if (typeof qe !== 'undefined' && qe && qe.project) {
        out.qeAvailable = true;
        if (typeof qe.project.getVideoEffectList === 'function') {
          var list = qe.project.getVideoEffectList();
          out.qeEffectsSample = list ? list.length : 0;
        }
      }
    } catch (eQe) { out.qeError = String(eQe); }

    if (s.sel && s.sel.length > 0 && s.sel[0].mediaType !== 'Audio') {
      var clip = s.sel[0];
      var cls = TM.classifyClip(clip);
      var pv = TM.getProps(clip, true);
      var pm = TM.getProps(clip, false);
      out.clip = {
        name: tmClean(clip.name),
        clipType: cls.clipType,
        hasVectorMotion: cls.hasVectorMotion,
        hasText: cls.hasText,
        inPointSec: clip.inPoint.seconds,
        outPointSec: clip.outPoint.seconds,
        startSec: clip.start.seconds,
        endSec: clip.end.seconds,
        activeComp: pv.motionCompName,
        hasUniformScaleProp: !!pv.uniformScale,
        hasScaleWidthProp: !!pv.scaleWidth,
        scaleValueType: pv.scale ? typeof pv.scale.getValue() : 'missing',
        motionPosValue: pm.pos ? pm.pos.getValue() : null
      };
    }
    return tmOk(out);
  } catch (e) { return tmErr(e, 'PROBE_P0_FAILED'); }
}

// ---------- MOGRT Drafts + Probes P1 & P2 ----------
function tmReadMGTList(comp) {
  var out = [], i, p, v;
  if (!comp || !comp.properties) { return out; }
  for (i = 0; i < comp.properties.numItems; i++) {
    p = comp.properties[i];
    try { v = p.getValue(); } catch (e) { v = null; }
    out.push({ name: p.displayName, type: typeof v, value: v });
  }
  return out;
}

function tmImportTemplate(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var filePath = String(data.file || '');
    if (!filePath) { return tmErr('Template file path is required.', 'NO_FILE'); }
    if (filePath.indexOf('/') < 0 && filePath.indexOf('\\') < 0) {
      filePath = TM.libraryPath() + '/' + filePath;
    }
    var f = new File(filePath);
    if (!f.exists) { return tmErr('MOGRT file not found: ' + f.fsName, 'FILE_MISSING'); }
    var s = TM.selection();
    var pos = s.seq.getPlayerPosition();
    var vTrack = (typeof data.track === 'number') ? data.track : 0;
    var item = s.seq.importMGT(f.fsName, pos.ticks, vTrack, 0);
    if (!item) { return tmErr('importMGT returned null (may be built with a newer After Effects).', 'IMPORT_NULL'); }
    var mg = (typeof item.getMGTComponent === 'function') ? item.getMGTComponent() : null;
    return tmOk({ clip: item.name, params: tmReadMGTList(mg) });
  } catch (e) { return tmErr('importMGT failed: ' + e, 'IMPORT_FAILED'); }
}

function tmReadTemplateParams() {
  try {
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a MOGRT clip first.', 'NO_SELECTION'); }
    var clip = s.sel[0];
    var mg = (typeof clip.getMGTComponent === 'function') ? clip.getMGTComponent() : null;
    if (!mg) { return tmErr('Selected clip is not a Motion Graphics Template.', 'NOT_MOGRT'); }
    return tmOk({ clip: clip.name, params: tmReadMGTList(mg) });
  } catch (e) { return tmErr(e, 'MGT_READ_FAILED'); }
}

function tmSetTemplateParams(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var values = data.values || {};
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a MOGRT clip first.', 'NO_SELECTION'); }
    var clip = s.sel[0];
    var mg = (typeof clip.getMGTComponent === 'function') ? clip.getMGTComponent() : null;
    if (!mg) { return tmErr('Selected clip is not a Motion Graphics Template.', 'NOT_MOGRT'); }
    var updated = [], skipped = [], k, prop, cur, newVal;
    for (k in values) {
      if (!values.hasOwnProperty(k)) { continue; }
      prop = TM.findProp(mg, k);
      if (!prop) { skipped.push(k); continue; }
      newVal = values[k];
      var colorApplied = false;
      try {
        cur = prop.getValue();
        if (typeof newVal === 'string' && /^#[0-9a-fA-F]{6}$/.test(newVal) && /color/i.test(k)) {
          var cr = parseInt(newVal.slice(1, 3), 16);
          var cg = parseInt(newVal.slice(3, 5), 16);
          var cbv = parseInt(newVal.slice(5, 7), 16);
          if (typeof prop.setColorValue === 'function') {
            try {
              prop.setColorValue(255, cr, cg, cbv, true);
              colorApplied = true;
            } catch (eScv) {}
          }
          if (!colorApplied && TM.isArr(cur) && (cur.length === 3 || cur.length === 4)) {
            var isNorm = true;
            for (var ci = 0; ci < cur.length; ci++) {
              if (Number(cur[ci]) > 1.001) { isNorm = false; break; }
            }
            var scale = isNorm ? (1 / 255) : 1;
            var arrVal = cur.length === 4
              ? [cur[0], cr * scale, cg * scale, cbv * scale]
              : [cr * scale, cg * scale, cbv * scale];
            prop.setValue(arrVal, true);
            colorApplied = true;
          }
        } else if (typeof cur === 'string' && cur.charAt(0) === '{') {
          var obj = JSON.parse(cur);
          if (obj && typeof obj.textEditValue === 'string') {
            obj.textEditValue = String(newVal);
            newVal = JSON.stringify(obj);
          }
        }
      } catch (eFmt) {}
      if (!colorApplied) {
        prop.setValue(newVal, true);
      }
      updated.push(k);
    }
    return tmOk({ updated: updated, skipped: skipped });
  } catch (e) { return tmErr(e, 'MGT_SET_FAILED'); }
}

function tmProbeP1(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var s = TM.selection();
    var pos = s.seq.getPlayerPosition();
    var lib = TM.libraryPath();
    var folder = new Folder(lib);
    var mogrts = folder.getFiles('*.mogrt');
    var targetFile = data.file ? new File(data.file) : (mogrts.length ? mogrts[0] : null);
    if (!targetFile || !targetFile.exists) {
      return tmOk({ probe: 'P1', hasImportMGT: typeof s.seq.importMGT, playerTicks: String(pos.ticks), playerSeconds: pos.seconds, note: 'No .mogrt in ' + lib + ' to test import.' });
    }
    var resTicks = null, errTicks = null;
    try {
      var it = s.seq.importMGT(targetFile.fsName, pos.ticks, 0, 0);
      resTicks = it ? { name: it.name, hasGetMGT: typeof it.getMGTComponent } : 'null';
    } catch (e1) { errTicks = String(e1); }
    return tmOk({ probe: 'P1', file: targetFile.name, ticksResult: resTicks, ticksError: errTicks });
  } catch (e) { return tmErr(e, 'PROBE_P1_FAILED'); }
}

function tmProbeP2() {
  try {
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0) { return tmErr('Select a MOGRT clip on the timeline first.', 'NO_SELECTION'); }
    var clip = s.sel[0];
    var mg = (typeof clip.getMGTComponent === 'function') ? clip.getMGTComponent() : null;
    if (!mg) { return tmErr('Selected clip has no getMGTComponent().', 'NOT_MOGRT'); }
    var props = [], i, p, v, preview;
    for (i = 0; i < mg.properties.numItems; i++) {
      p = mg.properties[i];
      try { v = p.getValue(); preview = String(v).substring(0, 200); } catch (e1) { v = null; preview = 'ERR:' + e1; }
      props.push({ displayName: p.displayName, matchName: p.matchName, valueType: typeof v, valuePreview: preview });
    }
    return tmOk({ probe: 'P2', clip: clip.name, props: props });
  } catch (e) { return tmErr(e, 'PROBE_P2_FAILED'); }
}

TM.sfxPath = function () {
  var base = new Folder(Folder.myDocuments.fsName + '/TextMotion');
  if (!base.exists) { base.create(); }
  var sfx = new Folder(base.fsName + '/SFX');
  if (!sfx.exists) { sfx.create(); }
  return sfx.fsName.replace(/\\/g, '/');
};

TM.findBin = function (name) {
  var root = app.project.rootItem, i;
  for (i = 0; i < root.children.numItems; i++) {
    if (root.children[i].type === 2 && root.children[i].name === name) { return root.children[i]; }
  }
  return root.createBin(name);
};

TM.binIds = function (bin) {
  var m = {}, i;
  for (i = 0; i < bin.children.numItems; i++) { m[bin.children[i].nodeId] = true; }
  return m;
};

TM.trackFree = function (track, start, end) {
  if (!track || track.isLocked()) { return false; }
  for (var i = 0; i < track.clips.numItems; i++) {
    var c = track.clips[i];
    if (c.start.seconds < end && c.end.seconds > start) { return false; }
  }
  return true;
};

function tmListSFX() {
  try {
    var dir = TM.sfxPath();
    var folder = new Folder(dir);
    var files = folder.getFiles(/\.(wav|mp3|m4a|aif|aiff)$/i);
    var out = [], i;
    for (i = 0; i < files.length; i++) {
      if (files[i] instanceof File) {
        out.push({ name: decodeURI(files[i].name), path: files[i].fsName.replace(/\\/g, '/') });
      }
    }
    return tmOk({ folder: dir, files: out });
  } catch (e) { return tmErr(e, 'SFX_LIST_FAILED'); }
}

function tmPlaceSFX(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var wavPath = String(data.path || data.file || '');
    var label = String(data.name || data.file || 'SFX');
    if (data.browse) {
      var picked = File.openDialog('Select an SFX audio file (.wav, .mp3)', 'Audio:*.wav;*.mp3;*.aif;*.aiff;*.m4a');
      if (!picked) { return tmErr('Cancelled.', 'CANCELLED'); }
      wavPath = picked.fsName;
      label = decodeURI(picked.name);
    }
    if (!wavPath) { return tmErr('SFX file path is required.', 'NO_FILE'); }
    if (wavPath.indexOf('/') < 0 && wavPath.indexOf('\\') < 0) {
      wavPath = TM.sfxPath() + '/' + wavPath;
    }
    var f = new File(wavPath);
    if (!f.exists) { return tmErr('SFX file not found: ' + f.fsName, 'FILE_MISSING'); }
    var s = TM.selection();
    var bin = TM.findBin('Text Motion SFX');
    var item = null, i;
    for (i = 0; i < bin.children.numItems; i++) {   // reuse, no duplicate imports
      try {
        if (String(bin.children[i].getMediaPath()).replace(/\\/g, '/') === f.fsName.replace(/\\/g, '/')) { item = bin.children[i]; break; }
      } catch (eP) {}
    }
    if (!item) {
      var before = TM.binIds(bin);
      app.project.importFiles([f.fsName], true, bin, false);
      for (i = 0; i < bin.children.numItems; i++) {
        if (!before[bin.children[i].nodeId]) { item = bin.children[i]; break; }
      }
      if (item) { try { item.name = label; } catch (eN) {} }
    }
    if (!item) { return tmErr('Premiere did not import the SFX audio.', 'SFX_IMPORT_FAILED'); }
    var dur = Number(data.duration) || 0;
    if (!dur) { try { dur = item.getOutPoint(2).seconds - item.getInPoint(2).seconds; } catch (eD) {} }
    if (!(dur > 0)) { return tmErr('Could not read the sound length, so nothing was placed.', 'SFX_NO_LENGTH'); }
    var start = s.seq.getPlayerPosition().seconds;
    if (data.anchor === 'clipStart' && s.sel && s.sel.length) { start = s.sel[0].start.seconds; }
    start += Number(data.offset) || 0;
    if (start < 0) { start = 0; }
    var aTracks = s.seq.audioTracks, t;
    for (t = 0; t < aTracks.numTracks; t++) {
      if (TM.trackFree(aTracks[t], start, start + dur + 0.05)) {
        aTracks[t].overwriteClip(item, start);
        return tmOk({ name: label, track: 'A' + (t + 1), startSec: start });
      }
    }
    return tmErr('No audio track has room for this sound. Add a track.', 'NO_AUDIO_TRACK');
  } catch (e) { return tmErr(e, 'SFX_PLACE_FAILED'); }
}

function tmDiscoverEffects() {
  try {
    var q = TM.enableQE();
    var rawNames = [];
    if (q && typeof q.project.getVideoEffectList === 'function') {
      try {
        var lst = q.project.getVideoEffectList();
        if (lst) {
          for (var i = 0; i < Math.min(lst.length, 400); i++) {
            rawNames.push(String(lst[i]));
          }
        }
      } catch (eList) {}
    }

    var seq = app.project ? app.project.activeSequence : null;
    var clip = (seq && seq.getSelection() && seq.getSelection().length) ? seq.getSelection()[0] : null;
    var fxReport = {};
    for (var id in TM.EFFECT_DEFS) {
      if (!TM.EFFECT_DEFS.hasOwnProperty(id)) { continue; }
      var def = TM.EFFECT_DEFS[id];
      var qeLookup = TM.resolveQEEffect(id);
      var compMatches = clip ? TM.findEffectComps(clip, id) : [];
      var discoveredProps = [];
      if (compMatches.length > 0) {
        var rp = TM.resolveComponentProps(compMatches[0].comp, def.props);
        for (var pk in rp) {
          if (rp.hasOwnProperty(pk)) {
            discoveredProps.push({
              propId: pk,
              displayName: rp[pk].displayName,
              matchName: rp[pk].matchName || '',
              keyframesSupported: TM.supportsKeyframes(rp[pk])
            });
          }
        }
      }
      fxReport[id] = {
        available: !!qeLookup.available || compMatches.length > 0,
        qeResolved: !!qeLookup.available,
        resolvedName: qeLookup.resolvedName || (compMatches.length ? compMatches[0].displayName : def.displayNames[0]),
        matchName: compMatches.length ? compMatches[0].matchName : def.matchNames[0],
        attachedCount: compMatches.length,
        discoveredProps: discoveredProps,
        reason: qeLookup.available ? '' : qeLookup.reason
      };
    }

    return tmOk({
      host: 'PPRO',
      version: String(app.version || 'unknown'),
      qeAvailable: !!q,
      rawVideoEffectsCount: rawNames.length,
      rawSample: rawNames.slice(0, 25),
      effects: fxReport
    });
  } catch (e) { return tmErr(e, 'DISCOVER_EFFECTS_FAILED'); }
}

// Section 2.0 Mandatory Phase 1 Real-Host Diagnostic Verification
function tmVerifyPhase1() {
  try {
    var s = TM.selection();
    var seq = s.seq;
    var W = seq.frameSizeHorizontal, H = seq.frameSizeVertical;
    var report = {
      probe: 'PHASE1_VERIFY',
      host: 'PPRO',
      version: String(app.version || 'unknown'),
      sequence: tmClean(seq.name),
      frame: [W, H],
      fps: TM.getSequenceFps(seq),
      checks: {}
    };
    if (!s.sel || s.sel.length === 0 || s.sel[0].mediaType === 'Audio') {
      return tmErr('Select a text or graphic clip on the active sequence to run Phase 1 host verification.', 'NO_SELECTION', report);
    }
    var clip = s.sel[0];
    var pv = TM.getProps(clip, true);
    var pm = TM.getProps(clip, false);
    var cls = TM.classifyClip(clip);

    report.checks.vectorVsMotion = {
      hasVectorMotion: cls.hasVectorMotion,
      vectorCompName: pv.motionCompName,
      vectorPosVal: pv.pos ? pv.pos.getValue() : null,
      motionPosVal: pm.pos ? pm.pos.getValue() : null,
      vectorAnchorVal: pv.anchor ? pv.anchor.getValue() : null
    };

    var innerProps = [];
    if (pv.textComp && pv.textComp.properties) {
      for (var ti = 0; ti < pv.textComp.properties.numItems; ti++) {
        var tp = pv.textComp.properties[ti];
        innerProps.push({ displayName: tp.displayName, matchName: tp.matchName || '', kf: TM.supportsKeyframes(tp) });
      }
    }
    report.checks.innerTextComponent = {
      found: !!pv.textComp,
      properties: innerProps,
      sourceText: TM.readText(clip)
    };
    report.checks.timing = {
      startSec: clip.start.seconds,
      endSec: clip.end.seconds,
      inPointSec: clip.inPoint.seconds,
      outPointSec: clip.outPoint.seconds,
      trimmedStartOffset: clip.inPoint.seconds > 0.001,
      timeBaseUsed: TM.TIME_BASE
    };
    report.checks.scaleProps = {
      uniformScale: pv.uniformScale ? pv.uniformScale.getValue() : null,
      scaleValue: pv.scale ? pv.scale.getValue() : null,
      scaleWidthValue: pv.scaleWidth ? pv.scaleWidth.getValue() : null
    };

    // Non-destructive write + readback + rollback test on Scale or Opacity
    var targetProp = (pv.scale && TM.supportsKeyframes(pv.scale)) ? pv.scale : pv.opacity;
    if (targetProp && TM.supportsKeyframes(targetProp)) {
      var snap = [TM.snapshotProp(targetProp, 'verify')];
      var restV = TM.restValue(targetProp, clip.inPoint.seconds + 0.1);
      var interpResults = {};
      try {
        var t0 = TM.mkTime(clip.inPoint.seconds);
        var t1 = TM.mkTime(clip.inPoint.seconds + Math.min(0.3, (clip.end.seconds - clip.start.seconds) * 0.5));
        if (!targetProp.isTimeVarying()) { targetProp.setTimeVarying(true); }
        targetProp.addKey(t0);
        targetProp.setValueAtKey(t0, Math.max(0, Number(restV) - 10), true);
        targetProp.addKey(t1);
        targetProp.setValueAtKey(t1, Number(restV), true);
        if (typeof targetProp.setInterpolationTypeAtKey === 'function') {
          var modes = [0, 4, 5, 6];
          for (var mi = 0; mi < modes.length; mi++) {
            try { targetProp.setInterpolationTypeAtKey(t0, modes[mi], true); interpResults[String(modes[mi])] = 'ok'; } catch (eM) { interpResults[String(modes[mi])] = String(eM); }
          }
        }
        var readBackKeys = TM.keyTimes(targetProp).length;
        TM.rollbackSnapshots(snap);
        var afterRbKeys = TM.keyTimes(targetProp).length;
        report.checks.keyframeWriteReadbackRollback = {
          testedProp: targetProp.displayName,
          wroteAndReadBackCount: readBackKeys,
          restoredKeyCount: afterRbKeys,
          interpolationModes: interpResults,
          rollbackRestoredCleanly: (afterRbKeys === snap[0].keys.length)
        };
      } catch (eTest) {
        TM.rollbackSnapshots(snap);
        report.checks.keyframeWriteReadbackRollback = { error: String(eTest) };
      }
    }
    return tmOk(report);
  } catch (e) { return tmErr(e, 'VERIFY_PHASE1_FAILED'); }
}

TM.inspectSplitCapability = function (clip, seq) {
  if (!clip) { return { supported: false, reason: 'No clip selected.' }; }
  var txt = TM.readText(clip);
  var comp = TM.findComp(clip, ['AE.ADBE GraphicText', 'AE.ADBE Text', 'Text']);
  var prop = TM.findPropAny(comp, ['ADBE Text Document', 'Source Text', 'Quelltext']);
  var hasJson = false;
  if (prop) {
    try {
      var raw = String(prop.getValue() || '');
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.textEditValue === 'string') { hasJson = true; }
    } catch (eJ) {}
  }
  var hasProjItem = false;
  try { hasProjItem = !!clip.projectItem; } catch (ePi) {}
  var vTracks = seq ? seq.videoTracks : null;
  var sourceTrackIdx = -1;
  var freeTracks = [];
  if (vTracks) {
    for (var t = 0; t < vTracks.numTracks; t++) {
      var trk = vTracks[t];
      for (var ci = 0; ci < trk.clips.numItems; ci++) {
        if (trk.clips[ci] === clip || (trk.clips[ci].nodeId && clip.nodeId && trk.clips[ci].nodeId === clip.nodeId)) {
          sourceTrackIdx = t;
          break;
        }
      }
      if (!trk.isLocked() && t !== sourceTrackIdx && TM.trackFree(trk, clip.start.seconds, clip.end.seconds)) {
        freeTracks.push(t);
      }
    }
  }
  return {
    supported: hasJson && hasProjItem && freeTracks.length > 0,
    hasEditableJsonText: hasJson,
    hasProjectItem: hasProjItem,
    sourceText: txt.readable ? txt.text : '',
    sourceTrackIndex: sourceTrackIdx,
    freeTracksAboveCount: freeTracks.length,
    freeTrackIndices: freeTracks,
    limitation: !hasJson
      ? 'Premiere Pro Source Text is stored in opaque binary format on this graphic and cannot be safely edited per split clip via ExtendScript without risking font/style loss. Use Whole Graphic or AE-exported MOGRT instead.'
      : (!hasProjItem ? 'Selected timeline graphic does not expose a reusable clip.projectItem for duplication.' : (freeTracks.length === 0 ? 'No free unlocked video tracks available above the clip for multi-clip split.' : ''))
  };
};

function tmInspectSplitCapability(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0 || s.sel[0].mediaType === 'Audio') {
      return tmErr('Select a text or graphic clip first.', 'NO_SELECTION');
    }
    var cap = TM.inspectSplitCapability(s.sel[0], s.seq);
    cap.expectedClipCount = Number(data.expectedClipCount || 0);
    if (cap.supported && cap.expectedClipCount > cap.freeTracksAboveCount) {
      cap.needsSequentialPlacement = true;
      cap.warning = 'More split units (' + cap.expectedClipCount + ') than currently empty tracks (' + cap.freeTracksAboveCount + '); may require sequential staggering on free tracks.';
    }
    return tmOk(cap);
  } catch (e) { return tmErr(e, 'SPLIT_INSPECT_FAILED'); }
}

function tmExecuteMultiClipSplit(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}');
    if (data.confirmed !== true) {
      return tmErr('CONFIRMATION_REQUIRED: Explicit user confirmation is required before duplicating timeline clips.', 'CONFIRMATION_REQUIRED');
    }
    var units = data.units || [];
    if (!units.length) { return tmErr('Split units array is required.', 'INVALID_UNITS'); }

    var s = TM.selection();
    if (!s.sel || s.sel.length === 0 || s.sel[0].mediaType === 'Audio') {
      return tmErr('Select a text or graphic clip first.', 'NO_SELECTION');
    }
    var orig = s.sel[0];
    var cap = TM.inspectSplitCapability(orig, s.seq);
    if (!cap.supported) {
      return tmErr(cap.limitation || 'Multi-clip split is unsupported on this clip.', 'SPLIT_UNSUPPORTED', cap);
    }

    var origStart = orig.start.seconds;
    var origEnd = orig.end.seconds;
    var origDur = Math.max(0.1, origEnd - origStart);
    var srcComp = TM.findComp(orig, ['Text']);
    var srcProp = TM.findProp(srcComp, 'Source Text');
    var baseJsonStr = String(srcProp.getValue());
    var createdClips = [];

    try {
      for (var i = 0; i < units.length; i++) {
        if (i >= cap.freeTrackIndices.length) {
          throw new Error('Insufficient empty unlocked video tracks for split unit #' + (i + 1) + ' (' + units.length + ' needed, ' + cap.freeTrackIndices.length + ' free).');
        }
        var trkIdx = cap.freeTrackIndices[i];
        var track = s.seq.videoTracks[trkIdx];
        var u = units[i];
        var targetStart = origStart + Math.max(0, Number(u.delaySec) || 0);
        if (targetStart >= origEnd - 0.04) { targetStart = Math.max(origStart, origEnd - 0.1); }
        var clipBefore = track.clips.numItems;
        track.overwriteClip(orig.projectItem, targetStart);
        if (track.clips.numItems <= clipBefore) {
          throw new Error('CLIP_INSERT_FAILED: Premiere did not insert duplicate clip on track V' + (trkIdx + 1));
        }
        var newClip = null;
        for (var ci = 0; ci < track.clips.numItems; ci++) {
          var cand = track.clips[ci];
          if (Math.abs(cand.start.seconds - targetStart) <= 0.05) { newClip = cand; break; }
        }
        if (!newClip) { throw new Error('CLIP_VERIFY_FAILED: Inserted clip reference not found on V' + (trkIdx + 1)); }
        createdClips.push(newClip);
        try { newClip.end = TM.mkTime(origEnd); } catch (eEnd) {}

        var ncComp = TM.findComp(newClip, ['Text']);
        var ncProp = TM.findProp(ncComp, 'Source Text');
        if (!ncProp) { throw new Error('SOURCE_TEXT_MISSING: Split clip lacks Text -> Source Text component.'); }
        var clonedJson = JSON.parse(baseJsonStr);
        clonedJson.textEditValue = String(u.text);
        ncProp.setValue(JSON.stringify(clonedJson), true);

        var verifyRead = TM.readText(newClip);
        if (!verifyRead.readable || verifyRead.text !== String(u.text)) {
          throw new Error('SOURCE_TEXT_VERIFY_FAILED: Expected "' + u.text + '", got "' + verifyRead.text + '"');
        }
      }

      return tmOk({
        strategy: 'multi-clip',
        originalPreserved: true,
        createdCount: createdClips.length,
        layoutWarning: 'Original typography JSON fields preserved; proportional character kerning may require manual X fine-tuning.',
        verified: true
      });
    } catch (eSplit) {
      var remain = 0;
      for (var ri = createdClips.length - 1; ri >= 0; ri--) {
        try {
          if (typeof createdClips[ri].remove === 'function') { createdClips[ri].remove(false, false); }
          else { remain++; }
        } catch (eRm) { remain++; }
      }
      var rbMsg = remain > 0 ? (' Incomplete rollback: ' + remain + ' created clip(s) could not be auto-removed.') : ' All created split clips removed cleanly.';
      return tmErr(String(eSplit) + rbMsg, 'SPLIT_FAILED_ROLLED_BACK');
    }
  } catch (e) { return tmErr(e, 'MULTI_CLIP_SPLIT_FAILED'); }
}

function hasPluginDirectionalBlur(pluginOps) {
  if (!pluginOps || !pluginOps.length) { return false; }
  for (var i = 0; i < pluginOps.length; i++) {
    var id = String(pluginOps[i].pluginId || '');
    if (id === 's_blurDirectional' || id === 'bcc_directionalBlur') { return true; }
  }
  return false;
}

TM.PPRO_PLUGIN_CANDIDATES = [
  { id: 's_shake', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Shake', 'Sapphire Shake'] },
  { id: 's_glow', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Glow', 'Sapphire Glow'] },
  { id: 's_blur', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Blur', 'Sapphire Blur'] },
  { id: 's_blurMotion', vendor: 'Boris FX', suite: 'sapphire', names: ['S_BlurMotion', 'Sapphire BlurMotion'] },
  { id: 's_blurDirectional', vendor: 'Boris FX', suite: 'sapphire', names: ['S_BlurDirectional', 'Sapphire BlurDirectional'] },
  { id: 's_blurRadial', vendor: 'Boris FX', suite: 'sapphire', names: ['S_BlurRadial', 'Sapphire BlurRadial'] },
  { id: 's_distort', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Distort', 'Sapphire Distort'] },
  { id: 's_warpTransform', vendor: 'Boris FX', suite: 'sapphire', names: ['S_WarpTransform', 'Sapphire WarpTransform'] },
  { id: 's_flicker', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Flicker', 'Sapphire Flicker'] },
  { id: 's_glint', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Glint', 'Sapphire Glint'] },
  { id: 's_rays', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Rays', 'Sapphire Rays'] },
  { id: 's_edgeRays', vendor: 'Boris FX', suite: 'sapphire', names: ['S_EdgeRays', 'Sapphire EdgeRays'] },
  { id: 's_gradient', vendor: 'Boris FX', suite: 'sapphire', names: ['S_Gradient', 'Sapphire Gradient'] },
  { id: 's_dissolveGlow', vendor: 'Boris FX', suite: 'sapphire', names: ['S_DissolveGlow', 'Sapphire DissolveGlow'] },
  { id: 's_dissolveShake', vendor: 'Boris FX', suite: 'sapphire', names: ['S_DissolveShake', 'Sapphire DissolveShake'] },
  { id: 's_dissolveBlur', vendor: 'Boris FX', suite: 'sapphire', names: ['S_DissolveBlur', 'Sapphire DissolveBlur'] },
  { id: 'bcc_videoGlitch', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Video Glitch', 'BCC VideoGlitch', 'BCC3 Video Glitch'] },
  { id: 'bcc_glow', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Glow', 'BCC Film Glow', 'BCC Glow2', 'BCC Fast Film Glow'] },
  { id: 'bcc_gaussianBlur', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Gaussian Blur', 'BCC GaussianBlur'] },
  { id: 'bcc_directionalBlur', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Directional Blur', 'BCC DirectionalBlur'] },
  { id: 'bcc_radialBlur', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Radial Blur', 'BCC RadialBlur'] },
  { id: 'bcc_motionBlur', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Motion Blur', 'BCC MotionBlur'] },
  { id: 'bcc_lensBlur', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Lens Blur', 'BCC Fast Lens Blur', 'BCC LensBlur'] },
  { id: 'bcc_lightSweep', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Light Sweep', 'BCC LightSweep'] },
  { id: 'bcc_lightRays', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Rays', 'BCC Light Rays'] },
  { id: 'bcc_turbulence', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Turbulence', 'BCC3 Turbulence'] },
  { id: 'bcc_rgbPixelNoise', vendor: 'Boris FX', suite: 'continuum', names: ['BCC RGB Pixel Noise', 'BCC RGBPixelNoise'] },
  { id: 'bcc_typeOnText', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Type On Text', 'BCC TypeOnText'] },
  { id: 'bcc_titleStudio', vendor: 'Boris FX', suite: 'continuum', names: ['BCC Title Studio', 'BCC TitleStudio'] },
  { id: 'deep_glow_2', vendor: 'aescripts', suite: 'other', names: ['Deep Glow 2', 'DeepGlow2'] },
  { id: 'shadow_studio_3', vendor: 'aescripts', suite: 'other', names: ['Shadow Studio 3'] },
  { id: 'displacer_pro', vendor: 'aescripts', suite: 'other', names: ['Displacer Pro', 'DisplacerPro'] }
];

TM.normPluginStr = function (s) {
  return String(s || '').toLowerCase().replace(/[\s_\-\.:\(\)]+/g, '');
};

TM.inspectComponentParameters = function (comp) {
  var params = [];
  if (!comp || !comp.properties) { return params; }
  for (var i = 0; i < comp.properties.numItems; i++) {
    var pr = comp.properties[i];
    if (!pr) { continue; }
    var val = null, vType = 'unknown', dims = 1;
    try { val = pr.getValue(); } catch (eVal) { vType = 'custom'; }
    if (vType !== 'custom') {
      if (TM.isArr(val)) {
        dims = val.length;
        vType = (dims === 4 && typeof pr.setColorValue === 'function') ? 'color' : (dims >= 3 ? 'point3d' : 'point2d');
      } else if (typeof val === 'boolean') {
        vType = 'bool';
      } else if (typeof val === 'number') {
        vType = 'scalar';
      } else if (typeof pr.setColorValue === 'function') {
        vType = 'color'; dims = 4;
      } else {
        vType = 'custom';
      }
    }
    var kfOk = false;
    try { kfOk = TM.supportsKeyframes(pr); } catch (eKf) {}
    params.push({
      index: i,
      displayName: String(pr.displayName || ''),
      matchName: String(pr.matchName || ''),
      valueType: vType,
      vectorDims: dims,
      currentValue: val,
      keyframeSupport: kfOk,
      _propRef: pr
    });
  }
  return params;
};

TM.resolveDynamicParam = function (inspectedParams, propPlan) {
  var cands = [], i;
  if (propPlan.matchNames) { for (i = 0; i < propPlan.matchNames.length; i++) { cands.push(propPlan.matchNames[i]); } }
  if (propPlan.aliases) { for (i = 0; i < propPlan.aliases.length; i++) { cands.push(propPlan.aliases[i]); } }
  for (var c = 0; c < cands.length; c++) {
    var nc = TM.normPluginStr(cands[c]);
    for (var p = 0; p < inspectedParams.length; p++) {
      var ip = inspectedParams[p];
      if ((ip.matchName && (ip.matchName === cands[c] || TM.normPluginStr(ip.matchName) === nc)) ||
          (ip.displayName && TM.normPluginStr(ip.displayName) === nc)) {
        return ip;
      }
    }
  }
  return null;
};

TM.resolveQEEffectCandidates = function (candidates) {
  var q = TM.enableQE();
  if (!q) { return { available: false, reason: 'QE_UNAVAILABLE' }; }
  for (var i = 0; i < candidates.length; i++) {
    var nm = String(candidates[i] || '');
    if (!nm) { continue; }
    try {
      var fx = q.project.getVideoEffectByName(nm);
      if (fx) { return { available: true, resolvedName: nm, qeEffect: fx }; }
    } catch (eLook) {}
  }
  return { available: false, reason: 'Third-party effect not returned by qe.project.getVideoEffectByName: ' + candidates.join(', ') };
};

TM.countMatchingComps = function (clip, cands) {
  if (!clip || !clip.components) { return []; }
  var out = [], normC = [], c;
  for (c = 0; c < cands.length; c++) { normC.push(TM.normPluginStr(cands[c])); }
  for (var i = 0; i < clip.components.numItems; i++) {
    var comp = clip.components[i];
    var nd = TM.normPluginStr(comp.displayName);
    var nm = TM.normPluginStr(comp.matchName);
    for (var k = 0; k < normC.length; k++) {
      if ((nd && nd.indexOf(normC[k]) !== -1) || (nm && nm.indexOf(normC[k]) !== -1)) {
        out.push({ comp: comp, index: i, displayName: String(comp.displayName || ''), matchName: String(comp.matchName || '') });
        break;
      }
    }
  }
  return out;
};

TM.ensureThirdPartyEffect = function (clip, seq, op, insertedLog) {
  var cands = (op.matchNameCandidates && op.matchNameCandidates.length) ? op.matchNameCandidates : [op.displayName || op.pluginId];
  var qeRes = TM.resolveQEEffectCandidates(cands);
  if (!qeRes.available || !qeRes.qeEffect) {
    throw new Error('PLUGIN_UNAVAILABLE: ' + (qeRes.reason || op.displayName));
  }
  var qeClip = TM.findQEClip(clip, seq);
  if (!qeClip || typeof qeClip.addVideoEffect !== 'function') {
    throw new Error('QE_UNAVAILABLE: Could not locate QE video item for "' + clip.name + '".');
  }
  // Safe ownership guarantee: never silently hijack an unrelated existing user third-party effect!
  var before = TM.countMatchingComps(clip, cands);
  var ok = false;
  try { ok = qeClip.addVideoEffect(qeRes.qeEffect); } catch (eA) { throw new Error('PLUGIN_INSERTION_FAILED: ' + eA); }
  if (ok === false) { throw new Error('PLUGIN_INSERTION_FAILED: QE addVideoEffect returned false for ' + qeRes.resolvedName); }

  var after = TM.countMatchingComps(clip, cands);
  if (after.length <= before.length) {
    throw new Error('PLUGIN_VERIFICATION_FAILED: Inserted "' + qeRes.resolvedName + '" via QE, but TrackItem.components count stayed ' + before.length);
  }
  var added = after[after.length - 1];
  if (insertedLog) {
    insertedLog.push({ effectId: op.pluginId, comp: added.comp, componentIndex: added.index, displayName: added.displayName, matchName: added.matchName, qeClip: qeClip });
  }
  return added;
};

TM.applyPluginOperations = function (clip, seq, pluginOps, inSec, mode, phaseSlot, snapshots, insertedEffects, verifiedEffects, verifiedProps, partialNotices) {
  var keysWritten = 0;
  for (var i = 0; i < pluginOps.length; i++) {
    var op = pluginOps[i];
    if (op.errors && op.errors.length) {
      throw new Error('PLUGIN_PARAM_SPEC_INVALID: ' + op.errors.join('; '));
    }
    var added = TM.ensureThirdPartyEffect(clip, seq, op, insertedEffects);
    var liveParams = TM.inspectComponentParameters(added.comp);
    var propPlans = op.properties || [];
    for (var j = 0; j < propPlans.length; j++) {
      var pp = propPlans[j];
      var liveP = TM.resolveDynamicParam(liveParams, pp);
      if (!liveP || !liveP._propRef) {
        throw new Error('PLUGIN_PARAM_MISSING: Could not dynamically resolve "' + pp.displayName + '" on "' + added.displayName + '".');
      }
      if (liveP.valueType === 'custom' || liveP.valueType === 'unknown') {
        throw new Error('PLUGIN_PARAM_UNSUPPORTED: Parameter "' + liveP.displayName + '" has unsupported type "' + liveP.valueType + '".');
      }
      if ((pp.valueType === 'point2d' || pp.valueType === 'point3d') && liveP.valueType === 'scalar') {
        throw new Error('TYPE_MISMATCH: Refusing to write vector into scalar parameter "' + liveP.displayName + '".');
      }
      if ((pp.valueType === 'scalar' || pp.valueType === 'angle') && (liveP.valueType === 'point2d' || liveP.valueType === 'point3d')) {
        throw new Error('TYPE_MISMATCH: Refusing to write scalar into vector parameter "' + liveP.displayName + '".');
      }
      var pr = liveP._propRef;
      snapshots.push(TM.snapshotProp(pr, 'plugin.' + op.pluginId + '.' + pp.channel));
      var midSec = inSec;
      var kfs = pp.keyframes || [];
      if (kfs.length > 0 && (mode === 'replace' || mode === 'replace_props')) {
        TM.clearSlot(pr, phaseSlot, midSec, TM.restValue(pr, midSec));
      }
      if (pp.valueType === 'color') {
        var cVal = kfs.length ? kfs[0].value : [1, 1, 1, 1];
        var cArr = TM.isArr(cVal) ? cVal : TM.colorHexToPremiereColor(cVal);
        if (typeof pr.setColorValue === 'function') {
          pr.setColorValue(cArr[0], cArr[1], cArr[2], cArr[3] !== undefined ? cArr[3] : 255, true);
        } else {
          pr.setValue(cArr, true);
        }
        verifiedProps.push(op.pluginId + '.' + pp.channel);
      } else if (pp.valueType === 'point2d' || pp.valueType === 'point3d') {
        if (!TM.supportsKeyframes(pr)) {
          throw new Error('KEYFRAME_UNSUPPORTED: Vector parameter "' + liveP.displayName + '" is not keyframeable.');
        }
        var vEntries = [];
        for (var vi = 0; vi < kfs.length; vi++) {
          vEntries.push({ tAbs: inSec + kfs[vi].tSec, val: kfs[vi].value, interpolation: kfs[vi].interpolation || 'linear' });
        }
        TM.writeScheduledKeys(pr, vEntries);
        var vv = TM.verifyPropKeys(pr, vEntries, 0.05);
        if (!vv.ok) { throw new Error('PLUGIN_READBACK_FAILED: ' + vv.reason); }
        keysWritten += vEntries.length;
        verifiedProps.push(op.pluginId + '.' + pp.channel);
      } else {
        if (!TM.supportsKeyframes(pr) && kfs.length > 1) {
          throw new Error('KEYFRAME_UNSUPPORTED: Scalar parameter "' + liveP.displayName + '" is not keyframeable.');
        }
        keysWritten += TM.applyScalarEffectTrack(pr, kfs, inSec, 0.5, pp.min, pp.max);
        verifiedProps.push(op.pluginId + '.' + pp.channel);
      }
    }
    verifiedEffects.push(op.pluginId + '(' + added.displayName + ')');
  }
  return keysWritten;
};

function tmDiscoverPlugins() {
  try {
    var q = TM.enableQE();
    var rawList = [];
    if (q && typeof q.project.getVideoEffectList === 'function') {
      try {
        var lst = q.project.getVideoEffectList();
        if (lst) { for (var li = 0; li < lst.length; li++) { rawList.push(String(lst[li])); } }
      } catch (eL) {}
    }

    var seq = app.project ? app.project.activeSequence : null;
    var clip = (seq && seq.getSelection() && seq.getSelection().length) ? seq.getSelection()[0] : null;
    var thirdPartyList = [];
    var candidates = {};

    for (var i = 0; i < TM.PPRO_PLUGIN_CANDIDATES.length; i++) {
      var cand = TM.PPRO_PLUGIN_CANDIDATES[i];
      var res = TM.resolveQEEffectCandidates(cand.names);
      var attached = clip ? TM.countMatchingComps(clip, cand.names) : [];
      var params = attached.length ? TM.inspectComponentParameters(attached[0].comp) : null;
      var serialParams = null;
      if (params) {
        serialParams = [];
        for (var pi = 0; pi < params.length; pi++) {
          serialParams.push({
            index: params[pi].index,
            displayName: params[pi].displayName,
            matchName: params[pi].matchName,
            valueType: params[pi].valueType,
            vectorDims: params[pi].vectorDims,
            keyframeSupport: params[pi].keyframeSupport
          });
        }
      }
      var avail = !!res.available || attached.length > 0;
      candidates[cand.id] = {
        available: avail,
        displayName: res.resolvedName || (attached.length ? attached[0].displayName : cand.names[0]),
        matchName: attached.length ? attached[0].matchName : (res.resolvedName || cand.names[0]),
        parameters: serialParams
      };
      if (avail) {
        thirdPartyList.push({
          pluginKey: cand.id,
          vendor: cand.vendor,
          displayName: candidates[cand.id].displayName,
          matchName: candidates[cand.id].matchName,
          parameters: serialParams
        });
      }
    }

    return tmOk({
      host: 'PPRO',
      version: String(app.version || 'unknown'),
      qeAvailable: !!q,
      rawVideoEffectsCount: rawList.length,
      thirdPartyEffects: thirdPartyList,
      candidates: candidates
    });
  } catch (e) { return tmErr(e, 'DISCOVER_PLUGINS_FAILED'); }
}

function tmInspectEffectParams(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || '{}') || {};
    var seq = app.project ? app.project.activeSequence : null;
    if (!seq) { return tmErr('No active sequence.', 'NO_SEQUENCE'); }
    var sel = seq.getSelection();
    if (!sel || !sel.length) { return tmErr('Select a clip with attached effects to inspect parameters.', 'NO_SELECTION'); }
    var clip = sel[0];
    var target = String(opts.matchName || opts.displayName || '');
    var matches = target ? TM.countMatchingComps(clip, [target]) : [];
    if (!matches.length && clip.components && clip.components.numItems > 0) {
      // Return component summary list when no filter matched
      var all = [];
      for (var ci = 0; ci < clip.components.numItems; ci++) {
        all.push({ index: ci, displayName: clip.components[ci].displayName, matchName: clip.components[ci].matchName });
      }
      return tmOk({ found: false, components: all });
    }
    var params = TM.inspectComponentParameters(matches[0].comp);
    var out = [];
    for (var i = 0; i < params.length; i++) {
      out.push({
        index: params[i].index,
        displayName: params[i].displayName,
        matchName: params[i].matchName,
        valueType: params[i].valueType,
        vectorDims: params[i].vectorDims,
        keyframeSupport: params[i].keyframeSupport,
        currentValue: params[i].currentValue
      });
    }
    return tmOk({ found: true, displayName: matches[0].displayName, matchName: matches[0].matchName, parameters: out });
  } catch (e) { return tmErr(e, 'INSPECT_EFFECT_FAILED'); }
}

function tmTestPluginEffect(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || '{}') || {};
    if (!opts.confirmed) { return tmErr('Testing effect requires explicit user confirmation on a disposable test clip.', 'CONFIRMATION_REQUIRED'); }
    var s = TM.selection();
    var clip = null;
    if (s.sel) {
      for (var si = 0; si < s.sel.length; si++) {
        if (s.sel[si] && s.sel[si].mediaType !== 'Audio') { clip = s.sel[si]; break; }
      }
    }
    if (!clip) { return tmErr('Select a video or graphic clip on the timeline first.', 'NO_SELECTION'); }
    var inserted = [];
    var added = TM.ensureThirdPartyEffect(clip, s.seq, {
      pluginId: opts.pluginId || 'test_plugin',
      displayName: opts.displayName || '',
      matchNameCandidates: opts.matchNameCandidates || [opts.matchName || opts.displayName]
    }, inserted);
    var params = TM.inspectComponentParameters(added.comp);
    var cleanParams = [];
    for (var i = 0; i < params.length; i++) {
      cleanParams.push({ index: params[i].index, displayName: params[i].displayName, matchName: params[i].matchName, valueType: params[i].valueType, vectorDims: params[i].vectorDims, keyframeSupport: params[i].keyframeSupport });
    }
    var rem = TM.cleanupInsertedEffects(inserted);
    return tmOk({
      ok: true,
      insertedAndVerified: true,
      displayName: added.displayName,
      matchName: added.matchName,
      parameters: cleanParams,
      cleanupIncomplete: rem
    });
  } catch (e) { return tmErr(e, 'TEST_PLUGIN_EFFECT_FAILED'); }
}

TM.userPresetsFile = function () {
  var dir = new Folder(Folder.myDocuments.fsName + '/TextMotion');
  if (!dir.exists) { try { dir.create(); } catch (eD) {} }
  return new File(dir.fsName + '/user-presets.json');
};

function tmLoadUserPresets() {
  try {
    var f = TM.userPresetsFile();
    if (!f.exists) { return tmOk({ presets: [], path: f.fsName }); }
    f.encoding = 'UTF-8';
    f.open('r');
    var raw = f.read();
    f.close();
    var arr = tmJsonParse(raw || '[]');
    if (!TM.isArr(arr)) { arr = []; }
    return tmOk({ presets: arr, path: f.fsName });
  } catch (e) { return tmErr(e, 'LOAD_USER_PRESETS_FAILED'); }
}

function tmSaveUserPreset(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || '{}') || {};
    var item = opts.preset || opts;
    if (!item || !item.id || !item.name) { return tmErr('Preset id and name are required.', 'INVALID_PRESET'); }
    var f = TM.userPresetsFile();
    var arr = [];
    if (f.exists) {
      f.encoding = 'UTF-8';
      f.open('r');
      var raw = f.read();
      f.close();
      var parsed = tmJsonParse(raw || '[]');
      if (TM.isArr(parsed)) { arr = parsed; }
    }
    var out = [item];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].id !== item.id) { out.push(arr[i]); }
    }
    f.encoding = 'UTF-8';
    if (!f.open('w')) { return tmErr('Unable to open user-presets.json for writing.', 'WRITE_FAILED'); }
    f.write(JSON.stringify(out));
    f.close();
    return tmOk({ ok: true, count: out.length, path: f.fsName, presets: out });
  } catch (e) { return tmErr(e, 'SAVE_USER_PRESET_FAILED'); }
}

function tmDeleteUserPreset(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || '{}') || {};
    var targetId = String(opts.id || '');
    var f = TM.userPresetsFile();
    if (!f.exists) { return tmOk({ ok: true, count: 0, presets: [] }); }
    f.encoding = 'UTF-8';
    f.open('r');
    var raw = f.read();
    f.close();
    var arr = tmJsonParse(raw || '[]');
    var out = [];
    if (TM.isArr(arr)) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].id !== targetId) { out.push(arr[i]); }
      }
    }
    f.open('w');
    f.write(JSON.stringify(out));
    f.close();
    return tmOk({ ok: true, count: out.length, presets: out });
  } catch (e) { return tmErr(e, 'DELETE_USER_PRESET_FAILED'); }
}

function tmApplyWordCaptions(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || '{}') || {};
    var chunks = data.chunks || [];
    if (!TM.isArr(chunks) || chunks.length === 0) {
      return tmErr('Caption chunks array is required.', 'INVALID_CHUNKS');
    }
    var style = String(data.style || 'pop');
    var mogrtPath = data.mogrtPath ? String(data.mogrtPath) : '';
    var s = TM.selection();
    if (!s.sel || s.sel.length === 0 || s.sel[0].mediaType === 'Audio') {
      return tmErr('Select a text or graphic clip on the timeline first.', 'NO_SELECTION');
    }
    var orig = s.sel[0];
    var seq = s.seq;
    var vTrackCount = seq && seq.videoTracks ? (seq.videoTracks.numTracks !== undefined ? seq.videoTracks.numTracks : (seq.videoTracks.numItems || 0)) : 0;
    if (!seq || !seq.videoTracks || vTrackCount < 1) {
      return tmErr('No active video sequence found.', 'NO_SEQUENCE');
    }

    var textCompNames = ['AE.ADBE GraphicText', 'AE.ADBE Text', 'Text'];
    var textPropNames = ['ADBE Text Document', 'Source Text', 'Quelltext'];
    var srcComp = TM.findComp(orig, textCompNames);
    var srcProp = srcComp ? TM.findPropAny(srcComp, textPropNames) : null;
    var baseJsonStr = '';
    if (srcProp) {
      try {
        baseJsonStr = String(srcProp.getValue());
        var parsedCheck = JSON.parse(baseJsonStr);
        if (!parsedCheck || typeof parsedCheck.textEditValue !== 'string') {
          baseJsonStr = '';
        }
      } catch (eChk) {
        baseJsonStr = '';
      }
    }
    if (!baseJsonStr && !mogrtPath) {
      return tmErr('Selected clip Source Text is not writable JSON; supply a bundled .mogrt or choose a standard Essential Graphics text clip.', 'SOURCE_TEXT_UNAVAILABLE');
    }

    // Sort a shallow copy chronologically so overlapping or edited cues stay sequential
    var orderedChunks = [];
    var k;
    for (k = 0; k < chunks.length; k++) {
      if (!chunks[k]) { continue; }
      var cSt = Math.max(0, Number(chunks[k].startTime) || 0);
      var cEn = Math.max(cSt + 0.08, Number(chunks[k].endTime) || (cSt + 0.3));
      orderedChunks.push({ text: String(chunks[k].text || ''), startTime: cSt, endTime: cEn });
    }
    if (orderedChunks.length === 0) {
      return tmErr('No valid caption cues to apply.', 'INVALID_CHUNKS');
    }
    orderedChunks.sort(function (a, b) { return a.startTime - b.startTime; });
    if (String(data.mode || '') === 'cues') {
      for (k = 0; k < orderedChunks.length - 1; k++) {
        if (orderedChunks[k].endTime > orderedChunks[k + 1].startTime) {
          orderedChunks[k].endTime = Math.max(orderedChunks[k].startTime + 0.05, orderedChunks[k + 1].startTime);
        }
      }
    }

    // Find one unlocked empty video track above the selected clip covering the FULL cue span
    var cap = TM.inspectSplitCapability(orig, seq);
    var baseStart = orig.start.seconds;
    var spanStart = baseStart + orderedChunks[0].startTime;
    var spanEnd = baseStart + orderedChunks[orderedChunks.length - 1].endTime;
    for (k = 0; k < orderedChunks.length; k++) {
      if (baseStart + orderedChunks[k].endTime > spanEnd) {
        spanEnd = baseStart + orderedChunks[k].endTime;
      }
    }
    var targetTrackIdx = -1;
    var cands = (cap && cap.freeTrackIndices && cap.freeTrackIndices.length > 0) ? cap.freeTrackIndices : [];
    for (k = 0; k < cands.length; k++) {
      var ti = cands[k];
      if (seq.videoTracks[ti] && TM.trackFree(seq.videoTracks[ti], spanStart, spanEnd + 0.05)) {
        targetTrackIdx = ti;
        break;
      }
    }
    if (targetTrackIdx < 0) {
      return tmErr('Add one empty unlocked video track above your selected text clip covering the full caption duration.', 'NO_FREE_TRACK');
    }
    var track = seq.videoTracks[targetTrackIdx];
    var created = [];

    function alreadyCreated(candClip) {
      for (var ai = 0; ai < created.length; ai++) {
        if (created[ai] === candClip) { return true; }
      }
      return false;
    }

    try {
      for (var i = 0; i < orderedChunks.length; i++) {
        var ch = orderedChunks[i];
        var stSec = baseStart + ch.startTime;
        var enSec = baseStart + Math.max(ch.startTime + 0.05, ch.endTime);
        var newClip = null;
        if (mogrtPath && typeof seq.importMGT === 'function') {
          try {
            newClip = seq.importMGT(mogrtPath, stSec, targetTrackIdx, 0);
          } catch (eMgt) {
            newClip = null;
          }
        }
        if (!newClip) {
          track.overwriteClip(orig.projectItem, stSec);
          for (var ci = track.clips.numItems - 1; ci >= 0; ci--) {
            var cand = track.clips[ci];
            if (!alreadyCreated(cand) && Math.abs(cand.start.seconds - stSec) <= 0.08) {
              newClip = cand;
              break;
            }
          }
        }
        if (!newClip) {
          throw new Error('CLIP_INSERT_FAILED: Could not place caption chunk #' + (i + 1) + '.');
        }
        created.push(newClip);
        try {
          newClip.end = TM.mkTime(enSec);
        } catch (eEnd) {}

        var ncComp = TM.findComp(newClip, textCompNames);
        var ncProp = ncComp ? TM.findPropAny(ncComp, textPropNames) : null;
        if (ncProp && baseJsonStr) {
          var cloned = JSON.parse(baseJsonStr);
          cloned.textEditValue = String(ch.text || '');
          ncProp.setValue(JSON.stringify(cloned), true);
        }

        // Apply clean Pop / Highlight / Reveal keyframes via language-independent matchNames
        var P = TM.getProps(newClip);
        var inPoint = (TM.TIME_BASE === 'inpoint' && newClip.inPoint) ? newClip.inPoint.seconds : stSec;
        var span = Math.max(0.08, enSec - stSec);
        var pDur = Math.min(0.14, span * 0.45);
        if (P.scale && TM.supportsKeyframes(P.scale)) {
          var baseScale = TM.restValue(P.scale, inPoint);
          if (typeof baseScale === 'number' && isFinite(baseScale)) {
            if (!P.scale.isTimeVarying()) { P.scale.setTimeVarying(true); }
            var sStart = style === 'pop' ? baseScale * 0.78 : (style === 'highlight' ? baseScale * 0.96 : baseScale);
            var sPeak = style === 'pop' ? baseScale * 1.08 : (style === 'highlight' ? baseScale * 1.12 : baseScale);
            var t0 = TM.mkTime(inPoint);
            var t1 = TM.mkTime(inPoint + pDur * 0.65);
            var t2 = TM.mkTime(inPoint + pDur);
            P.scale.addKey(t0); P.scale.setValueAtKey(t0, sStart, true);
            if (style === 'pop' || style === 'highlight') {
              P.scale.addKey(t1); P.scale.setValueAtKey(t1, sPeak, true);
              P.scale.addKey(t2); P.scale.setValueAtKey(t2, baseScale, true);
            }
          }
        }
        if (P.opacity && TM.supportsKeyframes(P.opacity)) {
          var baseOp = TM.restValue(P.opacity, inPoint);
          if (typeof baseOp === 'number' && isFinite(baseOp)) {
            if (!P.opacity.isTimeVarying()) { P.opacity.setTimeVarying(true); }
            var o0 = style === 'highlight' ? baseOp * 0.8 : 0;
            var ot0 = TM.mkTime(inPoint);
            var ot1 = TM.mkTime(inPoint + Math.min(0.12, pDur));
            P.opacity.addKey(ot0); P.opacity.setValueAtKey(ot0, o0, true);
            P.opacity.addKey(ot1); P.opacity.setValueAtKey(ot1, baseOp, true);
          }
        }
        if (style === 'reveal' && P.pos && TM.supportsKeyframes(P.pos)) {
          var basePos = TM.coerceVec2(TM.restValue(P.pos, inPoint));
          if (basePos) {
            if (!P.pos.isTimeVarying()) { P.pos.setTimeVarying(true); }
            var isNorm = Math.abs(basePos[0]) <= 10 && Math.abs(basePos[1]) <= 10;
            var dy = isNorm ? (18 / 1080) : 18;
            var pt0 = TM.mkTime(inPoint);
            var pt1 = TM.mkTime(inPoint + pDur);
            P.pos.addKey(pt0); P.pos.setValueAtKey(pt0, [basePos[0], basePos[1] + dy], true);
            P.pos.addKey(pt1); P.pos.setValueAtKey(pt1, [basePos[0], basePos[1]], true);
          }
        }
      }
    } catch (errCap) {
      for (var ri = created.length - 1; ri >= 0; ri--) {
        try { if (typeof created[ri].remove === 'function') { created[ri].remove(false, false); } } catch (eRm) {}
      }
      throw errCap;
    }

    return tmOk({
      host: 'PPRO',
      mode: String(data.mode || 'words'),
      style: style,
      trackIndex: targetTrackIdx,
      chunksCreated: created.length
    });
  } catch (e) { return tmErr(e, 'PPRO_CAPTIONS_FAILED'); }
}

$._TMN_ = {
  getRuntimeInfo: tmGetRuntimeInfo,
  getLibraryPath: tmGetLibraryPath,
  getSelection: tmGetSelection,
  applyAnimationPlan: tmApplyAnimationPlan,
  inspectSplitCapability: tmInspectSplitCapability,
  executeMultiClipSplit: tmExecuteMultiClipSplit,
  applyWordCaptions: tmApplyWordCaptions,
  loadUserPresets: tmLoadUserPresets,
  saveUserPreset: tmSaveUserPreset,
  deleteUserPreset: tmDeleteUserPreset,
  applyPreset: tmApplyPreset,
  alignClips: tmAlignClips,
  clearAnimation: tmClearAnimation,
  restorePrevious: tmRestorePrevious,
  getMarkers: tmGetMarkers,
  inspectClip: tmInspectClip,
  discoverEffects: tmDiscoverEffects,
  discoverPlugins: tmDiscoverPlugins,
  inspectEffectParams: tmInspectEffectParams,
  testPluginEffect: tmTestPluginEffect,
  verifyPhase1: tmVerifyPhase1,
  importTemplate: tmImportTemplate,
  readTemplateParams: tmReadTemplateParams,
  setTemplateParams: tmSetTemplateParams,
  listSFX: tmListSFX,
  placeSFX: tmPlaceSFX,
  probeP0: tmProbeP0,
  probeP1: tmProbeP1,
  probeP2: tmProbeP2
};
