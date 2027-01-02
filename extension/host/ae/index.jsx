// Text Motion Native — After Effects 2023+ Host (ES3, single self-contained file).

if (typeof JSON === "undefined") {
  JSON = {};
}
if (typeof JSON.stringify !== "function") {
  (function () {
    function q(s) {
      return (
        '"' +
        s
          .replace(/\\/g, "\\\\")
          .replace(/"/g, '\\"')
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/\t/g, "\\t") +
        '"'
      );
    }
    JSON.stringify = function (v) {
      var t = typeof v,
        i,
        out;
      if (v === null || t === "undefined" || t === "function") {
        return "null";
      }
      if (t === "number") {
        return isFinite(v) ? String(v) : "null";
      }
      if (t === "boolean") {
        return String(v);
      }
      if (t === "string") {
        return q(v);
      }
      if (v instanceof Array) {
        out = [];
        for (i = 0; i < v.length; i++) {
          out.push(JSON.stringify(v[i]));
        }
        return "[" + out.join(",") + "]";
      }
      out = [];
      for (var k in v) {
        if (v.hasOwnProperty(k) && typeof v[k] !== "function") {
          out.push(q(k) + ":" + JSON.stringify(v[k]));
        }
      }
      return "{" + out.join(",") + "}";
    };
  })();
}
if (typeof JSON.parse !== "function") {
  JSON.parse = function (s) {
    var chk = s
      .replace(/\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g, "@")
      .replace(
        /"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g,
        "]"
      )
      .replace(/(?:^|:|,)(?:\s*\[)+/g, "");
    if (!/^[\],:{}\s]*$/.test(chk)) {
      throw new Error("Invalid JSON");
    }
    return eval("(" + s + ")");
  };
}

function tmJsonParse(s) {
  try {
    return JSON.parse(String(s));
  } catch (e0) {
    return eval("(" + String(s) + ")");
  }
}
function tmOk(data) {
  var o = { ok: true },
    k;
  if (data) {
    for (k in data) {
      if (data.hasOwnProperty(k)) {
        o[k] = data[k];
      }
    }
  }
  return JSON.stringify(o);
}
function tmErr(message, code, extra) {
  var o = {
    ok: false,
    code: code || "AE_ERROR",
    message: String(message),
    error: String(message)
  };
  if (extra) {
    for (var k in extra) {
      if (extra.hasOwnProperty(k)) {
        o[k] = extra[k];
      }
    }
  }
  return JSON.stringify(o);
}

var TMAE = {};

TMAE.isArr = function (v) {
  return v && typeof v === "object" && typeof v.length === "number";
};

TMAE.cloneVal = function (v) {
  if (!TMAE.isArr(v)) {
    return v;
  }
  var out = [];
  for (var i = 0; i < v.length; i++) {
    out.push(v[i]);
  }
  return out;
};

TMAE.libraryPath = function () {
  var base = new Folder(Folder.myDocuments.fsName + "/TextMotion");
  if (!base.exists) {
    base.create();
  }
  var tpl = new Folder(base.fsName + "/Templates");
  if (!tpl.exists) {
    tpl.create();
  }
  return tpl.fsName.replace(/\\/g, "/");
};

TMAE.activeComp = function () {
  var item = app.project ? app.project.activeItem : null;
  if (!item || !(item instanceof CompItem)) {
    throw new Error("Open a composition in After Effects first.");
  }
  return item;
};

TMAE.hexToRgb01 = function (hex) {
  var s = String(hex || "#FFFFFF").replace("#", "");
  if (s.length === 3) {
    s =
      s.charAt(0) +
      s.charAt(0) +
      s.charAt(1) +
      s.charAt(1) +
      s.charAt(2) +
      s.charAt(2);
  }
  var r = parseInt(s.substr(0, 2), 16),
    g = parseInt(s.substr(2, 2), 16),
    b = parseInt(s.substr(4, 2), 16);
  if (isNaN(r) || isNaN(g) || isNaN(b)) {
    return [1, 1, 1];
  }
  return [r / 255, g / 255, b / 255];
};

TMAE.readIndex = function () {
  var idxFile = new File(TMAE.libraryPath() + "/index.json");
  if (!idxFile.exists) {
    return { version: 1, templates: [] };
  }
  idxFile.encoding = "UTF-8";
  idxFile.open("r");
  var raw = idxFile.read();
  idxFile.close();
  try {
    var data = JSON.parse(raw);
    if (data && data.templates instanceof Array) {
      return data;
    }
  } catch (e) {}
  return { version: 1, templates: [] };
};

TMAE.writeIndex = function (data) {
  var dir = TMAE.libraryPath();
  var tmp = new File(dir + "/index.json.tmp");
  var target = new File(dir + "/index.json");
  tmp.encoding = "UTF-8";
  if (!tmp.open("w")) {
    throw new Error(
      "Cannot write index.json. Enable Edit > Preferences > Scripting & Expressions > Allow Scripts to Write Files and Access Network."
    );
  }
  tmp.write(JSON.stringify(data));
  tmp.close();
  if (target.exists) {
    target.remove();
  }
  tmp.rename("index.json");
};

TMAE.BUILDERS = [
  {
    id: "letter-fade-up",
    name: "Letter Fade Up",
    category: "letter",
    params: ["Text", "Speed", "Stagger", "Distance", "Text Color"]
  },
  {
    id: "word-fade-up",
    name: "Word Fade Up",
    category: "word",
    params: ["Text", "Speed", "Stagger", "Distance", "Text Color"]
  },
  {
    id: "typewriter",
    name: "Typewriter",
    category: "letter",
    params: ["Text", "Speed", "Text Color"]
  },
  {
    id: "letter-scale-pop",
    name: "Letter Scale Pop",
    category: "letter",
    params: ["Text", "Speed", "Stagger", "Text Color"]
  },
  {
    id: "box-pop",
    name: "Box Highlight Pop",
    category: "captions",
    params: [
      "Text",
      "Speed",
      "Text Color",
      "Box Color",
      "Padding",
      "Roundness"
    ]
  },
  {
    id: "karaoke-box",
    name: "Karaoke Word Box",
    category: "captions",
    params: [
      "Text",
      "Speed",
      "Text Color",
      "Box Color",
      "Padding",
      "Roundness"
    ]
  },
  {
    id: "odds-split",
    name: "Odds Split",
    category: "letter",
    params: ["Text", "Speed", "Distance", "Text Color"]
  },
  {
    id: "decoder",
    name: "Decoder Reveal",
    category: "letter",
    params: ["Text", "Speed", "Text Color"]
  },
  {
    id: "gradient-fill",
    name: "Gradient Fill",
    category: "captions",
    params: ["Text", "Speed", "Text Color", "Box Color"]
  }
];

TMAE.addSlider = function (layer, name, val) {
  var fx = layer
    .property("ADBE Effect Parade")
    .addProperty("ADBE Slider Control");
  fx.name = name;
  fx.property("ADBE Slider Control-0001").setValue(val);
  return fx.property("ADBE Slider Control-0001");
};

TMAE.addColor = function (layer, name, rgb) {
  var fx = layer
    .property("ADBE Effect Parade")
    .addProperty("ADBE Color Control");
  fx.name = name;
  fx.property("ADBE Color Control-0001").setValue(rgb);
  return fx.property("ADBE Color Control-0001");
};

TMAE.snapshotProp = function (prop, label) {
  if (!prop) {
    return null;
  }
  var snap = {
    label: label,
    prop: prop,
    numKeys: prop.numKeys || 0,
    staticVal: null,
    keys: []
  };
  try {
    if (snap.numKeys > 0) {
      for (var i = 1; i <= snap.numKeys; i++) {
        snap.keys.push({
          t: prop.keyTime(i),
          v: TMAE.cloneVal(prop.keyValue(i)),
          inType: prop.keyInInterpolationType(i),
          outType: prop.keyOutInterpolationType(i)
        });
      }
    } else {
      snap.staticVal = TMAE.cloneVal(prop.value);
    }
  } catch (e) {}
  return snap;
};

TMAE.rollbackSnapshots = function (snaps) {
  for (var i = snaps.length - 1; i >= 0; i--) {
    var sn = snaps[i];
    if (!sn || !sn.prop) {
      continue;
    }
    try {
      while (sn.prop.numKeys > 0) {
        sn.prop.removeKey(sn.prop.numKeys);
      }
      if (sn.keys.length > 0) {
        for (var j = 0; j < sn.keys.length; j++) {
          var idx = sn.prop.addKey(sn.keys[j].t);
          sn.prop.setValueAtKey(idx, sn.keys[j].v);
          try {
            sn.prop.setInterpolationTypeAtKey(
              idx,
              sn.keys[j].inType,
              sn.keys[j].outType
            );
          } catch (eTi) {}
        }
      } else if (sn.staticVal !== null && sn.staticVal !== undefined) {
        sn.prop.setValue(sn.staticVal);
      }
    } catch (eRb) {}
  }
};

TMAE.restValue = function (prop, midSec) {
  if (!prop.numKeys || prop.numKeys === 0) {
    return TMAE.cloneVal(prop.value);
  }
  var best = 1,
    bestD = Math.abs(prop.keyTime(1) - midSec);
  for (var i = 2; i <= prop.numKeys; i++) {
    var d = Math.abs(prop.keyTime(i) - midSec);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return TMAE.cloneVal(prop.keyValue(best));
};

TMAE.clearKeysSlot = function (prop, slot, midSec, minSec, maxSec) {
  if (!prop.numKeys || prop.numKeys === 0) {
    return 0;
  }
  var removed = 0;
  for (var i = prop.numKeys; i >= 1; i--) {
    var t = prop.keyTime(i);
    var match = false;
    if (slot === "window") {
      match = t >= minSec - 0.015 && t <= maxSec + 0.015;
    } else if (
      slot === "all" ||
      (slot === "start" && t <= midSec) ||
      (slot === "end" && t > midSec)
    ) {
      match = true;
    }
    if (match) {
      prop.removeKey(i);
      removed++;
    }
  }
  return removed;
};

TMAE.trackValueAt = function (list, tSec, defVal) {
  if (!list || list.length === 0) {
    return defVal;
  }
  if (tSec <= list[0].tSec) {
    return list[0].value;
  }
  for (var i = 1; i < list.length; i++) {
    if (tSec <= list[i].tSec) {
      var a = list[i - 1],
        b = list[i];
      if (b.tSec === a.tSec) {
        return b.value;
      }
      return (
        a.value + (b.value - a.value) * ((tSec - a.tSec) / (b.tSec - a.tSec))
      );
    }
  }
  return list[list.length - 1].value;
};

TMAE.valsNear = function (a, b, tol) {
  if (TMAE.isArr(a) && TMAE.isArr(b)) {
    var len = Math.min(a.length, b.length);
    for (var i = 0; i < len; i++) {
      if (Math.abs(Number(a[i]) - Number(b[i])) > tol) {
        return false;
      }
    }
    return true;
  }
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= tol;
  }
  return true;
};

TMAE.applyEaseToKey = function (
  prop,
  keyIdx,
  interp,
  bezier,
  dims,
  easeInfluence
) {
  try {
    if (interp === "hold") {
      prop.setInterpolationTypeAtKey(
        keyIdx,
        KeyframeInterpolationType.HOLD,
        KeyframeInterpolationType.HOLD
      );
      return;
    }
    if (
      interp === "bezier" ||
      interp === "continuous" ||
      interp === "autoBezier"
    ) {
      prop.setInterpolationTypeAtKey(
        keyIdx,
        KeyframeInterpolationType.BEZIER,
        KeyframeInterpolationType.BEZIER
      );
      if (interp === "continuous") {
        try {
          if (typeof prop.setTemporalContinuousAtKey === "function") {
            prop.setTemporalContinuousAtKey(keyIdx, true);
          }
        } catch (eTc) {}
        try {
          if (typeof prop.setTemporalAutoBezierAtKey === "function") {
            prop.setTemporalAutoBezierAtKey(keyIdx, true);
          }
        } catch (eTab) {}
      }
      var hasCustomInf =
        easeInfluence !== undefined &&
        easeInfluence !== null &&
        isFinite(Number(easeInfluence));
      if ((bezier && bezier.length === 4) || hasCustomInf) {
        var infOut = hasCustomInf
          ? Math.max(0.1, Math.min(99.9, Number(easeInfluence)))
          : Math.max(0.1, Math.min(99.9, bezier[0] * 100));
        var infIn = hasCustomInf
          ? Math.max(0.1, Math.min(99.9, Number(easeInfluence)))
          : Math.max(0.1, Math.min(99.9, (1 - bezier[2]) * 100));
        var easeInArr = [],
          easeOutArr = [];
        for (var d = 0; d < dims; d++) {
          easeInArr.push(new KeyframeEase(0, infIn));
          easeOutArr.push(new KeyframeEase(0, infOut));
        }
        try {
          prop.setTemporalEaseAtKey(keyIdx, easeInArr, easeOutArr);
        } catch (eTe) {}
      }
      return;
    }
    prop.setInterpolationTypeAtKey(
      keyIdx,
      KeyframeInterpolationType.LINEAR,
      KeyframeInterpolationType.LINEAR
    );
  } catch (eInt) {}
};

TMAE.writeAndVerify = function (prop, entries, dims, tol, kfMeta) {
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    var idx = prop.addKey(e.tAbs);
    prop.setValueAtKey(idx, e.val);
    var infVal =
      e.easeInfluence !== undefined
        ? e.easeInfluence
        : kfMeta
          ? kfMeta.easeInfluence
          : undefined;
    TMAE.applyEaseToKey(prop, idx, e.interpolation, e.bezier, dims, infVal);
  }
  if (prop.numKeys < entries.length) {
    throw new Error(
      "Expected >= " + entries.length + " keyframes, found " + prop.numKeys
    );
  }
  // Readback verify start & end keys
  var checks = [entries[0], entries[entries.length - 1]];
  for (var c = 0; c < checks.length; c++) {
    var target = checks[c],
      matched = false;
    for (var k = 1; k <= prop.numKeys; k++) {
      if (Math.abs(prop.keyTime(k) - target.tAbs) <= 0.025) {
        if (TMAE.valsNear(prop.keyValue(k), target.val, tol)) {
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      throw new Error(
        "Key readback mismatch near " + target.tAbs.toFixed(3) + "s"
      );
    }
  }
};

TMAE.EFFECT_DEFS = {
  gaussianBlur: {
    matchNames: ["ADBE Gaussian Blur 2", "ADBE Gaussian Blur"],
    props: {
      blurriness: ["ADBE Gaussian Blur 2-0001", "ADBE Gaussian Blur-0001"],
      repeatEdgePixels: ["ADBE Gaussian Blur 2-0003"]
    }
  },
  directionalBlur: {
    matchNames: ["ADBE Motion Blur"],
    props: {
      direction: ["ADBE Motion Blur-0001"],
      blurLength: ["ADBE Motion Blur-0002"]
    }
  },
  radialBlur: {
    matchNames: ["ADBE Radial Blur"],
    props: {
      amount: ["ADBE Radial Blur-0001"],
      center: ["ADBE Radial Blur-0002"]
    }
  },
  transform: {
    matchNames: ["ADBE Geometry2"],
    props: {
      position: ["ADBE Geometry2-0002"],
      scaleHeight: ["ADBE Geometry2-0004"],
      rotation: ["ADBE Geometry2-0007"],
      opacity: ["ADBE Geometry2-0008"]
    }
  },
  linearWipe: {
    matchNames: ["ADBE Linear Wipe"],
    props: {
      completion: ["ADBE Linear Wipe-0001"],
      wipeAngle: ["ADBE Linear Wipe-0002"],
      feather: ["ADBE Linear Wipe-0003"]
    }
  },
  dropShadow: {
    matchNames: ["ADBE Drop Shadow"],
    props: {
      shadowColor: ["ADBE Drop Shadow-0001"],
      opacity: ["ADBE Drop Shadow-0002"],
      direction: ["ADBE Drop Shadow-0003"],
      distance: ["ADBE Drop Shadow-0004"],
      softness: ["ADBE Drop Shadow-0005"]
    }
  },
  basic3d: {
    matchNames: ["ADBE Basic 3D"],
    props: {
      swivel: ["ADBE Basic 3D-0001"],
      tilt: ["ADBE Basic 3D-0002"],
      distanceToImage: ["ADBE Basic 3D-0003"]
    }
  },
  turbulentDisplace: {
    matchNames: ["ADBE Turbulent Displace"],
    props: {
      amount: ["ADBE Turbulent Displace-0002"],
      size: ["ADBE Turbulent Displace-0003"],
      evolution: ["ADBE Turbulent Displace-0006"]
    }
  },
  lumetriColor: {
    matchNames: ["ADBE Lumetri"],
    props: {}
  },
  tint: {
    matchNames: ["ADBE Tint"],
    props: {
      mapBlackTo: ["ADBE Tint-0001"],
      mapWhiteTo: ["ADBE Tint-0002"],
      amountToTint: ["ADBE Tint-0003"]
    }
  },
  glow: {
    matchNames: ["ADBE Glo2", "ADBE Glow"],
    props: {
      threshold: ["ADBE Glo2-0001", "ADBE Glow-0001"],
      radius: ["ADBE Glo2-0002", "ADBE Glow-0002"],
      intensity: ["ADBE Glo2-0003", "ADBE Glow-0003"]
    }
  }
};

TMAE.MANAGED_EFFECT_IDS = [
  "gaussianBlur",
  "directionalBlur",
  "radialBlur",
  "transform",
  "linearWipe",
  "dropShadow",
  "basic3d",
  "turbulentDisplace",
  "lumetriColor",
  "tint",
  "glow"
];

TMAE.matchManagedEffectId = function (ef) {
  if (!ef) {
    return "";
  }
  var mn = "";
  try {
    mn = String(ef.matchName || "");
  } catch (eMn) {
    return "";
  }
  if (!mn) {
    return "";
  }
  for (var i = 0; i < TMAE.MANAGED_EFFECT_IDS.length; i++) {
    var id = TMAE.MANAGED_EFFECT_IDS[i];
    var def = TMAE.EFFECT_DEFS[id];
    if (!def || !def.matchNames) {
      continue;
    }
    for (var j = 0; j < def.matchNames.length; j++) {
      if (mn === def.matchNames[j]) {
        return id;
      }
    }
  }
  return "";
};

TMAE.effectHasKeys = function (group, depth) {
  if (!group || depth > 3) {
    return false;
  }
  var count = 0;
  try {
    count = Number(group.numProperties || 0);
  } catch (eN) {
    return false;
  }
  for (var i = 1; i <= count; i++) {
    var p = null;
    try {
      p = group.property(i);
    } catch (eP) {
      continue;
    }
    if (!p) {
      continue;
    }
    try {
      if (p.numKeys && p.numKeys > 0) {
        return true;
      }
    } catch (eK) {}
    try {
      if (p.numProperties && p.numProperties > 0) {
        if (TMAE.effectHasKeys(p, depth + 1)) {
          return true;
        }
      }
    } catch (eRec) {}
  }
  return false;
};

TMAE.managedPropsByLayer = TMAE.managedPropsByLayer || {};

TMAE.layerKey = function (layer) {
  if (!layer) { return ""; }
  try {
    if (layer.id !== undefined && layer.id !== null) { return "id:" + String(layer.id); }
  } catch (eLid) {}
  var idx = "";
  try { idx = String(layer.index || ""); } catch (eLi) {}
  return String(layer.name || "layer") + "@" + idx;
};

TMAE.clearManagedEffects = function (layer, skipMap, removeKeyed) {
  var removed = 0;
  if (!layer) {
    return removed;
  }
  var fxParade = null;
  try {
    fxParade = layer.property("ADBE Effect Parade");
  } catch (eFx) {
    return 0;
  }
  if (!fxParade || !fxParade.numProperties) {
    return 0;
  }
  for (var i = fxParade.numProperties; i >= 1; i--) {
    var ef = null;
    try {
      ef = fxParade.property(i);
    } catch (ePr) {
      continue;
    }
    if (!ef) {
      continue;
    }
    var matchedId = TMAE.matchManagedEffectId(ef);
    if (!matchedId) {
      continue;
    }
    if (skipMap && skipMap[matchedId]) {
      continue;
    }
    var isOwned = false;
    try {
      isOwned = String(ef.name || "").indexOf("TM_") === 0;
    } catch (eNm) {}
    if (!isOwned && !(removeKeyed && TMAE.effectHasKeys(ef, 0))) {
      continue;
    }
    try {
      ef.remove();
      removed++;
    } catch (eRm) {}
  }
  return removed;
};

TMAE.clearManagedAnimatorsAndMasks = function (layer, skipAnimators, skipMasks) {
  var animsRemoved = 0;
  var masksRemoved = 0;
  if (!layer) {
    return { animatorsRemoved: 0, masksRemoved: 0 };
  }
  if (!skipAnimators) {
    try {
      var tp = layer.property("ADBE Text Properties");
      var anims = tp ? tp.property("ADBE Text Animators") : null;
      if (anims && anims.numProperties) {
        for (var ai = anims.numProperties; ai >= 1; ai--) {
          var an = anims.property(ai);
          if (an && String(an.name || "").indexOf("TM_") === 0) {
            try {
              an.remove();
              animsRemoved++;
            } catch (eAn) {}
          }
        }
      }
    } catch (eTp) {}
  }
  if (!skipMasks) {
    try {
      var mp = layer.property("ADBE Mask Parade");
      if (mp && mp.numProperties) {
        for (var mi = mp.numProperties; mi >= 1; mi--) {
          var mk = mp.property(mi);
          if (mk && String(mk.name || "").indexOf("TM_") === 0) {
            try {
              mk.remove();
              masksRemoved++;
            } catch (eMk) {}
          }
        }
      }
    } catch (eMp) {}
  }
  return { animatorsRemoved: animsRemoved, masksRemoved: masksRemoved };
};

TMAE.findGroupProp = function (group, candidates) {
  if (!group || !candidates) {
    return null;
  }
  for (var i = 0; i < candidates.length; i++) {
    try {
      var p = group.property(candidates[i]);
      if (p) {
        return p;
      }
    } catch (e) {}
  }
  return null;
};

TMAE.ensureEffect = function (layer, effectId, reuseExisting, addedPropsLog) {
  var def = TMAE.EFFECT_DEFS[effectId];
  if (!def) {
    throw new Error('EFFECT_UNAVAILABLE: Unknown AE effect "' + effectId + '"');
  }
  var fxParade = layer.property("ADBE Effect Parade");
  if (!fxParade) {
    throw new Error(
      'EFFECT_UNAVAILABLE: Layer "' +
        layer.name +
        '" has no ADBE Effect Parade.'
    );
  }

  if (reuseExisting !== false) {
    for (var i = 1; i <= fxParade.numProperties; i++) {
      var cur = fxParade.property(i);
      for (var m = 0; m < def.matchNames.length; m++) {
        if (cur && cur.matchName === def.matchNames[m]) {
          var reusedProps = {};
          for (var pk in def.props) {
            if (def.props.hasOwnProperty(pk)) {
              reusedProps[pk] = TMAE.findGroupProp(cur, def.props[pk]);
            }
          }
          return {
            effectGroup: cur,
            matchName: cur.matchName,
            reused: true,
            props: reusedProps
          };
        }
      }
    }
  }

  var added = null,
    chosenMn = "";
  for (var c = 0; c < def.matchNames.length; c++) {
    var mn = def.matchNames[c];
    var okAdd = true;
    try {
      if (typeof fxParade.canAddProperty === "function") {
        okAdd = !!fxParade.canAddProperty(mn);
      }
    } catch (eCan) {
      okAdd = false;
    }
    if (okAdd) {
      try {
        added = fxParade.addProperty(mn);
        chosenMn = mn;
        break;
      } catch (eAdd) {}
    }
  }
  if (!added) {
    throw new Error(
      'EFFECT_UNAVAILABLE: Cannot add AE effect "' +
        def.matchNames.join("/") +
        '" on layer "' +
        layer.name +
        '".'
    );
  }
  try {
    added.name = "TM_" + effectId;
  } catch (eNm) {}
  if (addedPropsLog) {
    addedPropsLog.push({
      kind: "effect",
      prop: added,
      label: added.name || chosenMn
    });
  }
  var resolvedProps = {};
  for (var rpk in def.props) {
    if (def.props.hasOwnProperty(rpk)) {
      resolvedProps[rpk] = TMAE.findGroupProp(added, def.props[rpk]);
    }
  }
  return {
    effectGroup: added,
    matchName: chosenMn,
    reused: false,
    props: resolvedProps
  };
};

TMAE.ensureMask = function (layer, maskName, addedPropsLog) {
  var maskParade = layer.property("ADBE Mask Parade");
  if (!maskParade) {
    throw new Error(
      'EFFECT_UNAVAILABLE: Layer "' + layer.name + '" has no ADBE Mask Parade.'
    );
  }
  for (var i = 1; i <= maskParade.numProperties; i++) {
    var ex = maskParade.property(i);
    if (ex && ex.name === maskName) {
      return { mask: ex, reused: true };
    }
  }
  if (
    typeof maskParade.canAddProperty === "function" &&
    !maskParade.canAddProperty("ADBE Mask Atom")
  ) {
    throw new Error("EFFECT_UNAVAILABLE: Layer cannot add ADBE Mask Atom.");
  }
  var m = maskParade.addProperty("ADBE Mask Atom");
  m.name = maskName;
  if (addedPropsLog) {
    addedPropsLog.push({ kind: "mask", prop: m, label: maskName });
  }
  return { mask: m, reused: false };
};

TMAE.ensureTextAnimator = function (layer, animName, addedPropsLog) {
  var tp = layer.property("ADBE Text Properties");
  if (!tp) {
    throw new Error('NOT_TEXT: Layer "' + layer.name + '" is not a TextLayer.');
  }
  var anims = tp.property("ADBE Text Animators");
  if (!anims) {
    throw new Error(
      "PROPERTY_UNAVAILABLE: ADBE Text Animators missing on layer."
    );
  }
  for (var i = 1; i <= anims.numProperties; i++) {
    var ex = anims.property(i);
    if (ex && ex.name === animName) {
      return { animator: ex, reused: true };
    }
  }
  var an = anims.addProperty("ADBE Text Animator");
  an.name = animName;
  if (addedPropsLog) {
    addedPropsLog.push({ kind: "animator", prop: an, label: animName });
  }
  return { animator: an, reused: false };
};

TMAE.cleanupAddedProps = function (addedPropsLog) {
  var remaining = [];
  if (!addedPropsLog || !addedPropsLog.length) {
    return remaining;
  }
  for (var i = addedPropsLog.length - 1; i >= 0; i--) {
    var item = addedPropsLog[i];
    try {
      if (item && item.prop && typeof item.prop.remove === "function") {
        item.prop.remove();
      } else {
        remaining.push(item ? item.label : "unknown");
      }
    } catch (eRm) {
      remaining.push(item ? item.label : "unknown");
    }
  }
  return remaining;
};

TMAE.makeRectShape = function (x0, y0, x1, y1) {
  var sh = new Shape();
  sh.vertices = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1]
  ];
  sh.inTangents = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0]
  ];
  sh.outTangents = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0]
  ];
  sh.closed = true;
  return sh;
};

TMAE.applyTextDesignToLayer = function (
  layer,
  srcDocProp,
  plan,
  snaps,
  animated,
  partialNotices
) {
  var typ = plan.typography || null;
  var sp = plan.spacing || null;
  var lay = plan.layout || null;
  if (!srcDocProp || (!typ && !sp && !lay)) {
    return;
  }
  try {
    var doc = srcDocProp.value;
    var docDirty = false;
    if (typ) {
      if (typ.fontPs && typ.fontPs !== "system") {
        try {
          doc.font = String(typ.fontPs);
          docDirty = true;
        } catch (eFont) {}
      }
      if (typ.fontSize !== undefined && isFinite(Number(typ.fontSize))) {
        doc.fontSize = Math.max(12, Math.min(240, Number(typ.fontSize)));
        docDirty = true;
      }
      if (typ.bold !== undefined) {
        try {
          doc.fauxBold = !!typ.bold;
          docDirty = true;
        } catch (eFb) {}
      }
      if (typ.italic !== undefined) {
        try {
          doc.fauxItalic = !!typ.italic;
          docDirty = true;
        } catch (eFi) {}
      }
      var targetAeCase =
        typ.textCase !== undefined
          ? String(typ.textCase || "original")
          : typ.allCaps !== undefined
            ? typ.allCaps
              ? "uppercase"
              : "original"
            : "";
      if (targetAeCase === "uppercase") {
        try {
          doc.allCaps = true;
          docDirty = true;
        } catch (eAc) {}
      } else if (targetAeCase !== "") {
        if (typ.allCaps !== undefined) {
          try {
            doc.allCaps = !!typ.allCaps;
            docDirty = true;
          } catch (eAc2) {}
        }
        if (targetAeCase !== "original" && plan.sourceText) {
          try {
            doc.text = String(plan.sourceText);
            docDirty = true;
          } catch (eTc) {}
        }
      }
      if (typ.underline) {
        partialNotices.push(
          "After Effects ExtendScript TextDocument does not expose underline, underline mode, or underline thickness natively (Preview only); enable underline in Character panel if desired."
        );
      }
      if (typ.strikethrough) {
        partialNotices.push(
          "Strikethrough is not exposed natively in After Effects ExtendScript TextDocument (Preview only)."
        );
      }
      if (typ.color) {
        try {
          var colStr = String(typ.color);
          if (/^#[0-9a-fA-F]{6}/i.test(colStr)) {
            doc.fillColor = TMAE.hexToRgb01(colStr.slice(0, 7));
            docDirty = true;
          }
        } catch (eFc) {}
      }
      if (typ.strokeEnabled && isFinite(Number(typ.strokeWidth)) && Number(typ.strokeWidth) > 0) {
        try {
          doc.applyStroke = true;
          doc.strokeColor = TMAE.hexToRgb01(typ.strokeColor || "#000000");
          doc.strokeWidth = Math.max(1, Math.min(60, Number(typ.strokeWidth)));
          doc.strokeOverFill = false;
          docDirty = true;
        } catch (eStrk) {}
      }
    }
    if (sp) {
      if (sp.letterGap !== undefined && isFinite(Number(sp.letterGap))) {
        try {
          doc.tracking = Math.round(Number(sp.letterGap) * 10);
          docDirty = true;
        } catch (eTrk) {}
      }
      if (sp.lineHeight !== undefined && isFinite(Number(sp.lineHeight))) {
        try {
          doc.autoLeading = false;
          doc.leading = Math.round(
            (Number(doc.fontSize) || 64) * Number(sp.lineHeight)
          );
          docDirty = true;
        } catch (eLd) {}
      }
      if (sp.wordGap !== undefined && Math.abs(Number(sp.wordGap)) > 0.5) {
        partialNotices.push(
          "After Effects TextDocument does not expose direct word-spacing pixels natively; Word Gap is preview-only."
        );
      }
    }
    if (lay && lay.alignment && typeof ParagraphJustification !== "undefined") {
      try {
        if (lay.alignment === "left") {
          doc.justification = ParagraphJustification.LEFT_JUSTIFY;
        } else if (lay.alignment === "right") {
          doc.justification = ParagraphJustification.RIGHT_JUSTIFY;
        } else {
          doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        }
        docDirty = true;
      } catch (eJust) {}
    }
    if (lay && (Number(lay.maxWordsPerLine) > 0 || lay.autoWrap)) {
      partialNotices.push(
        "Line wrap / Words-per-Line applies to Preview and AE Create Layer; existing AE layer copy is preserved during Apply."
      );
    }
    if (docDirty) {
      snaps.push(TMAE.snapshotProp(srcDocProp, "text.document"));
      srcDocProp.setValue(doc);
      animated.push("textDocument");
    }
  } catch (eDoc) {
    partialNotices.push("Failed updating AE TextDocument style: " + eDoc);
  }
};

TMAE.applyPlanToLayer = function (layer, plan, mode) {
  var tf = layer.property("ADBE Transform Group");
  if (!tf) {
    throw new Error('Layer "' + layer.name + '" has no Transform group.');
  }
  var inSec = layer.inPoint;
  var outSec = layer.outPoint;
  var layerDur = Math.max(0.1, outSec - inSec);
  var midSec = inSec + layerDur / 2;
  var tr = plan.tracks || {};
  var stationaryMask = !!plan.stationaryMask;
  var isText = layer instanceof TextLayer;

  var posProp = tf.property("ADBE Position");
  var scaleProp = tf.property("ADBE Scale");
  var rotProp = tf.property("ADBE Rotate Z");
  var opProp = tf.property("ADBE Opacity");

  var hasPos = !!(tr.posX || tr.posY);
  var hasScale = !!(tr.scale || tr.scaleX || tr.scaleY);
  var hasRot = !!tr.rotation;
  var hasOpacity = !!tr.opacity;
  var hasBlur = !!tr.blur;
  var hasDirBlur = !!tr.dirBlurLength;
  var hasCrop = !!(tr.cropTop || tr.cropBottom || tr.cropLeft || tr.cropRight);
  var hasColor = !!tr.color;
  var pluginOps =
    plan.pluginOperations && plan.pluginOperations.length
      ? plan.pluginOperations
      : [];
  var hasPluginOps = pluginOps.length > 0;
  var effectOps =
    plan.effectOperations && plan.effectOperations.length
      ? plan.effectOperations
      : [];
  var needRadialBlur = !!tr.radialBlur;
  var needNativeGlow = !!(tr.glowIntensity || tr.highlightIntensity);
  var needBasic3d = !!(tr.tilt3d || tr.swivel3d);
  var needLinearWipe = !!tr.wipeCompletion;
  var needTurbDisplace = !!(tr.distortionAmount && !tr.glitchIntensity);
  var needPeelShadow =
    !!(tr.shadowOpacity || tr.shadowDistance) && !needNativeGlow;
  var needStaticShadow =
    !!(
      plan.typography &&
      plan.typography.shadowEnabled &&
      Number(plan.typography.shadowOpacity) > 0
    ) && !needPeelShadow;
  var aePluginDirBlur = false;
  for (var eoi = 0; eoi < effectOps.length; eoi++) {
    if (effectOps[eoi].effectId === "radialBlur") {
      needRadialBlur = true;
    }
    if (effectOps[eoi].effectId === "glow") {
      needNativeGlow = true;
    }
    if (effectOps[eoi].effectId === "basic3d") {
      needBasic3d = true;
    }
    if (effectOps[eoi].effectId === "linearWipe") {
      needLinearWipe = true;
    }
    if (effectOps[eoi].effectId === "turbulentDisplace") {
      needTurbDisplace = true;
    }
  }
  if (hasPluginOps) {
    for (var poi = 0; poi < pluginOps.length; poi++) {
      var pid = String(pluginOps[poi].pluginId || "");
      if (/radial|blurmotion/i.test(pid)) {
        needRadialBlur = false;
      }
      if (/glow|rays|glint|lightsweep/i.test(pid)) {
        needNativeGlow = false;
      }
      if (/displacer|distort|glitch/i.test(pid)) {
        needTurbDisplace = false;
      }
      if (pid === "s_blurDirectional" || pid === "bcc_directionalBlur") {
        aePluginDirBlur = true;
      }
    }
  }

  // Granular Phase 3 AE Text Animator & Expression Selector builder
  var origTextSnapshot = "";
  var srcDocProp = null;
  var srcExprSnap = null;
  if (isText) {
    try {
      srcDocProp = layer
        .property("ADBE Text Properties")
        .property("ADBE Text Document");
      if (srcDocProp && srcDocProp.value) {
        origTextSnapshot = String(srcDocProp.value.text || "");
      }
      if (srcDocProp) {
        srcExprSnap = {
          prop: srcDocProp,
          prevExpr: String(srcDocProp.expression || "")
        };
      }
    } catch (eSrc) {}
  }

  var aeAnimPlan = plan.aeAnimatorPlan || null;
  var skipLayerTransformBecauseAnimator = !!(aeAnimPlan && isText);

  // For TextLayer Mask Slide Up, Text Animator Position 3D moves text inside stationary Layer Mask boundary
  var useTextAnimatorPos =
    stationaryMask && isText && hasPos && !skipLayerTransformBecauseAnimator;
  var transformPosNeeded =
    hasPos && !useTextAnimatorPos && !skipLayerTransformBecauseAnimator;
  var syncLayoutPos = !plan.layout || plan.layout.syncToClip !== false;
  var hasLayoutPos = !!(
    syncLayoutPos &&
    plan.layout &&
    (plan.layout.explicitPosition ||
      Number(plan.layout.posX) !== 0 ||
      Number(plan.layout.posY) !== 0)
  );

  var snaps = [];
  if (posProp && (transformPosNeeded || hasLayoutPos)) {
    snaps.push(TMAE.snapshotProp(posProp, "pos"));
  }
  if (scaleProp && !skipLayerTransformBecauseAnimator) {
    snaps.push(TMAE.snapshotProp(scaleProp, "scale"));
  }
  if (rotProp && !skipLayerTransformBecauseAnimator) {
    snaps.push(TMAE.snapshotProp(rotProp, "rotation"));
  }
  if (opProp && !skipLayerTransformBecauseAnimator) {
    snaps.push(TMAE.snapshotProp(opProp, "opacity"));
  }

  var addedProps = [];
  var effectsApplied = [];
  var partialNotices = [];

  try {
    var restPos = posProp ? TMAE.restValue(posProp, midSec) : [960, 540, 0];
    if (hasLayoutPos) {
      var aeComp = layer.containingComp || TMAE.activeComp();
      var cw = aeComp && aeComp.width ? aeComp.width : 1920;
      var ch = aeComp && aeComp.height ? aeComp.height : 1080;
      var lRefW =
        plan.layout.refWidth && Number(plan.layout.refWidth) > 0
          ? Number(plan.layout.refWidth)
          : 1920;
      var lRefH =
        plan.layout.refHeight && Number(plan.layout.refHeight) > 0
          ? Number(plan.layout.refHeight)
          : 1080;
      var nx =
        plan.layout.normX !== undefined && isFinite(Number(plan.layout.normX))
          ? Number(plan.layout.normX)
          : (Number(plan.layout.posX) || 0) / lRefW;
      var ny =
        plan.layout.normY !== undefined && isFinite(Number(plan.layout.normY))
          ? Number(plan.layout.normY)
          : (Number(plan.layout.posY) || 0) / lRefH;
      restPos = [
        Math.round(cw * (0.5 + nx)),
        Math.round(ch * (0.5 + ny)),
        restPos.length >= 3 ? restPos[2] : 0
      ];
      if (!transformPosNeeded && posProp) {
        try {
          posProp.setValue(restPos);
        } catch (eAeLp) {}
      }
    }
    var restScale = scaleProp
      ? TMAE.restValue(scaleProp, midSec)
      : [100, 100, 100];
    var restRot = rotProp ? TMAE.restValue(rotProp, midSec) : 0;
    var restOp = opProp ? TMAE.restValue(opProp, midSec) : 100;

    var slot =
      plan.phase === "out"
        ? "end"
        : plan.phase === "in-out" || plan.phase === "loop"
          ? "all"
          : "start";
    var removed = 0;

    if (mode === "replace") {
      if (posProp && transformPosNeeded) {
        removed += TMAE.clearKeysSlot(posProp, slot, midSec);
      }
      if (scaleProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(scaleProp, slot, midSec);
      }
      if (rotProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(rotProp, slot, midSec);
      }
      if (opProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(opProp, slot, midSec);
      }
    } else if (mode === "replace_props") {
      if (transformPosNeeded && posProp) {
        removed += TMAE.clearKeysSlot(posProp, slot, midSec);
      }
      if (hasScale && scaleProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(scaleProp, slot, midSec);
      }
      if (hasRot && rotProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(rotProp, slot, midSec);
      }
      if (hasOpacity && opProp && !skipLayerTransformBecauseAnimator) {
        removed += TMAE.clearKeysSlot(opProp, slot, midSec);
      }
    } else {
      var wins =
        plan.plan && plan.plan.windows
          ? plan.plan.windows
          : [{ startSec: 0, endSec: layerDur }];
      for (var wi = 0; wi < wins.length; wi++) {
        var wMin = inSec + wins[wi].startSec;
        var wMax = inSec + wins[wi].endSec;
        if (transformPosNeeded && posProp) {
          removed += TMAE.clearKeysSlot(posProp, "window", midSec, wMin, wMax);
        }
        if (hasScale && scaleProp && !skipLayerTransformBecauseAnimator) {
          removed += TMAE.clearKeysSlot(
            scaleProp,
            "window",
            midSec,
            wMin,
            wMax
          );
        }
        if (hasRot && rotProp && !skipLayerTransformBecauseAnimator) {
          removed += TMAE.clearKeysSlot(rotProp, "window", midSec, wMin, wMax);
        }
        if (hasOpacity && opProp && !skipLayerTransformBecauseAnimator) {
          removed += TMAE.clearKeysSlot(opProp, "window", midSec, wMin, wMax);
        }
      }
    }

    var animated = [],
      keyCount = 0;
    if (hasLayoutPos && !transformPosNeeded) {
      animated.push("layout.position");
    }
    if (isText && srcDocProp) {
      TMAE.applyTextDesignToLayer(
        layer,
        srcDocProp,
        plan,
        snaps,
        animated,
        partialNotices
      );
    }

    if (plan.motionBlur && plan.motionBlur.enabled) {
      try {
        layer.motionBlur = true;
        var mbComp = layer.containingComp || TMAE.activeComp();
        if (mbComp) {
          mbComp.motionBlur = true;
          if (isFinite(Number(plan.motionBlur.shutterAngle))) {
            mbComp.shutterAngle = Math.max(
              0,
              Math.min(720, Math.round(Number(plan.motionBlur.shutterAngle)))
            );
          }
        }
        animated.push("motionBlur");
      } catch (eMb) {}
    }

    if (skipLayerTransformBecauseAnimator) {
      // Remove only Text Motion-owned animators (prefixed TM_) while preserving user animators untouched
      var tpGrp = layer.property("ADBE Text Properties");
      var animsGrp = tpGrp ? tpGrp.property("ADBE Text Animators") : null;
      if (!animsGrp) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Text Animators unavailable on text layer."
        );
      }
      if (mode === "replace") {
        for (var remIdx = animsGrp.numProperties; remIdx >= 1; remIdx--) {
          var exAn = animsGrp.property(remIdx);
          if (exAn && String(exAn.name || "").indexOf("TM_") === 0) {
            exAn.remove();
          }
        }
      }

      for (var aiSpec = 0; aiSpec < aeAnimPlan.animators.length; aiSpec++) {
        var sp = aeAnimPlan.animators[aiSpec];
        var animNode = animsGrp.addProperty("ADBE Text Animator");
        try {
          animNode.name = sp.name || "TM_" + (plan.presetId || "anim");
        } catch (eAnNm) {}
        addedProps.push({
          kind: "animator",
          prop: animNode,
          label: animNode.name
        });

        var apGrp = animNode.property("ADBE Text Animator Properties");
        var propsMap = sp.properties || {};
        if (propsMap.pos3d) {
          var apPos = apGrp.addProperty("ADBE Text Position 3D");
          apPos.setValue(propsMap.pos3d);
          animated.push("animator.position");
        }
        if (propsMap.scale3d) {
          var apSc = apGrp.addProperty("ADBE Text Scale 3D");
          apSc.setValue(propsMap.scale3d);
          animated.push("animator.scale");
        }
        if (propsMap.rotation !== undefined) {
          var apRot = apGrp.addProperty("ADBE Text Rotation");
          apRot.setValue(propsMap.rotation);
          animated.push("animator.rotation");
        }
        if (propsMap.opacity !== undefined) {
          var apOp = apGrp.addProperty("ADBE Text Opacity");
          apOp.setValue(propsMap.opacity);
          animated.push("animator.opacity");
        }
        if (propsMap.tracking !== undefined) {
          var apTrk = apGrp.addProperty("ADBE Text Tracking Amount");
          apTrk.setValue(propsMap.tracking);
          animated.push("animator.tracking");
        }
        if (propsMap.fillColor) {
          var apFill = apGrp.addProperty("ADBE Text Fill Color");
          apFill.setValue(propsMap.fillColor);
          animated.push("animator.fillColor");
        }
        if (propsMap.strokeColor) {
          try {
            var apScCol = apGrp.addProperty("ADBE Text Stroke Color");
            apScCol.setValue(propsMap.strokeColor);
          } catch (eStc) {}
        }
        if (propsMap.strokeWidth !== undefined) {
          try {
            var apSw = apGrp.addProperty("ADBE Text Stroke Width");
            apSw.setValue(propsMap.strokeWidth);
          } catch (eStw) {}
        }
        if (propsMap.blur) {
          var canTextBlur = true;
          try {
            if (typeof apGrp.canAddProperty === "function") {
              canTextBlur = !!apGrp.canAddProperty("ADBE Text Blur");
            }
          } catch (eCtb) {
            canTextBlur = false;
          }
          if (canTextBlur) {
            try {
              var apBl = apGrp.addProperty("ADBE Text Blur");
              apBl.setValue(propsMap.blur);
              animated.push("animator.blur");
            } catch (eTb) {
              canTextBlur = false;
            }
          }
          if (!canTextBlur) {
            partialNotices.push(
              "ADBE Text Blur unsupported on this build; using layer-level ADBE Gaussian Blur 2 fallback."
            );
          }
        }

        // Selector creation & verification
        var selsGrp = animNode.property("ADBE Text Selectors");
        var selSpec = sp.selector || {};
        if (selSpec.kind === "expressible") {
          var exSel = selsGrp.addProperty("ADBE Text Expressible Selector");
          var exBasedOn =
            exSel.property("ADBE Text Expressible Based On") ||
            exSel.property("ADBE Text Range Type2");
          if (exBasedOn) {
            try {
              exBasedOn.setValue(selSpec.basedOn || 2);
            } catch (eEbo) {}
          }
          var exAmt = exSel.property("ADBE Text Expressible Amount");
          if (!exAmt) {
            throw new Error(
              "PROPERTY_UNAVAILABLE: ADBE Text Expressible Amount not found."
            );
          }
          exAmt.expression = String(selSpec.expression || "100");
          if (String(exAmt.expression || "").length === 0) {
            throw new Error(
              "EXPRESSION_VERIFY_FAILED: Expression Selector readback empty."
            );
          }
          animated.push("selector.expressible");
          keyCount += 1;
        } else {
          var rSel = selsGrp.addProperty("ADBE Text Selector");
          var advGrp = rSel.property("ADBE Text Range Advanced");
          if (advGrp) {
            try {
              advGrp
                .property("ADBE Text Range Units")
                .setValue(selSpec.rangeUnits || 1);
            } catch (eRu) {}
            try {
              advGrp
                .property("ADBE Text Range Type2")
                .setValue(selSpec.basedOn || 2);
            } catch (eRt) {}
            try {
              advGrp
                .property("ADBE Text Range Shape")
                .setValue(selSpec.shape || 2);
            } catch (eRs) {}
            try {
              advGrp
                .property("ADBE Text Smoothness")
                .setValue(
                  selSpec.smoothness !== undefined ? selSpec.smoothness : 100
                );
            } catch (eSm) {}
            try {
              if (selSpec.randomizeOrder) {
                advGrp.property("ADBE Text Randomize Order").setValue(1);
                var seedP = advGrp.property("ADBE Text Random Seed");
                if (seedP && selSpec.randomSeed !== undefined) {
                  seedP.setValue(selSpec.randomSeed);
                }
              }
            } catch (eRnd) {}
          }
          var pKeyName =
            selSpec.propName === "start"
              ? "ADBE Text Percent Start"
              : selSpec.propName === "end"
                ? "ADBE Text Percent End"
                : "ADBE Text Percent Offset";
          var selKeyProp = rSel.property(pKeyName);
          if (!selKeyProp) {
            throw new Error(
              'PROPERTY_UNAVAILABLE: Selector property "' +
                pKeyName +
                '" not found.'
            );
          }
          var selKeys = selSpec.keys || [
            { tSec: 0, value: 0 },
            { tSec: 0.6, value: 100 }
          ];
          var selEntries = [];
          for (var ski = 0; ski < selKeys.length; ski++) {
            selEntries.push({
              tAbs: inSec + selKeys[ski].tSec,
              val: selKeys[ski].value,
              interpolation: "linear"
            });
          }
          TMAE.writeAndVerify(selKeyProp, selEntries, 1, 0.5);
          animated.push("selector." + selSpec.propName);
          keyCount += selEntries.length;
        }
        effectsApplied.push("textAnimator");
      }

      if (aeAnimPlan.extraActions && aeAnimPlan.extraActions.length) {
        for (var exi = 0; exi < aeAnimPlan.extraActions.length; exi++) {
          var act = aeAnimPlan.extraActions[exi];
          if (act.kind === "countUpExpression" && srcDocProp) {
            if (srcExprSnap && srcExprSnap.prevExpr && mode !== "replace") {
              throw new Error(
                "EXPRESSION_CONFLICT: Source Text already has a user expression. Use Replace mode to overwrite."
              );
            }
            var cuExpr =
              "var orig = String(value);\n" +
              "var t = Math.max(0, time - inPoint);\n" +
              "var d = " +
              Number(act.delaySec || 0).toFixed(4) +
              ";\n" +
              "var dur = Math.max(0.05, " +
              Number(act.durationSec || 1.2).toFixed(4) +
              ");\n" +
              "var lin = Math.max(0, Math.min(1, (t - d) / dur));\n" +
              "var p = 1 - Math.pow(1 - lin, 3);\n" +
              "orig.replace(/-?\\d[\\d,]*(?:\\.\\d+)?/g, function (m) {\n" +
              "  var hasComma = m.indexOf(',') !== -1;\n" +
              "  var dot = m.indexOf('.');\n" +
              "  var dec = dot !== -1 ? (m.length - dot - 1) : 0;\n" +
              "  var target = parseFloat(m.replace(/,/g, ''));\n" +
              "  if (!isFinite(target)) return m;\n" +
              "  var val = target * p;\n" +
              "  var out = dec > 0 ? val.toFixed(dec) : String(Math.round(val));\n" +
              "  if (hasComma) {\n" +
              "    var parts = out.split('.');\n" +
              "    parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');\n" +
              "    out = parts.join('.');\n" +
              "  }\n" +
              "  return out;\n" +
              "});";
            srcDocProp.expression = cuExpr;
            if (!srcDocProp.expression) {
              throw new Error(
                "EXPRESSION_VERIFY_FAILED: Count-up Source Text expression did not persist."
              );
            }
            animated.push("sourceText.countUpExpression");
            keyCount += 1;
          } else if (act.kind === "sourceTextExpression" && srcDocProp) {
            if (srcExprSnap && srcExprSnap.prevExpr && mode !== "replace") {
              throw new Error(
                "EXPRESSION_CONFLICT: Source Text already has a user expression. Use Replace mode to overwrite."
              );
            }
            var poolStr = String(
              act.charPool || "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*"
            ).replace(/"/g, "");
            var scExpr =
              "var orig = value;\n" +
              "var t = Math.max(0, time - inPoint);\n" +
              "var stg = " +
              Number(act.staggerSec || 0.045).toFixed(4) +
              ";\n" +
              "var dur = " +
              Number(act.charDuration || 0.35).toFixed(4) +
              ";\n" +
              'var pool = "' +
              poolStr +
              '";\n' +
              'var out = "";\n' +
              "var step = Math.floor(t * " +
              Number(act.scrambleFreq || 20) +
              ");\n" +
              "seedRandom(" +
              Number(act.seed || 1337) +
              " + step, true);\n" +
              "var vis = 0;\n" +
              "for (var i = 0; i < orig.length; i++) {\n" +
              "  var ch = orig.charAt(i);\n" +
              "  if (" +
              (act.preserveWhitespace ? "/^\\s$/" : "false") +
              " && /^\\s$/.test(ch)) { out += ch; continue; }\n" +
              "  if (" +
              (act.preservePunctuation ? "/^[.,!?;:'\"\\-()]/" : "false") +
              " && /^[.,!?;:'\"\\-()]/.test(ch)) { out += ch; continue; }\n" +
              "  if (t >= vis * stg + dur) { out += ch; }\n" +
              "  else { out += pool.charAt(Math.floor(random(0, pool.length))); }\n" +
              "  vis++;\n" +
              "}\n" +
              "out;";
            srcDocProp.expression = scExpr;
            if (!srcDocProp.expression) {
              throw new Error(
                "EXPRESSION_VERIFY_FAILED: Source Text expression did not persist."
              );
            }
            animated.push("sourceText.scrambleExpression");
          }
        }
      }
    }

    if (transformPosNeeded && posProp) {
      if (posProp.dimensionsSeparated) {
        throw new Error(
          'Layer "' +
            layer.name +
            '" has Separated Dimensions on Position; unseparate or use individual axes.'
        );
      }
      var pxList = tr.posX || [];
      var pyList = tr.posY || [];
      var tMap = {},
        tArr = [],
        i;
      for (i = 0; i < pxList.length; i++) {
        tMap[String(pxList[i].tSec)] = pxList[i];
      }
      for (i = 0; i < pyList.length; i++) {
        if (!tMap[String(pyList[i].tSec)]) {
          tMap[String(pyList[i].tSec)] = pyList[i];
        }
      }
      for (var tk in tMap) {
        if (tMap.hasOwnProperty(tk)) {
          tArr.push(tMap[tk]);
        }
      }
      tArr.sort(function (a, b) {
        return a.tSec - b.tSec;
      });

      var posEntries = [];
      for (i = 0; i < tArr.length; i++) {
        var ts = tArr[i].tSec;
        var ox = TMAE.trackValueAt(pxList, ts, 0);
        var oy = TMAE.trackValueAt(pyList, ts, 0);
        var nv = TMAE.cloneVal(restPos);
        nv[0] = restPos[0] + ox;
        nv[1] = restPos[1] + oy;
        posEntries.push({
          tAbs: inSec + ts,
          val: nv,
          interpolation: tArr[i].interpolation,
          bezier: tArr[i].bezier
        });
      }
      TMAE.writeAndVerify(posProp, posEntries, 1, 1.0);
      animated.push("position");
      keyCount += posEntries.length;
    }

    if (hasScale && scaleProp && !skipLayerTransformBecauseAnimator) {
      var sxList = tr.scaleX || tr.scale || [];
      var syList = tr.scaleY || tr.scale || [];
      var sList = sxList.length >= syList.length ? sxList : syList;
      var scEntries = [];
      for (var si = 0; si < sList.length; si++) {
        var st = sList[si].tSec;
        var sx = TMAE.trackValueAt(sxList, st, 100);
        var sy = TMAE.trackValueAt(syList, st, 100);
        var sv = TMAE.cloneVal(restScale);
        sv[0] = restScale[0] * (sx / 100);
        sv[1] = restScale[1] * (sy / 100);
        scEntries.push({
          tAbs: inSec + st,
          val: sv,
          interpolation: sList[si].interpolation,
          bezier: sList[si].bezier
        });
      }
      TMAE.writeAndVerify(scaleProp, scEntries, restScale.length, 0.5);
      animated.push("scale");
      keyCount += scEntries.length;
    }

    if (hasRot && rotProp && !skipLayerTransformBecauseAnimator) {
      var rEntries = [];
      for (var ri = 0; ri < tr.rotation.length; ri++) {
        rEntries.push({
          tAbs: inSec + tr.rotation[ri].tSec,
          val: restRot + tr.rotation[ri].value,
          interpolation: tr.rotation[ri].interpolation,
          bezier: tr.rotation[ri].bezier
        });
      }
      TMAE.writeAndVerify(rotProp, rEntries, 1, 0.25);
      animated.push("rotation");
      keyCount += rEntries.length;
    }

    if (hasOpacity && opProp && !skipLayerTransformBecauseAnimator) {
      var oEntries = [];
      for (var oi = 0; oi < tr.opacity.length; oi++) {
        var ov = Math.max(
          0,
          Math.min(100, (restOp / 100) * tr.opacity[oi].value)
        );
        oEntries.push({
          tAbs: inSec + tr.opacity[oi].tSec,
          val: ov,
          interpolation: tr.opacity[oi].interpolation,
          bezier: tr.opacity[oi].bezier
        });
      }
      TMAE.writeAndVerify(opProp, oEntries, 1, 0.5);
      animated.push("opacity");
      keyCount += oEntries.length;
    }

    // Native AE Effects & Bounds-Accurate Masks & Text Animators (Phase 2)
    var rect = null;
    if (stationaryMask || hasCrop) {
      try {
        rect =
          typeof layer.sourceRectAtTime === "function"
            ? layer.sourceRectAtTime(midSec, false)
            : null;
      } catch (eRect) {}
      if (!rect || !rect.width || !rect.height) {
        rect = { left: -240, top: -60, width: 480, height: 120 };
        partialNotices.push(
          "sourceRectAtTime unavailable; used fallback layer bounds rectangle."
        );
      }
    }

    if (stationaryMask) {
      var fPad =
        plan.maskMeta && isFinite(plan.maskMeta.feather)
          ? Number(plan.maskMeta.feather)
          : 0;
      var pad = 10 + fPad * 0.5;
      var maskRes = TMAE.ensureMask(layer, "TM_ClipMask", addedProps);
      var mShape = maskRes.mask.property("ADBE Mask Shape");
      var mFeather = maskRes.mask.property("ADBE Mask Feather");
      snaps.push(TMAE.snapshotProp(mShape, "mask.shape"));
      if (mFeather) {
        snaps.push(TMAE.snapshotProp(mFeather, "mask.feather"));
      }
      while (mShape.numKeys > 0) {
        mShape.removeKey(mShape.numKeys);
      }
      mShape.setValue(
        TMAE.makeRectShape(
          rect.left - pad,
          rect.top - pad,
          rect.left + rect.width + pad,
          rect.top + rect.height + pad
        )
      );
      if (mFeather) {
        mFeather.setValue([fPad, fPad]);
      }
      effectsApplied.push("nativeMask");
      animated.push("mask.stationary");

      if (useTextAnimatorPos) {
        var anRes = TMAE.ensureTextAnimator(
          layer,
          "TM_SlideAnimator",
          addedProps
        );
        var anProps = anRes.animator.property("ADBE Text Animator Properties");
        var anPos =
          anProps.property("ADBE Text Position 3D") ||
          anProps.addProperty("ADBE Text Position 3D");
        snaps.push(TMAE.snapshotProp(anPos, "animator.pos3d"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(anPos, slot, midSec);
        }
        var pySlide = tr.posY || [
          { tSec: 0, value: 90, interpolation: "linear" },
          { tSec: Math.min(0.45, layerDur), value: 0, interpolation: "linear" }
        ];
        var anEntries = [];
        for (var ai = 0; ai < pySlide.length; ai++) {
          var pxV = tr.posX
            ? TMAE.trackValueAt(tr.posX, pySlide[ai].tSec, 0)
            : 0;
          anEntries.push({
            tAbs: inSec + pySlide[ai].tSec,
            val: [pxV, pySlide[ai].value, 0],
            interpolation: pySlide[ai].interpolation,
            bezier: pySlide[ai].bezier
          });
        }
        TMAE.writeAndVerify(anPos, anEntries, 3, 1.0);
        effectsApplied.push("textAnimator");
        animated.push("textAnimator.position3D");
        keyCount += anEntries.length;
      } else {
        partialNotices.push(
          "Non-TextLayer Mask Slide Up animated via Transform + stationary Mask; verify layer mask/track matte ordering in comp."
        );
      }
    }

    if (hasCrop) {
      var revFeather =
        tr.cropFeather && tr.cropFeather.length
          ? Number(tr.cropFeather[0].value)
          : plan.maskMeta && isFinite(plan.maskMeta.feather)
            ? Number(plan.maskMeta.feather)
            : 0;
      var rPad = 10 + revFeather * 0.5;
      var bx0 = rect.left - rPad,
        by0 = rect.top - rPad,
        bx1 = rect.left + rect.width + rPad,
        by1 = rect.top + rect.height + rPad;
      var bw = Math.max(2, bx1 - bx0),
        bh = Math.max(2, by1 - by0);
      var revMask = TMAE.ensureMask(layer, "TM_RevealMask", addedProps);
      var rmShape = revMask.mask.property("ADBE Mask Shape");
      var rmFeather = revMask.mask.property("ADBE Mask Feather");
      snaps.push(TMAE.snapshotProp(rmShape, "reveal.shape"));
      if (rmFeather) {
        snaps.push(TMAE.snapshotProp(rmFeather, "reveal.feather"));
      }
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(rmShape, slot, midSec);
      }
      if (rmFeather) {
        rmFeather.setValue([revFeather, revFeather]);
      }

      var refTrack = tr.cropTop || tr.cropBottom || tr.cropLeft || tr.cropRight;
      for (var ci = 0; ci < refTrack.length; ci++) {
        var ctSec = refTrack[ci].tSec;
        var cTop = tr.cropTop ? TMAE.trackValueAt(tr.cropTop, ctSec, 0) : 0;
        var cBot = tr.cropBottom
          ? TMAE.trackValueAt(tr.cropBottom, ctSec, 0)
          : 0;
        var cLeft = tr.cropLeft ? TMAE.trackValueAt(tr.cropLeft, ctSec, 0) : 0;
        var cRight = tr.cropRight
          ? TMAE.trackValueAt(tr.cropRight, ctSec, 0)
          : 0;
        var x0 = bx0 + bw * (cLeft / 100);
        var x1 = bx1 - bw * (cRight / 100);
        var y0 = by0 + bh * (cTop / 100);
        var y1 = by1 - bh * (cBot / 100);
        if (x0 > x1) {
          var mx = (x0 + x1) / 2;
          x0 = mx;
          x1 = mx;
        }
        if (y0 > y1) {
          var my = (y0 + y1) / 2;
          y0 = my;
          y1 = my;
        }
        var shIdx = rmShape.addKey(inSec + ctSec);
        rmShape.setValueAtKey(shIdx, TMAE.makeRectShape(x0, y0, x1, y1));
        TMAE.applyEaseToKey(
          rmShape,
          shIdx,
          refTrack[ci].interpolation,
          refTrack[ci].bezier,
          1
        );
      }
      if (rmShape.numKeys < refTrack.length) {
        throw new Error(
          "KEYFRAME_READBACK_FAILED: Mask Shape keyframe verification failed."
        );
      }
      effectsApplied.push("nativeMask");
      animated.push("mask.shape");
      keyCount += refTrack.length;
    }

    var needLayerBlurFallback =
      hasBlur &&
      (!skipLayerTransformBecauseAnimator ||
        (partialNotices.length &&
          partialNotices[0].indexOf("ADBE Text Blur") !== -1));
    if (needLayerBlurFallback) {
      var gb = TMAE.ensureEffect(layer, "gaussianBlur", true, addedProps);
      var gbProp = gb.props.blurriness;
      if (!gbProp) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Gaussian Blur 2 Blurriness not found."
        );
      }
      if (gb.props.repeatEdgePixels) {
        try {
          gb.props.repeatEdgePixels.setValue(1);
        } catch (eRe) {}
      }
      snaps.push(TMAE.snapshotProp(gbProp, "fx.gaussianBlur"));
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(gbProp, slot, midSec);
      }
      var gbEntries = [];
      for (var gi = 0; gi < tr.blur.length; gi++) {
        gbEntries.push({
          tAbs: inSec + tr.blur[gi].tSec,
          val: Math.max(0, Number(tr.blur[gi].value)),
          interpolation: tr.blur[gi].interpolation,
          bezier: tr.blur[gi].bezier
        });
      }
      TMAE.writeAndVerify(gbProp, gbEntries, 1, 0.75);
      effectsApplied.push("gaussianBlur");
      animated.push("gaussianBlur.blurriness");
      keyCount += gbEntries.length;
    }

    if (hasDirBlur && !aePluginDirBlur) {
      var db = TMAE.ensureEffect(layer, "directionalBlur", true, addedProps);
      var dbLen = db.props.blurLength;
      var dbDir = db.props.direction;
      if (!dbLen) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Motion Blur Blur Length not found."
        );
      }
      snaps.push(TMAE.snapshotProp(dbLen, "fx.dirBlur.len"));
      if (dbDir && tr.dirBlurAngle && tr.dirBlurAngle.length) {
        snaps.push(TMAE.snapshotProp(dbDir, "fx.dirBlur.dir"));
        try {
          while (dbDir.numKeys > 0) {
            dbDir.removeKey(dbDir.numKeys);
          }
          dbDir.setValue(Number(tr.dirBlurAngle[0].value));
        } catch (eDa) {}
      }
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(dbLen, slot, midSec);
      }
      var dbEntries = [];
      for (var di = 0; di < tr.dirBlurLength.length; di++) {
        dbEntries.push({
          tAbs: inSec + tr.dirBlurLength[di].tSec,
          val: Math.max(0, Number(tr.dirBlurLength[di].value)),
          interpolation: tr.dirBlurLength[di].interpolation,
          bezier: tr.dirBlurLength[di].bezier
        });
      }
      TMAE.writeAndVerify(dbLen, dbEntries, 1, 1.0);
      effectsApplied.push("directionalBlur");
      animated.push("directionalBlur.blurLength");
      keyCount += dbEntries.length;
    }

    if (needRadialBlur && tr.radialBlur) {
      var rb = TMAE.ensureEffect(layer, "radialBlur", true, addedProps);
      var rbAmt = rb.props.amount;
      if (!rbAmt) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Radial Blur Amount not found."
        );
      }
      snaps.push(TMAE.snapshotProp(rbAmt, "fx.radialBlur.amount"));
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(rbAmt, slot, midSec);
      }
      var rbEntries = [];
      for (var rbi = 0; rbi < tr.radialBlur.length; rbi++) {
        rbEntries.push({
          tAbs: inSec + tr.radialBlur[rbi].tSec,
          val: Math.max(0, Number(tr.radialBlur[rbi].value)),
          interpolation: tr.radialBlur[rbi].interpolation,
          bezier: tr.radialBlur[rbi].bezier
        });
      }
      TMAE.writeAndVerify(rbAmt, rbEntries, 1, 1.0);
      effectsApplied.push("radialBlur");
      animated.push("radialBlur.amount");
      keyCount += rbEntries.length;
    }

    if (needNativeGlow) {
      var gl = TMAE.ensureEffect(layer, "glow", true, addedProps);
      var glInt = gl.props.intensity;
      var glRad = gl.props.radius;
      var glowTrack = tr.glowIntensity || tr.highlightIntensity;
      if (glRad && tr.glowRadius && tr.glowRadius.length) {
        snaps.push(TMAE.snapshotProp(glRad, "fx.glow.radius"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(glRad, slot, midSec);
        }
        var grEntries = [];
        for (var gri = 0; gri < tr.glowRadius.length; gri++) {
          grEntries.push({
            tAbs: inSec + tr.glowRadius[gri].tSec,
            val: Math.max(0, Number(tr.glowRadius[gri].value)),
            interpolation: tr.glowRadius[gri].interpolation
          });
        }
        TMAE.writeAndVerify(glRad, grEntries, 1, 1.0);
        animated.push("glow.radius");
        keyCount += grEntries.length;
      }
      if (glInt && glowTrack && glowTrack.length) {
        snaps.push(TMAE.snapshotProp(glInt, "fx.glow.intensity"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(glInt, slot, midSec);
        }
        var giEntries = [];
        for (var gii = 0; gii < glowTrack.length; gii++) {
          // Map abstract 0..100 glow intensity cleanly into ADBE Glo2 Intensity (0..4.0)
          giEntries.push({
            tAbs: inSec + glowTrack[gii].tSec,
            val: Math.max(
              0,
              Math.min(10, Number(glowTrack[gii].value) * 0.035)
            ),
            interpolation: glowTrack[gii].interpolation
          });
        }
        TMAE.writeAndVerify(glInt, giEntries, 1, 0.25);
        animated.push("glow.intensity");
        keyCount += giEntries.length;
      }
      effectsApplied.push("glow");
    }

    if (needPeelShadow) {
      var ds = TMAE.ensureEffect(layer, "dropShadow", true, addedProps);
      if (ds.props.opacity && tr.shadowOpacity) {
        snaps.push(TMAE.snapshotProp(ds.props.opacity, "fx.ds.opacity"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(ds.props.opacity, slot, midSec);
        }
        var dsoEntries = [];
        for (var dsoi = 0; dsoi < tr.shadowOpacity.length; dsoi++) {
          dsoEntries.push({
            tAbs: inSec + tr.shadowOpacity[dsoi].tSec,
            val: Math.max(
              0,
              Math.min(255, tr.shadowOpacity[dsoi].value * 2.55)
            ),
            interpolation: tr.shadowOpacity[dsoi].interpolation
          });
        }
        TMAE.writeAndVerify(ds.props.opacity, dsoEntries, 1, 2.5);
        animated.push("dropShadow.opacity");
        keyCount += dsoEntries.length;
      }
      if (ds.props.distance && tr.shadowDistance) {
        snaps.push(TMAE.snapshotProp(ds.props.distance, "fx.ds.distance"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(ds.props.distance, slot, midSec);
        }
        var dsdEntries = [];
        for (var dsdi = 0; dsdi < tr.shadowDistance.length; dsdi++) {
          dsdEntries.push({
            tAbs: inSec + tr.shadowDistance[dsdi].tSec,
            val: Math.max(0, tr.shadowDistance[dsdi].value),
            interpolation: tr.shadowDistance[dsdi].interpolation
          });
        }
        TMAE.writeAndVerify(ds.props.distance, dsdEntries, 1, 1.0);
        animated.push("dropShadow.distance");
        keyCount += dsdEntries.length;
      }
      effectsApplied.push("dropShadow");
    } else if (needStaticShadow && plan.typography) {
      var dsStat = TMAE.ensureEffect(layer, "dropShadow", true, addedProps);
      var stTypAe = plan.typography;
      if (dsStat.props.shadowColor && stTypAe.shadowColor) {
        try {
          dsStat.props.shadowColor.setValue(
            TMAE.hexToRgb01(String(stTypAe.shadowColor))
          );
        } catch (eAeSc) {}
      }
      if (dsStat.props.opacity && stTypAe.shadowOpacity !== undefined) {
        try {
          dsStat.props.opacity.setValue(
            Math.max(0, Math.min(255, Math.round(Number(stTypAe.shadowOpacity) * 2.55)))
          );
        } catch (eAeSo) {}
      }
      if (dsStat.props.distance && stTypAe.shadowDistance !== undefined) {
        try {
          dsStat.props.distance.setValue(
            Math.max(0, Math.min(1000, Number(stTypAe.shadowDistance)))
          );
        } catch (eAeSd) {}
      }
      if (dsStat.props.softness && stTypAe.shadowSoftness !== undefined) {
        try {
          dsStat.props.softness.setValue(
            Math.max(0, Math.min(1000, Number(stTypAe.shadowSoftness)))
          );
        } catch (eAeSs) {}
      }
      animated.push("dropShadow.static");
      effectsApplied.push("dropShadow");
    }

    if (needLinearWipe && tr.wipeCompletion) {
      var lw = TMAE.ensureEffect(layer, "linearWipe", true, addedProps);
      if (!lw.props.completion) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Linear Wipe Completion not found."
        );
      }
      if (lw.props.wipeAngle && tr.wipeAngle && tr.wipeAngle.length) {
        try {
          lw.props.wipeAngle.setValue(Number(tr.wipeAngle[0].value));
        } catch (eWa) {}
      }
      if (lw.props.feather && tr.wipeFeather && tr.wipeFeather.length) {
        try {
          lw.props.feather.setValue(
            Math.max(0, Number(tr.wipeFeather[0].value))
          );
        } catch (eWf) {}
      }
      snaps.push(TMAE.snapshotProp(lw.props.completion, "fx.lw.completion"));
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(lw.props.completion, slot, midSec);
      }
      var lwEntries = [];
      for (var lwi = 0; lwi < tr.wipeCompletion.length; lwi++) {
        lwEntries.push({
          tAbs: inSec + tr.wipeCompletion[lwi].tSec,
          val: Math.max(0, Math.min(100, tr.wipeCompletion[lwi].value)),
          interpolation: tr.wipeCompletion[lwi].interpolation,
          bezier: tr.wipeCompletion[lwi].bezier
        });
      }
      TMAE.writeAndVerify(lw.props.completion, lwEntries, 1, 1.0);
      effectsApplied.push("linearWipe");
      animated.push("linearWipe.completion");
      keyCount += lwEntries.length;
    }

    if (needBasic3d) {
      var b3 = TMAE.ensureEffect(layer, "basic3d", true, addedProps);
      if (tr.tilt3d && b3.props.tilt) {
        snaps.push(TMAE.snapshotProp(b3.props.tilt, "fx.b3d.tilt"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(b3.props.tilt, slot, midSec);
        }
        var b3tEntries = [];
        for (var b3ti = 0; b3ti < tr.tilt3d.length; b3ti++) {
          b3tEntries.push({
            tAbs: inSec + tr.tilt3d[b3ti].tSec,
            val: tr.tilt3d[b3ti].value,
            interpolation: tr.tilt3d[b3ti].interpolation,
            bezier: tr.tilt3d[b3ti].bezier
          });
        }
        TMAE.writeAndVerify(b3.props.tilt, b3tEntries, 1, 1.0);
        animated.push("basic3d.tilt");
        keyCount += b3tEntries.length;
      }
      if (tr.swivel3d && b3.props.swivel) {
        snaps.push(TMAE.snapshotProp(b3.props.swivel, "fx.b3d.swivel"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(b3.props.swivel, slot, midSec);
        }
        var b3sEntries = [];
        for (var b3si = 0; b3si < tr.swivel3d.length; b3si++) {
          b3sEntries.push({
            tAbs: inSec + tr.swivel3d[b3si].tSec,
            val: tr.swivel3d[b3si].value,
            interpolation: tr.swivel3d[b3si].interpolation,
            bezier: tr.swivel3d[b3si].bezier
          });
        }
        TMAE.writeAndVerify(b3.props.swivel, b3sEntries, 1, 1.0);
        animated.push("basic3d.swivel");
        keyCount += b3sEntries.length;
      }
      effectsApplied.push("basic3d");
    }

    if (needTurbDisplace && tr.distortionAmount) {
      var td = TMAE.ensureEffect(layer, "turbulentDisplace", true, addedProps);
      if (!td.props.amount) {
        throw new Error(
          "PROPERTY_UNAVAILABLE: ADBE Turbulent Displace Amount not found."
        );
      }
      if (td.props.size) {
        try {
          td.props.size.setValue(85);
        } catch (eTs) {}
      }
      snaps.push(TMAE.snapshotProp(td.props.amount, "fx.td.amount"));
      if (mode === "replace" || mode === "replace_props") {
        removed += TMAE.clearKeysSlot(td.props.amount, slot, midSec);
      }
      var tdEntries = [];
      for (var tdi = 0; tdi < tr.distortionAmount.length; tdi++) {
        tdEntries.push({
          tAbs: inSec + tr.distortionAmount[tdi].tSec,
          val: Math.max(0, tr.distortionAmount[tdi].value),
          interpolation: tr.distortionAmount[tdi].interpolation
        });
      }
      TMAE.writeAndVerify(td.props.amount, tdEntries, 1, 1.0);
      effectsApplied.push("turbulentDisplace");
      animated.push("turbulentDisplace.amount");
      keyCount += tdEntries.length;
    }

    if (hasPluginOps) {
      keyCount += TMAE.applyPluginOperations(
        layer,
        pluginOps,
        inSec,
        mode,
        slot,
        midSec,
        snaps,
        addedProps,
        effectsApplied,
        animated,
        partialNotices
      );
    }

    if (hasColor && !skipLayerTransformBecauseAnimator) {
      if (isText) {
        var colAnim = TMAE.ensureTextAnimator(
          layer,
          "TM_ColorAnimator",
          addedProps
        );
        var colProps = colAnim.animator.property(
          "ADBE Text Animator Properties"
        );
        var fillCol =
          colProps.property("ADBE Text Fill Color") ||
          colProps.addProperty("ADBE Text Fill Color");
        snaps.push(TMAE.snapshotProp(fillCol, "animator.fillColor"));
        if (mode === "replace" || mode === "replace_props") {
          removed += TMAE.clearKeysSlot(fillCol, slot, midSec);
        }
        var colEntries = [];
        for (var ki = 0; ki < tr.color.length; ki++) {
          var rgba = TMAE.isArr(tr.color[ki].value)
            ? tr.color[ki].value
            : TMAE.hexToRgb01(tr.color[ki].hex || tr.color[ki].v).concat([1]);
          colEntries.push({
            tAbs: inSec + tr.color[ki].tSec,
            val: rgba,
            interpolation: tr.color[ki].interpolation || "linear"
          });
        }
        TMAE.writeAndVerify(fillCol, colEntries, 4, 0.05);
        effectsApplied.push("textAnimator");
        animated.push("textAnimator.fillColor");
        keyCount += colEntries.length;
      } else {
        partialNotices.push(
          "Selected layer is not a TextLayer; native ADBE Text Fill Color animator skipped."
        );
      }
    }

    if (isText && srcDocProp && srcDocProp.value) {
      var allowTextCaseUpdate = !!(
        plan.typography &&
        plan.typography.textCase &&
        plan.typography.textCase !== "original" &&
        plan.typography.textCase !== "uppercase" &&
        plan.sourceText
      );
      if (!allowTextCaseUpdate && String(srcDocProp.value.text || "") !== origTextSnapshot) {
        throw new Error(
          "TEXT_PRESERVATION_FAILED: Original Source Text changed unexpectedly during apply."
        );
      }
    }

    if (mode === "replace") {
      var usedFxMap = {};
      var usedMask = false;
      var usedAnim = false;
      for (var ufi = 0; ufi < effectsApplied.length; ufi++) {
        var ufid = effectsApplied[ufi];
        if (ufid === "nativeMask") {
          usedMask = true;
        } else if (ufid === "textAnimator") {
          usedAnim = true;
        } else {
          usedFxMap[ufid] = true;
        }
      }
      var postFxRm = TMAE.clearManagedEffects(layer, usedFxMap, true);
      var postAmRm = TMAE.clearManagedAnimatorsAndMasks(
        layer,
        usedAnim,
        usedMask
      );
      removed += postFxRm + postAmRm.animatorsRemoved + postAmRm.masksRemoved;
    }

    if (String(plan.presetId || "") === "kinetic-flash") {
      partialNotices.push(
        "After Effects animates per-word Opacity, Scale, Blur, Flash Fill Color, and Emphasis via native Text Animators; ADBE Glo2 bloom is layer-level."
      );
    }

    var bgComp = TMAE.activeComp ? TMAE.activeComp() : null;
    if (bgComp && plan.backgroundWord && plan.backgroundWord.text) {
      var bgName = "TM_BG_Word_" + String(layer.name || "Text");
      var oldBg = null;
      var liBg;
      try {
        for (liBg = 1; liBg <= bgComp.numLayers; liBg++) {
          var candBg = bgComp.layer(liBg);
          if (candBg && String(candBg.name || "") === bgName) {
            oldBg = candBg;
            break;
          }
        }
      } catch (eBgFind) {}
      if (oldBg && mode === "replace") {
        try { oldBg.remove(); oldBg = null; } catch (eBgRm) {}
      }
      if (!oldBg && bgComp.layers && typeof bgComp.layers.addText === "function") {
        try {
          var bgLyr = bgComp.layers.addText(String(plan.backgroundWord.text));
          bgLyr.name = bgName;
          try { bgLyr.inPoint = inSec; bgLyr.outPoint = inSec + layerDur; } catch (eBgTm) {}
          var bgTg = bgLyr.property("ADBE Transform Group");
          var fgTg = layer.property("ADBE Transform Group");
          if (bgTg && fgTg) {
            try {
              var fgPos = fgTg.property("ADBE Position");
              var bgPos = bgTg.property("ADBE Position");
              if (fgPos && bgPos) { bgPos.setValue(fgPos.value); }
            } catch (eBgPos) {}
            try {
              var bgScVal = Math.max(120, Math.min(480, Number(plan.backgroundWord.scale) || 280));
              var bgScProp = bgTg.property("ADBE Scale");
              if (bgScProp) { bgScProp.setValue([bgScVal, bgScVal]); }
            } catch (eBgSc) {}
            try {
              var bgOpVal = Math.max(0, Math.min(40, Number(plan.backgroundWord.opacity) || 10));
              var bgOpProp = bgTg.property("ADBE Opacity");
              if (bgOpProp) { bgOpProp.setValue(bgOpVal); }
            } catch (eBgOp) {}
          }
          if (typeof bgLyr.moveAfter === "function") {
            try { bgLyr.moveAfter(layer); } catch (eBgMv) {}
          }
          addedProps.push({ kind: "bgLayer", prop: bgLyr, label: bgName });
          animated.push("backgroundWordLayer");
        } catch (eBgAdd) {
          partialNotices.push("Could not create background typography layer: " + String(eBgAdd));
        }
      }
    }

    var lKey = TMAE.layerKey(layer);
    if (lKey) {
      var prevAeM = (mode === "replace" || !TMAE.managedPropsByLayer[lKey]) ? {} : TMAE.managedPropsByLayer[lKey];
      var nextAeM = {};
      var amk;
      for (amk in prevAeM) {
        if (prevAeM.hasOwnProperty(amk)) { nextAeM[amk] = prevAeM[amk]; }
      }
      if (transformPosNeeded && posProp) { nextAeM["ADBE Position"] = restPos; }
      if (hasScale && scaleProp && !skipLayerTransformBecauseAnimator) { nextAeM["ADBE Scale"] = restScale; }
      if (hasRot && rotProp && !skipLayerTransformBecauseAnimator) { nextAeM["ADBE Rotate Z"] = restRot; }
      if (hasOpacity && opProp && !skipLayerTransformBecauseAnimator) { nextAeM["ADBE Opacity"] = restOp; }
      TMAE.managedPropsByLayer[lKey] = nextAeM;
    }

    return {
      layer: layer.name,
      isTextLayer: isText,
      textPreserved: true,
      animated: animated,
      effectsApplied: effectsApplied,
      partialNotices: partialNotices,
      keyframeCount: keyCount,
      removedKeys: removed,
      inPointSec: inSec,
      durationSec: layerDur,
      verified: true
    };
  } catch (errLayer) {
    TMAE.rollbackSnapshots(snaps);
    if (srcExprSnap && srcExprSnap.prop) {
      try {
        srcExprSnap.prop.expression = srcExprSnap.prevExpr;
      } catch (eEr) {}
    }
    var remAdded = TMAE.cleanupAddedProps(addedProps);
    var rbMsg = remAdded.length
      ? " Incomplete rollback: could not delete added property [" +
        remAdded.join(", ") +
        "]."
      : " All changes rolled back cleanly.";
    throw new Error(String(errLayer) + rbMsg);
  }
};

TMAE.buildLayer = function (comp, opts) {
  var partialNotices = [];
  var text = String(opts.text || "Go big now");
  var typ = opts.typography || {};
  var sp = opts.spacing || {};
  var lay = opts.layout || {};
  var kfOpts = opts.keyframes || {};
  var mbOpts = opts.motionBlur || {};
  var fontName = String(
    typ.fontPs && typ.fontPs !== "system"
      ? typ.fontPs
      : opts.font || "Arial-BoldMT"
  );
  var fontSize = Math.max(12, Number(typ.fontSize || opts.size) || 64);
  var dur = Math.max(0.2, Number(kfOpts.inDuration || opts.duration) || 0.8);
  var reqPhase = String(opts.phase || "in");
  var outDur =
    isFinite(Number(kfOpts.outDuration)) && Number(kfOpts.outDuration) > 0
      ? Number(kfOpts.outDuration)
      : dur;
  var speedVal = isFinite(Number(opts.speed)) && Number(opts.speed) > 0 ? Number(opts.speed) : 1;
  var staggerVal = isFinite(Number(opts.stagger)) ? Math.max(0, Number(opts.stagger)) : 30;
  var distVal = isFinite(Number(opts.distance)) ? Number(opts.distance) : 60;
  var txtRgb = TMAE.hexToRgb01(opts.textColor || "#FFFFFF");
  var boxRgb = TMAE.hexToRgb01(opts.boxColor || "#FF3B30");
  var builder = String(opts.builder || "letter-fade-up");

  var layer = comp.layers.addText(text);
  layer.name = "TM_" + builder;
  var srcProp = layer
    .property("ADBE Text Properties")
    .property("ADBE Text Document");
  var doc = srcProp.value;
  try {
    doc.font = fontName;
  } catch (eFont) {}
  doc.fontSize = fontSize;
  doc.fillColor = txtRgb;
  if (typ.bold !== undefined) {
    try {
      doc.fauxBold = !!typ.bold;
    } catch (eFb2) {}
  }
  if (typ.italic !== undefined) {
    try {
      doc.fauxItalic = !!typ.italic;
    } catch (eFi2) {}
  }
  if (typ.allCaps !== undefined) {
    try {
      doc.allCaps = !!typ.allCaps;
    } catch (eAc2) {}
  }
  if (sp.letterGap !== undefined) {
    try {
      doc.tracking = Math.round(Number(sp.letterGap) * 10);
    } catch (eTr2) {}
  }
  if (sp.lineHeight !== undefined) {
    try {
      doc.autoLeading = false;
      doc.leading = Math.round(fontSize * Number(sp.lineHeight));
    } catch (eLd2) {}
  }
  if (typeof ParagraphJustification !== "undefined") {
    var align = lay.alignment || "center";
    doc.justification =
      align === "left"
        ? ParagraphJustification.LEFT_JUSTIFY
        : align === "right"
          ? ParagraphJustification.RIGHT_JUSTIFY
          : ParagraphJustification.CENTER_JUSTIFY;
  }
  if (opts.stroke || (typ.strokeEnabled && Number(typ.strokeWidth) > 0)) {
    doc.applyStroke = true;
    doc.strokeColor = TMAE.hexToRgb01(opts.strokeColor || typ.strokeColor || "#000000");
    doc.strokeWidth = Math.max(1, Number(opts.strokeWidth || typ.strokeWidth) || 4);
    doc.strokeOverFill = false;
  }
  srcProp.setValue(doc);

  var bRefW =
    lay.refWidth && Number(lay.refWidth) > 0 ? Number(lay.refWidth) : 1920;
  var bRefH =
    lay.refHeight && Number(lay.refHeight) > 0 ? Number(lay.refHeight) : 1080;
  var bNx =
    lay.normX !== undefined && isFinite(Number(lay.normX))
      ? Number(lay.normX)
      : (Number(lay.posX) || 0) / bRefW;
  var bNy =
    lay.normY !== undefined && isFinite(Number(lay.normY))
      ? Number(lay.normY)
      : (Number(lay.posY) || 0) / bRefH;
  layer
    .property("ADBE Transform Group")
    .property("ADBE Position")
    .setValue([comp.width * (0.5 + bNx), comp.height * (0.5 + bNy)]);

  if (typ.underline) {
    partialNotices.push(
      "Underline mode/thickness is preview-only in After Effects ExtendScript TextDocument."
    );
  }
  if (typ.strikethrough) {
    partialNotices.push(
      "Strikethrough is not exposed natively in After Effects ExtendScript TextDocument (Preview only)."
    );
  }
  if (sp.wordGap !== undefined && Math.abs(Number(sp.wordGap)) > 0.5) {
    partialNotices.push(
      "Word Gap is preview-only in After Effects ExtendScript TextDocument."
    );
  }
  if (reqPhase === "out") {
    partialNotices.push(
      "AE builder templates animate the In phase by default; Out-only timing is best applied via Apply to Clip."
    );
  }

  var speedCtrl = TMAE.addSlider(layer, "Speed", speedVal);
  var staggerCtrl = TMAE.addSlider(layer, "Stagger", staggerVal);
  var distCtrl = TMAE.addSlider(layer, "Distance", distVal);
  var colorCtrl = TMAE.addColor(layer, "Text Color", txtRgb);

  if (mbOpts && mbOpts.enabled) {
    try {
      layer.motionBlur = true;
      comp.motionBlur = true;
      if (isFinite(Number(mbOpts.shutterAngle))) {
        comp.shutterAngle = Math.max(
          0,
          Math.min(720, Math.round(Number(mbOpts.shutterAngle)))
        );
      }
    } catch (eMb) {}
  }

  function applyBuildKeyframesEase(prop) {
    if (!prop || !prop.numKeys || prop.numKeys < 1) return;
    if (reqPhase === "in-out" && prop.numKeys >= 2) {
      try {
        var lastKeyIdx = prop.numKeys;
        var lastKeyTime = prop.keyTime(lastKeyIdx);
        var outEnd = Math.max(lastKeyTime + outDur, Number(layer.outPoint) || (lastKeyTime + outDur));
        var outStart = outEnd - outDur;
        if (outStart > lastKeyTime + 0.05) {
          var startVal = prop.keyValue(1);
          var endVal = prop.keyValue(lastKeyIdx);
          prop.setValueAtTime(outStart, endVal);
          prop.setValueAtTime(outEnd, startVal);
        }
      } catch (eOut) {}
    }
    var interp = String(kfOpts.interpolation || "autoBezier");
    var infl = isFinite(Number(kfOpts.easeInfluence))
      ? Math.max(1, Math.min(100, Number(kfOpts.easeInfluence)))
      : 33;
    try {
      if (interp === "hold" && typeof KeyframeInterpolationType !== "undefined") {
        for (var hk = 1; hk <= prop.numKeys; hk++) {
          prop.setInterpolationTypeAtKey(
            hk,
            KeyframeInterpolationType.HOLD,
            KeyframeInterpolationType.HOLD
          );
        }
      } else if (
        interp === "linear" &&
        typeof KeyframeInterpolationType !== "undefined"
      ) {
        for (var lk = 1; lk <= prop.numKeys; lk++) {
          prop.setInterpolationTypeAtKey(
            lk,
            KeyframeInterpolationType.LINEAR,
            KeyframeInterpolationType.LINEAR
          );
        }
      } else if (typeof KeyframeEase !== "undefined") {
        var ke = new KeyframeEase(0, infl);
        for (var bk = 1; bk <= prop.numKeys; bk++) {
          var easeArr = [ke];
          if (
            prop.propertyValueType === PropertyValueType.TwoD_SPATIAL ||
            prop.propertyValueType === PropertyValueType.TwoD
          ) {
            easeArr = [ke, ke];
          } else if (
            prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL ||
            prop.propertyValueType === PropertyValueType.ThreeD
          ) {
            easeArr = [ke, ke, ke];
          }
          prop.setTemporalEaseAtKey(bk, easeArr, easeArr);
        }
      }
    } catch (eEase) {}
  }

  var animators = layer
    .property("ADBE Text Properties")
    .property("ADBE Text Animators");
  var anim = animators.addProperty("ADBE Text Animator");
  anim.name = "TM Animator";
  var props = anim.property("ADBE Text Animator Properties");

  var fillProp = props.addProperty("ADBE Text Fill Color");
  fillProp.expression = 'effect("Text Color")("Color")';

  var sel = anim
    .property("ADBE Text Selectors")
    .addProperty("ADBE Text Selector");
  var adv = sel.property("ADBE Text Range Advanced");

  if (builder === "word-fade-up") {
    adv.property("ADBE Text Range Units").setValue(1);
    adv.property("ADBE Text Range Type2").setValue(3);
  } else {
    adv.property("ADBE Text Range Units").setValue(1);
    adv.property("ADBE Text Range Type2").setValue(1);
  }

  var t0 = comp.time;
  var spdExpr =
    'var s = effect("Speed")("Slider"); valueAtTime(' +
    t0.toFixed(4) +
    " + Math.max(0, time - " +
    t0.toFixed(4) +
    ") * s)";

  if (builder === "typewriter") {
    adv.property("ADBE Text Range Shape").setValue(1);
    adv.property("ADBE Text Smoothness").setValue(0);
    var opProp = props.addProperty("ADBE Text Opacity");
    opProp.setValue(0);
    var startProp = sel.property("ADBE Text Percent Start");
    startProp.setValueAtTime(t0, 0);
    startProp.setValueAtTime(t0 + dur, 100);
    startProp.expression = spdExpr;
  } else if (builder === "letter-scale-pop") {
    adv.property("ADBE Text Range Shape").setValue(2);
    var scProp = props.addProperty("ADBE Text Scale 3D");
    scProp.setValue([0, 0, 100]);
    var opPop = props.addProperty("ADBE Text Opacity");
    opPop.setValue(0);
    var offPop = sel.property("ADBE Text Percent Offset");
    offPop.setValueAtTime(t0, -100);
    offPop.setValueAtTime(t0 + dur, 100);
    offPop.expression = spdExpr;
  } else if (builder === "box-pop" || builder === "ae-box-highlight") {
    var boxColorCtrl = TMAE.addColor(layer, "Box Color", boxRgb);
    var padCtrl = TMAE.addSlider(
      layer,
      "Padding",
      Math.max(0, Number(opts.padding) || 24)
    );
    var roundCtrl = TMAE.addSlider(
      layer,
      "Roundness",
      Math.max(0, Number(opts.roundness) || 16)
    );
    var boxLayer = comp.layers.addShape();
    boxLayer.name = "TM_Box_BG";
    boxLayer.moveAfter(layer);
    var grp = boxLayer
      .property("ADBE Root Vectors Group")
      .addProperty("ADBE Vector Group");
    var rect = grp
      .property("ADBE Vectors Group")
      .addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").expression =
      'var t = thisComp.layer("' +
      layer.name +
      '"); var r = t.sourceRectAtTime(time, false); var p = t.effect("Padding")("Slider"); [r.width + p*2, r.height + p*1.4]';
    rect.property("ADBE Vector Rect Roundness").expression =
      'thisComp.layer("' + layer.name + '").effect("Roundness")("Slider")';
    var fill = grp
      .property("ADBE Vectors Group")
      .addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Color").expression =
      'thisComp.layer("' + layer.name + '").effect("Box Color")("Color")';
    boxLayer
      .property("ADBE Transform Group")
      .property("ADBE Position").expression =
      'var t = thisComp.layer("' +
      layer.name +
      '"); var r = t.sourceRectAtTime(time, false); t.toComp([r.left + r.width/2, r.top + r.height/2])';
    var layerSc = layer.property("ADBE Transform Group").property("ADBE Scale");
    layerSc.setValueAtTime(t0, [60, 60]);
    layerSc.setValueAtTime(t0 + dur * 0.7, [108, 108]);
    layerSc.setValueAtTime(t0 + dur, [100, 100]);
  } else if (builder === "karaoke-box") {
    var kBoxColor = TMAE.addColor(layer, "Box Color", boxRgb);
    var kPad = TMAE.addSlider(
      layer,
      "Padding",
      Math.max(0, Number(opts.padding) || 20)
    );
    var kRound = TMAE.addSlider(
      layer,
      "Roundness",
      Math.max(0, Number(opts.roundness) || 12)
    );
    adv.property("ADBE Text Range Type2").setValue(3);
    adv.property("ADBE Text Range Shape").setValue(1);
    adv.property("ADBE Text Smoothness").setValue(0);
    var kFill = props.addProperty("ADBE Text Fill Color");
    kFill.expression = 'effect("Box Color")("Color")';
    var kScale = props.addProperty("ADBE Text Scale 3D");
    kScale.setValue([114, 114, 100]);
    var kOff = sel.property("ADBE Text Percent Offset");
    kOff.setValueAtTime(t0, -100);
    kOff.setValueAtTime(t0 + dur, 100);
    kOff.expression = spdExpr;
    boxColorCtrl = kBoxColor;
    padCtrl = kPad;
    roundCtrl = kRound;
  } else if (builder === "odds-split") {
    adv.property("ADBE Text Range Shape").setValue(2);
    var oOp = props.addProperty("ADBE Text Opacity");
    oOp.setValue(0);
    var oPos = props.addProperty("ADBE Text Position 3D");
    oPos.setValue([0, 80, 0]);
    oPos.expression =
      '[0, (textIndex % 2 === 0 ? 1 : -1) * effect("Distance")("Slider"), 0]';
    var oOff = sel.property("ADBE Text Percent Offset");
    oOff.setValueAtTime(t0, -100);
    oOff.setValueAtTime(t0 + dur, 100);
    oOff.expression = spdExpr;
  } else if (builder === "decoder") {
    adv.property("ADBE Text Range Shape").setValue(1);
    adv.property("ADBE Text Smoothness").setValue(0);
    var dOp = props.addProperty("ADBE Text Opacity");
    dOp.setValue(0);
    try {
      var chOff = props.addProperty("ADBE Text Character Offset");
      chOff.setValue(12);
    } catch (eCh) {}
    var dStart = sel.property("ADBE Text Percent Start");
    dStart.setValueAtTime(t0, 0);
    dStart.setValueAtTime(t0 + dur, 100);
    dStart.expression = spdExpr;
  } else if (builder === "gradient-fill") {
    var gColor2 = TMAE.addColor(layer, "Box Color", boxRgb);
    try {
      var ramp = layer.property("ADBE Effect Parade").addProperty("ADBE Ramp");
      ramp
        .property("ADBE Ramp-0001")
        .setValue([comp.width * 0.25, comp.height * 0.45]);
      ramp.property("ADBE Ramp-0002").setValue(txtRgb);
      ramp
        .property("ADBE Ramp-0003")
        .setValue([comp.width * 0.75, comp.height * 0.55]);
      ramp.property("ADBE Ramp-0004").setValue(boxRgb);
    } catch (eRm) {}
    var gOp = props.addProperty("ADBE Text Opacity");
    gOp.setValue(0);
    var gOff = sel.property("ADBE Text Percent Offset");
    gOff.setValueAtTime(t0, -100);
    gOff.setValueAtTime(t0 + dur, 100);
    gOff.expression = spdExpr;
    boxColorCtrl = gColor2;
  } else {
    adv.property("ADBE Text Range Shape").setValue(2);
    var opFade = props.addProperty("ADBE Text Opacity");
    opFade.setValue(0);
    var posFade = props.addProperty("ADBE Text Position 3D");
    posFade.setValue([0, 60, 0]);
    posFade.expression = '[0, effect("Distance")("Slider"), 0]';
    var offFade = sel.property("ADBE Text Percent Offset");
    offFade.setValueAtTime(t0, -100);
    offFade.setValueAtTime(t0 + dur, 100);
    offFade.expression = spdExpr;
  }

  var fxParade = layer.property("ADBE Effect Parade");
  if (opts.shadow || (typ.shadowEnabled && Number(typ.shadowOpacity) > 0)) {
    try {
      var ds = fxParade.addProperty("ADBE Drop Shadow");
      ds.property("ADBE Drop Shadow-0001").setValue(
        TMAE.hexToRgb01(opts.shadowColor || typ.shadowColor || "#000000")
      );
      var bShOp =
        opts.shadowOpacity !== undefined
          ? Number(opts.shadowOpacity)
          : typ.shadowOpacity !== undefined
            ? Number(typ.shadowOpacity)
            : 75;
      ds.property("ADBE Drop Shadow-0002").setValue(
        Math.max(0, Math.min(255, Math.round(bShOp * 2.55)))
      );
      ds.property("ADBE Drop Shadow-0004").setValue(
        Math.max(0, Number(opts.shadowDist !== undefined ? opts.shadowDist : typ.shadowDistance) || 12)
      );
      ds.property("ADBE Drop Shadow-0005").setValue(
        Math.max(0, Number(opts.shadowSoft !== undefined ? opts.shadowSoft : typ.shadowSoftness) || 18)
      );
    } catch (eDs) {}
  }
  if (opts.glow) {
    try {
      var gl = fxParade.addProperty("ADBE Glo2");
      gl.property("ADBE Glo2-0003").setValue(
        Math.max(1, Number(opts.glowAmt) || 25)
      );
      gl.property("ADBE Glo2-0004").setValue(1.5);
    } catch (eGl) {}
  }
  if (opts.blur) {
    try {
      var bl = fxParade.addProperty("ADBE Gaussian Blur 2");
      bl.property("ADBE Gaussian Blur 2-0001").setValue(
        Math.max(0, Number(opts.blurAmt) || 8)
      );
    } catch (eBl) {}
  }

  var controlsMap = {
    Text: srcProp,
    Speed: speedCtrl,
    Stagger: staggerCtrl,
    Distance: distCtrl,
    "Text Color": colorCtrl
  };
  if (typeof startProp !== "undefined") applyBuildKeyframesEase(startProp);
  if (typeof offPop !== "undefined") applyBuildKeyframesEase(offPop);
  if (typeof layerSc !== "undefined") applyBuildKeyframesEase(layerSc);
  if (typeof kOff !== "undefined") applyBuildKeyframesEase(kOff);
  if (typeof oOff !== "undefined") applyBuildKeyframesEase(oOff);
  if (typeof dStart !== "undefined") applyBuildKeyframesEase(dStart);
  if (typeof gOff !== "undefined") applyBuildKeyframesEase(gOff);
  if (typeof offFade !== "undefined") applyBuildKeyframesEase(offFade);

  if (typeof boxColorCtrl !== "undefined")
    controlsMap["Box Color"] = boxColorCtrl;
  if (typeof padCtrl !== "undefined") controlsMap["Padding"] = padCtrl;
  if (typeof roundCtrl !== "undefined") controlsMap["Roundness"] = roundCtrl;

  return { layer: layer, controls: controlsMap, partialNotices: partialNotices };
};

function tmGetLibraryPath() {
  try {
    return tmOk({ path: TMAE.libraryPath() });
  } catch (e) {
    return tmErr(e, "LIB_PATH_FAILED");
  }
}

function tmGetRuntimeInfo() {
  try {
    var item = app.project ? app.project.activeItem : null;
    var isComp = !!(item && item instanceof CompItem);
    return tmOk({
      host: "AEFT",
      version: String(app.version || "unknown"),
      activeCompName: isComp ? item.name : "",
      fps: isComp ? item.frameRate : 30,
      frame: isComp ? [item.width, item.height] : null,
      libraryPath: TMAE.libraryPath(),
      bridge: true
    });
  } catch (e) {
    return tmErr("AE host bridge failed: " + e, "AE_BRIDGE_FAILED");
  }
}

function tmAEListBuilders() {
  try {
    return tmOk({ builders: TMAE.BUILDERS });
  } catch (e) {
    return tmErr(e, "BUILDERS_FAILED");
  }
}

function tmAEReadComp() {
  try {
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers || [];
    var names = [],
      layersMeta = [],
      textVal = "",
      isText = false,
      firstDur = comp.duration;
    var anchorNorm = [0.5, 0.5],
      boundsObj = null;

    function readLayerMeta(lyr) {
      var dur = Math.max(0.1, lyr.outPoint - lyr.inPoint);
      var anc = [0.5, 0.5];
      var bnd = null;
      var txt = "";
      var isTxt = false;
      try {
        var tf = lyr.property("ADBE Transform Group");
        var lPos = tf.property("ADBE Position").value;
        var lAnc = tf.property("ADBE Anchor Point").value;
        if (
          typeof lyr.sourceRectAtTime === "function" &&
          comp.width > 0 &&
          comp.height > 0
        ) {
          var rect = lyr.sourceRectAtTime(lyr.inPoint + dur * 0.5, false);
          if (rect && rect.width > 0 && rect.height > 0) {
            var cxPx = lPos[0] + (rect.left + rect.width * 0.5 - lAnc[0]);
            var cyPx = lPos[1] + (rect.top + rect.height * 0.5 - lAnc[1]);
            anc = [
              Number((cxPx / comp.width).toFixed(4)),
              Number((cyPx / comp.height).toFixed(4))
            ];
            bnd = {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height
            };
          }
        }
      } catch (eBnd) {}
      if (lyr instanceof TextLayer) {
        isTxt = true;
        try {
          var doc = lyr
            .property("ADBE Text Properties")
            .property("ADBE Text Document").value;
          txt = String(doc.text || "");
        } catch (eTxt) {}
      }
      return {
        name: lyr.name,
        durationSec: Number(dur.toFixed(4)),
        isTextLayer: isTxt,
        sourceText: txt,
        textAnchorNorm: anc,
        textBounds: bnd
      };
    }

    for (var i = 0; i < sel.length; i++) {
      names.push(sel[i].name);
      if (i < 50) {
        var lm = readLayerMeta(sel[i]);
        layersMeta.push(lm);
        if (i === 0) {
          firstDur = lm.durationSec;
          isText = lm.isTextLayer;
          textVal = lm.sourceText;
          anchorNorm = lm.textAnchorNorm;
          boundsObj = lm.textBounds;
        }
      }
    }
    return tmOk({
      name: comp.name,
      width: comp.width,
      height: comp.height,
      duration: comp.duration,
      fps: comp.frameRate,
      selectedCount: sel.length,
      selectedLayers: names,
      layers: layersMeta,
      firstLayerDur: firstDur,
      isTextLayer: isText,
      sourceText: textVal,
      textAnchorNorm: anchorNorm,
      textBounds: boundsObj
    });
  } catch (e) {
    return tmErr(e, "COMP_FAILED");
  }
}

function tmAEInspectLayer() {
  try {
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers;
    if (!sel || sel.length === 0) {
      return tmErr("Select a layer in After Effects first.", "NO_LAYER");
    }
    var layer = sel[0];
    var comps = [];

    function readGroupProps(grp) {
      var list = [];
      for (var i = 1; i <= grp.numProperties; i++) {
        var p = grp.property(i);
        var item = {
          name: p.name,
          matchName: p.matchName,
          keyframesSupported: !!p.canVaryOverTime
        };
        try {
          if (p.propertyValueType !== PropertyValueType.NO_VALUE) {
            item.value = p.value;
          }
        } catch (eV) {}
        if (p.numKeys && p.numKeys > 0) {
          var secs = [];
          for (var k = 1; k <= p.numKeys; k++) {
            secs.push(Math.round(p.keyTime(k) * 1000) / 1000);
          }
          item.keySeconds = secs;
        }
        list.push(item);
      }
      return list;
    }

    var tf = layer.property("ADBE Transform Group");
    if (tf) {
      var tfProps = readGroupProps(tf);
      comps.push({
        displayName: "Transform",
        matchName: tf.matchName,
        component: "Transform",
        properties: tfProps,
        props: tfProps
      });
    }
    var fx = layer.property("ADBE Effect Parade");
    if (fx) {
      for (var f = 1; f <= fx.numProperties; f++) {
        var ef = fx.property(f);
        var efProps = readGroupProps(ef);
        comps.push({
          displayName: ef.name,
          matchName: ef.matchName,
          component: ef.name,
          properties: efProps,
          props: efProps
        });
      }
    }
    if (layer instanceof TextLayer) {
      var anims = layer
        .property("ADBE Text Properties")
        .property("ADBE Text Animators");
      if (anims) {
        for (var a = 1; a <= anims.numProperties; a++) {
          var an = anims.property(a);
          var anProps = readGroupProps(an);
          comps.push({
            displayName: "Animator: " + an.name,
            matchName: an.matchName,
            component: an.name,
            properties: anProps,
            props: anProps
          });
        }
      }
    }

    return tmOk({
      clip: layer.name,
      isTextLayer: layer instanceof TextLayer,
      fps: comp.frameRate,
      inPointSec: layer.inPoint,
      outPointSec: layer.outPoint,
      durationSec: layer.outPoint - layer.inPoint,
      components: comps
    });
  } catch (e) {
    return tmErr(e, "AE_INSPECT_FAILED");
  }
}

TMAE.offsetPlan = function (plan, offsetSec) {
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
        if (typeof copy.tSec === "number") { copy.tSec = Number((copy.tSec + offsetSec).toFixed(4)); }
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
      if (typeof wc.startSec === "number") { wc.startSec = wc.startSec + offsetSec; }
      if (typeof wc.endSec === "number") { wc.endSec = wc.endSec + offsetSec; }
      wins.push(wc);
    }
    out.plan = { windows: wins };
  }
  return out;
};

function tmAEApplyAnimationPlan(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}");
    var plan = data.plan;
    if (!plan || !plan.tracks) {
      return tmErr("Animation plan tracks are required.", "INVALID_PLAN");
    }
    var mode =
      data.mode === "combine" || data.mode === "replace_props"
        ? data.mode
        : "replace";
    var clipStaggerSec = Number(data.clipStaggerSec);
    if (!isFinite(clipStaggerSec) || clipStaggerSec < 0) {
      clipStaggerSec = (Number(data.clipStaggerMs) || 0) / 1000;
    }
    if (!isFinite(clipStaggerSec) || clipStaggerSec < 0) { clipStaggerSec = 0; }
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers;
    if (!sel || sel.length === 0) {
      return tmErr(
        "Select one or more text/AV layers in the composition first (or use Build New Layer).",
        "NO_LAYER"
      );
    }
    app.beginUndoGroup("Text Motion: Apply Animation");
    try {
      var targetPlans =
        data.targetPlans && data.targetPlans.length ? data.targetPlans : null;
      var results = [],
        failures = [];
      for (var i = 0; i < sel.length; i++) {
        var layerPlan =
          targetPlans && targetPlans[i] ? targetPlans[i] : plan;
        if (clipStaggerSec > 0 && i > 0) {
          layerPlan = TMAE.offsetPlan(layerPlan, i * clipStaggerSec);
        }
        try {
          results.push(TMAE.applyPlanToLayer(sel[i], layerPlan, mode));
        } catch (eL) {
          failures.push({ layer: sel[i].name, error: String(eL) });
        }
      }
      if (results.length === 0) {
        return tmErr(
          failures.length
            ? failures[0].error
            : "Failed to apply to selected layer(s).",
          "AE_APPLY_FAILED",
          { failures: failures }
        );
      }
      return tmOk({
        presetId: plan.presetId || "custom",
        applied: results.length,
        failed: failures.length,
        details: results,
        failures: failures,
        verified: true
      });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_APPLY_PLAN_FAILED");
  }
}

function tmAEBuild(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}");
    var comp = TMAE.activeComp();
    app.beginUndoGroup("Text Motion: Build");
    try {
      var built = TMAE.buildLayer(comp, opts);
      return tmOk({
        layerName: built.layer.name,
        comp: comp.name,
        partialNotices: built.partialNotices || []
      });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_BUILD_FAILED");
  }
}

TMAE.exportCompAsMogrt = function (comp, opts) {
  opts = opts || {};
  var tplName = String(opts.name || comp.name || "Tyvani Template");
  var tplId = String(
    opts.id ||
      tplName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") ||
      "tpl-" + new Date().getTime()
  );
  var category = String(opts.category || "letter");
  var paramsMeta = opts.paramsMeta || [];
  comp.motionGraphicsTemplateName = tplName;
  var outPath = TMAE.libraryPath() + "/" + tplId + ".mogrt";
  var ok = comp.exportAsMotionGraphicsTemplate(true, outPath);
  if (!ok) {
    return { ok: false, code: "EXPORT_FALSE", message: "exportAsMotionGraphicsTemplate returned false." };
  }
  var previewName = "";
  if (typeof comp.saveFrameToPng === "function") {
    try {
      var pngPath = TMAE.libraryPath() + "/" + tplId + ".png";
      var pngFile = new File(pngPath);
      var sampleTime = Math.min(
        comp.duration,
        opts.sampleTime !== undefined ? Number(opts.sampleTime) : (comp.time + (Number(opts.duration) || 0.8) * 0.6)
      );
      comp.saveFrameToPng(sampleTime, pngFile);
      if (pngFile.exists) {
        previewName = tplId + ".png";
      }
    } catch (ePng) {}
  }
  var idx = TMAE.readIndex();
  var entry = {
    id: tplId,
    name: tplName,
    category: category,
    file: tplId + ".mogrt",
    preview: previewName,
    builtWith: { app: "AEFT", version: String(app.version || "23.x") },
    params: paramsMeta
  };
  var replaced = false;
  for (var j = 0; j < idx.templates.length; j++) {
    if (idx.templates[j].id === tplId) {
      idx.templates[j] = entry;
      replaced = true;
      break;
    }
  }
  if (!replaced) {
    idx.templates.push(entry);
  }
  TMAE.writeIndex(idx);
  return { ok: true, file: outPath, indexEntry: entry };
};

function tmAEExportTemplate(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}");
    var comp = TMAE.activeComp();
    var tplName = String(opts.name || "Custom Text Motion");
    var tplId = String(
      opts.id ||
        tplName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") ||
        "tpl-" + new Date().getTime()
    );
    var category = String(opts.category || "letter");

    app.beginUndoGroup("Text Motion: Export MOGRT");
    try {
      var built = TMAE.buildLayer(comp, opts);
      var exposed = opts.controls || [
        "Text",
        "Speed",
        "Distance",
        "Text Color"
      ];
      var paramsMeta = [];
      for (var i = 0; i < exposed.length; i++) {
        var cName = exposed[i];
        var prop = built.controls[cName];
        if (!prop) {
          continue;
        }
        if (
          typeof prop.canAddToMotionGraphicsTemplate === "function" &&
          prop.canAddToMotionGraphicsTemplate(comp)
        ) {
          prop.addToMotionGraphicsTemplateAs(comp, cName);
          if (cName === "Text") paramsMeta.push({ name: "Text", type: "text" });
          else if (cName === "Text Color" || cName === "Box Color")
            paramsMeta.push({ name: cName, type: "color", "default": [1, 1, 1] });
          else if (cName === "Speed")
            paramsMeta.push({
              name: "Speed",
              type: "slider",
              min: 0.2,
              max: 5,
              "default": 1
            });
          else
            paramsMeta.push({
              name: cName,
              type: "slider",
              min: 0,
              max: 300,
              "default": 60
            });
        }
      }
      var expRes = TMAE.exportCompAsMogrt(comp, {
        id: tplId,
        name: tplName,
        category: category,
        duration: Number(opts.duration) || 0.8,
        paramsMeta: paramsMeta
      });
      if (!expRes.ok) {
        return tmErr(expRes.message, expRes.code);
      }
      return tmOk({ file: expRes.file, indexEntry: expRes.indexEntry });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_EXPORT_FAILED");
  }
}

function tmAEListLibrary() {
  try {
    return tmOk(TMAE.readIndex());
  } catch (e) {
    return tmErr(e, "LIST_LIB_FAILED");
  }
}

function tmAEDeleteTemplate(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}");
    var id = String(data.id || "");
    if (!id) {
      return tmErr("Template id required.", "NO_ID");
    }
    var idx = TMAE.readIndex(),
      next = [],
      removedFile = null;
    for (var i = 0; i < idx.templates.length; i++) {
      if (idx.templates[i].id === id) {
        removedFile = idx.templates[i].file;
      } else {
        next.push(idx.templates[i]);
      }
    }
    idx.templates = next;
    TMAE.writeIndex(idx);
    if (removedFile) {
      var f = new File(TMAE.libraryPath() + "/" + removedFile);
      if (f.exists) {
        f.remove();
      }
    }
    return tmOk({ deleted: id });
  } catch (e) {
    return tmErr(e, "DELETE_FAILED");
  }
}

function tmProbeP3() {
  try {
    var comp = TMAE.activeComp();
    var outPath = TMAE.libraryPath() + "/_probe_p3.mogrt";
    var res = {
      probe: "P3",
      hasExportFn: typeof comp.exportAsMotionGraphicsTemplate,
      hasTemplateNameProp: typeof comp.motionGraphicsTemplateName,
      outPath: outPath
    };
    try {
      comp.motionGraphicsTemplateName = "TM Probe P3";
      res.exportResult = comp.exportAsMotionGraphicsTemplate(true, outPath);
      var f = new File(outPath);
      res.fileExists = f.exists;
      if (f.exists) {
        f.remove();
      }
    } catch (e1) {
      res.exportError = String(e1);
    }
    return tmOk(res);
  } catch (e) {
    return tmErr(e, "PROBE_P3_FAILED");
  }
}

function tmProbeP4() {
  try {
    var comp = TMAE.activeComp();
    app.beginUndoGroup("Text Motion: Probe P4");
    try {
      var layer = comp.layers.addText("Probe P4");
      var src = layer
        .property("ADBE Text Properties")
        .property("ADBE Text Document");
      var sl = TMAE.addSlider(layer, "ProbeSpeed", 1);
      var cl = TMAE.addColor(layer, "ProbeColor", [1, 0.2, 0.2]);
      var out = {
        probe: "P4",
        canSourceText:
          typeof src.canAddToMotionGraphicsTemplate === "function"
            ? src.canAddToMotionGraphicsTemplate(comp)
            : "no_fn",
        canSlider:
          typeof sl.canAddToMotionGraphicsTemplate === "function"
            ? sl.canAddToMotionGraphicsTemplate(comp)
            : "no_fn",
        canColor:
          typeof cl.canAddToMotionGraphicsTemplate === "function"
            ? cl.canAddToMotionGraphicsTemplate(comp)
            : "no_fn"
      };
      try {
        out.addTextResult = src.addToMotionGraphicsTemplateAs(comp, "Text");
        out.addSliderResult = sl.addToMotionGraphicsTemplateAs(comp, "Speed");
        out.addColorResult = cl.addToMotionGraphicsTemplateAs(
          comp,
          "Text Color"
        );
      } catch (eAdd) {
        out.addError = String(eAdd);
      }
      layer.remove();
      return tmOk(out);
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "PROBE_P4_FAILED");
  }
}

function tmProbeP5() {
  try {
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers;
    if (!sel || !sel.length) {
      return tmErr(
        "Select a text layer with animators in AE first.",
        "NO_LAYER"
      );
    }
    var layer = sel[0];
    var tp = layer.property("ADBE Text Properties");
    if (!tp) {
      return tmErr("Selected layer is not a Text layer.", "NOT_TEXT");
    }
    var anims = tp.property("ADBE Text Animators");
    var list = [],
      i,
      a,
      p,
      s,
      j;
    for (i = 1; i <= anims.numProperties; i++) {
      a = anims.property(i);
      var props = [],
        sels = [];
      var ap = a.property("ADBE Text Animator Properties");
      for (j = 1; j <= ap.numProperties; j++) {
        p = ap.property(j);
        props.push({ name: p.name, matchName: p.matchName });
      }
      var asel = a.property("ADBE Text Selectors");
      for (j = 1; j <= asel.numProperties; j++) {
        s = asel.property(j);
        sels.push({ name: s.name, matchName: s.matchName });
      }
      list.push({
        name: a.name,
        matchName: a.matchName,
        props: props,
        selectors: sels
      });
    }
    return tmOk({ probe: "P5", layer: layer.name, animators: list });
  } catch (e) {
    return tmErr(e, "PROBE_P5_FAILED");
  }
}

function tmProbeP6() {
  try {
    var comp = TMAE.activeComp();
    var dir = TMAE.libraryPath();
    var testTxt = new File(dir + "/_probe_p6.txt");
    var writeOk = false,
      writeErr = null;
    try {
      if (testTxt.open("w")) {
        testTxt.write("ok");
        testTxt.close();
        writeOk = true;
        testTxt.remove();
      } else {
        writeErr =
          "open(w) failed — enable Allow Scripts to Write Files and Access Network in AE Preferences.";
      }
    } catch (eW) {
      writeErr = String(eW);
    }
    var pngRes = { hasSaveFrameToPng: typeof comp.saveFrameToPng };
    if (typeof comp.saveFrameToPng === "function") {
      var pngFile = new File(dir + "/_probe_p6.png");
      try {
        comp.saveFrameToPng(comp.time, pngFile);
        pngRes.pngExists = pngFile.exists;
        if (pngFile.exists) pngFile.remove();
      } catch (eP) {
        pngRes.pngError = String(eP);
      }
    }
    return tmOk({
      probe: "P6",
      libraryPath: dir,
      writeOk: writeOk,
      writeError: writeErr,
      png: pngRes
    });
  } catch (e) {
    return tmErr(e, "PROBE_P6_FAILED");
  }
}

TMAE.sfxPath = function () {
  var base = new Folder(Folder.myDocuments.fsName + "/TextMotion");
  if (!base.exists) {
    base.create();
  }
  var sfx = new Folder(base.fsName + "/SFX");
  if (!sfx.exists) {
    sfx.create();
  }
  return sfx.fsName.replace(/\\/g, "/");
};

function tmAEListSFX() {
  try {
    var dir = TMAE.sfxPath();
    var folder = new Folder(dir);
    var files = folder.getFiles(/\.(wav|mp3|m4a|aif|aiff)$/i);
    var out = [],
      i;
    for (i = 0; i < files.length; i++) {
      if (files[i] instanceof File) {
        out.push({
          name: decodeURI(files[i].name),
          path: files[i].fsName.replace(/\\/g, "/")
        });
      }
    }
    return tmOk({ folder: dir, files: out });
  } catch (e) {
    return tmErr(e, "AE_SFX_LIST_FAILED");
  }
}

function tmAEPlaceSFX(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}");
    var wavPath = String(data.path || data.file || "");
    var label = String(data.name || data.file || "SFX");
    if (data.browse) {
      var picked = File.openDialog(
        "Select an SFX audio file (.wav, .mp3)",
        "Audio:*.wav;*.mp3;*.aif;*.aiff;*.m4a"
      );
      if (!picked) {
        return tmErr("Cancelled.", "CANCELLED");
      }
      wavPath = picked.fsName;
      label = decodeURI(picked.name);
    }
    if (!wavPath) {
      return tmErr("SFX file path is required.", "NO_FILE");
    }
    if (wavPath.indexOf("/") < 0 && wavPath.indexOf("\\") < 0) {
      wavPath = TMAE.sfxPath() + "/" + wavPath;
    }
    var f = new File(wavPath);
    if (!f.exists) {
      return tmErr("SFX file not found: " + f.fsName, "FILE_MISSING");
    }
    var comp = TMAE.activeComp();
    var compTime = comp.time;
    var baseTime = compTime;
    if (
      data.anchor === "clipStart" &&
      comp.selectedLayers &&
      comp.selectedLayers.length > 0
    ) {
      baseTime = comp.selectedLayers[0].inPoint;
    }
    var startSec = baseTime + (Number(data.offset) || 0);
    if (startSec < 0) {
      startSec = 0;
    }
    app.beginUndoGroup("Text Motion: SFX");
    try {
      var item = app.project.importFile(new ImportOptions(f));
      try {
        item.name = label;
      } catch (eN) {}
      var lyr = comp.layers.add(item);
      lyr.startTime = startSec;
      return tmOk({ name: label, layerIndex: lyr.index, startSec: startSec });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_SFX_PLACE_FAILED");
  }
}

function tmAEDiscoverEffects() {
  try {
    var comp =
      app.project &&
      app.project.activeItem &&
      app.project.activeItem instanceof CompItem
        ? app.project.activeItem
        : null;
    var layer =
      comp && comp.selectedLayers && comp.selectedLayers.length
        ? comp.selectedLayers[0]
        : null;
    var fxParade = layer ? layer.property("ADBE Effect Parade") : null;
    var report = {};
    for (var id in TMAE.EFFECT_DEFS) {
      if (!TMAE.EFFECT_DEFS.hasOwnProperty(id)) {
        continue;
      }
      var def = TMAE.EFFECT_DEFS[id];
      var canAdd = null,
        chosenMn = def.matchNames[0];
      if (fxParade && typeof fxParade.canAddProperty === "function") {
        canAdd = false;
        for (var i = 0; i < def.matchNames.length; i++) {
          try {
            if (fxParade.canAddProperty(def.matchNames[i])) {
              canAdd = true;
              chosenMn = def.matchNames[i];
              break;
            }
          } catch (eCan) {}
        }
      }
      report[id] = {
        available: canAdd === null ? true : canAdd,
        verifiedOnLayer: !!fxParade,
        matchName: chosenMn,
        reason:
          canAdd === false
            ? "canAddProperty returned false for " + def.matchNames.join("/")
            : ""
      };
    }
    report.nativeMask = {
      available: !!(
        layer &&
        layer.property("ADBE Mask Parade") &&
        layer.property("ADBE Mask Parade").canAddProperty("ADBE Mask Atom")
      ),
      verifiedOnLayer: !!layer,
      matchName: "ADBE Mask Atom"
    };
    report.textAnimator = {
      available: !layer || layer instanceof TextLayer,
      verifiedOnLayer: !!layer,
      matchName: "ADBE Text Animator"
    };
    var rCount = 0;
    for (var rk in report) {
      if (report.hasOwnProperty(rk)) {
        rCount++;
      }
    }
    return tmOk({
      host: "AEFT",
      version: String(app.version || "23.x"),
      hasSelectedLayer: !!layer,
      checkedCount: rCount,
      effects: report
    });
  } catch (e) {
    return tmErr(e, "AE_DISCOVER_EFFECTS_FAILED");
  }
}

function tmAEVerifyPhase1() {
  try {
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers || [];
    var report = {
      probe: "PHASE1_VERIFY",
      host: "AEFT",
      version: String(app.version || "23.x"),
      comp: comp.name,
      frame: [comp.width, comp.height],
      fps: comp.frameRate,
      checks: {}
    };
    if (!sel.length) {
      return tmErr(
        "Select a text or AV layer in AE to run Phase 1 host verification.",
        "NO_LAYER",
        report
      );
    }
    var layer = sel[0];
    var tf = layer.property("ADBE Transform Group");
    var scProp = tf ? tf.property("ADBE Scale") : null;
    report.checks.layerType = {
      name: layer.name,
      isTextLayer: layer instanceof TextLayer,
      inPoint: layer.inPoint,
      outPoint: layer.outPoint
    };
    if (layer instanceof TextLayer) {
      try {
        var r = layer.sourceRectAtTime(
          layer.inPoint + (layer.outPoint - layer.inPoint) * 0.5,
          false
        );
        report.checks.sourceRect = {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height
        };
      } catch (eR) {}
    }
    if (scProp && scProp.canVaryOverTime) {
      var snap = [TMAE.snapshotProp(scProp, "verifyScale")];
      var rest = TMAE.restValue(scProp, layer.inPoint);
      app.beginUndoGroup("Text Motion: Verify Phase 1");
      try {
        var idx0 = scProp.addKey(layer.inPoint);
        scProp.setValueAtKey(idx0, [
          rest[0] * 0.9,
          rest[1] * 0.9,
          rest[2] || 100
        ]);
        var idx1 = scProp.addKey(Math.min(layer.outPoint, layer.inPoint + 0.3));
        scProp.setValueAtKey(idx1, rest);
        var readKeys = scProp.numKeys;
        TMAE.rollbackSnapshots(snap);
        report.checks.keyframeWriteReadbackRollback = {
          testedProp: "ADBE Scale",
          wroteAndReadBackCount: readKeys,
          restoredKeyCount: scProp.numKeys,
          rollbackRestoredCleanly: scProp.numKeys === snap[0].numKeys
        };
      } catch (eW) {
        TMAE.rollbackSnapshots(snap);
        report.checks.keyframeWriteReadbackRollback = { error: String(eW) };
      } finally {
        app.endUndoGroup();
      }
    }
    return tmOk(report);
  } catch (e) {
    return tmErr(e, "AE_VERIFY_PHASE1_FAILED");
  }
}

TMAE.normPluginStr = function (s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\s_\-\.:\(\)]+/g, "");
};

TMAE.inspectEffectGroupParams = function (grp) {
  var params = [];
  if (!grp) {
    return params;
  }
  for (var i = 1; i <= grp.numProperties; i++) {
    var pr = grp.property(i);
    if (!pr) {
      continue;
    }
    var pvt = null,
      vType = "unknown",
      dims = 1,
      curVal = null;
    try {
      pvt = pr.propertyValueType;
    } catch (ePvt) {}
    if (typeof PropertyValueType !== "undefined") {
      if (pvt === PropertyValueType.NO_VALUE) {
        vType = "no_value";
        dims = 0;
      } else if (pvt === PropertyValueType.CUSTOM_VALUE) {
        vType = "custom";
        dims = 0;
      } else if (pvt === PropertyValueType.COLOR) {
        vType = "color";
        dims = 4;
      } else if (
        pvt === PropertyValueType.TwoD ||
        pvt === PropertyValueType.TwoD_SPATIAL
      ) {
        vType = "point2d";
        dims = 2;
      } else if (
        pvt === PropertyValueType.ThreeD ||
        pvt === PropertyValueType.ThreeD_SPATIAL
      ) {
        vType = "point3d";
        dims = 3;
      } else if (pvt === PropertyValueType.OneD) {
        vType = "scalar";
        dims = 1;
      }
    }
    try {
      if (vType !== "no_value" && vType !== "custom") {
        curVal = pr.value;
        if (vType === "unknown") {
          if (TMAE.isArr(curVal)) {
            dims = curVal.length;
            vType = dims === 4 ? "color" : dims >= 3 ? "point3d" : "point2d";
          } else if (typeof curVal === "number") {
            vType = "scalar";
            dims = 1;
          } else if (typeof curVal === "boolean") {
            vType = "bool";
            dims = 1;
          }
        }
      }
    } catch (eCv) {}
    var hasMin = false,
      minVal = null,
      hasMax = false,
      maxVal = null,
      canKf = false;
    try {
      if (pr.hasMin) {
        hasMin = true;
        minVal = pr.minValue;
      }
    } catch (eMn) {}
    try {
      if (pr.hasMax) {
        hasMax = true;
        maxVal = pr.maxValue;
      }
    } catch (eMx) {}
    try {
      canKf = !!pr.canVaryOverTime;
    } catch (eKf) {}
    params.push({
      index: i,
      displayName: String(pr.name || ""),
      matchName: String(pr.matchName || ""),
      valueType: vType,
      vectorDims: dims,
      currentValue: curVal,
      hasMin: hasMin,
      min: minVal,
      hasMax: hasMax,
      max: maxVal,
      keyframeSupport: canKf,
      _propRef: pr
    });
  }
  return params;
};

TMAE.resolveDynamicParam = function (inspectedParams, propPlan) {
  var cands = [],
    i;
  if (propPlan.matchNames) {
    for (i = 0; i < propPlan.matchNames.length; i++) {
      cands.push(propPlan.matchNames[i]);
    }
  }
  if (propPlan.aliases) {
    for (i = 0; i < propPlan.aliases.length; i++) {
      cands.push(propPlan.aliases[i]);
    }
  }
  for (var c = 0; c < cands.length; c++) {
    var nc = TMAE.normPluginStr(cands[c]);
    for (var p = 0; p < inspectedParams.length; p++) {
      var ip = inspectedParams[p];
      if (
        (ip.matchName &&
          (ip.matchName === cands[c] ||
            TMAE.normPluginStr(ip.matchName) === nc)) ||
        (ip.displayName && TMAE.normPluginStr(ip.displayName) === nc)
      ) {
        return ip;
      }
    }
  }
  return null;
};

TMAE.applyPluginOperations = function (
  layer,
  pluginOps,
  inSec,
  mode,
  slot,
  midSec,
  snaps,
  addedProps,
  effectsApplied,
  animated
) {
  var fxParade = layer.property("ADBE Effect Parade");
  if (!fxParade) {
    throw new Error("EFFECT_UNAVAILABLE: Layer has no ADBE Effect Parade.");
  }
  var keysWritten = 0;

  for (var i = 0; i < pluginOps.length; i++) {
    var op = pluginOps[i];
    if (op.errors && op.errors.length) {
      throw new Error("PLUGIN_PARAM_SPEC_INVALID: " + op.errors.join("; "));
    }
    var cands =
      op.matchNameCandidates && op.matchNameCandidates.length
        ? op.matchNameCandidates
        : [op.matchName || op.displayName || op.pluginId];
    var ownedName = "TM_" + op.pluginId;
    var grp = null;

    // Strict ownership safety: reuse only Text Motion-owned AE plugin effect ('TM_*'), never unrelated user effects!
    for (var ei = 1; ei <= fxParade.numProperties; ei++) {
      var ex = fxParade.property(ei);
      if (ex && ex.name === ownedName) {
        grp = ex;
        break;
      }
    }

    if (!grp) {
      var chosenMn = "";
      for (var c = 0; c < cands.length; c++) {
        var mn = cands[c];
        var okAdd = false;
        try {
          okAdd =
            typeof fxParade.canAddProperty === "function"
              ? !!fxParade.canAddProperty(mn)
              : true;
        } catch (eC) {
          okAdd = false;
        }
        if (okAdd) {
          try {
            grp = fxParade.addProperty(mn);
            chosenMn = mn;
            break;
          } catch (eA) {}
        }
      }
      if (!grp) {
        throw new Error(
          'PLUGIN_UNAVAILABLE: Could not add plugin "' +
            (op.displayName || cands[0]) +
            '" to layer "' +
            layer.name +
            '".'
        );
      }
      try {
        grp.name = ownedName;
      } catch (eNm) {}
      addedProps.push({ kind: "plugin", prop: grp, label: ownedName });
    }

    var liveParams = TMAE.inspectEffectGroupParams(grp);
    var propPlans = op.properties || [];
    for (var j = 0; j < propPlans.length; j++) {
      var pp = propPlans[j];
      var liveP = TMAE.resolveDynamicParam(liveParams, pp);
      if (!liveP || !liveP._propRef) {
        throw new Error(
          'PLUGIN_PARAM_MISSING: Parameter "' +
            pp.displayName +
            '" could not be matched dynamically in "' +
            (grp.name || grp.matchName) +
            '".'
        );
      }
      if (liveP.valueType === "custom" || liveP.valueType === "no_value") {
        throw new Error(
          'PLUGIN_PARAM_UNSUPPORTED: Parameter "' +
            liveP.displayName +
            '" uses non-automatable "' +
            liveP.valueType +
            '" property type.'
        );
      }
      if (
        (pp.valueType === "point2d" || pp.valueType === "point3d") &&
        liveP.valueType === "scalar"
      ) {
        throw new Error(
          'TYPE_MISMATCH: Cannot write vector into scalar parameter "' +
            liveP.displayName +
            '".'
        );
      }
      if (
        (pp.valueType === "scalar" || pp.valueType === "angle") &&
        (liveP.valueType === "point2d" || liveP.valueType === "point3d")
      ) {
        throw new Error(
          'TYPE_MISMATCH: Cannot write scalar into vector parameter "' +
            liveP.displayName +
            '".'
        );
      }
      var pr = liveP._propRef;
      var kfs = pp.keyframes || [];
      if (!liveP.keyframeSupport && kfs.length > 1) {
        throw new Error(
          'KEYFRAME_UNSUPPORTED: Parameter "' +
            liveP.displayName +
            '" does not support keyframing.'
        );
      }
      snaps.push(
        TMAE.snapshotProp(pr, "plugin." + op.pluginId + "." + pp.channel)
      );
      if (kfs.length > 0 && (mode === "replace" || mode === "replace_props")) {
        TMAE.clearKeysSlot(pr, slot, midSec);
      }
      var dims =
        liveP.vectorDims ||
        (pp.valueType === "color" ? 4 : pp.valueType === "point2d" ? 2 : 1);
      var entries = [];
      for (var ki = 0; ki < kfs.length; ki++) {
        var val = kfs[ki].value;
        if (pp.valueType === "color" && typeof val === "string") {
          val = TMAE.hexToRgb01(val).concat([1]);
        }
        entries.push({
          tAbs: inSec + kfs[ki].tSec,
          val: val,
          interpolation: kfs[ki].interpolation || "linear",
          bezier: kfs[ki].bezier || null
        });
      }
      TMAE.writeAndVerify(
        pr,
        entries,
        dims,
        pp.valueType === "color" ? 0.05 : 0.75
      );
      animated.push(op.pluginId + "." + pp.channel);
      keysWritten += entries.length;
    }
    effectsApplied.push(op.pluginId);
  }
  return keysWritten;
};

function tmAEDiscoverPlugins() {
  try {
    var comp =
      app.project &&
      app.project.activeItem &&
      app.project.activeItem instanceof CompItem
        ? app.project.activeItem
        : null;
    var layer =
      comp && comp.selectedLayers && comp.selectedLayers.length
        ? comp.selectedLayers[0]
        : null;
    var fxParade = layer ? layer.property("ADBE Effect Parade") : null;
    var hostEffects = [];
    var thirdPartyList = [];

    if (app.effects && app.effects.length) {
      for (var i = 0; i < app.effects.length; i++) {
        var fx = app.effects[i];
        var dn = String(fx.displayName || "");
        var mn = String(fx.matchName || "");
        var cat = String(fx.category || "");
        var isThirdParty =
          /^(S_|BCC)/i.test(dn) ||
          /Sapphire|Continuum|Boris|Deep Glow|Shadow Studio|Displacer|Glitchify|Crate|RE:Vision|Trapcode|Magic Bullet/i.test(
            cat + " " + dn + " " + mn
          );
        if (isThirdParty) {
          hostEffects.push({ displayName: dn, matchName: mn, category: cat });
          thirdPartyList.push({
            displayName: dn,
            matchName: mn,
            category: cat,
            vendor: /Sapphire|^S_/i.test(dn + " " + cat)
              ? "Boris FX"
              : /BCC|Continuum/i.test(dn + " " + cat)
                ? "Boris FX"
                : "Third-Party"
          });
        }
      }
    }

    var candidates = {
      s_shake: { names: ["S_Shake", "Sapphire Shake"] },
      s_glow: { names: ["S_Glow", "Sapphire Glow"] },
      s_blur: { names: ["S_Blur", "Sapphire Blur"] },
      s_blurMotion: { names: ["S_BlurMotion", "Sapphire BlurMotion"] },
      s_blurDirectional: {
        names: ["S_BlurDirectional", "Sapphire BlurDirectional"]
      },
      s_blurRadial: { names: ["S_BlurRadial", "Sapphire BlurRadial"] },
      s_distort: { names: ["S_Distort", "Sapphire Distort"] },
      s_flicker: { names: ["S_Flicker", "Sapphire Flicker"] },
      s_glint: { names: ["S_Glint", "Sapphire Glint"] },
      s_rays: { names: ["S_Rays", "Sapphire Rays"] },
      bcc_videoGlitch: {
        names: ["BCC Video Glitch", "BCC VideoGlitch", "BCC3 Video Glitch"]
      },
      bcc_glow: { names: ["BCC Glow", "BCC Film Glow", "BCC Glow2"] },
      bcc_gaussianBlur: { names: ["BCC Gaussian Blur", "BCC GaussianBlur"] },
      bcc_directionalBlur: {
        names: ["BCC Directional Blur", "BCC DirectionalBlur"]
      },
      bcc_radialBlur: { names: ["BCC Radial Blur", "BCC RadialBlur"] },
      bcc_lensBlur: {
        names: ["BCC Lens Blur", "BCC Fast Lens Blur", "BCC LensBlur"]
      },
      bcc_lightSweep: { names: ["BCC Light Sweep", "BCC LightSweep"] },
      bcc_lightRays: { names: ["BCC Rays", "BCC Light Rays"] },
      bcc_titleStudio: { names: ["BCC Title Studio", "BCC TitleStudio"] },
      bcc_typeOnText: { names: ["BCC Type On Text", "BCC TypeOnText"] },
      deep_glow_2: { names: ["Deep Glow 2", "DeepGlow2"] },
      glitchify: { names: ["Glitchify", "Glitchify 1.0.0"] }
    };

    var candReport = {};
    for (var ck in candidates) {
      if (!candidates.hasOwnProperty(ck)) {
        continue;
      }
      var ns = candidates[ck].names;
      var matchedEntry = null,
        canAdd = null,
        attachedParams = null;
      for (var n = 0; n < ns.length && !matchedEntry; n++) {
        var normN = TMAE.normPluginStr(ns[n]);
        for (var h = 0; h < hostEffects.length; h++) {
          if (
            TMAE.normPluginStr(hostEffects[h].displayName) === normN ||
            TMAE.normPluginStr(hostEffects[h].matchName) === normN
          ) {
            matchedEntry = hostEffects[h];
            break;
          }
        }
      }
      if (fxParade && typeof fxParade.canAddProperty === "function") {
        canAdd = false;
        var checkNames = matchedEntry
          ? [matchedEntry.matchName, matchedEntry.displayName].concat(ns)
          : ns;
        for (var cn = 0; cn < checkNames.length; cn++) {
          try {
            if (fxParade.canAddProperty(checkNames[cn])) {
              canAdd = true;
              break;
            }
          } catch (eCn) {}
        }
      }
      if (fxParade) {
        for (var pi = 1; pi <= fxParade.numProperties; pi++) {
          var existingG = fxParade.property(pi);
          if (!existingG) {
            continue;
          }
          var eNorm = TMAE.normPluginStr(existingG.matchName || existingG.name);
          if (
            matchedEntry &&
            (eNorm === TMAE.normPluginStr(matchedEntry.matchName) ||
              eNorm === TMAE.normPluginStr(matchedEntry.displayName))
          ) {
            attachedParams = TMAE.inspectEffectGroupParams(existingG);
            break;
          }
        }
      }
      var cleanP = null;
      if (attachedParams) {
        cleanP = [];
        for (var ap = 0; ap < attachedParams.length; ap++) {
          cleanP.push({
            index: attachedParams[ap].index,
            displayName: attachedParams[ap].displayName,
            matchName: attachedParams[ap].matchName,
            valueType: attachedParams[ap].valueType,
            vectorDims: attachedParams[ap].vectorDims,
            keyframeSupport: attachedParams[ap].keyframeSupport
          });
        }
      }
      candReport[ck] = {
        available: !!(matchedEntry || canAdd === true),
        displayName: matchedEntry ? matchedEntry.displayName : ns[0],
        matchName: matchedEntry ? matchedEntry.matchName : ns[0],
        insertable: canAdd,
        parameters: cleanP
      };
    }

    return tmOk({
      host: "AEFT",
      version: String(app.version || "23.x"),
      totalAppEffects: app.effects ? app.effects.length : 0,
      thirdPartyEffects: thirdPartyList,
      candidates: candReport
    });
  } catch (e) {
    return tmErr(e, "AE_DISCOVER_PLUGINS_FAILED");
  }
}

function tmAEInspectEffectParams(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}") || {};
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers || [];
    if (!sel.length) {
      return tmErr(
        "Select a layer with attached effects to inspect parameters.",
        "NO_LAYER"
      );
    }
    var fxParade = sel[0].property("ADBE Effect Parade");
    var target = TMAE.normPluginStr(opts.matchName || opts.displayName || "");
    for (var i = 1; i <= fxParade.numProperties; i++) {
      var g = fxParade.property(i);
      if (
        !target ||
        TMAE.normPluginStr(g.matchName) === target ||
        TMAE.normPluginStr(g.name) === target
      ) {
        var params = TMAE.inspectEffectGroupParams(g);
        var clean = [];
        for (var p = 0; p < params.length; p++) {
          clean.push({
            index: params[p].index,
            displayName: params[p].displayName,
            matchName: params[p].matchName,
            valueType: params[p].valueType,
            vectorDims: params[p].vectorDims,
            hasMin: params[p].hasMin,
            min: params[p].min,
            hasMax: params[p].hasMax,
            max: params[p].max,
            keyframeSupport: params[p].keyframeSupport,
            currentValue: params[p].currentValue
          });
        }
        return tmOk({
          found: true,
          displayName: g.name,
          matchName: g.matchName,
          parameters: clean
        });
      }
    }
    return tmOk({ found: false });
  } catch (e) {
    return tmErr(e, "AE_INSPECT_EFFECT_FAILED");
  }
}

function tmAETestPluginEffect(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}") || {};
    if (!opts.confirmed) {
      return tmErr(
        "Testing plugin requires explicit user confirmation on a selected test layer.",
        "CONFIRMATION_REQUIRED"
      );
    }
    var comp = TMAE.activeComp();
    var sel = comp.selectedLayers || [];
    if (!sel.length) {
      return tmErr(
        "Select a layer in After Effects to test plugin insertion.",
        "NO_LAYER"
      );
    }
    var layer = sel[0];
    var fxParade = layer.property("ADBE Effect Parade");
    var cands = opts.matchNameCandidates || [
      opts.matchName || opts.displayName
    ];
    var grp = null,
      usedMn = "";

    app.beginUndoGroup("Text Motion: Test Plugin");
    try {
      for (var c = 0; c < cands.length; c++) {
        if (fxParade.canAddProperty(cands[c])) {
          grp = fxParade.addProperty(cands[c]);
          usedMn = cands[c];
          break;
        }
      }
      if (!grp) {
        throw new Error(
          "canAddProperty false for all candidates: " + cands.join(", ")
        );
      }
      var params = TMAE.inspectEffectGroupParams(grp);
      var clean = [];
      for (var i = 0; i < params.length; i++) {
        clean.push({
          index: params[i].index,
          displayName: params[i].displayName,
          matchName: params[i].matchName,
          valueType: params[i].valueType,
          vectorDims: params[i].vectorDims,
          keyframeSupport: params[i].keyframeSupport
        });
      }
      grp.remove();
      return tmOk({
        ok: true,
        insertedAndVerified: true,
        displayName: opts.displayName || usedMn,
        matchName: usedMn,
        parameters: clean,
        cleanupIncomplete: []
      });
    } catch (eIn) {
      if (grp) {
        try {
          grp.remove();
        } catch (eRm) {}
      }
      return tmErr(eIn, "AE_TEST_PLUGIN_FAILED");
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_TEST_PLUGIN_FAILED");
  }
}

TMAE.userPresetsFile = function () {
  var dir = new Folder(Folder.myDocuments.fsName + "/TextMotion");
  if (!dir.exists) {
    try {
      dir.create();
    } catch (eD) {}
  }
  return new File(dir.fsName + "/user-presets.json");
};

function tmAELoadUserPresets() {
  try {
    var f = TMAE.userPresetsFile();
    if (!f.exists) {
      return tmOk({ presets: [], path: f.fsName });
    }
    f.encoding = "UTF-8";
    f.open("r");
    var raw = f.read();
    f.close();
    var arr = tmJsonParse(raw || "[]");
    if (!TMAE.isArr(arr)) {
      arr = [];
    }
    return tmOk({ presets: arr, path: f.fsName });
  } catch (e) {
    return tmErr(e, "AE_LOAD_USER_PRESETS_FAILED");
  }
}

function tmAESaveUserPreset(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}") || {};
    var item = opts.preset || opts;
    if (!item || !item.id || !item.name) {
      return tmErr("Preset id and name required.", "INVALID_PRESET");
    }
    var f = TMAE.userPresetsFile();
    var arr = [];
    if (f.exists) {
      f.encoding = "UTF-8";
      f.open("r");
      var raw = f.read();
      f.close();
      var parsed = tmJsonParse(raw || "[]");
      if (TMAE.isArr(parsed)) {
        arr = parsed;
      }
    }
    var out = [item];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].id !== item.id) {
        out.push(arr[i]);
      }
    }
    f.encoding = "UTF-8";
    if (!f.open("w")) {
      return tmErr("Cannot open user-presets.json for write.", "WRITE_FAILED");
    }
    f.write(JSON.stringify(out));
    f.close();
    return tmOk({ ok: true, count: out.length, path: f.fsName, presets: out });
  } catch (e) {
    return tmErr(e, "AE_SAVE_USER_PRESET_FAILED");
  }
}

function tmAEDeleteUserPreset(payloadStr) {
  try {
    var opts = tmJsonParse(payloadStr || "{}") || {};
    var targetId = String(opts.id || "");
    var f = TMAE.userPresetsFile();
    if (!f.exists) {
      return tmOk({ ok: true, count: 0, presets: [] });
    }
    f.encoding = "UTF-8";
    f.open("r");
    var raw = f.read();
    f.close();
    var arr = tmJsonParse(raw || "[]");
    var out = [];
    if (TMAE.isArr(arr)) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].id !== targetId) {
          out.push(arr[i]);
        }
      }
    }
    f.open("w");
    f.write(JSON.stringify(out));
    f.close();
    return tmOk({ ok: true, count: out.length, presets: out });
  } catch (e) {
    return tmErr(e, "AE_DELETE_USER_PRESET_FAILED");
  }
}

function tmAEClearAnimation() {
  try {
    var comp = TMAE.activeComp();
    var sel = comp ? comp.selectedLayers : null;
    if (!sel || sel.length === 0) {
      return tmErr("Select a layer in After Effects first.", "NO_SELECTION");
    }
    var layersDone = 0;
    var propsCleared = 0;
    var fxRemoved = 0;
    var animsRemoved = 0;
    var masksRemoved = 0;
    var midSec = comp.duration ? comp.duration / 2 : 0;
    app.beginUndoGroup("Tyvani: Remove animation");
    try {
      for (var i = 0; i < sel.length; i++) {
        var layer = sel[i];
        if (!layer) {
          continue;
        }
        // Remove only TM_-prefixed Tyvani-owned effects; never delete unrelated user-keyframed effects
        fxRemoved += TMAE.clearManagedEffects(layer, {}, false);
        var amRes = TMAE.clearManagedAnimatorsAndMasks(layer, false, false);
        animsRemoved += amRes.animatorsRemoved;
        masksRemoved += amRes.masksRemoved;
        try {
          var bgClrName = "TM_BG_Word_" + String(layer.name || "Text");
          if (comp && comp.numLayers) {
            for (var bgi = comp.numLayers; bgi >= 1; bgi--) {
              var bgCand = comp.layer(bgi);
              if (bgCand && String(bgCand.name || "") === bgClrName) {
                bgCand.remove();
                fxRemoved += 1;
              }
            }
          }
        } catch (eBgClr) {}

        var tg = null;
        try {
          tg = layer.property("ADBE Transform Group");
        } catch (eTg) {}
        if (tg) {
          var lKeyClr = TMAE.layerKey(layer);
          var aeManaged = lKeyClr ? TMAE.managedPropsByLayer[lKeyClr] : null;
          var hasAeManaged = false;
          if (aeManaged) {
            var amck;
            for (amck in aeManaged) {
              if (aeManaged.hasOwnProperty(amck)) { hasAeManaged = true; break; }
            }
          }
          var restScale = layer.threeDLayer ? [100, 100, 100] : [100, 100];
          var specs = hasAeManaged
            ? [
                { mn: "ADBE Position", reset: aeManaged["ADBE Position"] },
                { mn: "ADBE Scale", reset: aeManaged["ADBE Scale"] },
                { mn: "ADBE Rotate Z", reset: aeManaged["ADBE Rotate Z"] },
                { mn: "ADBE Opacity", reset: aeManaged["ADBE Opacity"] }
              ]
            : [
                { mn: "ADBE Position", reset: null },
                { mn: "ADBE Anchor Point", reset: null },
                { mn: "ADBE Scale", reset: restScale },
                { mn: "ADBE Rotate Z", reset: 0 },
                { mn: "ADBE Opacity", reset: 100 }
              ];
          for (var si = 0; si < specs.length; si++) {
            var sp = specs[si];
            if (hasAeManaged && !aeManaged.hasOwnProperty(sp.mn)) {
              continue;
            }
            var pr = null;
            try {
              pr = tg.property(sp.mn);
            } catch (eSp) {}
            if (!pr) {
              continue;
            }
            var hadKeys = false;
            try {
              hadKeys = !!(pr.numKeys && pr.numKeys > 0);
            } catch (eHk) {}
            if (hadKeys) {
              var restVal = sp.reset !== undefined ? sp.reset : null;
              if (restVal === null) {
                try {
                  restVal =
                    typeof pr.valueAtTime === "function"
                      ? pr.valueAtTime(midSec, false)
                      : pr.value;
                } catch (eRv) {
                  restVal = null;
                }
              }
              try {
                for (var ki = pr.numKeys; ki >= 1; ki--) {
                  pr.removeKey(ki);
                }
              } catch (eRk) {}
              if (restVal !== null) {
                try {
                  pr.setValue(restVal);
                } catch (eSv) {}
              }
              propsCleared++;
            }
          }
          if (lKeyClr && aeManaged) {
            delete TMAE.managedPropsByLayer[lKeyClr];
          }
        }
        layersDone++;
      }
    } finally {
      app.endUndoGroup();
    }
    return tmOk({
      layers: layersDone,
      propertiesCleared: propsCleared,
      effectsRemoved: fxRemoved,
      animatorsRemoved: animsRemoved,
      masksRemoved: masksRemoved
    });
  } catch (e) {
    return tmErr(e, "AE_CLEAR_FAILED");
  }
}

function tmAEApplyWordCaptions(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}") || {};
    var chunks = data.chunks || [];
    if (!TMAE.isArr(chunks) || chunks.length === 0) {
      return tmErr("Caption chunks array is required.", "INVALID_CHUNKS");
    }
    var style = String(data.style || "pop");
    var comp = TMAE.activeComp();
    var sel = comp ? comp.selectedLayers : null;
    if (!sel || sel.length === 0) {
      return tmErr("Select a text layer in After Effects first.", "NO_SELECTION");
    }
    var layer = sel[0];
    var tp = layer.property("ADBE Text Properties");
    if (!tp) {
      return tmErr("Selected layer is not a Text layer.", "NOT_TEXT");
    }
    var srcDocProp = tp.property("ADBE Text Document");
    var animsGrp = tp.property("ADBE Text Animators");
    if (!animsGrp) {
      return tmErr("ADBE Text Animators unavailable on layer.", "PROPERTY_UNAVAILABLE");
    }

    var fullText = String(data.fullText || "");
    if (!fullText) {
      var joined = [];
      for (var ji = 0; ji < chunks.length; ji++) {
        if (chunks[ji] && chunks[ji].text) {
          joined.push(String(chunks[ji].text));
        }
      }
      fullText = joined.join(" ");
    }

    var inSec = typeof layer.inPoint === "number" ? layer.inPoint : 0;
    var capMode = String(data.mode || "words");
    app.beginUndoGroup("Tyvani: Apply Word Captions");
    try {
      // Remove prior Tyvani caption animators (clean replace)
      for (var ri = animsGrp.numProperties; ri >= 1; ri--) {
        var ex = animsGrp.property(ri);
        if (ex && String(ex.name || "").indexOf("TM_Captions_") === 0) {
          try {
            ex.remove();
          } catch (eRm) {}
        }
      }

      if (capMode === "cues" && srcDocProp) {
        var sortedCues = [];
        for (var qi = 0; qi < chunks.length; qi++) {
          if (!chunks[qi]) { continue; }
          var qSt = Math.max(0, Number(chunks[qi].startTime) || 0);
          var qEn = Math.max(qSt + 0.05, Number(chunks[qi].endTime) || (qSt + 0.4));
          sortedCues.push({ text: String(chunks[qi].text || ""), startTime: qSt, endTime: qEn });
        }
        sortedCues.sort(function (a, b) { return a.startTime - b.startTime; });
        for (var qj = 0; qj < sortedCues.length - 1; qj++) {
          if (sortedCues[qj].endTime > sortedCues[qj + 1].startTime) {
            sortedCues[qj].endTime = Math.max(sortedCues[qj].startTime + 0.05, sortedCues[qj + 1].startTime);
          }
        }
        // Clear any existing Source Text keyframes before writing fresh cue hold keys
        if (srcDocProp.numKeys && typeof srcDocProp.removeKey === "function") {
          for (var rk = srcDocProp.numKeys; rk >= 1; rk--) {
            try { srcDocProp.removeKey(rk); } catch (eRk) {}
          }
        }
        var setCueDoc = function (tVal, txtVal) {
          var docCopy = srcDocProp.value;
          if (docCopy) {
            docCopy.text = String(txtVal || "");
            srcDocProp.setValueAtTime(tVal, docCopy);
          }
        };
        if (sortedCues.length > 0 && sortedCues[0].startTime > 0.02) {
          setCueDoc(inSec, "");
        }
        for (var qc = 0; qc < sortedCues.length; qc++) {
          var cue = sortedCues[qc];
          setCueDoc(inSec + cue.startTime, cue.text);
          var nextStart = (qc + 1 < sortedCues.length) ? sortedCues[qc + 1].startTime : null;
          if (nextStart === null || (nextStart - cue.endTime) > 0.02) {
            setCueDoc(inSec + cue.endTime, "");
          }
        }
        if (typeof KeyframeInterpolationType !== "undefined" && typeof srcDocProp.setInterpolationTypeAtKey === "function" && srcDocProp.numKeys) {
          for (var hk = 1; hk <= srcDocProp.numKeys; hk++) {
            try {
              srcDocProp.setInterpolationTypeAtKey(hk, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            } catch (eHk) {}
          }
        }
        return tmOk({
          host: "AEFT",
          mode: "cues",
          style: style,
          chunksCreated: sortedCues.length
        });
      }

      // Update text content only if changed, preserving existing font/size/color/alignment
      if (srcDocProp && srcDocProp.value && fullText && String(srcDocProp.value.text || "") !== fullText) {
        var doc = srcDocProp.value;
        doc.text = fullText;
        srcDocProp.setValue(doc);
      }

      var anim = animsGrp.addProperty("ADBE Text Animator");
      try {
        anim.name = "TM_Captions_" + style;
      } catch (eNm) {}

      var ap = anim.property("ADBE Text Animator Properties");
      if (style === "highlight") {
        var fillP = ap.addProperty("ADBE Text Fill Color");
        if (fillP) {
          try {
            fillP.setValue([1, 0.84, 0.1, 1]);
          } catch (eFc) {}
        }
        var scHi = ap.addProperty("ADBE Text Scale 3D");
        if (scHi) {
          try {
            scHi.setValue([108, 108, 100]);
          } catch (eScH) {}
        }
      } else if (style === "reveal") {
        var opRv = ap.addProperty("ADBE Text Opacity");
        if (opRv) {
          try {
            opRv.setValue(0);
          } catch (eOpR) {}
        }
        var posRv = ap.addProperty("ADBE Text Position 3D");
        if (posRv) {
          try {
            posRv.setValue([0, 18, 0]);
          } catch (ePosR) {}
        }
      } else {
        var opPop = ap.addProperty("ADBE Text Opacity");
        if (opPop) {
          try {
            opPop.setValue(0);
          } catch (eOpP) {}
        }
        var scPop = ap.addProperty("ADBE Text Scale 3D");
        if (scPop) {
          try {
            scPop.setValue([76, 76, 100]);
          } catch (eScP) {}
        }
      }

      var sels = anim.property("ADBE Text Selectors");
      var selector = sels.addProperty("ADBE Text Selector");
      var adv = selector.property("ADBE Text Range Advanced");
      if (adv) {
        try {
          var unitsP = adv.property("ADBE Text Range Units");
          if (unitsP) {
            unitsP.setValue(1);
          }
        } catch (eUn) {}
        // Based On: 3 = Words (AE ExtendScript: 1=Chars, 2=Chars excl spaces, 3=Words, 4=Lines)
        var basedOnProp = null;
        try {
          basedOnProp = adv.property("ADBE Text Range Type2");
        } catch (eB1) {}
        if (!basedOnProp) {
          try {
            basedOnProp = adv.property("ADBE Text Based On");
          } catch (eB2) {}
        }
        if (basedOnProp) {
          try {
            basedOnProp.setValue(3);
          } catch (eBo) {}
        }
      }

      var startP = selector.property("ADBE Text Percent Start");
      var endP = selector.property("ADBE Text Percent End");
      var total = chunks.length;
      if (style === "highlight") {
        if (startP && endP) {
          for (var hi = 0; hi < total; hi++) {
            var hc = chunks[hi];
            var hs = (hi / total) * 100;
            var he = ((hi + 1) / total) * 100;
            var ht = inSec + Math.max(0, Number(hc.startTime) || 0);
            startP.setValueAtTime(ht, hs);
            endP.setValueAtTime(ht, he);
          }
        }
      } else {
        if (startP) {
          for (var ci = 0; ci < total; ci++) {
            var cc = chunks[ci];
            var cs = (ci / total) * 100;
            var ce = ((ci + 1) / total) * 100;
            var tStart = inSec + Math.max(0, Number(cc.startTime) || 0);
            var tEnd = inSec + Math.max(Number(cc.startTime) + 0.05, Number(cc.endTime) || Number(cc.startTime) + 0.25);
            startP.setValueAtTime(tStart, cs);
            startP.setValueAtTime(tEnd, ce);
          }
        }
      }
    } finally {
      app.endUndoGroup();
    }
    return tmOk({
      host: "AEFT",
      style: style,
      basedOn: "Words",
      chunkCount: chunks.length,
      layer: layer.name
    });
  } catch (e) {
    return tmErr(e, "AE_CAPTIONS_FAILED");
  }
}

function tmAEAlignLayers(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}");
    var h = data.h || null;
    var v = data.v || null;
    var target = data.target === "selection" ? "selection" : "frame";
    var margin = (typeof data.margin === "number" && isFinite(data.margin)) ? data.margin : 0.12;
    var comp = TMAE.activeComp();
    var sel = comp ? comp.selectedLayers : null;
    if (!sel || sel.length === 0) {
      return tmErr("Select a layer in After Effects first.", "NO_SELECTION");
    }
    var W = comp.width, H = comp.height;
    var hNorm = { left: margin, center: 0.5, right: 1 - margin };
    var vNorm = { top: margin, middle: 0.5, bottom: 1 - margin };
    var updated = 0, i;
    function getPosProp(lyr) {
      try {
        var tg = lyr.property("ADBE Transform Group");
        return tg ? tg.property("ADBE Position") : null;
      } catch (eP) { return null; }
    }
    function readPos(pr) {
      try {
        var val = (pr.numKeys && pr.numKeys > 0 && typeof pr.valueAtTime === "function")
          ? pr.valueAtTime(comp.time, false)
          : pr.value;
        return val ? val : [W * 0.5, H * 0.5];
      } catch (eR) { return [W * 0.5, H * 0.5]; }
    }
    function writeAxis(pr, nx, ny, cur) {
      var is3D = cur.length > 2;
      if (pr.numKeys && pr.numKeys > 0) {
        var dx = nx - cur[0], dy = ny - cur[1], ki, kv;
        for (ki = 1; ki <= pr.numKeys; ki++) {
          kv = pr.keyValue(ki);
          pr.setValueAtKey(ki, is3D ? [kv[0] + dx, kv[1] + dy, kv[2]] : [kv[0] + dx, kv[1] + dy]);
        }
      } else {
        pr.setValue(is3D ? [nx, ny, cur[2]] : [nx, ny]);
      }
    }
    app.beginUndoGroup("Tyvani: Align Layers");
    try {
      if (data.distribute === "h" || data.distribute === "v") {
        if (sel.length < 3) {
          return tmErr("Select 3 or more layers to distribute.", "NEED_3_CLIPS");
        }
        var axis = data.distribute === "h" ? 0 : 1;
        var entries = [];
        for (i = 0; i < sel.length; i++) {
          var ep = getPosProp(sel[i]);
          if (ep) { entries.push({ prop: ep, cur: readPos(ep) }); }
        }
        if (entries.length < 3) { return tmErr("Need 3 layers with Position property.", "NEED_3_CLIPS"); }
        entries.sort(function (a, b) { return a.cur[axis] - b.cur[axis]; });
        var minV = entries[0].cur[axis], maxV = entries[entries.length - 1].cur[axis];
        var step = (maxV - minV) / (entries.length - 1);
        for (i = 1; i < entries.length - 1; i++) {
          var tv = minV + step * i;
          var c = entries[i].cur;
          writeAxis(entries[i].prop, axis === 0 ? tv : c[0], axis === 1 ? tv : c[1], c);
          updated++;
        }
        return tmOk({ aligned: updated, distribute: data.distribute });
      }
      var refPos = null;
      if (target === "selection") {
        var fp = getPosProp(sel[0]);
        if (fp) { refPos = readPos(fp); }
      }
      for (i = 0; i < sel.length; i++) {
        var pr = getPosProp(sel[i]);
        if (!pr) { continue; }
        var cur = readPos(pr);
        var nx = cur[0], ny = cur[1];
        if (data.reset) {
          nx = W * 0.5;
          ny = H * 0.5;
        } else if (target === "selection" && refPos) {
          if (h) { nx = refPos[0]; }
          if (v) { ny = refPos[1]; }
        } else {
          if (h && hNorm[h] !== undefined) { nx = W * hNorm[h]; }
          if (v && vNorm[v] !== undefined) { ny = H * vNorm[v]; }
        }
        writeAxis(pr, nx, ny, cur);
        updated++;
      }
      return tmOk({ aligned: updated, target: target });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_ALIGN_FAILED");
  }
}

function tmAEGetMarkers() {
  try {
    var comp = TMAE.activeComp();
    var out = [];
    var clipStart = (comp.selectedLayers && comp.selectedLayers.length > 0)
      ? comp.selectedLayers[0].inPoint
      : comp.time;
    var mp = null;
    try { mp = comp.markerProperty; } catch (eMp) {}
    if (mp && mp.numKeys) {
      for (var k = 1; k <= mp.numKeys && k <= 500; k++) {
        var kt = 0, nm = "";
        try { kt = mp.keyTime(k); } catch (eKt) {}
        try { var mv = mp.keyValue(k); nm = mv && mv.comment ? String(mv.comment) : ""; } catch (eKv) {}
        out.push({ timeSec: Number(kt.toFixed(4)), name: nm });
      }
    }
    out.sort(function (a, b) { return a.timeSec - b.timeSec; });
    return tmOk({ markers: out, clipStartSec: Number(clipStart.toFixed(4)), count: out.length });
  } catch (e) {
    return tmErr(e, "AE_MARKERS_FAILED");
  }
}

function tmAEBuildMorph(payloadStr) {
  try {
    var data = tmJsonParse(payloadStr || "{}") || {};
    var style = String(data.style || "flip").toLowerCase();
    var validStyles = { flip: 1, squash: 1, blur: 1, scramble: 1, weight: 1 };
    if (!validStyles[style]) {
      return tmErr("Unknown morph style: " + style, "UNKNOWN_MORPH_STYLE");
    }
    var wordA = String(data.wordA !== undefined ? data.wordA : "DESIGN");
    var wordB = String(data.wordB !== undefined ? data.wordB : "MOTION");
    var fontName = String(data.font || "");
    var timing = data.timing || {};
    var startVal = isFinite(Number(timing.start !== undefined ? timing.start : data.start))
      ? Math.max(0, Number(timing.start !== undefined ? timing.start : data.start))
      : 0.5;
    var staggerVal = isFinite(Number(timing.stagger !== undefined ? timing.stagger : data.stagger))
      ? Math.max(0, Number(timing.stagger !== undefined ? timing.stagger : data.stagger))
      : 0.08;
    var lengthVal = isFinite(Number(timing.length !== undefined ? timing.length : data.length))
      ? Math.max(0.05, Number(timing.length !== undefined ? timing.length : data.length))
      : 0.45;
    var w = isFinite(Number(data.width)) && Number(data.width) > 0 ? Math.round(Number(data.width)) : 1920;
    var h = isFinite(Number(data.height)) && Number(data.height) > 0 ? Math.round(Number(data.height)) : 1080;
    var secs = isFinite(Number(data.duration || data.seconds)) && Number(data.duration || data.seconds) > 0
      ? Number(data.duration || data.seconds)
      : 3;
    var fps = isFinite(Number(data.fps)) && Number(data.fps) > 0 ? Number(data.fps) : 30;
    var shouldExport = data.exportMogrt !== false;

    if (!app.project && typeof app.newProject === "function") {
      app.newProject();
    }
    app.beginUndoGroup("Tyvani morph");
    try {
      var compName = "Tyvani Morph " + style;
      var comp = app.project.items.addComp(compName, w, h, 1, secs, fps);

      function addMorphTextLayer(name, text) {
        var lyr = comp.layers.addText(text);
        lyr.name = name;
        var docProp = lyr.property("ADBE Text Properties").property("ADBE Text Document");
        var docVal = docProp.value;
        if (docVal) {
          docVal.fontSize = Math.round(180 * (h / 1080));
          docVal.fillColor = [1, 1, 1];
          if (typeof ParagraphJustification !== "undefined" && ParagraphJustification.CENTER_JUSTIFY !== undefined) {
            docVal.justification = ParagraphJustification.CENTER_JUSTIFY;
          }
          if (fontName) {
            docVal.font = fontName;
          }
          docProp.setValue(docVal);
        }
        var posProp = lyr.property("ADBE Transform Group").property("ADBE Position");
        if (posProp) {
          posProp.setValue([w / 2, h / 2]);
        }
        return lyr;
      }

      var layerA = addMorphTextLayer("Word A", wordA);
      layerA.enabled = false;
      var layerB = addMorphTextLayer("Word B", wordB);
      layerB.enabled = false;
      var morphLayer = addMorphTextLayer("Morph", wordA);

      function addSlider(name, val) {
        var fx = morphLayer.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
        fx.name = name;
        fx.property(1).setValue(val);
        return fx;
      }
      addSlider("Start", startVal);
      addSlider("Stagger", staggerVal);
      addSlider("Length", lengthVal);

      var timingExpr = 'var s = effect("Start")(1), g = effect("Stagger")(1), d = Math.max(0.05, effect("Length")(1));\n';
      morphLayer.property("ADBE Text Properties").property("ADBE Text Document").expression =
        timingExpr +
        'var a = String(thisComp.layer("Word A").text.sourceText);\n' +
        'var b = String(thisComp.layer("Word B").text.sourceText);\n' +
        'var n = Math.max(a.length, b.length), out = "";\n' +
        'for (var i = 0; i < n; i++) {\n' +
        '  var src = (time - inPoint >= s + i * g + d / 2) ? b : a;\n' +
        '  out += i < src.length ? src.charAt(i) : " ";\n' +
        '}\n' +
        'out;';

      var anims = morphLayer.property("ADBE Text Properties").property("ADBE Text Animators");
      var anim = anims.addProperty("ADBE Text Animator");
      var props = anim.property("ADBE Text Animator Properties");
      if (style === "flip") {
        props.addProperty("ADBE Text Scale 3D").setValue([100, 0, 100]);
      } else if (style === "squash") {
        props.addProperty("ADBE Text Scale 3D").setValue([160, 30, 100]);
      } else if (style === "blur") {
        props.addProperty("ADBE Text Blur").setValue([60, 60]);
        props.addProperty("ADBE Text Opacity").setValue(0);
      } else if (style === "scramble") {
        props.addProperty("ADBE Text Character Offset").setValue(13);
      } else if (style === "weight") {
        if (!props.addVariableFontAxis) {
          return tmErr("Weight morph needs After Effects 26.0 or later.", "AE_VERSION_UNSUPPORTED");
        }
        props.addVariableFontAxis("wght").setValue(900);
      }

      var sel = anim.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
      sel.property("ADBE Text Expressible Amount").expression =
        timingExpr +
        'var p = clamp((time - inPoint - s - (textIndex - 1) * g) / d, 0, 1);\n' +
        '100 * Math.sin(Math.PI * p);';

      var exposed = [
        [layerA.property("ADBE Text Properties").property("ADBE Text Document"), "Word A"],
        [layerB.property("ADBE Text Properties").property("ADBE Text Document"), "Word B"],
        [morphLayer.property("ADBE Effect Parade").property("Start").property(1), "Start"],
        [morphLayer.property("ADBE Effect Parade").property("Stagger").property(1), "Stagger"],
        [morphLayer.property("ADBE Effect Parade").property("Length").property(1), "Length"]
      ];
      var paramsMeta = [];
      for (var e = 0; e < exposed.length; e++) {
        var ep = exposed[e][0];
        var eName = exposed[e][1];
        if (ep && typeof ep.canAddToMotionGraphicsTemplate === "function" && ep.canAddToMotionGraphicsTemplate(comp)) {
          ep.addToMotionGraphicsTemplateAs(comp, eName);
          if (eName === "Word A" || eName === "Word B") {
            paramsMeta.push({ name: eName, type: "text" });
          } else {
            paramsMeta.push({ name: eName, type: "slider", min: 0, max: 5, "default": exposed[e][0].value });
          }
        }
      }
      comp.motionGraphicsTemplateName = compName;
      if (typeof comp.openInViewer === "function") {
        try { comp.openInViewer(); } catch (eOv) {}
      }

      var exported = false;
      var expFile = "";
      var expEntry = null;
      if (shouldExport && typeof comp.exportAsMotionGraphicsTemplate === "function") {
        var tplId = String(data.id || ("morph-" + style));
        var sampleT = startVal + Math.max(wordA.length, wordB.length) * staggerVal * 0.5 + lengthVal * 0.5;
        var expRes = TMAE.exportCompAsMogrt(comp, {
          id: tplId,
          name: compName,
          category: "morph",
          sampleTime: sampleT,
          paramsMeta: paramsMeta
        });
        if (!expRes.ok) {
          return tmErr(expRes.message, expRes.code);
        }
        exported = true;
        expFile = expRes.file;
        expEntry = expRes.indexEntry;
      }

      return tmOk({
        compName: compName,
        style: style,
        wordA: wordA,
        wordB: wordB,
        exported: exported,
        file: expFile,
        indexEntry: expEntry
      });
    } finally {
      app.endUndoGroup();
    }
  } catch (e) {
    return tmErr(e, "AE_MORPH_FAILED");
  }
}

$._TMN_ = {
  getRuntimeInfo: tmGetRuntimeInfo,
  getLibraryPath: tmGetLibraryPath,
  ae_listBuilders: tmAEListBuilders,
  ae_readComp: tmAEReadComp,
  ae_inspectLayer: tmAEInspectLayer,
  ae_discoverEffects: tmAEDiscoverEffects,
  ae_discoverPlugins: tmAEDiscoverPlugins,
  ae_inspectEffectParams: tmAEInspectEffectParams,
  ae_testPluginEffect: tmAETestPluginEffect,
  ae_verifyPhase1: tmAEVerifyPhase1,
  ae_applyAnimationPlan: tmAEApplyAnimationPlan,
  ae_build: tmAEBuild,
  ae_exportTemplate: tmAEExportTemplate,
  ae_buildMorph: tmAEBuildMorph,
  ae_listLibrary: tmAEListLibrary,
  ae_deleteTemplate: tmAEDeleteTemplate,
  alignClips: tmAEAlignLayers,
  getMarkers: tmAEGetMarkers,
  clearAnimation: tmAEClearAnimation,
  applyWordCaptions: tmAEApplyWordCaptions,
  loadUserPresets: tmAELoadUserPresets,
  saveUserPreset: tmAESaveUserPreset,
  deleteUserPreset: tmAEDeleteUserPreset,
  listSFX: tmAEListSFX,
  placeSFX: tmAEPlaceSFX,
  probeP3: tmProbeP3,
  probeP4: tmProbeP4,
  probeP5: tmProbeP5,
  probeP6: tmProbeP6
};
