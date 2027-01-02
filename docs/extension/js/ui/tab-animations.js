(function (global) {
  "use strict";

  var TM = (global.TM = global.TM || {});

  var CATEGORIES = [
    { id: "all", label: "All" },
    { id: "saved", label: "Saved" },
    { id: "morph", label: "Morph" },
    { id: "spring", label: "Elastic" },
    { id: "viral", label: "Punchy" },
    { id: "captions", label: "Captions" },
    { id: "slide", label: "Slide" },
    { id: "bounce", label: "Bounce" },
    { id: "light", label: "Light" },
    { id: "particles", label: "Particles" },
  ];

  // Surface signature cards cleanly at top of All gallery
  var FEATURED_ORDER = [
    "apple-blur",
    "spring-up",
    "blur-reveal",
    "glitch-hit",
    "snap-zoom",
    "word-cascade",
    "kinetic-flash",
    "blue-to-white-blur-reveal",
    "chatgpt-color-flow",
    "pop-and-drop",
    "hormozi-pop",
    "whip-swipe",
    "feather-wipe",
    "bullet-train",
    "letter-wave",
    "flip-up",
  ];

  var BROWSE_PREFS_KEY = "tmAnimBrowsePrefs";
  var VALID_UNITS = { full: 1, letter: 1, word: 1, line: 1, sentence: 1, paragraph: 1, range: 1, keyword: 1 };
  var VALID_DIRS = { up: 1, down: 1, left: 1, right: 1 };

  function loadBrowsePrefs() {
    try {
      var raw = null;
      if (TM.prefs && typeof TM.prefs.getSetting === "function") {
        raw = TM.prefs.getSetting(BROWSE_PREFS_KEY, null);
      }
      if ((raw === null || raw === undefined) && global.localStorage) {
        raw = global.localStorage.getItem(BROWSE_PREFS_KEY);
      }
      if (!raw) return;
      var obj = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!obj || typeof obj !== "object") return;
      if (obj.category && typeof obj.category === "string") {
        for (var i = 0; i < CATEGORIES.length; i++) {
          if (CATEGORIES[i].id === obj.category) {
            state.category = obj.category;
            break;
          }
        }
      }
      if (obj.targeting && VALID_UNITS[obj.targeting]) {
        state.targeting = obj.targeting;
      }
      if (obj.direction && VALID_DIRS[obj.direction]) {
        state.direction = obj.direction;
      }
    } catch (eLp) {}
  }

  function saveBrowsePrefs() {
    try {
      var payload = JSON.stringify({
        category: state.category,
        targeting: state.targeting,
        direction: state.direction,
      });
      if (TM.prefs && typeof TM.prefs.setSetting === "function") {
        TM.prefs.setSetting(BROWSE_PREFS_KEY, payload);
      } else if (global.localStorage) {
        global.localStorage.setItem(BROWSE_PREFS_KEY, payload);
      }
    } catch (eSp) {}
  }

  var state = {
    view: "all",
    category: "all",
    searchOpen: false,
    inspectorOpen: false,
    custTab: "motion",
    query: "",
    phase: "in",
    targeting: "full",
    pproStrategy: "whole-graphic",
    mogrtFile: "",
    rangeStart: 0,
    rangeEnd: 4,
    keyword: "",
    mode: "replace",
    selectedId: "apple-blur",
    duration: 0.65,
    holdDuration: 0.4,
    delay: 0,
    speed: 1,
    stagger: 35, // milliseconds
    order: "forward",
    seed: 1337,
    intensity: 100,
    distance: 30,
    scale: 100,
    rotation: 0,
    tracking: 90,
    blurIntensity: 20,
    blurAngle: 90,
    maskDirection: "center",
    maskBoundaryPct: 44,
    feather: 0,
    startColor: "#2563EB",
    endColor: "#FFFFFF",
    baseColor: "#FFFFFF",
    highlightColor: "#FFD400",
    flashColor: "#FFFFFF",
    emphasisWords: "",
    keywordScalePct: 165,
    bgWord: "",
    bgWordOpacity: 10,
    bgWordScale: 280,
    typingSpeed: 18,
    showCursor: true,
    scrambleFreq: 20,
    charPool: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*",
    amplitude: 16,
    frequency: 1.2,
    phaseOffset: 0.55,
    strokeWidth: 4,
    glowIntensity: 35,
    glowRadius: 18,
    glowColor: "#38BDF8",
    shakeIntensity: 100,
    shakeFrequency: 18,
    glitchIntensity: 95,
    rgbSeparation: 85,
    backendPreference: "auto",
    allowFallback: true,
    outPresetId: "",
    loopPresetId: "",
    opacity: 100,
    overshoot: 1.7,
    bouncePct: 100,
    springStrength: 180,
    stiffnessPct: 100,
    damping: 14,
    loopCount: 2,
    boxColor: "#2B82F6",
    boxPadding: 100,
    boxRoundness: 40,
    wiggleEnabled: false,
    wiggleAmp: 8,
    wiggleFreq: 4,
    motionBlurEnabled: false,
    shutterAngle: 180,
    bezier: [0.22, 1, 0.36, 1],
    ease: "expoOut",
    outEase: "",
    direction: "up",
    movement: null,
    moveSide: "in",
    captionTimings: null,
    alignTarget: "frame",
    alignMargin: 0.12,
    clipStaggerMs: 0,
    fontFamily: "system",
    fontPath: "",
    fontPs: "Arial-BoldMT",
    fontSize: 64,
    textBold: true,
    textItalic: false,
    textUnderline: false,
    textStrikethrough: false,
    underlineMode: "full",
    underlineThickness: 2,
    textAllCaps: false,
    textCase: "original",
    lineHeight: 1.2,
    wordGap: 0,
    letterGap: 0,
    textAlign: "center",
    posAnchor: "center",
    posX: 0,
    posY: 0,
    explicitPosition: false,
    kfInterpolation: "autoBezier",
    inDuration: 0.65,
    outDuration: 0.65,
    kfEase: 33,
    textColor: "#FFFFFF",
    textCssColor: "#FFFFFF",
    strokeEnabled: false,
    textStrokeWidth: 4,
    textStrokeColor: "#000000",
    shadowEnabled: false,
    shadowOpacity: 75,
    shadowDistance: 12,
    shadowSoftness: 18,
    shadowColor: "#000000",
    stageBg: "dark",
    maxWordsPerLine: 0,
    autoWrap: false,
    wordHighlightEnabled: false,
    syncLayoutToClip: true,
    aeFontSize: 96,
    aeBoxColor: "#2d7ff9",
    aeStroke: false,
    dirtyDesign: {},
    motionDirty: { distance: false, rotation: false },
  };

  var POS_REF_WIDTH = 1920;
  var POS_REF_HEIGHT = 1080;
  var ANCHOR_PRESETS = {
    "top-left": { x: -560, y: -340 },
    "top-center": { x: 0, y: -340 },
    "top-right": { x: 560, y: -340 },
    "middle-left": { x: -560, y: 0 },
    center: { x: 0, y: 0 },
    "middle-right": { x: 560, y: 0 },
    "bottom-left": { x: -560, y: 360 },
    "bottom-center": { x: 0, y: 360 },
    "bottom-right": { x: 560, y: 360 },
  };

  var READOUT_FORMATS = {
    "tm-ctrl-dur": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-delay": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-hold-dur": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-speed": function (v) {
      return Number(Number(v).toFixed(2)) + "x";
    },
    "tm-ctrl-stagger": function (v) {
      return Number(Number(v).toFixed(3)) + " s";
    },
    "tm-ctrl-clip-stagger": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-font-size": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-underline-thick": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-line-height": function (v) {
      return Number(Number(v).toFixed(2)) + "x";
    },
    "tm-ctrl-word-gap": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-letter-gap": function (v) {
      return Number(Number(v).toFixed(1)) + " px";
    },
    "tm-ctrl-pos-x": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-pos-y": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-max-words": function (v) {
      var n = Math.round(Number(v) || 0);
      return n <= 0 ? (state.autoWrap ? "Auto" : "Off") : n + " / ln";
    },
    "tm-ctrl-in-dur": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-out-dur": function (v) {
      return Number(Number(v).toFixed(2)) + " s";
    },
    "tm-ctrl-kf-ease": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-bounce": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-stiffness": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-box-padding": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-box-roundness": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-wiggle-amp": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-wiggle-freq": function (v) {
      return Number(Number(v).toFixed(1)) + " Hz";
    },
    "tm-ctrl-shutter-angle": function (v) {
      return Math.round(Number(v)) + "°";
    },
    "tm-ctrl-blur": function (v) {
      return String(Math.round(Number(v)));
    },
    "tm-ctrl-blur-angle": function (v) {
      return Math.round(Number(v)) + "°";
    },
    "tm-ctrl-feather": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-mask-bound": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-opacity": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-intensity": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-distance": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-scale": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-rotation": function (v) {
      return Math.round(Number(v)) + "°";
    },
    "tm-ctrl-tracking": function (v) {
      return String(Math.round(Number(v)));
    },
    "tm-ctrl-typing": function (v) {
      return Math.round(Number(v)) + " cps";
    },
    "tm-ctrl-amp": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-freq": function (v) {
      return Number(Number(v).toFixed(1)) + " Hz";
    },
    "tm-ctrl-phase-off": function (v) {
      return Number(Number(v).toFixed(2)) + " rad";
    },
    "tm-ctrl-stroke-w": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-text-stroke-w": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-shadow-opacity": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-shadow-distance": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-shadow-softness": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-glow": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-glow-rad": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-shake-int": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-shake-freq": function (v) {
      return Math.round(Number(v)) + " Hz";
    },
    "tm-ctrl-glitch-int": function (v) {
      return Math.round(Number(v)) + "%";
    },
    "tm-ctrl-rgb-sep": function (v) {
      return Math.round(Number(v)) + " px";
    },
    "tm-ctrl-overshoot": function (v) {
      return Number(v).toFixed(1);
    },
    "tm-ctrl-spring": function (v) {
      return String(Math.round(Number(v)));
    },
    "tm-ctrl-damping": function (v) {
      return String(Math.round(Number(v)));
    },
    "tm-ctrl-loop": function (v) {
      return Math.round(Number(v)) + "x";
    },
  };

  var CURVE_PILLS = [
    {
      id: "spring",
      label: "Spring",
      match: ["spring"],
      path: "M2 11.5C3.5 11.5 4 2 5.6 2C7.2 2 7.2 8.2 8.6 8.2C9.8 8.2 10 4.8 11 4.8C11.6 4.8 12 5.6 12.2 5.5",
    },
    {
      id: "expoOut",
      label: "Smooth",
      match: [
        "expoOut",
        "cubicOut",
        "quintOut",
        "quartOut",
        "quadOut",
        "sineOut",
      ],
      path: "M2 11.5C3 5.2 5.5 2.5 12 2.5",
    },
    {
      id: "cubicInOut",
      label: "Ease",
      match: [
        "cubicInOut",
        "sineInOut",
        "quadInOut",
        "quartInOut",
        "quintInOut",
        "expoInOut",
        "circInOut",
        "cubicIn",
      ],
      path: "M2 11.5C6 11.5 8 2.5 12 2.5",
    },
    {
      id: "backOut",
      label: "Overshoot",
      match: ["backOut", "backInOut", "backIn"],
      path: "M2 11.5C5 11.5 6.8 1.5 9.2 1.8C10.6 2 11.4 3.5 12 3.5",
    },
    {
      id: "elasticOut",
      label: "Elastic",
      match: ["elasticOut", "elasticInOut", "elasticIn"],
      path: "M2 11.5C3.2 11.5 3.6 2 4.8 2C5.8 2 6 9.8 7 9.8C8 9.8 8.2 3.4 9.2 3.4C10 3.4 10.4 6.6 11.2 6.6C11.8 6.6 12 5.5 12.2 5.5",
    },
    {
      id: "bounceOut",
      label: "Bounce",
      match: ["bounceOut", "bounceInOut", "bounceIn"],
      path: "M2 11.5C3.2 4 5.2 4 6.4 11.5C7.2 6.8 8.8 6.8 9.6 11.5C10.2 9.2 11.4 9.2 12 11.5",
    },
    {
      id: "linear",
      label: "Linear",
      match: ["linear"],
      path: "M2 11.5L12 2.5",
    },
  ];

  function parseAnyCssColor(input, fallbackHex) {
    if (TM.color && typeof TM.color.parse === "function") {
      var parsed = TM.color.parse(String(input || ""));
      if (parsed && parsed.ok) return parsed;
    }
    var raw = String(input || "").trim();
    if (raw && raw.charAt(0) !== "#" && /^[0-9a-fA-F]{6}$/.test(raw))
      raw = "#" + raw;
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
      return {
        ok: true,
        hex: raw.toUpperCase(),
        css: raw.toUpperCase(),
        raw: raw.toUpperCase(),
        a: 1,
      };
    }
    var fb = String(fallbackHex || "#FFFFFF").toUpperCase();
    return { ok: false, hex: fb, css: fb, raw: fb, a: 1 };
  }

  var rootEl = null;
  var searchTimer = null;
  var paramDebounce = null;
  var loadedFontStyle = null;
  var inputSyncBound = null;
  var callbacks = { onToast: function () {}, onRefresh: function () {} };

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function getPreviewSampleText() {
    var inp = document.getElementById("tm-preview-text");
    var raw = inp && inp.value ? String(inp.value).trim() : "";
    if (!raw && TM.selection && TM.selection.getState) {
      var st = TM.selection.getState();
      if (st && st.sourceText) raw = String(st.sourceText).trim();
    }
    return raw || "Make it pop";
  }

  function shortenSampleForCard(text) {
    var clean =
      String(text || "Make it pop")
        .replace(/\s+/g, " ")
        .trim() || "Make it pop";
    if (clean.length <= 22) return clean;
    return clean.slice(0, 20).trim() + "..";
  }

  function getCardPreviewMeta(preset) {
    var id = preset && preset.id ? preset.id : "";
    var tags = (preset && preset.tags) || [];
    var hasTag = function (t) {
      return tags.indexOf(t) !== -1;
    };

    if (id === "hormozi-pop" || id === "karaoke-glow") {
      return { cls: "", boxColor: "yellow" };
    }
    if (id === "podcast-pop" || id === "callout-pop") {
      return { cls: "", boxColor: "red" };
    }
    if (id === "podcast-split" || id === "karaoke-box") {
      return { cls: "", boxColor: "blue" };
    }
    if (id === "box-pop" || id === "ae-box-highlight") {
      return { cls: "style-box-pill", boxColor: "" };
    }
    if (id === "underline-draw") {
      return { cls: "style-underline", boxColor: "" };
    }
    if (id === "lower-third-slide") {
      return { cls: "style-lowerthird", boxColor: "" };
    }
    if (
      id === "blue-to-white-blur-reveal" ||
      id === "chatgpt-color-flow" ||
      id === "gradient-fill"
    ) {
      return { cls: "style-colorflow", boxColor: "" };
    }
    if (
      hasTag("glow") ||
      hasTag("neon") ||
      /glow|neon|light|strobe|flash/.test(id)
    ) {
      return { cls: "style-glow", boxColor: "" };
    }
    if (hasTag("glitch") || /glitch|scramble|decoder|odds/.test(id)) {
      return { cls: "style-glitch", boxColor: "" };
    }
    if (hasTag("blur") || /blur|depth|ink/.test(id)) {
      return { cls: "style-blur", boxColor: "" };
    }
    if (
      preset.category === "slide" ||
      hasTag("slide") ||
      /slide|swipe|wipe|curtain|letterbox/.test(id)
    ) {
      return { cls: "style-slide", boxColor: "" };
    }
    return { cls: "", boxColor: "" };
  }

  function buildCardGlyphInnerHtml(preset, rawText) {
    var sample = shortenSampleForCard(rawText);
    var meta = getCardPreviewMeta(preset);
    if (!meta.boxColor) {
      return escapeHtml(sample);
    }
    var words = sample.split(" ");
    var hlIdx = words.length > 1 ? 1 : 0;
    var out = [];
    for (var i = 0; i < words.length; i++) {
      if (i === hlIdx) {
        out.push(
          '<span class="tm-mini-box ' +
            meta.boxColor +
            '">' +
            escapeHtml(words[i]) +
            "</span>",
        );
      } else {
        out.push(escapeHtml(words[i]));
      }
    }
    return out.join(" ");
  }

  var SPEED_SHORT_CACHE = {};

  function formatSpeedShort(v) {
    var n = Math.round((Number(v) || 1) * 100) / 100;
    if (!isFinite(n) || n <= 0) n = 1;
    var key = String(n);
    if (!SPEED_SHORT_CACHE[key]) {
      SPEED_SHORT_CACHE[key] =
        key.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "") + "\u00d7";
    }
    return SPEED_SHORT_CACHE[key];
  }

  function syncDropdownTrigger(selectId, overrideValLabel, titleOverride) {
    var sel = document.getElementById(selectId);
    var trigger =
      typeof document !== "undefined" && document.querySelector
        ? document.querySelector('[data-tm-select="' + selectId + '"]')
        : null;
    if (!trigger) return;
    var valEl = trigger.querySelector ? trigger.querySelector(".tm-dd-val") : null;
    var disp = overrideValLabel;
    if (disp === undefined || disp === null) {
      if (
        sel &&
        sel.options &&
        sel.selectedIndex >= 0 &&
        sel.options[sel.selectedIndex]
      ) {
        var opt = sel.options[sel.selectedIndex];
        disp = opt.getAttribute("data-short") || opt.textContent || sel.value;
      } else if (sel) {
        disp = sel.value;
      } else {
        disp = "";
      }
    }
    if (valEl) valEl.textContent = disp;
    if (titleOverride !== undefined) trigger.title = titleOverride;
  }

  function syncPhaseSegUI() {
    var seg = document.getElementById("tm-phase-seg");
    if (!seg) return;
    var cur = state.phase || "in";
    if (seg.tagName === "SELECT") {
      seg.value = cur;
      var phaseMap = {
        in: "In",
        out: "Out",
        "in-out": "In + Out",
        loop: "Loop",
      };
      syncDropdownTrigger("tm-phase-seg", phaseMap[cur] || "In");
    }
  }

  function syncSpeedSegUI() {
    var segIds = ["tm-speed-seg"];
    var spdVal = Number(state.speed);
    if (!isFinite(spdVal) || spdVal <= 0) spdVal = 1;
    spdVal = Math.round(spdVal * 100) / 100;
    for (var s = 0; s < segIds.length; s++) {
      var seg = document.getElementById(segIds[s]);
      if (!seg) continue;
      if (seg.tagName === "SELECT") {
        var existingCustom = seg.querySelector
          ? seg.querySelector('option[data-custom="true"]')
          : null;
        var matchedPreset = null;
        var opts = seg.options || [];
        for (var o = 0; o < opts.length; o++) {
          if (opts[o].getAttribute("data-custom") === "true") continue;
          if (Math.abs(spdVal - Number(opts[o].value)) < 0.015) {
            matchedPreset = opts[o].value;
            break;
          }
        }
        if (matchedPreset !== null) {
          if (existingCustom && existingCustom.parentNode) {
            existingCustom.parentNode.removeChild(existingCustom);
          }
          seg.value = matchedPreset;
          syncDropdownTrigger("tm-speed-seg", formatSpeedShort(Number(matchedPreset)));
        } else {
          if (!existingCustom && typeof document !== "undefined") {
            existingCustom = document.createElement("option");
            existingCustom.setAttribute("data-custom", "true");
            seg.appendChild(existingCustom);
          }
          var customShort = formatSpeedShort(spdVal);
          if (existingCustom) {
            existingCustom.value = String(spdVal);
            existingCustom.setAttribute("data-short", customShort);
            existingCustom.textContent = customShort + " (Custom)";
            seg.value = existingCustom.value;
          }
          syncDropdownTrigger("tm-speed-seg", customShort);
        }
        continue;
      }
      var btns = seg.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        var sp = Number(btns[i].getAttribute("data-speed"));
        btns[i].classList.toggle(
          "active",
          Math.abs(spdVal - sp) < 0.05,
        );
      }
    }
  }

  function curveIconPathForEase(easeId) {
    if (!easeId) return "";
    var norm = (TM.easing && TM.easing.normalizeName) ? TM.easing.normalizeName(easeId) : easeId;
    for (var i = 0; i < CURVE_PILLS.length; i++) {
      var cp = CURVE_PILLS[i];
      if (cp.id === norm || (cp.match && cp.match.indexOf(norm) !== -1)) {
        return cp.path;
      }
    }
    return "M2 11.5C6 11.5 8 2.5 12 2.5";
  }

  function syncCurveGridUI() {
    var easeEl = document.getElementById("tm-ctrl-ease");
    if (easeEl) easeEl.value = state.ease || "expoOut";
    var outEaseEl = document.getElementById("tm-ctrl-out-ease");
    if (outEaseEl) outEaseEl.value = state.outEase || "";
  }

  function syncOrderSegUI() {
    var ordSel = document.getElementById("tm-ctrl-order-sel");
    if (ordSel) ordSel.value = state.order || "forward";
  }

  function extractBrandStyleFromState() {
    return {
      fontFamily: state.fontFamily,
      fontPs: state.fontPs,
      fontPath: state.fontPath,
      fontSize: Number(state.fontSize) || 64,
      textBold: !!state.textBold,
      textItalic: !!state.textItalic,
      textUnderline: !!state.textUnderline,
      textStrikethrough: !!state.textStrikethrough,
      underlineMode: state.underlineMode || "full",
      underlineThickness: Number(state.underlineThickness) || 2,
      textCase: state.textCase || (state.textAllCaps ? "uppercase" : "original"),
      textAllCaps: !!state.textAllCaps,
      textColor: state.textColor || "#FFFFFF",
      textCssColor: state.textCssColor || state.textColor || "#FFFFFF",
      highlightColor: state.highlightColor || "#FFD400",
      startColor: state.startColor || "#FFFFFF",
      endColor: state.endColor || "#FFFFFF",
      glowColor: state.glowColor || "#38BDF8",
      flashColor: state.flashColor || "#FFFFFF",
      boxColor: state.boxColor || "#2B82F6",
      strokeEnabled: !!state.strokeEnabled,
      textStrokeWidth: Number(state.textStrokeWidth) || 4,
      textStrokeColor: state.textStrokeColor || "#000000",
      shadowEnabled: !!state.shadowEnabled,
      shadowOpacity: isFinite(Number(state.shadowOpacity)) ? Number(state.shadowOpacity) : 75,
      shadowDistance: isFinite(Number(state.shadowDistance)) ? Number(state.shadowDistance) : 12,
      shadowSoftness: isFinite(Number(state.shadowSoftness)) ? Number(state.shadowSoftness) : 18,
      shadowColor: state.shadowColor || "#000000",
    };
  }

  function applyBrandStyleToState(styleObj) {
    if (!styleObj || typeof styleObj !== "object") return false;
    // Intentionally touches ONLY font, colors, stroke, and shadow — never motion parameters.
    if (styleObj.fontFamily !== undefined) {
      state.fontFamily = String(styleObj.fontFamily || "system");
      state.fontPs = String(styleObj.fontPs || "Arial-BoldMT");
      state.fontPath = String(styleObj.fontPath || "");
      markDesignDirty("fontFamily");
    }
    if (styleObj.fontSize !== undefined && isFinite(Number(styleObj.fontSize))) {
      state.fontSize = Math.max(12, Math.min(240, Number(styleObj.fontSize)));
      state.aeFontSize = state.fontSize;
      markDesignDirty("fontSize");
    }
    var boolKeys = {
      textBold: "bold",
      textItalic: "italic",
      textUnderline: "underline",
      textStrikethrough: "strikethrough",
    };
    for (var bk in boolKeys) {
      if (Object.prototype.hasOwnProperty.call(boolKeys, bk) && styleObj[bk] !== undefined) {
        state[bk] = !!styleObj[bk];
        markDesignDirty(boolKeys[bk]);
      }
    }
    if (styleObj.underlineMode !== undefined) {
      state.underlineMode = styleObj.underlineMode === "word" ? "word" : "full";
      markDesignDirty("underlineMode");
    }
    if (styleObj.underlineThickness !== undefined && isFinite(Number(styleObj.underlineThickness))) {
      state.underlineThickness = Math.max(1, Math.min(12, Number(styleObj.underlineThickness)));
      markDesignDirty("underlineThickness");
    }
    if (styleObj.textCase !== undefined) {
      state.textCase = String(styleObj.textCase || "original");
      state.textAllCaps = state.textCase === "uppercase";
      markDesignDirty("textCase");
    }
    if (styleObj.textColor !== undefined) {
      state.textColor = String(styleObj.textColor || "#FFFFFF");
      state.textCssColor = String(styleObj.textCssColor || state.textColor);
      markDesignDirty("textColor");
    }
    if (styleObj.highlightColor !== undefined) state.highlightColor = String(styleObj.highlightColor);
    if (styleObj.startColor !== undefined) state.startColor = String(styleObj.startColor);
    if (styleObj.endColor !== undefined) state.endColor = String(styleObj.endColor);
    if (styleObj.glowColor !== undefined) state.glowColor = String(styleObj.glowColor);
    if (styleObj.flashColor !== undefined) state.flashColor = String(styleObj.flashColor);
    if (styleObj.boxColor !== undefined) state.boxColor = String(styleObj.boxColor);
    if (styleObj.strokeEnabled !== undefined) {
      state.strokeEnabled = !!styleObj.strokeEnabled;
      markDesignDirty("stroke");
    }
    if (styleObj.textStrokeWidth !== undefined && isFinite(Number(styleObj.textStrokeWidth))) {
      state.textStrokeWidth = Math.max(0, Math.min(40, Number(styleObj.textStrokeWidth)));
      markDesignDirty("stroke");
    }
    if (styleObj.textStrokeColor !== undefined) {
      state.textStrokeColor = String(styleObj.textStrokeColor || "#000000");
      markDesignDirty("stroke");
    }
    if (styleObj.shadowEnabled !== undefined) {
      state.shadowEnabled = !!styleObj.shadowEnabled;
      markDesignDirty("shadow");
    }
    if (styleObj.shadowOpacity !== undefined && isFinite(Number(styleObj.shadowOpacity))) {
      state.shadowOpacity = Math.max(0, Math.min(100, Number(styleObj.shadowOpacity)));
      markDesignDirty("shadow");
    }
    if (styleObj.shadowDistance !== undefined && isFinite(Number(styleObj.shadowDistance))) {
      state.shadowDistance = Math.max(0, Math.min(200, Number(styleObj.shadowDistance)));
      markDesignDirty("shadow");
    }
    if (styleObj.shadowSoftness !== undefined && isFinite(Number(styleObj.shadowSoftness))) {
      state.shadowSoftness = Math.max(0, Math.min(200, Number(styleObj.shadowSoftness)));
      markDesignDirty("shadow");
    }
    if (styleObj.shadowColor !== undefined) {
      state.shadowColor = String(styleObj.shadowColor || "#000000");
      markDesignDirty("shadow");
    }
    return true;
  }

  function syncBrandStylesDropdown(selectedId) {
    var sel = document.getElementById("tm-brand-style-select");
    var applyBtn = document.getElementById("tm-btn-brand-apply");
    var delBtn = document.getElementById("tm-btn-brand-delete");
    var list = (TM.presets && typeof TM.presets.getBrandStyles === "function")
      ? TM.presets.getBrandStyles()
      : [];
    if (sel) {
      var prev = selectedId !== undefined ? selectedId : (sel.value || "");
      var html = '<option value="">Saved brand styles (' + list.length + ')</option>';
      for (var i = 0; i < list.length; i++) {
        var bs = list[i];
        html +=
          '<option value="' +
          escapeHtml(bs.id) +
          '">' +
          escapeHtml(bs.name) +
          "</option>";
      }
      sel.innerHTML = html;
      var stillExists = list.some(function (b) { return b.id === prev; });
      sel.value = stillExists ? prev : "";
    }
    var hasSel = !!(sel && sel.value);
    if (applyBtn) applyBtn.disabled = !hasSel;
    if (delBtn) delBtn.disabled = !hasSel;
  }

  function syncTextStyleUI() {
    var tCase =
      state.textCase || (state.textAllCaps ? "uppercase" : "original");
    state.textCase = tCase;
    state.textAllCaps = tCase === "uppercase";
    var map = {
      "tm-style-bold": !!state.textBold,
      "tm-style-italic": !!state.textItalic,
      "tm-style-underline": !!state.textUnderline,
      "tm-style-strike": !!state.textStrikethrough,
      "tm-style-allcaps": tCase === "uppercase",
    };
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        var btn = document.getElementById(id);
        if (btn) {
          if (btn.classList) btn.classList.toggle("active", map[id]);
          if (typeof btn.setAttribute === "function")
            btn.setAttribute("aria-pressed", map[id] ? "true" : "false");
        }
      }
    }
    var caseIdMap = {
      "tm-case-original": "original",
      "tm-style-allcaps": "uppercase",
      "tm-case-lowercase": "lowercase",
      "tm-case-title": "title",
      "tm-case-sentence": "sentence",
    };
    for (var cid in caseIdMap) {
      if (Object.prototype.hasOwnProperty.call(caseIdMap, cid)) {
        var cEl = document.getElementById(cid);
        if (cEl) {
          var cAct = caseIdMap[cid] === tCase;
          if (cEl.classList) cEl.classList.toggle("active", cAct);
          if (typeof cEl.setAttribute === "function")
            cEl.setAttribute("aria-pressed", cAct ? "true" : "false");
        }
      }
    }
    var ulOpts = document.getElementById("tm-underline-opts");
    if (ulOpts) ulOpts.hidden = !state.textUnderline;

    var ulSeg = document.getElementById("tm-underline-mode-seg");
    if (ulSeg && ulSeg.querySelectorAll) {
      var uBtns = ulSeg.querySelectorAll("button");
      for (var i = 0; i < uBtns.length; i++) {
        uBtns[i].classList.toggle(
          "active",
          uBtns[i].getAttribute("data-ul-mode") === state.underlineMode,
        );
      }
    }
  }

  var ensureSfxMounted = null;
  var ensureInspectorMounted = null;
  var inspectorMounted = false;
  var hasOpenedInspectorOnce = false;
  var savedGalleryScrollTop = 0;
  var lastRenderedGridSig = "";
  var isApplying = false;
  var progressiveRenderEnabled = false;
  var renderBatchToken = 0;
  var pendingFocusPresetId = null;
  var renderBatchRaf = null;
  var lastSyncedSampleText = null;
  var GALLERY_FIRST_BATCH = 16;
  var GALLERY_CHUNK_SIZE = 24;

  function computeGridSig() {
    var hostId = TM.host.getHostId();
    var savedIds = [];
    var saved = (TM.presets && TM.presets.getExtensionSaved) ? TM.presets.getExtensionSaved() : [];
    for (var si = 0; si < saved.length; si++) savedIds.push(saved[si].id);
    var favs = (TM.presets && TM.presets.getFavorites) ? TM.presets.getFavorites() : [];
    return [
      hostId,
      state.view || "",
      state.category || "all",
      String(state.query || "").toLowerCase(),
      state.targeting || "full",
      state.backendPreference || "auto",
      state.allowFallback ? "1" : "0",
      savedIds.join(","),
      favs.join(",")
    ].join("|");
  }

  function restoreApplyButtonFromSelection() {
    var applyBtn = document.getElementById("tm-btn-apply");
    if (!applyBtn) return;
    if (applyBtn.classList) applyBtn.classList.remove("is-applying");
    if (applyBtn.removeAttribute) applyBtn.removeAttribute("aria-busy");
    var sel = TM.selection && TM.selection.getState ? TM.selection.getState() : null;
    if (!TM.host || !TM.host.isCEP || !TM.host.isCEP()) {
      applyBtn.textContent = "Apply to clip";
      applyBtn.disabled = true;
      applyBtn.title = "Open inside Premiere Pro or After Effects to apply";
      return;
    }
    var hostNow = TM.host.getHostId();
    var batchCnt = Number((sel && sel.selectedCount) || 0);
    applyBtn.textContent =
      batchCnt > 1
        ? "Apply to " + batchCnt + (hostNow === "AEFT" ? " layers" : " clips")
        : "Apply to clip";
    applyBtn.disabled = !(sel && sel.hasSelection);
    applyBtn.title = sel && sel.hasSelection
      ? batchCnt > 1
        ? "Batch apply animation across all " + batchCnt + " selected timeline items"
        : ""
      : "Select a text clip first";
  }

  function setApplyBusy(busy) {
    isApplying = !!busy;
    var applyBtn = document.getElementById("tm-btn-apply");
    if (!applyBtn) return;
    if (isApplying) {
      applyBtn.disabled = true;
      applyBtn.textContent = "Applying\u2026";
      if (applyBtn.setAttribute) applyBtn.setAttribute("aria-busy", "true");
      if (applyBtn.classList) applyBtn.classList.add("is-applying");
      applyBtn.title = "Applying animation to host timeline\u2026";
    } else {
      restoreApplyButtonFromSelection();
    }
  }

  function animPerfMark(name) {
    try {
      var p = (global.__tmPerf = global.__tmPerf || {});
      if (global.performance && typeof global.performance.mark === "function") {
        global.performance.mark(name);
      }
      if (
        p[name] === undefined &&
        global.performance &&
        typeof global.performance.now === "function"
      ) {
        p[name] = Math.round(global.performance.now() * 10) / 10;
      }
    } catch (ePm) {}
  }
  function syncCustTabsUI() {
    var cur =
      state.custTab === "style" || state.custTab === "layout" || state.custTab === "sfx"
        ? state.custTab
        : "motion";
    state.custTab = cur;
    var panes = {
      motion: document.getElementById("tm-cust-pane-motion"),
      style: document.getElementById("tm-cust-pane-style"),
      layout: document.getElementById("tm-cust-pane-layout"),
      sfx: document.getElementById("tm-cust-pane-sfx"),
    };
    for (var k in panes) {
      if (Object.prototype.hasOwnProperty.call(panes, k) && panes[k]) {
        panes[k].hidden = k !== cur;
      }
    }
    var tabIdMap = {
      "tm-cust-tab-motion": "motion",
      "tm-cust-tab-style": "style",
      "tm-cust-tab-layout": "layout",
      "tm-cust-tab-sfx": "sfx",
    };
    for (var tid in tabIdMap) {
      if (Object.prototype.hasOwnProperty.call(tabIdMap, tid)) {
        var tEl = document.getElementById(tid);
        if (tEl) {
          var act = tabIdMap[tid] === cur;
          if (tEl.classList) tEl.classList.toggle("active", act);
          if (typeof tEl.setAttribute === "function") {
            tEl.setAttribute("aria-selected", act ? "true" : "false");
          }
        }
      }
    }
  }

  function setCustTab(tabName) {
    state.custTab =
      tabName === "style" || tabName === "layout" || tabName === "sfx"
        ? tabName
        : "motion";
    syncCustTabsUI();
    if (state.custTab === "sfx" && typeof ensureSfxMounted === "function") {
      ensureSfxMounted();
    }
    var cs = document.getElementById("tm-customize-scroll");
    if (cs) cs.scrollTop = 0;
  }

  function syncAlignAndPosUI() {
    var alSeg = document.getElementById("tm-text-align-seg");
    if (alSeg && alSeg.querySelectorAll) {
      var aBtns = alSeg.querySelectorAll("button");
      for (var i = 0; i < aBtns.length; i++) {
        var act = aBtns[i].getAttribute("data-align") === state.textAlign;
        aBtns[i].classList.toggle("active", act);
        if (typeof aBtns[i].setAttribute === "function")
          aBtns[i].setAttribute("aria-pressed", act ? "true" : "false");
      }
    }
    var posGrid = document.getElementById("tm-pos-grid");
    if (posGrid && posGrid.querySelectorAll) {
      var dots = posGrid.querySelectorAll(".tm-pos-dot");
      var anchors = ANCHOR_PRESETS;
      var matchedAnchor = "";
      for (var ak in anchors) {
        if (Object.prototype.hasOwnProperty.call(anchors, ak)) {
          if (
            Math.round(Number(state.posX)) === anchors[ak].x &&
            Math.round(Number(state.posY)) === anchors[ak].y
          ) {
            matchedAnchor = ak;
            break;
          }
        }
      }
      state.posAnchor = matchedAnchor || "custom";
      var activeDotIdx = -1;
      for (var d = 0; d < dots.length; d++) {
        if (dots[d].getAttribute("data-anchor") === state.posAnchor) {
          activeDotIdx = d;
          break;
        }
      }
      var tabStopIdx = activeDotIdx;
      if (tabStopIdx < 0) {
        for (var cd = 0; cd < dots.length; cd++) {
          if (dots[cd].getAttribute("data-anchor") === "center") {
            tabStopIdx = cd;
            break;
          }
        }
        if (tabStopIdx < 0 && dots.length) tabStopIdx = 0;
      }
      for (var d2 = 0; d2 < dots.length; d2++) {
        var isDotAct = d2 === activeDotIdx;
        dots[d2].classList.toggle("active", isDotAct);
        if (typeof dots[d2].setAttribute === "function") {
          dots[d2].setAttribute("aria-pressed", isDotAct ? "true" : "false");
          dots[d2].setAttribute("tabindex", d2 === tabStopIdx ? "0" : "-1");
        }
      }
    }
    var syncSeg = document.getElementById("tm-layout-sync-seg");
    if (syncSeg && syncSeg.querySelectorAll) {
      var sBtns = syncSeg.querySelectorAll("button");
      for (var si = 0; si < sBtns.length; si++) {
        var isSync =
          sBtns[si].getAttribute("data-sync") ===
          (state.syncLayoutToClip !== false ? "clip" : "preview");
        sBtns[si].classList.toggle("active", isSync);
        if (typeof sBtns[si].setAttribute === "function")
          sBtns[si].setAttribute("aria-pressed", isSync ? "true" : "false");
      }
    }
    var syncNote = document.getElementById("tm-layout-sync-note");
    if (syncNote) {
      if (state.syncLayoutToClip === false) {
        syncNote.textContent =
          "Preview only — leaves timeline clip position untouched.";
      } else if (
        state.explicitPosition ||
        Number(state.posX) !== 0 ||
        Number(state.posY) !== 0
      ) {
        syncNote.textContent =
          "Apply moves timeline clip to (" +
          Math.round(Number(state.posX) || 0) +
          ", " +
          Math.round(Number(state.posY) || 0) +
          ") px + Alignment.";
      } else {
        syncNote.textContent =
          "Keeps existing timeline clip position until Anchor Snap or Pos X/Y is adjusted.";
      }
    }
  }

  function syncCaptionsUI() {
    var awChk = document.getElementById("tm-toggle-autowrap");
    if (awChk) awChk.checked = !!state.autoWrap;
    var awHint = document.getElementById("tm-autowrap-hint");
    if (awHint) {
      var mw = Math.max(0, Math.round(Number(state.maxWordsPerLine) || 0));
      awHint.textContent = state.autoWrap
        ? (mw > 0 ? mw : 6) + "/ln"
        : mw > 0
          ? mw + "/ln"
          : "Off";
    }
    syncPair("tm-ctrl-max-words", null, state.maxWordsPerLine);
    var hlChk = document.getElementById("tm-toggle-word-hl");
    if (hlChk) hlChk.checked = !!state.wordHighlightEnabled;
    var hlPick = document.getElementById("tm-ctrl-word-hl-color");
    var hlTxt = document.getElementById("tm-ctrl-word-hl-color-text");
    var parsedHl = parseAnyCssColor(state.highlightColor, "#FFD400");
    if (hlPick) hlPick.value = parsedHl.hex;
    if (hlTxt) hlTxt.value = String(state.highlightColor || "#FFD400");
    var capBadge = document.getElementById("tm-caption-badge");
    if (capBadge) {
      var wLen =
        state.captionTimings &&
        state.captionTimings.words &&
        state.captionTimings.words.length
          ? state.captionTimings.words.length
          : 0;
      capBadge.textContent = wLen > 0 ? wLen + " words" : "None";
    }
  }

  function syncKeyframesUI() {
    var kfSel = document.getElementById("tm-kf-interp-sel");
    if (kfSel) kfSel.value = state.kfInterpolation || "autoBezier";
    var outEnabled = state.phase === "out" || state.phase === "in-out";
    if (
      TM.inspector &&
      typeof TM.inspector.setBarSliderDisabled === "function"
    ) {
      TM.inspector.setBarSliderDisabled("tm-ctrl-out-dur", !outEnabled);
    }
  }

  function markDesignDirty(field) {
    if (!state.dirtyDesign || typeof state.dirtyDesign !== "object") {
      state.dirtyDesign = {};
    }
    state.dirtyDesign[field] = true;
  }

  function buildHostDesignOverrides() {
    var d = state.dirtyDesign || {};
    var full = currentDesignPayload();
    var typ = null;
    if (d.fontFamily) {
      typ = typ || {};
      typ.fontFamily = full.typography.fontFamily;
      typ.fontPs = full.typography.fontPs;
      typ.fontPath = full.typography.fontPath;
    }
    if (d.fontSize) {
      typ = typ || {};
      typ.fontSize = full.typography.fontSize;
    }
    if (d.textBold) {
      typ = typ || {};
      typ.bold = full.typography.bold;
    }
    if (d.textItalic) {
      typ = typ || {};
      typ.italic = full.typography.italic;
    }
    if (d.textUnderline || d.underlineMode || d.underlineThickness) {
      typ = typ || {};
      typ.underline = full.typography.underline;
      typ.underlineMode = full.typography.underlineMode;
      typ.underlineThickness = full.typography.underlineThickness;
    }
    if (d.textStrikethrough) {
      typ = typ || {};
      typ.strikethrough = full.typography.strikethrough;
    }
    if (d.textCase) {
      typ = typ || {};
      typ.textCase = full.typography.textCase;
      typ.allCaps = full.typography.allCaps;
    }
    if (d.textColor) {
      typ = typ || {};
      typ.color = full.typography.color;
      typ.cssColor = full.typography.cssColor;
    }
    if (d.stroke) {
      typ = typ || {};
      typ.strokeEnabled = full.typography.strokeEnabled;
      typ.strokeWidth = full.typography.strokeWidth;
      typ.strokeColor = full.typography.strokeColor;
    }
    if (d.shadow) {
      typ = typ || {};
      typ.shadowEnabled = full.typography.shadowEnabled;
      typ.shadowOpacity = full.typography.shadowOpacity;
      typ.shadowDistance = full.typography.shadowDistance;
      typ.shadowSoftness = full.typography.shadowSoftness;
      typ.shadowColor = full.typography.shadowColor;
    }

    var sp = null;
    if (d.lineHeight) {
      sp = sp || {};
      sp.lineHeight = full.spacing.lineHeight;
    }
    if (d.wordGap) {
      sp = sp || {};
      sp.wordGap = full.spacing.wordGap;
    }
    if (d.letterGap) {
      sp = sp || {};
      sp.letterGap = full.spacing.letterGap;
    }

    var lay = null;
    if (d.textAlign) {
      lay = lay || {};
      lay.alignment = full.layout.alignment;
    }
    if (state.explicitPosition) {
      lay = lay || {};
      lay.anchorPreset = full.layout.anchorPreset;
      lay.posX = full.layout.posX;
      lay.posY = full.layout.posY;
      lay.normX = full.layout.normX;
      lay.normY = full.layout.normY;
      lay.refWidth = full.layout.refWidth;
      lay.refHeight = full.layout.refHeight;
      lay.explicitPosition = true;
      lay.syncToClip = full.layout.syncToClip;
    }
    if (d.wrap) {
      lay = lay || {};
      lay.maxWordsPerLine = full.layout.maxWordsPerLine;
      lay.autoWrap = full.layout.autoWrap;
    }
    if (d.wordHighlight) {
      lay = lay || {};
      lay.wordHighlightEnabled = full.layout.wordHighlightEnabled;
    }

    return { typography: typ, spacing: sp, layout: lay };
  }

  function currentDesignPayload() {
    return {
      typography: {
        fontFamily: state.fontFamily || "system",
        fontPs: state.fontPs || "Arial-BoldMT",
        fontPath: state.fontPath || "",
        fontSize: Number(state.fontSize) || 64,
        bold: !!state.textBold,
        italic: !!state.textItalic,
        underline: !!state.textUnderline,
        underlineMode: state.underlineMode || "full",
        underlineThickness: Number(state.underlineThickness) || 2,
        strikethrough: !!state.textStrikethrough,
        textCase:
          state.textCase || (state.textAllCaps ? "uppercase" : "original"),
        allCaps:
          (state.textCase ||
            (state.textAllCaps ? "uppercase" : "original")) === "uppercase",
        color: state.textColor || "#FFFFFF",
        cssColor: state.textCssColor || state.textColor || "#FFFFFF",
        strokeEnabled: !!state.strokeEnabled,
        strokeWidth: Number(state.textStrokeWidth) || 4,
        strokeColor: state.textStrokeColor || "#000000",
        shadowEnabled: !!state.shadowEnabled,
        shadowOpacity: isFinite(Number(state.shadowOpacity))
          ? Number(state.shadowOpacity)
          : 75,
        shadowDistance: isFinite(Number(state.shadowDistance))
          ? Number(state.shadowDistance)
          : 12,
        shadowSoftness: isFinite(Number(state.shadowSoftness))
          ? Number(state.shadowSoftness)
          : 18,
        shadowColor: state.shadowColor || "#000000",
      },
      spacing: {
        lineHeight: isFinite(Number(state.lineHeight))
          ? Number(state.lineHeight)
          : 1.2,
        wordGap: isFinite(Number(state.wordGap)) ? Number(state.wordGap) : 0,
        letterGap: isFinite(Number(state.letterGap))
          ? Number(state.letterGap)
          : 0,
      },
      layout: (function () {
        var px = isFinite(Number(state.posX)) ? Number(state.posX) : 0;
        var py = isFinite(Number(state.posY)) ? Number(state.posY) : 0;
        return {
          alignment: state.textAlign || "center",
          anchorPreset: state.posAnchor || "center",
          posX: px,
          posY: py,
          refWidth: POS_REF_WIDTH,
          refHeight: POS_REF_HEIGHT,
          normX: Number((px / POS_REF_WIDTH).toFixed(5)),
          normY: Number((py / POS_REF_HEIGHT).toFixed(5)),
          maxWordsPerLine: Math.max(
            0,
            Math.round(Number(state.maxWordsPerLine) || 0),
          ),
          autoWrap: !!state.autoWrap,
          wordHighlightEnabled: !!state.wordHighlightEnabled,
          explicitPosition: !!state.explicitPosition,
          syncToClip: state.syncLayoutToClip !== false,
        };
      })(),
      keyframes: {
        interpolation: state.kfInterpolation || "autoBezier",
        inDuration: Number(state.inDuration || state.duration) || 0.65,
        outDuration: Number(state.outDuration || state.duration) || 0.65,
        easeInfluence: isFinite(Number(state.kfEase))
          ? Number(state.kfEase)
          : 33,
      },
    };
  }

  function pushDesignLive() {
    if (TM.preview && typeof TM.preview.applyTextDesign === "function") {
      TM.preview.applyTextDesign(currentDesignPayload());
    }
    recordHistorySnapshot();
  }

  var historyStack = [];
  var historyIndex = -1;
  var isRestoringHistory = false;
  var isPointerDragging = false;
  var historyDragListenersBound = false;
  var TRANSIENT_STATE_KEYS = {
    query: 1,
    category: 1,
    view: 1,
    searchOpen: 1,
    inspectorOpen: 1,
    custTab: 1,
    captionTimings: 1,
  };

  function deepCloneVal(v) {
    if (v === null || typeof v !== "object") return v;
    if (Object.prototype.toString.call(v) === "[object Array]") {
      var arr = [];
      for (var i = 0; i < v.length; i++) arr.push(deepCloneVal(v[i]));
      return arr;
    }
    var out = {};
    for (var k in v) {
      if (Object.prototype.hasOwnProperty.call(v, k)) out[k] = deepCloneVal(v[k]);
    }
    return out;
  }

  function captureStateSnapshot() {
    var snap = {};
    for (var k in state) {
      if (
        Object.prototype.hasOwnProperty.call(state, k) &&
        !TRANSIENT_STATE_KEYS[k]
      ) {
        snap[k] = deepCloneVal(state[k]);
      }
    }
    return {
      json: JSON.stringify(snap),
      data: snap,
    };
  }

  function syncHistoryButtons() {
    var uBtn = document.getElementById("tm-btn-cust-undo");
    var rBtn = document.getElementById("tm-btn-cust-redo");
    if (uBtn) uBtn.disabled = historyIndex <= 0;
    if (rBtn) rBtn.disabled = historyIndex >= historyStack.length - 1;
  }

  function recordHistorySnapshot(forceCommit) {
    if (isRestoringHistory || (isPointerDragging && !forceCommit)) return;
    var snap = captureStateSnapshot();
    if (historyIndex >= 0 && historyStack[historyIndex] && historyStack[historyIndex].json === snap.json) {
      syncHistoryButtons();
      return;
    }
    if (historyIndex < historyStack.length - 1) {
      historyStack = historyStack.slice(0, historyIndex + 1);
    }
    historyStack.push(snap);
    if (historyStack.length > 50) {
      historyStack.shift();
    }
    historyIndex = historyStack.length - 1;
    syncHistoryButtons();
  }

  function applyStateSnapshot(snapData) {
    if (!snapData) return;
    isRestoringHistory = true;
    try {
      for (var k in snapData) {
        if (Object.prototype.hasOwnProperty.call(snapData, k)) {
          state[k] = deepCloneVal(snapData[k]);
        }
      }
      var activeP = findPreset(state.selectedId);
      syncControlInputs();
      if (activeP) {
        syncContextualControls(activeP);
        if (!syncActiveCardInGrid(activeP)) renderCards();
      }
      if (TM.preview && typeof TM.preview.applyTextDesign === "function") {
        TM.preview.applyTextDesign(currentDesignPayload());
      }
      if (activeP && TM.preview && typeof TM.preview.playPreset === "function") {
        TM.preview.playPreset(activeP, currentParams());
        syncTimingPreviewAndWarnings(activeP);
      }
    } finally {
      isRestoringHistory = false;
      syncHistoryButtons();
    }
  }

  function isCaptionOrBoxPreset(preset) {
    if (!preset) return false;
    var tags = preset.tags || [];
    return (
      preset.category === "captions" ||
      tags.indexOf("captions") !== -1 ||
      /box|callout|lower-third|hormozi|karaoke|podcast/.test(preset.id)
    );
  }

  function syncUnitSegUI(sampleText) {
    var seg = document.getElementById("tm-target-seg");
    if (!seg) return;
    var hostNow = TM.host && TM.host.getHostId ? TM.host.getHostId() : "BROWSER";
    var pproNativeOnly =
      hostNow === "PPRO" &&
      state.pproStrategy !== "multi-clip" &&
      state.pproStrategy !== "mogrt";
    seg.hidden = false;
    var curT =
      state.targeting === "character" ? "letter" : state.targeting || "full";
    if (pproNativeOnly && curT !== "full") {
      curT = "full";
      state.targeting = "full";
    }
    var UNIT_LABELS = {
      full: "Full text",
      letter: "Letter",
      character: "Letter",
      word: "Word",
      line: "Line",
      sentence: "Sentence",
      paragraph: "Paragraph",
      range: "Range",
      keyword: "Keyword",
    };
    if (seg.tagName === "SELECT") {
      var opts = seg.options || [];
      for (var o = 0; o < opts.length; o++) {
        var ov = opts[o].value;
        var isSubUnit = ov === "letter" || ov === "word" || ov === "line";
        opts[o].disabled = pproNativeOnly && isSubUnit;
        var baseName = UNIT_LABELS[ov] || ov;
        opts[o].textContent =
          pproNativeOnly && isSubUnit
            ? baseName + " (AE / Multi-Clip)"
            : baseName;
      }
      if (curT === "letter" || curT === "word" || curT === "line" || curT === "full") {
        seg.value = curT;
      } else {
        seg.value = "full";
      }
      syncDropdownTrigger(
        "tm-target-seg",
        UNIT_LABELS[curT] || "Full text",
        pproNativeOnly
          ? "Premiere native applies Full text (switch Premiere Mode in Inspector or use After Effects for Letter/Word/Line)"
          : "Animation text unit",
      );
      return;
    }
    var btns = seg.querySelectorAll("button");
    var txt = sampleText || getPreviewSampleText();
    if (
      TM.segmentation &&
      typeof TM.segmentation.applyTextCase === "function"
    ) {
      txt = TM.segmentation.applyTextCase(
        txt,
        state.textCase || (state.textAllCaps ? "uppercase" : "original"),
      );
    }
    if (
      (Number(state.maxWordsPerLine) > 0 || state.autoWrap) &&
      TM.segmentation &&
      typeof TM.segmentation.wrapText === "function"
    ) {
      txt = TM.segmentation.wrapText(txt, {
        maxWordsPerLine: state.maxWordsPerLine,
        autoWrap: state.autoWrap,
      });
    }
    for (var i = 0; i < btns.length; i++) {
      var t = btns[i].getAttribute("data-target");
      var active =
        t === state.targeting || (state.targeting === "full" && t === "line");
      btns[i].classList.toggle("active", active);
      if (TM.segmentation && typeof TM.segmentation.segment === "function") {
        var norm = t === "letter" ? "character" : t;
        var res = TM.segmentation.segment(txt, norm);
        btns[i].title =
          btns[i].textContent +
          " (" +
          res.unitCount +
          " unit" +
          (res.unitCount === 1 ? "" : "s") +
          ")" +
          (active ? " — click again for Whole Text" : "");
      }
    }
  }

  function setSearchOpen(open) {
    state.searchOpen = !!open;
    var inp = document.getElementById("tm-anim-search");
    if (state.searchOpen && inp && typeof inp.focus === "function") {
      inp.focus();
    }
  }

  function setInspectorOpen(open) {
    var wasOpen = state.inspectorOpen;
    var gr = document.getElementById("tm-anim-grid");
    if (open && !wasOpen && gr && typeof gr.scrollTop === "number") {
      savedGalleryScrollTop = gr.scrollTop;
    }
    state.inspectorOpen = !!open;
    if (state.inspectorOpen && !wasOpen && !hasOpenedInspectorOnce) {
      hasOpenedInspectorOnce = true;
      state.custTab = state.custTab || "motion";
    }
    if (state.inspectorOpen && !inspectorMounted && typeof ensureInspectorMounted === "function") {
      var t0 =
        global.performance && typeof global.performance.now === "function"
          ? global.performance.now()
          : Date.now();
      ensureInspectorMounted();
      var p = (global.__tmPerf = global.__tmPerf || {});
      if (p.firstEditMountMs === undefined) {
        p.firstEditMountMs =
          Math.round(
            (((global.performance && typeof global.performance.now === "function"
              ? global.performance.now()
              : Date.now()) -
              t0) *
              10),
          ) / 10;
      }
    }
    var gal = document.getElementById("tm-gallery-view");
    var cust = document.getElementById("tm-customize-view");
    if (gal) gal.hidden = state.inspectorOpen;
    if (cust) cust.hidden = !state.inspectorOpen;
    var shellEl = document.getElementById("tm-shell");
    if (shellEl && shellEl.classList) {
      shellEl.classList.toggle("is-editing", state.inspectorOpen);
    }
    if (state.inspectorOpen) {
      syncCustTabsUI();
    }
    if (state.inspectorOpen && TM.preview && TM.preview.stopAllCardGlyphs) {
      TM.preview.stopAllCardGlyphs();
    } else if (!state.inspectorOpen) {
      var sigNow = computeGridSig();
      var needRender =
        !gr || !gr.children || gr.children.length === 0 || sigNow !== lastRenderedGridSig;
      if (needRender) {
        renderCards();
      } else {
        var activePreset = findPreset(state.selectedId);
        if (activePreset) syncActiveCardInGrid(activePreset);
      }
      if (gr && typeof gr.scrollTop === "number") {
        var restoreScroll = savedGalleryScrollTop;
        gr.scrollTop = restoreScroll;
        if (typeof global.requestAnimationFrame === "function") {
          global.requestAnimationFrame(function () {
            if (!state.inspectorOpen && gr) gr.scrollTop = restoreScroll;
          });
        }
      }
    }
    var ws = document.getElementById("tm-workspace");
    if (ws) ws.scrollTop = 0;
    var cs =
      document.getElementById("tm-customize-scroll") ||
      (typeof document.querySelector === "function"
        ? document.querySelector("#tm-customize-view .tm-customize-scroll")
        : null);
    if (cs && state.inspectorOpen && !wasOpen && !inspectorMounted) cs.scrollTop = 0;
  }

  function findPreset(id) {
    var hostId = TM.host.getHostId();
    var built = TM.presets.getBuiltInAnimations(hostId);
    var saved = TM.presets.getExtensionSaved();
    var all = saved.concat(built);
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return all[0] || null;
  }

  function familyControl() {
    var f = TM.families && TM.families.getFamilyForPreset ? TM.families.getFamilyForPreset(state.selectedId) : null;
    return f ? f.controlType : "direction";
  }

  function renderMovement() {
    var row = document.getElementById("tm-row-movement");
    if (!row) return;
    var sides = state.phase === "in-out" ? ["in", "out"] : [state.phase];
    var side = sides.indexOf(state.moveSide) < 0 ? sides[0] : state.moveSide;
    var m = (state.movement && state.movement[side]) ? state.movement[side] : {};
    var curType = m.type || "none";
    var curMask = m.mask || "none";
    var showSpring = curType === "spring";
    var showDir = curType === "slide" || curType === "spring";
    var showMaskFeather = curMask !== "none";

    function pick(key, opts, cur) {
      var h = '<select class="tm-dark-select" data-k="' + key + '" aria-label="Movement ' + key + '">';
      for (var oi = 0; oi < opts.length; oi++) {
        var o = opts[oi];
        var val = typeof o === "object" ? o.v : o;
        var lbl = typeof o === "object" ? o.l : o;
        h += '<option value="' + val + '"' + (val === cur ? " selected" : "") + ">" + lbl + "</option>";
      }
      return h + "</select>";
    }
    var sliderConfigs = [];
    function sliderRow(key, label, def, step, min, max, unit, decimals) {
      var raw = (m[key] === undefined || m[key] === null || m[key] === "") ? def : m[key];
      var val = Number(raw);
      if (!isFinite(val)) val = Number(min) || 0;
      var id = "tm-move-" + key;
      sliderConfigs.push({
        key: key,
        id: id,
        label: label,
        min: min,
        max: max,
        step: step,
        value: val,
        unit: unit || "",
        decimals: decimals || 0,
      });
      if (TM.inspector && TM.inspector.buildBarSliderHTML) {
        return TM.inspector.buildBarSliderHTML({
          rowId: id + "-row",
          id: id,
          label: label,
          min: min,
          max: max,
          step: step,
          value: val,
          unit: unit || "",
          decimals: decimals || 0,
        });
      }
      return '<label class="tm-move-field">' + label +
        ' <input type="number" data-k="' + key + '" value="' + val + '"></label>';
    }

    var dirBtns = ["up", "left", "right", "down"].map(function (d, i) {
      var on = (m.dir || "up") === d;
      var arrow = ["\u2191", "\u2190", "\u2192", "\u2193"][i];
      return '<button type="button" class="tm-dir-btn' + (on ? " active" : "") + '" aria-pressed="' + on + '" aria-label="Move ' + d + '" title="Move ' + d + '" data-d="' + d + '">' + arrow + "</button>";
    }).join("");

    var autoDur = isFinite(Number(state.duration)) && Number(state.duration) > 0 ? Number(state.duration) : 0.6;
    var autoStag = isFinite(Number(state.staggerMs)) && Number(state.staggerMs) >= 0 ? Number(state.staggerMs) : 0;

    row.innerHTML =
      '<div class="tm-move-head">' +
        '<span class="tm-bar-label">Movement</span>' +
        '<div class="tm-move-head-right">' +
          (sides.length > 1 ? pick("side", sides, side) : "") +
          pick("type", [{ v: "none", l: "None" }, { v: "slide", l: "Slide" }, { v: "spring", l: "Spring" }], curType) +
          '<button type="button" class="tm-btn tm-btn-sm tm-move-reset" data-d="reset" title="Reset movement layer">Reset</button>' +
        '</div>' +
      '</div>' +
      (showDir
        ? '<div class="tm-move-grid">' +
            '<div class="tm-move-dirs" role="group" aria-label="Movement direction">' + dirBtns + "</div>" +
            pick("ease", ["cubicOut", "cubicInOut", "expoOut", "backOut", "springOut", "springSnappy", "springBouncy", "springSoft", "elasticOut", "bounceOut", "linear"], m.ease || (showSpring ? "springOut" : "cubicOut")) +
          "</div>"
        : "") +
      '<div class="tm-move-grid">' +
        pick("mask", [
          { v: "none", l: "No Mask" },
          { v: "wipe-right", l: "Wipe Right" },
          { v: "wipe-left", l: "Wipe Left" },
          { v: "wipe-down", l: "Wipe Down" },
          { v: "wipe-up", l: "Wipe Up" },
          { v: "letterbox", l: "Letterbox" },
          { v: "curtain", l: "Curtain" }
        ], curMask) +
        '<label class="tm-move-check"><input type="checkbox" data-k="fade"' + (m.fade ? " checked" : "") + "> Fade</label>" +
      "</div>" +
      '<div class="tm-bar-group tm-move-sliders">' +
        (showDir ? sliderRow("distance", "Dist", 60, 5, -1000, 1000, "px", 0) : "") +
        sliderRow("duration", "Sec", autoDur, 0.05, 0.05, 10, "s", 2) +
        (showSpring ? sliderRow("damping", "Damp", 4.2, 0.2, 1.2, 12, "", 1) + sliderRow("oscillations", "Bounce", 3, 0.5, 1, 8, "", 1) : "") +
        sliderRow("stagger", "Stag", autoStag, 5, 0, 1000, "ms", 0) +
        (showMaskFeather ? sliderRow("maskFeather", "Feather", 0, 1, 0, 100, "%", 0) : "") +
        sliderRow("scale", "Scale", 100, 5, 10, 400, "%", 0) +
        sliderRow("rotate", "Rotate", 0, 1, -360, 360, "\u00B0", 0) +
        sliderRow("blur", "Blur", 0, 1, 0, 200, "px", 0) +
      "</div>";

    function setMoveKey(key, value, skipRender) {
      // Replace immutably so undo/redo snapshots stay isolated.
      var all = state.movement ? JSON.parse(JSON.stringify(state.movement)) : {};
      if (key === "reset") {
        delete all[side];
      } else {
        all[side] = all[side] || {};
        if (value === "" || value === null || value === undefined) {
          delete all[side][key];
        } else {
          all[side][key] = value;
        }
        if (key === "type" && value === "none" && !Object.keys(all[side]).some(function (k) { return k !== "type"; })) {
          delete all[side];
        }
      }
      state.movement = Object.keys(all).length ? all : null;
      var p = findPreset(state.selectedId);
      if (p && TM.preview && TM.preview.playPreset) {
        TM.preview.playPreset(p, currentParams(), undefined, { resetClock: !skipRender });
      }
      if (p) syncTimingPreviewAndWarnings(p);
      if (!skipRender) {
        recordHistorySnapshot(true);
        renderMovement();
      }
    }

    if (TM.inspector && TM.inspector.bindBarSlider) {
      sliderConfigs.forEach(function (cfg) {
        TM.inspector.bindBarSlider({
          id: cfg.id,
          unit: cfg.unit,
          decimals: cfg.decimals,
          onChange: function (val) {
            setMoveKey(cfg.key, val, true);
          },
        });
        var rangeEl = document.getElementById(cfg.id);
        if (rangeEl) {
          rangeEl.addEventListener("change", function () {
            recordHistorySnapshot(true);
          });
        }
        var rdEl = document.getElementById(cfg.id + "-readout");
        if (rdEl) {
          rdEl.addEventListener("change", function () {
            recordHistorySnapshot(true);
          });
        }
      });
    }

    row.onchange = function (e) {
      var target = e.target;
      if (!target || !target.getAttribute) return;
      var k = target.getAttribute("data-k");
      if (!k) return;
      if (k === "side") {
        state.moveSide = target.value;
        renderMovement();
        return;
      }
      setMoveKey(k, target.type === "checkbox" ? target.checked : target.value);
    };
    row.onclick = function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-d]") : null;
      if (!btn) return;
      var d = btn.getAttribute("data-d");
      if (d) setMoveKey(d === "reset" ? "reset" : "dir", d);
    };
  }

  function currentParams(presetOverride) {
    var normScope =
      state.targeting === "letter" ? "character" : state.targeting || "full";
    var p = presetOverride || findPreset(state.selectedId);
    var hostId =
      TM.host.getHostId() === "BROWSER" ? "PPRO" : TM.host.getHostId();
    var be =
      p && TM.pluginAdapters
        ? TM.pluginAdapters.selectBackend(
            p,
            {
              backendPreference: state.backendPreference,
              allowFallback: state.allowFallback,
            },
            hostId,
          )
        : null;
    return {
      scope: normScope,
      pproStrategy: state.pproStrategy,
      mogrtFile: state.mogrtFile,
      backendPreference: state.backendPreference,
      allowFallback: state.allowFallback,
      outPreset: state.outPresetId ? findPreset(state.outPresetId) : null,
      loopPreset: state.loopPresetId ? findPreset(state.loopPresetId) : null,
      resolvedBackend: be ? be.selectedBackend : "native",
      rangeStart: state.rangeStart,
      rangeEnd: state.rangeEnd,
      keyword: state.keyword,
      phase: state.phase,
      duration: state.duration,
      holdDuration: isFinite(Number(state.holdDuration))
        ? Math.max(0, Number(state.holdDuration))
        : 0.4,
      delay: state.delay,
      speed: state.speed,
      staggerMs: state.stagger,
      clipStaggerMs: state.clipStaggerMs || 0,
      order: state.order,
      seed: state.seed,
      intensity: state.intensity,
      distance:
        state.motionDirty && state.motionDirty.distance
          ? state.distance
          : undefined,
      scale: state.scale,
      rotation:
        state.motionDirty && state.motionDirty.rotation
          ? state.rotation
          : undefined,
      tracking: state.tracking,
      overshoot: state.overshoot,
      springStrength: state.springStrength,
      damping: state.damping,
      blurIntensity: state.blurIntensity,
      blurAngle: state.blurAngle,
      baseColor: state.baseColor,
      highlightColor: state.highlightColor,
      flashColor: state.flashColor,
      emphasisWords: state.emphasisWords,
      keywordScalePct: state.keywordScalePct,
      bgWord: state.bgWord,
      bgWordOpacity: state.bgWordOpacity,
      bgWordScale: state.bgWordScale,
      typingSpeed: state.typingSpeed,
      showCursor: state.showCursor,
      scrambleFreq: state.scrambleFreq,
      charPool: state.charPool,
      amplitude: state.amplitude,
      frequency: state.frequency,
      phaseOffset: state.phaseOffset,
      strokeWidth: state.strokeWidth,
      glowIntensity: state.glowIntensity,
      glowRadius: state.glowRadius,
      glowColor: state.glowColor,
      shakeIntensity: state.shakeIntensity,
      shakeFrequency: state.shakeFrequency,
      glitchIntensity: state.glitchIntensity,
      rgbSeparation: state.rgbSeparation,
      captionTimings: state.captionTimings,
      maskDirection: state.maskDirection,
      movement: state.movement ? deepCloneVal(state.movement) : undefined,
      maskBoundaryPct: state.maskBoundaryPct,
      feather: state.feather,
      startColor: state.startColor,
      endColor: state.endColor,
      opacity: state.opacity,
      loopCount: state.loopCount,
      boxColor: state.boxColor,
      boxPadding: state.boxPadding,
      boxRoundness: state.boxRoundness,
      wiggleEnabled: !!state.wiggleEnabled,
      wiggleAmp: state.wiggleAmp,
      wiggleFreq: state.wiggleFreq,
      motionBlurEnabled: !!state.motionBlurEnabled,
      shutterAngle: state.shutterAngle,
      bezier: state.bezier,
      easing: state.ease,
      outEase: state.outEase || "",
      direction: state.motionDirty && state.motionDirty.direction && (familyControl() === "direction" || familyControl() === "tilt") ? state.direction : "",
      axis: familyControl() === "axis" ? state.axis || undefined : undefined,
      rotDirection: familyControl() === "spin" ? state.rotDirection || undefined : undefined,
      authoredDirection: (TM.families && TM.families.getAuthoredDirection)
        ? TM.families.getAuthoredDirection(state.selectedId) || undefined
        : undefined,
      maxWordsPerLine: Math.max(
        0,
        Math.round(Number(state.maxWordsPerLine) || 0),
      ),
      autoWrap: !!state.autoWrap,
      wordHighlightEnabled: !!state.wordHighlightEnabled,
      inDuration: Number(state.inDuration || state.duration) || 0.65,
      outDuration: Number(state.outDuration || state.duration) || 0.65,
      keyframeInterpolation: state.kfInterpolation || "autoBezier",
      keyframeEase: isFinite(Number(state.kfEase)) ? Number(state.kfEase) : 33,
      typography: currentDesignPayload().typography,
      spacing: currentDesignPayload().spacing,
      layout: currentDesignPayload().layout,
      keyframes: currentDesignPayload().keyframes,
    };
  }

  function formatReadout(rId, val) {
    var fn = READOUT_FORMATS[rId];
    return fn ? fn(val) : String(val);
  }

  function updateReadout(rId, val) {
    var rd = document.getElementById(rId + "-readout");
    if (!rd) return;
    var txt = formatReadout(rId, val);
    rd.value = txt;
    rd.textContent = txt;
  }

  function syncTimingPreviewAndWarnings(preset) {
    var titleEl = document.getElementById("tm-selected-title");
    if (titleEl && preset) titleEl.textContent = preset.name;

    var warnEl = document.getElementById("tm-timing-warn");
    if (!preset) return;

    var hostId = TM.host.getHostId();
    var sel = TM.selection.getState();
    var cap = TM.capabilities.validatePresetForHost(
      preset,
      state.targeting,
      hostId,
      {
        pproStrategy: state.pproStrategy,
        mogrtFile: state.mogrtFile,
        backendPreference: state.backendPreference,
        allowFallback: state.allowFallback,
      },
    );
    var messages = [];

    if (hostId !== "BROWSER") {
      if (!cap.executable || (cap.warnings && cap.warnings.length)) {
        messages.push(
          cap.statusLabel +
            ": " +
            (cap.warnings && cap.warnings.length
              ? cap.warnings[0]
              : cap.reason),
        );
      }
    } else if (
      cap.backend &&
      cap.backend.warnings &&
      cap.backend.warnings.length
    ) {
      messages.push(cap.backend.warnings[0]);
    }

    var beReadoutEl = document.getElementById("tm-backend-readout");
    if (beReadoutEl) {
      var beInfo =
        cap.backend ||
        (TM.pluginAdapters
          ? TM.pluginAdapters.selectBackend(
              preset,
              {
                backendPreference: state.backendPreference,
                allowFallback: state.allowFallback,
              },
              hostId === "BROWSER" ? "PPRO" : hostId,
            )
          : null);
      beReadoutEl.textContent = beInfo
        ? "Engine: " + beInfo.backendLabel
        : "Engine: Native Adobe";
    }

    var execIndEl = document.getElementById("tm-exec-indicator");
    if (execIndEl) {
      execIndEl.textContent = cap.executionIndicator || "Preview";
      execIndEl.className =
        "tm-status-badge " +
        (cap.executable
          ? cap.statusKind === "warn"
            ? "req"
            : "verified"
          : "unsupported");
      execIndEl.hidden = hostId === "BROWSER";
      execIndEl.title = cap.reason || "";
    }

    var costEl = document.getElementById("tm-cost-note");
    if (costEl) {
      var costStr = String(
        (cap.backend && cap.backend.performanceCost) ||
          preset.performanceCost ||
          "lightweight",
      ).toUpperCase();
      costEl.textContent = costStr + " · " + cap.statusLabel;
    }

    if (!preset.isAEBuilder && TM.evaluator && sel.clipDurationSec > 0) {
      var txtInp = document.getElementById("tm-preview-text");
      var sample = sel.sourceText || (txtInp && txtInp.value) || "Hello World";
      var normScope =
        state.targeting === "letter" ? "character" : state.targeting || "full";
      var plan =
        (normScope !== "full" || preset.proceduralMode) &&
        TM.evaluator.buildGranularPlan
          ? TM.evaluator.buildGranularPlan(
              preset,
              sample,
              normScope,
              currentParams(),
              sel.clipDurationSec,
            )
          : TM.evaluator.buildPhasePlan(
              preset,
              currentParams(),
              sel.clipDurationSec,
            );
      if (plan.warnings && plan.warnings.length) {
        for (var i = 0; i < plan.warnings.length; i++)
          messages.push(plan.warnings[i]);
      }
    }

    if (warnEl) {
      if (messages.length) {
        warnEl.textContent = messages.join(" ");
        warnEl.hidden = false;
      } else {
        warnEl.textContent = "";
        warnEl.hidden = true;
      }
    }
  }

  function syncContextualControls(preset) {
    if (!preset) return;
    var ctrls = preset.controls || ["duration", "delay", "easing", "intensity"];
    var has = {};
    for (var i = 0; i < ctrls.length; i++) has[ctrls[i]] = true;

    var hostId = TM.host.getHostId();
    var supportedPhases = preset.phases || ["in", "out", "in-out"];
    var normScope =
      state.targeting === "letter" ? "character" : state.targeting || "full";
    var isGranular = normScope !== "full" || !!preset.proceduralMode;
    var easeNorm = TM.easing ? TM.easing.normalizeName(state.ease) : state.ease;
    var showOvershoot = !!has.overshoot || /back/i.test(easeNorm);
    var showSpring = !!has.springStrength || easeNorm === "spring";
    var showBounceStiff =
      showOvershoot ||
      showSpring ||
      /elastic|bounce/i.test(easeNorm) ||
      preset.category === "bounce" ||
      preset.category === "viral" ||
      preset.category === "reels" ||
      isCaptionOrBoxPreset(preset);
    var showBoxCap = isCaptionOrBoxPreset(preset);
    var showBezier = easeNorm === "cubicBezier";
    var showLoopCount = state.phase === "loop" || !!has.loopCount;

    var visMap = {
      "tm-row-dur":
        state.phase !== "in-out" &&
        preset.proceduralMode !== "typewriter" &&
        preset.proceduralMode !== "reverse-typewriter",
      "tm-row-in-dur": state.phase === "in-out",
      "tm-row-out-dur": state.phase === "in-out",
      "tm-row-delay": state.phase !== "loop",
      "tm-row-hold-dur": state.phase === "in-out",
      "tm-row-out-ease": state.phase === "out" || state.phase === "in-out",
      "tm-row-stagger": normScope !== "full",
      "tm-row-bounce": showBounceStiff,
      "tm-row-stiffness": showBounceStiff,
      "tm-caption-box-section": showBoxCap,
      "tm-row-box-color": showBoxCap,
      "tm-row-box-padding": showBoxCap,
      "tm-row-box-roundness": showBoxCap,
      "tm-row-order": normScope !== "full" && (!!has.order || isGranular),
      "tm-row-typing":
        !!has.typingSpeed ||
        preset.proceduralMode === "typewriter" ||
        preset.proceduralMode === "reverse-typewriter",
      "tm-row-scramble":
        !!has.scrambleFreq || preset.proceduralMode === "scramble",
      "tm-row-wave-amp": !!has.amplitude || preset.proceduralMode === "wave",
      "tm-row-wave-freq": !!has.frequency || preset.proceduralMode === "wave",
      "tm-row-caption-colors": !!has.highlightColor || !!has.baseColor,
      "tm-row-stroke-glow": !!has.strokeWidth || !!has.glowIntensity,
      "tm-row-backend": !!(
        preset.pluginStrategies && preset.pluginStrategies.length
      ),
      "tm-backend-readout": !!(
        preset.pluginStrategies && preset.pluginStrategies.length
      ),
      "tm-row-shake": !!has.shakeIntensity || !!has.shakeFrequency,
      "tm-row-glow-fx": !!has.glowRadius || !!has.glowColor,
      "tm-row-kinetic-flash": !!has.kineticFlash || preset.id === "kinetic-flash",
      "tm-row-glitch": !!has.glitchIntensity || !!has.rgbSeparation,
      "tm-row-intensity": true,
      "tm-row-distance": !!has.distance,
      "tm-row-scale": !!has.scale,
      "tm-row-rotation": !!has.rotation,
      "tm-row-tracking": !!has.tracking,
      "tm-row-out-preset": state.phase === "in-out",
      "tm-row-loop-preset":
        state.phase === "in-out" ||
        (state.phase === "in" && supportedPhases.indexOf("loop") === -1),
      "tm-row-blur": !!has.blurIntensity,
      "tm-row-blur-angle": !!has.blurAngle,
      "tm-row-mask-dir": !!has.maskDirection,
      "tm-row-mask-bound": !!has.maskBoundaryPct && hostId !== "AEFT",
      "tm-row-feather": !!has.feather,
      "tm-row-colors": !!has.startColor || !!has.endColor,
      "tm-row-opacity": !!has.opacity,
      "tm-row-overshoot": showOvershoot,
      "tm-row-spring": showSpring,
      "tm-row-damping": showSpring,
      "tm-row-bezier": showBezier,
      "tm-row-loop": showLoopCount,
      "tm-row-ease": true,
      "tm-row-direction": !!has.direction,
      "tm-row-range-inputs": state.targeting === "range",
      "tm-row-keyword-input": state.targeting === "keyword",
      "tm-row-ppro-strategy": hostId !== "AEFT" && normScope !== "full",
    };

    for (var id in visMap) {
      if (Object.prototype.hasOwnProperty.call(visMap, id)) {
        var row = document.getElementById(id);
        if (row) row.hidden = !visMap[id];
      }
    }

    // Hide the whole "Box" accordion when its only section is hidden
    var boxSec = document.getElementById("tm-caption-box-section");
    var boxGroup = boxSec && boxSec.closest && boxSec.closest("details");
    if (boxGroup) boxGroup.hidden = boxSec.hidden;

    var dirSel = document.getElementById("tm-ctrl-dir");
    if (dirSel) dirSel.hidden = true;

    renderMovement();

    // Family Style selector & segmented Direction / Tilt / Spin / Axis controls
    (function syncFamilyControls() {
      var fm = TM.families;
      var fam = fm && fm.getFamilyForPreset ? fm.getFamilyForPreset(preset.id) : null;
      var styleRow = document.getElementById("tm-row-family-style");
      var styleSel = document.getElementById("tm-ctrl-family-style");
      if (styleRow && styleSel && fm && fam) {
        var styleOpts = fm.getVariantOptions(fam);
        if (styleOpts.length > 1) {
          styleRow.hidden = false;
          var curKey = styleSel.getAttribute("data-family-id");
          if (curKey !== fam.familyId) {
            styleSel.setAttribute("data-family-id", fam.familyId);
            var sHtml = "";
            for (var si = 0; si < styleOpts.length; si++) {
              sHtml += '<option value="' + escapeHtml(styleOpts[si].id) + '">' + escapeHtml(styleOpts[si].label) + "</option>";
            }
            styleSel.innerHTML = sHtml;
          }
          var displayStyleId = preset.id;
          var styleFound = false;
          for (var sfi = 0; sfi < styleOpts.length; sfi++) {
            if (styleOpts[sfi].id === displayStyleId) { styleFound = true; break; }
          }
          if (!styleFound && fam.defaultVariantId) displayStyleId = fam.defaultVariantId;
          styleSel.value = displayStyleId;
          if (!styleSel._tmBound) {
            styleSel._tmBound = true;
            styleSel.addEventListener("change", function () {
              var nextP = TM.registry && TM.registry.getById(styleSel.value);
              if (nextP) selectPresetObj(nextP, true);
            });
          }
        } else {
          styleRow.hidden = true;
        }
      } else if (styleRow) {
        styleRow.hidden = true;
      }

      var dirRow = document.getElementById("tm-row-direction");
      var dirLbl = document.getElementById("tm-lbl-direction");
      var dirSeg = document.getElementById("tm-dir-seg");
      if (!dirRow || !dirSeg) return;

      var spec = (fm && fam) ? fm.getControlSpec(fam, preset.id) : { type: has.direction ? "direction" : "none", options: ["up", "down", "left", "right"] };
      var travels = [preset.keyframes && preset.keyframes["in"], preset.keyframes && preset.keyframes.out, preset.tracks]
        .some(function (t) { return !!(t && (t.posX || t.posY)); });
      if (spec.type === "none" || (spec.type === "direction" && (!travels || state.phase === "loop"))) {
        dirRow.hidden = true;
        return;
      }
      var btnDefs = [];
      if (spec.type === "direction") {
        if (dirLbl) dirLbl.textContent = "Direction";
        var allDirBtns = {
          up:    { val: "up",    txt: "\u2191", title: "Move Up" },
          down:  { val: "down",  txt: "\u2193", title: "Move Down" },
          left:  { val: "left",  txt: "\u2190", title: "Move Left" },
          right: { val: "right", txt: "\u2192", title: "Move Right" }
        };
        var opts = spec.options && spec.options.length ? spec.options : ["up", "down", "left", "right"];
        for (var di = 0; di < opts.length; di++) if (allDirBtns[opts[di]]) btnDefs.push(allDirBtns[opts[di]]);
      } else if (spec.type === "tilt") {
        if (dirLbl) dirLbl.textContent = "Tilt";
        btnDefs = [
          { val: "left",  txt: "\u21B6 Left",  title: "Tilt Left" },
          { val: "right", txt: "Right \u21B7", title: "Tilt Right" }
        ];
      } else if (spec.type === "spin") {
        if (dirLbl) dirLbl.textContent = "Spin";
        btnDefs = [
          { val: "cw",  txt: "\u21BB CW",  title: "Clockwise" },
          { val: "ccw", txt: "\u21BA CCW", title: "Counterclockwise" }
        ];
      } else if (spec.type === "axis") {
        if (dirLbl) dirLbl.textContent = "Axis";
        btnDefs = [
          { val: "y", txt: "\u2195 Vert",  title: "Vertical Oscillation" },
          { val: "x", txt: "\u2194 Horiz", title: "Horizontal Oscillation" }
        ];
      } else if (spec.type === "mask-wipe" || spec.type === "scale-mode") {
        dirRow.hidden = true;
        return;
      }

      if (!btnDefs.length) {
        dirRow.hidden = true;
        return;
      }
      dirRow.hidden = false;
      var authoredForPreset = (fm && fm.getAuthoredDirection) ? fm.getAuthoredDirection(preset.id) : null;
      if (dirSeg.getAttribute("data-last-preset") !== preset.id) {
        dirSeg.setAttribute("data-last-preset", preset.id);
        if (authoredForPreset && !(state.motionDirty && state.motionDirty.direction) && (spec.type === "direction" || spec.type === "tilt")) {
          state.direction = authoredForPreset;
        }
      }
      var activeVal = spec.type === "axis"
        ? (state.axis || spec.defaultAxis || "y")
        : spec.type === "spin"
          ? (state.rotDirection || "cw")
          : ((state.motionDirty && state.motionDirty.direction && state.direction) || authoredForPreset || spec.defaultDirection || "up");

      var isCompass = spec.type === "direction" && btnDefs.length === 4;
      if (isCompass) btnDefs.push({ val: "reset", txt: "\u2022", title: "Reset direction" });
      var sig = spec.type + ":" + btnDefs.map(function (b) { return b.val; }).join(",");
      if (dirSeg.getAttribute("data-sig") !== sig) {
        dirSeg.setAttribute("data-sig", sig);
        dirSeg.classList.toggle("tm-compass", isCompass);
        var turn = { up: 0, right: 90, down: 180, left: 270 };
        var bHtml = "";
        for (var bi = 0; bi < btnDefs.length; bi++) {
          var d = btnDefs[bi];
          var face = !isCompass
            ? d.txt
            : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              (d.val === "reset" ? '<circle cx="12" cy="12" r="3" fill="currentColor"/>' : '<path transform="rotate(' + turn[d.val] + ' 12 12)" d="m5 12 7-7 7 7M12 19V5"/>') +
              "</svg>";
          bHtml += '<button type="button" class="tm-dir-btn" data-dir-val="' + d.val + '" title="' + escapeHtml(d.title) + '" aria-label="' + escapeHtml(d.title) + '">' + face + "</button>";
        }
        dirSeg.innerHTML = bHtml;
        var btns = dirSeg.querySelectorAll("button.tm-dir-btn");
        for (var bj = 0; bj < btns.length; bj++) {
          (function (btnEl) {
            btnEl.addEventListener("click", function () {
              var val = btnEl.getAttribute("data-dir-val");
              var curFam = TM.families && TM.families.getFamilyForPreset ? TM.families.getFamilyForPreset(state.selectedId) : null;
              var curSpec = (TM.families && curFam) ? TM.families.getControlSpec(curFam, state.selectedId) : { type: "direction" };
              var isReset = (val === "reset");
              if (isReset) val = curSpec.defaultDirection || "up";
              if (curSpec.type === "axis") {
                state.axis = val;
              } else if (curSpec.type === "spin") {
                state.rotDirection = val;
              } else {
                state.motionDirty = state.motionDirty || {};
                state.motionDirty.direction = !isReset;
                // Switch only between pure directional aliases; never replace a chosen style (e.g. Slow Rise).
                var dMap = (curFam && curFam.directionVariantMap) || {};
                var sIds = (curFam && curFam.styleVariantIds) || [];
                var isAlias = Object.keys(dMap).some(function (k) { return dMap[k] === state.selectedId; });
                var nextId = dMap[val];
                if (isAlias && nextId && !(sIds.indexOf(nextId) !== -1 && sIds.indexOf(state.selectedId) !== -1) && TM.registry && TM.registry.getById(nextId)) {
                  state.selectedId = nextId;
                }
                state.direction = isReset ? ((TM.families && TM.families.getAuthoredDirection(state.selectedId)) || val) : val;
                if (dirSel) dirSel.value = state.direction;
              }
              var shown = curSpec.type === "axis" ? state.axis : curSpec.type === "spin" ? state.rotDirection : state.direction;
              var allB = dirSeg.querySelectorAll("button.tm-dir-btn");
              for (var bk = 0; bk < allB.length; bk++) {
                var act = allB[bk].getAttribute("data-dir-val") === shown;
                allB[bk].classList.toggle("active", act);
                allB[bk].setAttribute("aria-pressed", act ? "true" : "false");
              }
              var activeNow = findPreset(state.selectedId);
              if (activeNow && TM.preview && TM.preview.playPreset) {
                TM.preview.playPreset(activeNow, currentParams(), undefined, { resetClock: true });
              }
              if (activeNow) syncTimingPreviewAndWarnings(activeNow);
              recordHistorySnapshot(true);
            });
          }(btns[bj]));
        }
      }
      var curBtns = dirSeg.querySelectorAll("button.tm-dir-btn");
      for (var ck = 0; ck < curBtns.length; ck++) {
        var isAct = curBtns[ck].getAttribute("data-dir-val") === activeVal;
        curBtns[ck].classList.toggle("active", isAct);
        curBtns[ck].setAttribute("aria-pressed", isAct ? "true" : "false");
      }
      if (dirSel && (spec.type === "direction" || spec.type === "tilt")) {
        dirSel.value = activeVal;
      }
    }());

    var animSettingsSection = document.getElementById(
      "tm-anim-settings-section",
    );
    if (animSettingsSection) {
      var anyAnimVisible =
        showBounceStiff ||
        !!has.blurIntensity ||
        !!has.distance ||
        !!has.scale ||
        !!has.rotation ||
        !!has.tracking ||
        !!has.blurAngle ||
        !!has.feather ||
        !!has.maskDirection ||
        !!has.opacity ||
        !!has.startColor ||
        !!has.endColor ||
        !!has.highlightColor ||
        !!has.baseColor ||
        !!has.strokeWidth ||
        !!has.glowIntensity ||
        !!has.glowRadius ||
        !!has.shakeIntensity ||
        !!has.glitchIntensity ||
        !!has.amplitude ||
        preset.proceduralMode === "typewriter" ||
        preset.proceduralMode === "reverse-typewriter" ||
        preset.proceduralMode === "scramble" ||
        showLoopCount ||
        !!has.intensity ||
        state.phase === "in-out";
      animSettingsSection.hidden = !anyAnimVisible;
    }

    var easeRowEl = document.getElementById("tm-row-ease");
    var easeLabelEl =
      easeRowEl && easeRowEl.querySelector
        ? easeRowEl.querySelector(".tm-bar-label")
        : null;
    if (easeLabelEl) {
      easeLabelEl.textContent = state.phase === "in-out" ? "In Curve" : "Curve";
    }

    var phaseSeg = document.getElementById("tm-phase-seg");
    if (phaseSeg) {
      if (phaseSeg.tagName === "SELECT") {
        var pOpts = phaseSeg.options || [];
        for (var po = 0; po < pOpts.length; po++) {
          var pVal = pOpts[po].value;
          pOpts[po].disabled = pVal === "loop" ? false : supportedPhases.indexOf(pVal) === -1;
        }
        phaseSeg.value = state.phase || "in";
      } else {
        var btns = phaseSeg.querySelectorAll("button");
        for (var b = 0; b < btns.length; b++) {
          var ph = btns[b].getAttribute("data-phase");
          var ok = ph === "loop" ? true : supportedPhases.indexOf(ph) !== -1;
          btns[b].disabled = !ok;
          btns[b].classList.toggle("active", ph === state.phase);
          if (ph === "in-out") btns[b].title = "In & Out";
          else if (ph === "loop" && supportedPhases.indexOf("loop") === -1) {
            btns[b].title = "Repeat animation continuously";
          } else {
            btns[b].removeAttribute("title");
          }
        }
      }
      syncPhaseSegUI();
    }

    syncUnitSegUI();
    syncSpeedSegUI();
    syncCurveGridUI();
    syncOrderSegUI();
    syncTextStyleUI();
    syncAlignAndPosUI();
    syncKeyframesUI();
    syncCaptionsUI();

    var applyBtnEl = document.getElementById("tm-btn-apply");
    var hostNowBtn = TM.host && TM.host.getHostId ? TM.host.getHostId() : "BROWSER";
    var presetAeOnly = !!(
      preset &&
      (preset.aeOnly ||
        preset.isAEBuilder ||
        (preset.hosts && preset.hosts.length === 1 && preset.hosts[0] === "AEFT"))
    );
    if (applyBtnEl) {
      var curSelNow = TM.selection && TM.selection.getState ? TM.selection.getState() : null;
      var inCepNow = !!(TM.host && TM.host.isCEP && TM.host.isCEP());
      if (!inCepNow) {
        applyBtnEl.disabled = true;
        applyBtnEl.title = "Open inside Premiere Pro or After Effects to apply";
      } else if (hostNowBtn === "PPRO" && presetAeOnly) {
        applyBtnEl.disabled = true;
        applyBtnEl.title = "AE only — open After Effects to apply this preset.";
      } else if (curSelNow && !curSelNow.hasSelection) {
        applyBtnEl.disabled = true;
        applyBtnEl.title = "Select a text clip first";
      } else {
        applyBtnEl.disabled = false;
        applyBtnEl.title = "";
      }
    }

    syncTimingPreviewAndWarnings(preset);
  }

  function updateStage() {
    var p = findPreset(state.selectedId);
    if (!p) return;
    TM.preview.playPreset(p, currentParams(), undefined, { resetClock: false });
    syncTimingPreviewAndWarnings(p);
    recordHistorySnapshot();
  }

  function hasAnyTag(preset, candidates) {
    var tags = (preset && preset.tags) || [];
    for (var i = 0; i < candidates.length; i++) {
      if (tags.indexOf(candidates[i]) !== -1) return true;
    }
    return false;
  }

  function matchesCategory(p, favCheck, recentList) {
    if (state.view === "favorites" && !favCheck(p.id)) return false;
    if (state.view === "recent" && recentList.indexOf(p.id) === -1)
      return false;
    var cat = state.category || "all";
    if (cat === "saved") return p.category === "saved";
    if (cat === "all") return true;
    if (cat === "spring") {
      return (
        p.category === "spring" ||
        /spring|elastic|overshoot/i.test(String(p.defaultEasing || "")) ||
        /spring|rubber|subscribe|bounce-stack|ae-box-highlight|3d-tilt/i.test(
          p.id,
        ) ||
        hasAnyTag(p, ["spring"])
      );
    }
    if (cat === "viral") {
      return (
        p.category === "viral" ||
        p.category === "reels" ||
        hasAnyTag(p, ["viral", "reels", "hype"])
      );
    }
    if (cat === "captions") {
      return (
        p.category === "captions" ||
        hasAnyTag(p, ["captions", "word"]) ||
        /box-pop|callout-pop|lower-third|podcast|hormozi|karaoke/.test(p.id)
      );
    }
    if (cat === "slide") {
      return (
        p.category === "slide" ||
        hasAnyTag(p, ["slide", "mask"]) ||
        /slide|swipe|wipe|curtain|letterbox|rise|glide|float|drift|trail|editorial/.test(
          p.id,
        )
      );
    }
    if (cat === "bounce") {
      return (
        p.category === "bounce" ||
        hasAnyTag(p, ["bounce", "impact"]) ||
        /bounce|pop|stomp|slam|hop|squash/.test(p.id)
      );
    }
    if (cat === "light") {
      return (
        p.category === "blur" ||
        hasAnyTag(p, [
          "glow",
          "neon",
          "rays",
          "flicker",
          "highlight",
          "blur",
          "premium",
        ]) ||
        /light|glow|neon|flash|strobe|power|blur|color-flow|gradient-fill/.test(
          p.id,
        )
      );
    }
    if (cat === "particles") {
      return (
        p.category === "glitch" ||
        hasAnyTag(p, ["glitch", "character", "kinetic", "3d"]) ||
        /scramble|decode|glitch|burst|liquid|ink|wave|random-pop|flip|cube|spin|odds/.test(
          p.id,
        )
      );
    }
    if (p.category === cat) return true;
    if (p.tags && p.tags.indexOf(cat) !== -1) return true;
    return false;
  }

  function sortPresetsForView(list, recentList) {
    var copy = list.slice();
    if (state.view === "recent") {
      copy.sort(function (a, b) {
        return recentList.indexOf(a.id) - recentList.indexOf(b.id);
      });
      return copy;
    }
    if (state.category === "all" && !state.query) {
      copy.sort(function (a, b) {
        var ia = FEATURED_ORDER.indexOf(a.id);
        var ib = FEATURED_ORDER.indexOf(b.id);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return 0;
      });
    }
    return copy;
  }

  function renderMorphPanel(grid) {
    var hostId = TM.host && TM.host.getHostId ? TM.host.getHostId() : "BROWSER";
    var isAE = hostId === "AEFT";
    var isPPRO = hostId === "PPRO";
    var card = document.createElement("div");
    card.className = "tm-settings-card tm-morph-card";
    var stylesHtml =
      '<option value="flip">Flip (fold &amp; reopen)</option>' +
      '<option value="squash">Squash (stretch wide)</option>' +
      '<option value="blur">Blur (blur &amp; fade)</option>' +
      '<option value="scramble">Scramble (character offset)</option>' +
      '<option value="weight">Weight (AE 26+ variable font)</option>';

    var html =
      '<div class="tm-section-hd">' +
      '  <span class="tm-section-title">Letter Morph &amp; Swap</span>' +
      '  <span class="tm-status-badge tm-chip-neutral">' +
      (isAE ? "AEFT" : isPPRO ? "PPRO" : "Preview") +
      "</span>" +
      "</div>" +
      '<div class="tm-note-wrap">Each letter animates in turn and swaps from Word A to Word B halfway through. Live panel preview is deferred until verified in After Effects.</div>' +
      '<div class="tm-bar-row"><label class="tm-bar-label" for="tm-morph-style">Style</label><select id="tm-morph-style" class="tm-dark-select">' +
      stylesHtml +
      "</select></div>" +
      '<div class="tm-morph-grid">' +
      '  <label class="tm-io-col"><span class="tm-io-label">Word A</span><input id="tm-morph-word-a" class="tm-input" type="text" value="DESIGN" aria-label="Word A"/></label>' +
      '  <label class="tm-io-col"><span class="tm-io-label">Word B</span><input id="tm-morph-word-b" class="tm-input" type="text" value="MOTION" aria-label="Word B"/></label>' +
      "</div>" +
      '<div class="tm-bar-row"><label class="tm-bar-label" for="tm-morph-font">Font PS</label><input id="tm-morph-font" class="tm-input" type="text" placeholder="Optional PostScript name (required for Weight)" aria-label="Font PostScript name"/></div>' +
      '<div class="tm-morph-timing-row">' +
      '  <label class="tm-io-col"><span class="tm-io-label">Start (s)</span><input id="tm-morph-start" class="tm-input" type="number" min="0" step="0.05" value="0.5"/></label>' +
      '  <label class="tm-io-col"><span class="tm-io-label">Stagger (s)</span><input id="tm-morph-stagger" class="tm-input" type="number" min="0" step="0.01" value="0.08"/></label>' +
      '  <label class="tm-io-col"><span class="tm-io-label">Length (s)</span><input id="tm-morph-length" class="tm-input" type="number" min="0.05" step="0.05" value="0.45"/></label>' +
      "</div>";

    if (isPPRO) {
      html +=
        '<div class="tm-bar-row"><label class="tm-bar-label" for="tm-morph-mogrt-select">MOGRT</label><select id="tm-morph-mogrt-select" class="tm-dark-select"><option value="">Loading exported Morph MOGRTs...</option></select></div>' +
        '<div class="tm-morph-actions">' +
        '  <button type="button" class="tm-btn tm-btn-sm primary" id="tm-btn-morph-import">Import &amp; Set Words</button>' +
        '  <button type="button" class="tm-btn tm-btn-sm" id="tm-btn-morph-set-words">Set Words</button>' +
        "</div>";
    } else {
      html +=
        '<div class="tm-morph-actions">' +
        '  <button type="button" class="tm-btn tm-btn-sm primary" id="tm-btn-morph-create">' +
        (isAE ? "Create &amp; Export MOGRT" : "Create (After Effects)") +
        "</button>" +
        "</div>";
    }
    html += '<div class="tm-note-wrap" id="tm-morph-status"></div>';
    card.innerHTML = html;
    grid.appendChild(card);

    var styleSel = card.querySelector("#tm-morph-style");
    var wordAInp = card.querySelector("#tm-morph-word-a");
    var wordBInp = card.querySelector("#tm-morph-word-b");
    var fontInp = card.querySelector("#tm-morph-font");
    var startInp = card.querySelector("#tm-morph-start");
    var staggerInp = card.querySelector("#tm-morph-stagger");
    var lengthInp = card.querySelector("#tm-morph-length");
    var statEl = card.querySelector("#tm-morph-status");

    function readWords() {
      return {
        "Word A": String((wordAInp && wordAInp.value) || "DESIGN"),
        "Word B": String((wordBInp && wordBInp.value) || "MOTION"),
      };
    }

    var createBtn = card.querySelector("#tm-btn-morph-create");
    if (createBtn) {
      createBtn.addEventListener("click", function () {
        if (!isAE) {
          var msg = "Open in After Effects to create & export a Morph MOGRT.";
          if (statEl) statEl.textContent = msg;
          if (callbacks.onToast) callbacks.onToast(msg, true);
          return;
        }
        var payload = {
          style: styleSel ? styleSel.value : "flip",
          wordA: (wordAInp && wordAInp.value) || "DESIGN",
          wordB: (wordBInp && wordBInp.value) || "MOTION",
          font: (fontInp && fontInp.value) || "",
          timing: {
            start: Number((startInp && startInp.value) || 0.5),
            stagger: Number((staggerInp && staggerInp.value) || 0.08),
            length: Number((lengthInp && lengthInp.value) || 0.45),
          },
          exportMogrt: true,
        };
        TM.host.callHost("ae_buildMorph", payload, function (res) {
          if (!res || !res.ok) {
            var errMsg = (res && res.message) || "Failed to build Morph comp.";
            if (statEl) statEl.textContent = errMsg;
            if (callbacks.onToast) callbacks.onToast(errMsg, true);
            return;
          }
          var okMsg = res.exported
            ? "Created " + res.compName + " and exported Morph MOGRT."
            : "Created " + res.compName + " in After Effects.";
          if (statEl) statEl.textContent = okMsg;
          if (callbacks.onToast) callbacks.onToast(okMsg, false);
        });
      });
    }

    var mogrtSel = card.querySelector("#tm-morph-mogrt-select");
    if (isPPRO && mogrtSel) {
      TM.host.callHost("tmGetLibraryPath", undefined, function (libRes) {
        var list = [];
        if (libRes && libRes.ok && libRes.path && global.cep && global.cep.fs && typeof global.cep.fs.readFile === "function") {
          try {
            var rd = global.cep.fs.readFile(libRes.path + "/index.json");
            if (rd && rd.err === 0 && rd.data) {
              var parsed = JSON.parse(rd.data);
              var allT = (parsed && parsed.templates) || [];
              for (var ti = 0; ti < allT.length; ti++) {
                if (allT[ti] && (allT[ti].category === "morph" || /morph/i.test(String(allT[ti].name || "")))) {
                  list.push(allT[ti]);
                }
              }
            }
          } catch (eRd) {}
        }
        if (!list.length) {
          mogrtSel.innerHTML = '<option value="">No Morph MOGRTs exported yet</option>';
          if (statEl) statEl.textContent = "Export a Morph MOGRT from After Effects first.";
          return;
        }
        var opts = "";
        for (var oi = 0; oi < list.length; oi++) {
          opts += '<option value="' + escapeHtml(list[oi].file) + '">' + escapeHtml(list[oi].name) + "</option>";
        }
        mogrtSel.innerHTML = opts;
      });
    }

    var impBtn = card.querySelector("#tm-btn-morph-import");
    if (impBtn && mogrtSel) {
      impBtn.addEventListener("click", function () {
        var file = mogrtSel.value;
        if (!file) {
          if (callbacks.onToast) callbacks.onToast("Export a Morph MOGRT from After Effects first.", true);
          return;
        }
        TM.host.callHost("tmImportTemplate", { file: file }, function (impRes) {
          if (!impRes || !impRes.ok) {
            var errMsg = (impRes && impRes.message) || "MOGRT import failed.";
            if (statEl) statEl.textContent = errMsg;
            if (callbacks.onToast) callbacks.onToast(errMsg, true);
            return;
          }
          TM.host.callHost("tmSetTemplateParams", { values: readWords() }, function (setRes) {
            var msg =
              setRes && setRes.ok
                ? "Imported " + (impRes.clip || file) + " and set Word A / Word B."
                : "Imported " + (impRes.clip || file) + " — select it on the timeline and click Set Words.";
            if (statEl) statEl.textContent = msg;
            if (callbacks.onToast) callbacks.onToast(msg, false);
          });
        });
      });
    }

    var setWordsBtn = card.querySelector("#tm-btn-morph-set-words");
    if (setWordsBtn) {
      setWordsBtn.addEventListener("click", function () {
        TM.host.callHost("tmSetTemplateParams", { values: readWords() }, function (setRes) {
          var msg =
            setRes && setRes.ok
              ? "Updated Word A / Word B on selected Morph MOGRT."
              : (setRes && setRes.message) || "Select the Morph MOGRT clip first.";
          if (statEl) statEl.textContent = msg;
          if (callbacks.onToast) callbacks.onToast(msg, !(setRes && setRes.ok));
        });
      });
    }
  }

  function renderCards() {
    var grid = document.getElementById("tm-anim-grid");
    if (!grid) return;
    renderBatchToken++;
    var myToken = renderBatchToken;
    if (renderBatchRaf && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(renderBatchRaf);
      renderBatchRaf = null;
    }
    var hostId = TM.host.getHostId();
    var saved = TM.presets.getExtensionSaved();
    var rawAll =
      state.category === "saved"
        ? saved
        : TM.presets.getBuiltInAnimations(hostId).concat(saved);
    var recents = TM.presets.getRecents();
    var all = sortPresetsForView(rawAll, recents);
    var q = state.query.toLowerCase();
    var sampleText = getPreviewSampleText();
    lastSyncedSampleText = sampleText;

    if (TM.preview && TM.preview.stopAllCardGlyphs)
      TM.preview.stopAllCardGlyphs();
    lastRenderedGridSig = computeGridSig();
    grid.innerHTML = "";
    if (state.category === "morph" && document.createElement) {
      renderMorphPanel(grid);
      return;
    }
    if (state.category === "saved" && document.createElement) {
      var ioRow = document.createElement("div");
      ioRow.className = "tm-saved-io-row";
      var ioImp = document.createElement("button");
      ioImp.type = "button";
      ioImp.id = "tm-btn-gallery-import-presets";
      ioImp.className = "tm-btn tm-btn-sm";
      ioImp.textContent = "Import JSON";
      var ioExp = document.createElement("button");
      ioExp.type = "button";
      ioExp.id = "tm-btn-gallery-export-presets";
      ioExp.className = "tm-btn tm-btn-sm";
      ioExp.textContent = "Export JSON";
      var ioFile = document.createElement("input");
      ioFile.type = "file";
      ioFile.id = "tm-gallery-import-presets-file";
      ioFile.accept = ".json,application/json";
      ioFile.hidden = true;
      ioImp.addEventListener("click", function () {
        ioFile.click();
      });
      ioFile.addEventListener("change", function () {
        if (TM.presets && typeof TM.presets.triggerImportFile === "function") {
          TM.presets.triggerImportFile(ioFile, function (res) {
            if (res && res.ok && res.settingsImported) {
              var importedPrefs = loadBrowsePrefs();
              if (importedPrefs.category) state.category = importedPrefs.category;
              if (importedPrefs.targeting) state.targeting = importedPrefs.targeting;
              if (importedPrefs.direction) state.direction = importedPrefs.direction;
              var catSelEl = document.getElementById("tm-cat-select");
              if (catSelEl && importedPrefs.category) catSelEl.value = importedPrefs.category;
              var dirSelEl = document.getElementById("tm-ctrl-dir");
              if (dirSelEl && importedPrefs.direction) dirSelEl.value = importedPrefs.direction;
              syncUnitSegUI();
              syncBrandStylesDropdown();
            }
            renderCards();
            callbacks.onToast(
              res && res.ok
                ? "Imported " +
                    res.imported +
                    " preset(s), " +
                    (res.favoritesImported || 0) +
                    " favorite(s), " +
                    (res.settingsImported || 0) +
                    " setting(s)."
                : (res && res.message) || "Import failed",
              !(res && res.ok),
            );
          });
        }
      });
      ioExp.addEventListener("click", function () {
        TM.presets.exportPresetsToFile(function (out) {
          callbacks.onToast(
            "Exported backup: " +
              out.count +
              " preset(s), " +
              (out.favoritesCount || 0) +
              " favorite(s), " +
              (out.settingsCount || 0) +
              " setting(s).",
          );
        });
      });
      ioRow.appendChild(ioFile);
      ioRow.appendChild(ioImp);
      ioRow.appendChild(ioExp);
      grid.appendChild(ioRow);
    }

    var matched = [];
    var seenFamilies = {};
    var matchedVariantById = {};
    var famMod = TM.families || null;
    for (var i = 0; i < all.length; i++) {
      var cand = all[i];
      var fam = famMod && cand.category !== "saved" && famMod.getFamilyForPreset
        ? famMod.getFamilyForPreset(cand.id)
        : null;
      if (fam) {
        if (seenFamilies[fam.familyId]) continue;
        // Check if query matches the family or ANY of its variants/aliases (fixes galleryHidden search bug)
        var sRes = q ? famMod.matchesSearch(fam, q) : { matched: true, matchedVariantId: fam.defaultVariantId };
        if (!sRes.matched) continue;
        // Resolve the representative preset card for this family
        var repPreset = (TM.registry && TM.registry.getById(fam.defaultVariantId)) || cand;
        if (!matchesCategory(repPreset, TM.presets.isFavorite, recents) && !matchesCategory(cand, TM.presets.isFavorite, recents)) {
          // Also match if ANY favorite/recent belongs to this family
          var anyFavInFam = false;
          for (var fvi = 0; fvi < fam.variantIds.length; fvi++) {
            var vp = TM.registry && TM.registry.getById(fam.variantIds[fvi]);
            if (vp && matchesCategory(vp, TM.presets.isFavorite, recents)) { anyFavInFam = true; break; }
          }
          if (!anyFavInFam) continue;
        }
        seenFamilies[fam.familyId] = true;
        matchedVariantById[repPreset.id] = sRes.matchedVariantId || fam.defaultVariantId;
        matched.push(repPreset);
        continue;
      }
      if (!q && cand.galleryHidden && cand.category !== "saved") continue;
      if (!matchesCategory(cand, TM.presets.isFavorite, recents)) continue;
      if (
        q &&
        cand.name.toLowerCase().indexOf(q) === -1 &&
        (cand.description || "").toLowerCase().indexOf(q) === -1
      )
        continue;
      matched.push(cand);
    }
    var count = matched.length;
    var cursor = 0;

    function appendBatch(batchLimit) {
      var end = Math.min(matched.length, cursor + batchLimit);
      for (; cursor < end; cursor++) {
        var p = matched[cursor];
        var cardFam = famMod && p.category !== "saved" && famMod.getFamilyForPreset
          ? famMod.getFamilyForPreset(p.id)
          : null;
        var displayName = cardFam ? cardFam.label : p.name;
        var targetSelectId = matchedVariantById[p.id] || p.id;
        var activeFam = famMod && famMod.getFamilyForPreset ? famMod.getFamilyForPreset(state.selectedId) : null;
        var isActive = p.id === state.selectedId || (!!cardFam && !!activeFam && cardFam.familyId === activeFam.familyId);
        var isFav = TM.presets.isFavorite(p.id);
        if (!isFav && cardFam) {
          for (var chkFav = 0; chkFav < cardFam.variantIds.length; chkFav++) {
            if (TM.presets.isFavorite(cardFam.variantIds[chkFav])) { isFav = true; break; }
          }
        }
      var isAeOnly = !!(
        p.aeOnly ||
        p.isAEBuilder ||
        (p.hosts && p.hosts.length === 1 && p.hosts[0] === "AEFT")
      );
      var cap = TM.capabilities.validatePresetForHost(
        p,
        state.targeting,
        hostId,
        {
          backendPreference: state.backendPreference,
          allowFallback: state.allowFallback,
        },
      );

      var card = document.createElement("div");
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", isActive ? "0" : "-1");
      var isUnavail = hostId !== "BROWSER" && !cap.executable;
      card.className =
        "tm-anim-card" +
        (isActive ? " active" : "") +
        (isAeOnly && hostId === "PPRO" ? " is-ae-only" : "") +
        (isUnavail ? " is-unavailable" : "");
      if (isAeOnly && hostId === "PPRO") {
        card.setAttribute("aria-disabled", "true");
      }
      card.setAttribute("data-id", p.id);
      if (cardFam) card.setAttribute("data-family-id", cardFam.familyId);
      if (targetSelectId && targetSelectId !== p.id) card.setAttribute("data-matched-variant", targetSelectId);
      var approxNote =
        cap.backend && cap.backend.fallbackQuality === "Partial Approximation"
          ? cap.backend.fallbackReason || cap.reason || "Approximation"
          : "";
      var requiresPlugin =
        !isAeOnly &&
        p.pluginStrategies &&
        p.pluginStrategies.length > 0 &&
        (!p.nativeFallback || p.nativeFallback.supported === false);
      var firstSuite = requiresPlugin ? p.pluginStrategies[0].suite : "";
      var pluginNeedLabel = requiresPlugin
        ? firstSuite === "sapphire"
          ? "Needs Sapphire"
          : firstSuite === "continuum"
            ? "Needs Continuum"
            : "Needs Plugin"
        : "";
      card.title =
        p.name +
        (isAeOnly ? " (AE only)" : "") +
        (pluginNeedLabel ? " (" + pluginNeedLabel + ")" : "") +
        (isUnavail && cap.reason ? " — Unavailable: " + cap.reason : "") +
        (approxNote ? " — Approx: " + approxNote : p.description ? " — " + p.description : "");

      var tagLabel = isAeOnly ? "AE only" : pluginNeedLabel;
      var tagHtml = tagLabel
        ? '<span class="tm-card-host-tag' +
          (isAeOnly ? " is-ae-only" : requiresPlugin ? " is-plugin-req" : "") +
          '">' +
          escapeHtml(tagLabel) +
          "</span>"
        : "";
      var availDot = "";
      if (isUnavail && !isAeOnly) {
        availDot =
          '<span class="tm-card-avail" title="' +
          escapeHtml(cap.reason || "Unavailable in current host") +
          '">N/A</span>';
      } else if (hostId !== "BROWSER" && cap.statusKind === "warn") {
        availDot =
          '<span class="tm-card-avail subtle" title="' +
          escapeHtml(cap.reason || "Approximate") +
          '">Approx</span>';
      }
      if (tagHtml || availDot) {
        card.className += " has-badges";
      }

      var miniMeta = getCardPreviewMeta(p);
      var glyphClasses =
        "tm-card-glyph" + (miniMeta.cls ? " " + miniMeta.cls : "");
      card.innerHTML =
        '<div class="tm-card-thumb">' +
        '<span class="' +
        glyphClasses +
        '">' +
        buildCardGlyphInnerHtml(p, sampleText) +
        "</span>" +
        "</div>" +
        '<div class="tm-card-meta">' +
        '<span class="tm-card-name">' +
        escapeHtml(displayName) +
        "</span>" +
        "</div>" +
        (tagHtml || availDot
          ? '<span class="tm-card-tags">' + tagHtml + availDot + "</span>"
          : "") +
        '<div class="tm-card-row-actions"></div>';

      var rowActions = card.querySelector(".tm-card-row-actions");
      var delBtn = null;
      if (p.category === "saved") {
        delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "tm-card-del";
        delBtn.setAttribute("tabindex", "-1");
        delBtn.title = "Delete saved preset";
        delBtn.setAttribute("aria-label", "Delete saved preset " + p.name);
        delBtn.innerHTML = "&times;";
        rowActions.appendChild(delBtn);
      }

      var favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "tm-card-fav" + (isFav ? " active" : "");
      favBtn.setAttribute("tabindex", "-1");
      favBtn.title = isFav ? "Remove from Favorites" : "Add to Favorites";
      favBtn.setAttribute("aria-label", "Favorite " + p.name);
      favBtn.setAttribute("aria-pressed", isFav ? "true" : "false");
      favBtn.innerHTML = isFav ? "&#9733;" : "&#9734;";
      rowActions.appendChild(favBtn);

      (function (preset, cardEl, favEl, delEl) {
        var glyph = cardEl.querySelector(".tm-card-glyph");
        if (glyph && TM.preview && TM.preview.renderCardGlyphPoster) {
          TM.preview.renderCardGlyphPoster(glyph, preset);
        }
        cardEl.addEventListener("mouseenter", function () {
          TM.preview.playCardGlyph(glyph, preset, {
            scope: state.targeting,
            speed: state.speed,
          });
        });
        cardEl.addEventListener("mouseleave", function () {
          TM.preview.stopCardGlyph(glyph, preset);
        });
        cardEl.addEventListener("focus", function () {
          TM.preview.playCardGlyph(glyph, preset, {
            scope: state.targeting,
            speed: state.speed,
          });
        });
        cardEl.addEventListener("blur", function () {
          TM.preview.stopCardGlyph(glyph, preset);
        });
        favEl.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var gEl = document.getElementById("tm-anim-grid");
          var prevTop = gEl && typeof gEl.scrollTop === "number" ? gEl.scrollTop : 0;
          TM.presets.toggleFavorite(preset.id);
          renderCards();
          if (gEl && typeof gEl.scrollTop === "number") gEl.scrollTop = prevTop;
        });
        if (delEl) {
          delEl.addEventListener("click", function (ev) {
            ev.stopPropagation();
            TM.presets.deleteExtensionPreset(preset.id);
            if (state.selectedId === preset.id) {
              var allBuilt = TM.presets.getBuiltInAnimations(
                TM.host.getHostId(),
              );
              if (allBuilt && allBuilt.length)
                state.selectedId = allBuilt[0].id;
            }
            renderCards();
            callbacks.onToast('Deleted "' + preset.name + '".');
          });
        }
        cardEl.addEventListener("click", function (ev) {
          if (ev.target === favEl || (delEl && ev.target === delEl)) return;
          if (TM.preview && TM.preview.setPaused) TM.preview.setPaused(false);
          var matchedVarId = cardEl.getAttribute("data-matched-variant");
          var pickPreset = (matchedVarId && TM.registry && TM.registry.getById(matchedVarId)) || preset;
          selectPresetObj(pickPreset, true);
        });
        cardEl.addEventListener("keydown", function (ev) {
          if (ev.target !== cardEl) return;
          var tgTag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
          if (tgTag === "INPUT" || tgTag === "TEXTAREA" || tgTag === "SELECT" || (ev.target && ev.target.isContentEditable)) return;
          var key = ev.key;
          if ((key === "f" || key === "F") && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
            ev.preventDefault();
            var fgEl = document.getElementById("tm-anim-grid");
            var fPrevTop = fgEl && typeof fgEl.scrollTop === "number" ? fgEl.scrollTop : 0;
            var fId = preset.id;
            TM.presets.toggleFavorite(fId);
            pendingFocusPresetId = fId;
            renderCards();
            if (fgEl && typeof fgEl.scrollTop === "number") fgEl.scrollTop = fPrevTop;
            return;
          }
          if (key === "Enter") {
            ev.preventDefault();
            if (TM.preview && TM.preview.setPaused) TM.preview.setPaused(false);
            selectPresetObj(preset, true);
            if (ev.ctrlKey || ev.metaKey) {
              var applyBtn = document.getElementById("tm-btn-apply");
              if (applyBtn && !applyBtn.disabled && typeof applyBtn.click === "function") {
                applyBtn.click();
              }
            }
            return;
          }
          if (key === " ") {
            ev.preventDefault();
            if (state.selectedId === preset.id) {
              if (TM.preview && typeof TM.preview.togglePlay === "function") {
                TM.preview.togglePlay();
              }
            } else {
              if (TM.preview && TM.preview.setPaused) TM.preview.setPaused(false);
              selectPresetObj(preset, true);
            }
            return;
          }
          if (
            key === "ArrowRight" ||
            key === "ArrowLeft" ||
            key === "ArrowDown" ||
            key === "ArrowUp" ||
            key === "Home" ||
            key === "End"
          ) {
            var parentGrid = document.getElementById("tm-anim-grid");
            if (!parentGrid || !parentGrid.children) return;
            var cards = [];
            for (var ci = 0; ci < parentGrid.children.length; ci++) {
              var ch = parentGrid.children[ci];
              if (ch && ch.getAttribute && ch.getAttribute("data-id")) {
                cards.push(ch);
              }
            }
            var curIdx = cards.indexOf(cardEl);
            if (curIdx === -1 || !cards.length) return;
            ev.preventDefault();
            var cols = 1;
            if (cards.length > 1 && cards[0].offsetTop !== undefined) {
              var firstTop = cards[0].offsetTop;
              var sameRow = 0;
              for (var rci = 0; rci < cards.length; rci++) {
                if (cards[rci].offsetTop === firstTop) sameRow++;
                else break;
              }
              if (sameRow > 1) cols = sameRow;
            }
            var nextIdx = curIdx;
            if (key === "ArrowRight") nextIdx = Math.min(cards.length - 1, curIdx + 1);
            else if (key === "ArrowLeft") nextIdx = Math.max(0, curIdx - 1);
            else if (key === "ArrowDown") nextIdx = Math.min(cards.length - 1, curIdx + cols);
            else if (key === "ArrowUp") nextIdx = Math.max(0, curIdx - cols);
            else if (key === "Home") nextIdx = 0;
            else if (key === "End") nextIdx = cards.length - 1;
            var targetCard = cards[nextIdx];
            if (targetCard && targetCard !== cardEl) {
              for (var ti = 0; ti < cards.length; ti++) {
                cards[ti].setAttribute("tabindex", cards[ti] === targetCard ? "0" : "-1");
              }
              if (typeof targetCard.focus === "function") targetCard.focus();
              var nextPreset = findPreset(targetCard.getAttribute("data-id"));
              if (nextPreset) {
                if (TM.preview && TM.preview.setPaused) TM.preview.setPaused(false);
                selectPresetObj(nextPreset, true);
              }
            }
          }
        });
      })(p, card, favBtn, delBtn);

      grid.appendChild(card);
      }
    }

    if (count === 0) {
      var emptyMsg = document.createElement("div");
      emptyMsg.className = "tm-empty";
      emptyMsg.style.gridColumn = "1/-1";
      if (state.category === "saved" && !state.query) {
        emptyMsg.textContent = "Star a preset to keep it here";
      } else {
        emptyMsg.textContent = "No results ";
        if (state.query || state.category !== "all") {
          var clearBtn = document.createElement("button");
          clearBtn.type = "button";
          clearBtn.className = "tm-btn tm-btn-sm";
          clearBtn.id = "tm-btn-empty-clear";
          clearBtn.textContent = "Clear search";
          clearBtn.style.marginTop = "8px";
          clearBtn.addEventListener("click", function () {
            state.query = "";
            state.searchOpen = false;
            var sInp = document.getElementById("tm-anim-search");
            if (sInp) sInp.value = "";
            var sClose = document.getElementById("tm-btn-search-close");
            if (sClose) sClose.hidden = true;
            renderCards();
            if (sInp && typeof sInp.focus === "function") sInp.focus();
          });
          if (typeof document.createElement === "function") {
            var br = document.createElement("br");
            emptyMsg.appendChild(br);
          }
          emptyMsg.appendChild(clearBtn);
        }
      }
      grid.appendChild(emptyMsg);
      animPerfMark("tm:gallery-first-batch");
      animPerfMark("tm:gallery-complete");
      return;
    }

    function applyRovingTabAndPendingFocus() {
      if (!grid || !grid.children) return;
      var gCards = [];
      var activeC = null;
      var zeroC = null;
      var focusC = null;
      for (var gi = 0; gi < grid.children.length; gi++) {
        var gc = grid.children[gi];
        var gid = gc && gc.getAttribute ? gc.getAttribute("data-id") : null;
        if (!gid) continue;
        gCards.push(gc);
        var isCardActive = (gc.classList && typeof gc.classList.contains === "function")
          ? gc.classList.contains("active")
          : /(?:^|\s)active(?:\s|$)/.test(gc.className || "");
        if (isCardActive) activeC = gc;
        if (gc.getAttribute("tabindex") === "0") zeroC = gc;
        if (pendingFocusPresetId && gid === pendingFocusPresetId) focusC = gc;
      }
      if (!gCards.length) return;
      var tabStop = focusC || activeC || zeroC || gCards[0];
      for (var gj = 0; gj < gCards.length; gj++) {
        gCards[gj].setAttribute("tabindex", gCards[gj] === tabStop ? "0" : "-1");
      }
      if (focusC) {
        pendingFocusPresetId = null;
        if (typeof focusC.focus === "function") {
          try { focusC.focus(); } catch (eFf) {}
        }
      }
    }

    if (progressiveRenderEnabled && matched.length > GALLERY_FIRST_BATCH) {
      appendBatch(GALLERY_FIRST_BATCH);
      applyRovingTabAndPendingFocus();
      animPerfMark("tm:gallery-first-batch");
      var pumpRemaining = function () {
        renderBatchRaf = null;
        if (myToken !== renderBatchToken) return;
        appendBatch(GALLERY_CHUNK_SIZE);
        applyRovingTabAndPendingFocus();
        if (cursor < matched.length) {
          if (typeof global.requestAnimationFrame === "function") {
            renderBatchRaf = global.requestAnimationFrame(pumpRemaining);
          } else {
            global.setTimeout(pumpRemaining, 0);
          }
        } else {
          animPerfMark("tm:gallery-complete");
        }
      };
      if (typeof global.requestAnimationFrame === "function") {
        renderBatchRaf = global.requestAnimationFrame(pumpRemaining);
      } else {
        global.setTimeout(pumpRemaining, 0);
      }
    } else {
      appendBatch(matched.length);
      applyRovingTabAndPendingFocus();
      animPerfMark("tm:gallery-first-batch");
      animPerfMark("tm:gallery-complete");
    }
  }

  function syncActiveCardInGrid(preset) {
    var grid = document.getElementById("tm-anim-grid");
    if (!grid || !grid.children || !grid.children.length) return false;
    var found = false;
    if (TM.preview && TM.preview.stopAllCardGlyphs)
      TM.preview.stopAllCardGlyphs();
    for (var i = 0; i < grid.children.length; i++) {
      var card = grid.children[i];
      var match = !!(
        card &&
        card.getAttribute &&
        card.getAttribute("data-id") === preset.id
      );
      if (card.classList) card.classList.toggle("active", match);
      if (card && card.setAttribute && card.getAttribute && card.getAttribute("data-id")) {
        card.setAttribute("tabindex", match ? "0" : "-1");
      }
      if (match) {
        found = true;
      }
    }
    if (!found) {
      for (var k = 0; k < grid.children.length; k++) {
        var first = grid.children[k];
        if (first && first.getAttribute && first.getAttribute("data-id")) {
          first.setAttribute("tabindex", "0");
          break;
        }
      }
    }
    return found;
  }

  function selectPresetObj(preset, preserveGrid) {
    if (!preset) return;
    state.selectedId = preset.id;
    if (TM.ui && TM.ui.sfx && typeof TM.ui.sfx.onPresetSelected === "function") {
      TM.ui.sfx.onPresetSelected(preset.id);
    }
    state.duration = preset.defaultDuration || preset.duration || 0.6;
    state.inDuration = state.duration;
    state.outDuration = state.duration;
    state.ease = TM.easing
      ? TM.easing.normalizeName(
          preset.defaultEasing || preset.ease || "cubicOut",
        )
      : preset.defaultEasing || preset.ease || "cubicOut";
    state.outEase = preset.defaultOutEasing || "";
    var phases = preset.phases || ["in", "out", "in-out"];
    if (preset.savedConfig && preset.savedConfig.phase) {
      state.phase = preset.savedConfig.phase;
    } else if (state.phase !== "loop" && phases.indexOf(state.phase) === -1) {
      state.phase = preset.defaultPhase || phases[0] || "in";
    }

    var tr =
      preset.keyframes && state.phase === "loop" && preset.keyframes.loop
        ? preset.keyframes.loop
        : (preset.keyframes &&
            (preset.keyframes["in"] ||
              preset.keyframes.loop ||
              preset.keyframes.out)) ||
          preset.tracks ||
          {};
    state.motionDirty = { distance: false, rotation: false, direction: false };
    state.axis = undefined;
    state.rotDirection = undefined;
    state.movement = null;
    state.distance = maxAbsTrack(tr.posY || tr.posX, 48);
    state.rotation = maxAbsTrack(
      tr.rotation,
      (preset.proceduralDefaults && preset.proceduralDefaults.rotJitterDeg) ||
        12,
    );
    state.wordHighlightEnabled = preset.proceduralMode === "active-word";
    state.scale = 100;
    state.blurIntensity = maxAbsTrack(
      tr.blur || tr.dirBlurLength || tr.radialBlur,
      24,
    );
    state.blurAngle =
      tr.dirBlurAngle && tr.dirBlurAngle.length
        ? Math.round(tr.dirBlurAngle[0].v)
        : 90;
    state.feather =
      preset.channelDefaults && isFinite(preset.channelDefaults.feather)
        ? Number(preset.channelDefaults.feather)
        : 0;
    state.maskDirection = "center";
    state.opacity =
      preset.proceduralDefaults &&
      preset.proceduralDefaults.inactiveOpacity !== undefined
        ? preset.proceduralDefaults.inactiveOpacity
        : 100;
    state.order = preset.defaultOrder || "forward";
    state.stagger = Math.round(
      (state.targeting === "word" || state.targeting === "line"
        ? preset.defaultWordStagger || 0.09
        : preset.defaultStagger || 0.035) * 1000,
    );
    if (
      preset.scopes &&
      preset.scopes.length &&
      preset.scopes.indexOf(
        state.targeting === "letter" ? "character" : state.targeting,
      ) === -1
    ) {
      var prefScope = preset.scopes[0];
      state.targeting = prefScope === "character" ? "letter" : prefScope;
    }
    if (preset.proceduralDefaults) {
      var pd = preset.proceduralDefaults;
      if (pd.baseColor) state.baseColor = pd.baseColor;
      if (pd.highlightColor) state.highlightColor = pd.highlightColor;
      if (pd.flashColor) state.flashColor = pd.flashColor;
      if (pd.emphasisWords !== undefined) state.emphasisWords = pd.emphasisWords;
      if (pd.keywordScalePct !== undefined) state.keywordScalePct = pd.keywordScalePct;
      if (pd.bgWord !== undefined) state.bgWord = pd.bgWord;
      if (pd.bgWordOpacity !== undefined) state.bgWordOpacity = pd.bgWordOpacity;
      if (pd.bgWordScale !== undefined) state.bgWordScale = pd.bgWordScale;
      if (pd.typingSpeed) state.typingSpeed = pd.typingSpeed;
      if (pd.amplitude) state.amplitude = pd.amplitude;
      if (pd.frequency) state.frequency = pd.frequency;
      if (pd.phaseOffset) state.phaseOffset = pd.phaseOffset;
      if (pd.strokeWidth !== undefined) state.strokeWidth = pd.strokeWidth;
      if (pd.glowIntensity !== undefined)
        state.glowIntensity = pd.glowIntensity;
      if (pd.seed) state.seed = pd.seed;
    }
    if (tr.color && tr.color.length >= 2) {
      state.startColor = String(tr.color[0].v || "#2563EB");
      state.endColor = String(tr.color[tr.color.length - 1].v || "#FFFFFF");
    }
    if (tr.glowColor && tr.glowColor.length) {
      state.glowColor = String(tr.glowColor[0].v || "#38BDF8");
    }
    state.glowRadius = maxAbsTrack(tr.glowRadius, 18);
    state.shakeIntensity = maxAbsTrack(tr.shakeIntensity, 100);
    state.shakeFrequency =
      tr.shakeFrequency && tr.shakeFrequency.length
        ? Math.round(tr.shakeFrequency[0].v)
        : 18;
    state.glitchIntensity = maxAbsTrack(tr.glitchIntensity, 95);
    state.rgbSeparation = maxAbsTrack(tr.rgbSeparation, 85);
    state.bouncePct = Math.max(
      0,
      Math.min(200, Math.round(((state.overshoot - 0.5) / 1.2) * 100)),
    );
    state.stiffnessPct = Math.max(
      0,
      Math.min(200, Math.round(((state.springStrength - 60) / 140) * 100)),
    );
    if (isCaptionOrBoxPreset(preset)) {
      state.boxColor =
        preset.id === "hormozi-pop" || preset.id === "karaoke-glow"
          ? state.highlightColor || "#FFD400"
          : "#2B82F6";
    }

    if (preset.savedConfig) {
      var sc = preset.savedConfig;
      state.movement = sc.movement ? deepCloneVal(sc.movement) : null;
      state.axis = sc.axis;
      state.rotDirection = sc.rotDirection;
      if (sc.direction) {
        state.direction = sc.direction;
        state.motionDirty.direction = true;
      }
      if (sc.scope)
        state.targeting = sc.scope === "character" ? "letter" : sc.scope;
      if (sc.staggerMs !== undefined) state.stagger = Number(sc.staggerMs);
      if (sc.delay !== undefined) state.delay = Number(sc.delay);
      if (sc.holdDuration !== undefined)
        state.holdDuration = Number(sc.holdDuration);
      if (sc.outEase !== undefined) state.outEase = String(sc.outEase || "");
      if (sc.easing) {
        state.ease = TM.easing
          ? TM.easing.normalizeName(sc.easing)
          : sc.easing;
      }
      if (sc.duration !== undefined) {
        state.duration = Number(sc.duration);
        if (!sc.keyframes || sc.keyframes.inDuration === undefined) {
          state.inDuration = state.duration;
        }
      }
      if (sc.outPresetId !== undefined)
        state.outPresetId = sc.outPresetId || "";
      if (sc.loopPresetId !== undefined)
        state.loopPresetId = sc.loopPresetId || "";
      if (sc.backendPreference) state.backendPreference = sc.backendPreference;
      if (sc.allowFallback !== undefined)
        state.allowFallback = !!sc.allowFallback;
      if (sc.bouncePct !== undefined) state.bouncePct = Number(sc.bouncePct);
      if (sc.stiffnessPct !== undefined)
        state.stiffnessPct = Number(sc.stiffnessPct);
      if (sc.boxColor) state.boxColor = sc.boxColor;
      if (sc.boxPadding !== undefined) state.boxPadding = Number(sc.boxPadding);
      if (sc.boxRoundness !== undefined)
        state.boxRoundness = Number(sc.boxRoundness);
      if (sc.wiggleEnabled !== undefined)
        state.wiggleEnabled = !!sc.wiggleEnabled;
      if (sc.wiggleAmp !== undefined) state.wiggleAmp = Number(sc.wiggleAmp);
      if (sc.wiggleFreq !== undefined) state.wiggleFreq = Number(sc.wiggleFreq);
      if (sc.motionBlurEnabled !== undefined)
        state.motionBlurEnabled = !!sc.motionBlurEnabled;
      if (sc.shutterAngle !== undefined)
        state.shutterAngle = Number(sc.shutterAngle);
      if (sc.typography) {
        if (sc.typography.fontFamily !== undefined)
          state.fontFamily = sc.typography.fontFamily;
        if (sc.typography.fontPs !== undefined)
          state.fontPs = sc.typography.fontPs;
        if (sc.typography.fontPath !== undefined)
          state.fontPath = sc.typography.fontPath;
        if (sc.typography.fontSize !== undefined)
          state.fontSize = Number(sc.typography.fontSize);
        if (sc.typography.bold !== undefined)
          state.textBold = !!sc.typography.bold;
        if (sc.typography.italic !== undefined)
          state.textItalic = !!sc.typography.italic;
        if (sc.typography.underline !== undefined)
          state.textUnderline = !!sc.typography.underline;
        if (sc.typography.underlineMode)
          state.underlineMode = sc.typography.underlineMode;
        if (sc.typography.underlineThickness !== undefined)
          state.underlineThickness = Number(sc.typography.underlineThickness);
        if (sc.typography.strikethrough !== undefined)
          state.textStrikethrough = !!sc.typography.strikethrough;
        if (sc.typography.textCase !== undefined) {
          state.textCase = String(sc.typography.textCase || "original");
          state.textAllCaps = state.textCase === "uppercase";
        } else if (sc.typography.allCaps !== undefined) {
          state.textAllCaps = !!sc.typography.allCaps;
          state.textCase = state.textAllCaps ? "uppercase" : "original";
        }
        if (sc.typography.color) state.textColor = sc.typography.color;
        state.textCssColor = sc.typography.cssColor || state.textColor;
        if (sc.typography.strokeEnabled !== undefined)
          state.strokeEnabled = !!sc.typography.strokeEnabled;
        if (sc.typography.strokeWidth !== undefined)
          state.textStrokeWidth = Number(sc.typography.strokeWidth);
        if (sc.typography.strokeColor)
          state.textStrokeColor = sc.typography.strokeColor;
        if (sc.typography.shadowEnabled !== undefined)
          state.shadowEnabled = !!sc.typography.shadowEnabled;
        if (sc.typography.shadowOpacity !== undefined)
          state.shadowOpacity = Number(sc.typography.shadowOpacity);
        if (sc.typography.shadowDistance !== undefined)
          state.shadowDistance = Number(sc.typography.shadowDistance);
        if (sc.typography.shadowSoftness !== undefined)
          state.shadowSoftness = Number(sc.typography.shadowSoftness);
        if (sc.typography.shadowColor)
          state.shadowColor = sc.typography.shadowColor;
      }
      if (sc.spacing) {
        if (sc.spacing.lineHeight !== undefined)
          state.lineHeight = Number(sc.spacing.lineHeight);
        if (sc.spacing.wordGap !== undefined)
          state.wordGap = Number(sc.spacing.wordGap);
        if (sc.spacing.letterGap !== undefined)
          state.letterGap = Number(sc.spacing.letterGap);
      }
      if (sc.layout) {
        if (sc.layout.alignment) state.textAlign = sc.layout.alignment;
        if (sc.layout.anchorPreset) state.posAnchor = sc.layout.anchorPreset;
        if (sc.layout.posX !== undefined) state.posX = Number(sc.layout.posX);
        if (sc.layout.posY !== undefined) state.posY = Number(sc.layout.posY);
        if (sc.layout.maxWordsPerLine !== undefined)
          state.maxWordsPerLine = Math.max(
            0,
            Math.round(Number(sc.layout.maxWordsPerLine) || 0),
          );
        if (sc.layout.autoWrap !== undefined)
          state.autoWrap = !!sc.layout.autoWrap;
        if (sc.layout.wordHighlightEnabled !== undefined)
          state.wordHighlightEnabled = !!sc.layout.wordHighlightEnabled;
        if (sc.layout.explicitPosition !== undefined)
          state.explicitPosition = !!sc.layout.explicitPosition;
        if (sc.layout.syncToClip !== undefined)
          state.syncLayoutToClip = !!sc.layout.syncToClip;
      }
      if (sc.keyframes) {
        if (sc.keyframes.interpolation)
          state.kfInterpolation = sc.keyframes.interpolation;
        if (sc.keyframes.inDuration !== undefined) {
          state.inDuration = Number(sc.keyframes.inDuration);
          state.duration = state.inDuration;
        }
        if (sc.keyframes.outDuration !== undefined)
          state.outDuration = Number(sc.keyframes.outDuration);
        if (sc.keyframes.easeInfluence !== undefined)
          state.kfEase = Number(sc.keyframes.easeInfluence);
      }
      if (sc.colors) {
        if (sc.colors.startColor) state.startColor = sc.colors.startColor;
        if (sc.colors.endColor) state.endColor = sc.colors.endColor;
        if (sc.colors.glowColor) state.glowColor = sc.colors.glowColor;
        if (sc.colors.baseColor) state.baseColor = sc.colors.baseColor;
        if (sc.colors.highlightColor)
          state.highlightColor = sc.colors.highlightColor;
      }
    }

    TM.presets.markRecent(preset.id);
    syncControlInputs();
    syncContextualControls(preset);
    if (!preserveGrid || !syncActiveCardInGrid(preset)) {
      renderCards();
    }
    updateStage();
  }

  function maxAbsTrack(pts, fallback) {
    if (!pts || !pts.length) return fallback;
    var mx = 0;
    for (var i = 0; i < pts.length; i++) mx = Math.max(mx, Math.abs(pts[i].v));
    return mx > 0 ? Math.round(mx) : fallback;
  }

  function syncPair(rId, nId, val) {
    if (
      TM.inspector &&
      typeof TM.inspector.syncBarSlider === "function" &&
      document.getElementById(rId + "-fill")
    ) {
      TM.inspector.syncBarSlider(rId, val, READOUT_FORMATS[rId]);
      updateReadout(rId, val);
      return;
    }
    var r = document.getElementById(rId);
    var n = document.getElementById(nId);
    if (r) {
      r.value = val;
      if (n) n.value = val;
      if (TM.inspector && TM.inspector.paintRange) TM.inspector.paintRange(r);
      updateReadout(rId, val);
    }
  }

  function syncControlInputs() {
    syncPair("tm-ctrl-dur", "tm-ctrl-dur-num", state.duration);
    syncPair("tm-ctrl-delay", "tm-ctrl-delay-num", state.delay);
    syncPair("tm-ctrl-hold-dur", null, state.holdDuration);
    syncPair("tm-ctrl-speed", "tm-ctrl-speed-num", state.speed);
    syncPair(
      "tm-ctrl-stagger",
      "tm-ctrl-stagger-num",
      Number((Number(state.stagger || 0) / 1000).toFixed(3)),
    );
    syncPair("tm-ctrl-font-size", null, state.fontSize);
    syncPair("tm-ctrl-underline-thick", null, state.underlineThickness);
    syncPair("tm-ctrl-line-height", null, state.lineHeight);
    syncPair("tm-ctrl-word-gap", null, state.wordGap);
    syncPair("tm-ctrl-letter-gap", null, state.letterGap);
    syncPair("tm-ctrl-pos-x", null, state.posX);
    syncPair("tm-ctrl-pos-y", null, state.posY);
    syncPair("tm-ctrl-max-words", null, state.maxWordsPerLine);
    syncPair("tm-ctrl-in-dur", null, state.inDuration);
    syncPair("tm-ctrl-out-dur", null, state.outDuration);
    syncPair("tm-ctrl-kf-ease", null, state.kfEase);
    var ffSel = document.getElementById("tm-ctrl-font-family");
    if (ffSel) {
      var targetVal = state.fontFamily || "system";
      ffSel.value = targetVal;
      if (ffSel.value !== targetVal) ffSel.value = "system";
    }
    syncPair("tm-ctrl-bounce", null, state.bouncePct);
    syncPair("tm-ctrl-stiffness", null, state.stiffnessPct);
    syncPair("tm-ctrl-box-padding", null, state.boxPadding);
    syncPair("tm-ctrl-box-roundness", null, state.boxRoundness);
    syncPair("tm-ctrl-wiggle-amp", null, state.wiggleAmp);
    syncPair("tm-ctrl-wiggle-freq", null, state.wiggleFreq);
    syncPair("tm-ctrl-shutter-angle", null, state.shutterAngle);
    syncPair("tm-ctrl-intensity", "tm-ctrl-intensity-num", state.intensity);
    syncPair("tm-ctrl-distance", "tm-ctrl-distance-num", state.distance);
    syncPair("tm-ctrl-scale", "tm-ctrl-scale-num", state.scale);
    syncPair("tm-ctrl-rotation", "tm-ctrl-rotation-num", state.rotation);
    syncPair("tm-ctrl-tracking", "tm-ctrl-tracking-num", state.tracking);
    var inSel = document.getElementById("tm-ctrl-in-preset");
    if (inSel) inSel.value = state.selectedId || "";
    var outSel = document.getElementById("tm-ctrl-out-preset");
    if (outSel) outSel.value = state.outPresetId || "";
    var loopSel = document.getElementById("tm-ctrl-loop-preset");
    if (loopSel) loopSel.value = state.loopPresetId || "";
    syncPair("tm-ctrl-blur", "tm-ctrl-blur-num", state.blurIntensity);
    syncPair("tm-ctrl-blur-angle", "tm-ctrl-blur-angle-num", state.blurAngle);
    syncPair(
      "tm-ctrl-mask-bound",
      "tm-ctrl-mask-bound-num",
      state.maskBoundaryPct,
    );
    syncPair("tm-ctrl-feather", "tm-ctrl-feather-num", state.feather);
    syncPair("tm-ctrl-opacity", "tm-ctrl-opacity-num", state.opacity);
    syncPair("tm-ctrl-typing", null, state.typingSpeed);
    syncPair("tm-ctrl-amp", null, state.amplitude);
    syncPair("tm-ctrl-freq", null, state.frequency);
    syncPair("tm-ctrl-phase-off", null, state.phaseOffset);
    syncPair("tm-ctrl-stroke-w", null, state.strokeWidth);
    syncPair("tm-ctrl-text-stroke-w", null, state.textStrokeWidth);
    syncPair("tm-ctrl-shadow-opacity", null, state.shadowOpacity);
    syncPair("tm-ctrl-shadow-distance", null, state.shadowDistance);
    syncPair("tm-ctrl-shadow-softness", null, state.shadowSoftness);
    var stColEl = document.getElementById("tm-ctrl-text-stroke-color");
    var stColTxt = document.getElementById("tm-ctrl-text-stroke-color-text");
    var parsedStCol = parseAnyCssColor(state.textStrokeColor, "#000000");
    if (stColEl) stColEl.value = parsedStCol.hex;
    if (stColTxt) stColTxt.value = String(state.textStrokeColor || "#000000");
    var shColEl = document.getElementById("tm-ctrl-shadow-color");
    var shColTxt = document.getElementById("tm-ctrl-shadow-color-text");
    var parsedShCol = parseAnyCssColor(state.shadowColor, "#000000");
    if (shColEl) shColEl.value = parsedShCol.hex;
    if (shColTxt) shColTxt.value = String(state.shadowColor || "#000000");
    var strokeToggle = document.getElementById("tm-toggle-stroke");
    var shadowToggle = document.getElementById("tm-toggle-shadow");
    if (strokeToggle) strokeToggle.checked = !!state.strokeEnabled;
    if (shadowToggle) shadowToggle.checked = !!state.shadowEnabled;
    syncPair("tm-ctrl-glow", null, state.glowIntensity);
    syncPair("tm-ctrl-glow-rad", null, state.glowRadius);
    syncPair("tm-ctrl-shake-int", null, state.shakeIntensity);
    syncPair("tm-ctrl-shake-freq", null, state.shakeFrequency);
    syncPair("tm-ctrl-glitch-int", null, state.glitchIntensity);
    syncPair("tm-ctrl-rgb-sep", null, state.rgbSeparation);
    var glowColEl = document.getElementById("tm-ctrl-glow-color");
    var glowColTxt = document.getElementById("tm-ctrl-glow-color-text");
    var parsedGlow = parseAnyCssColor(state.glowColor, "#38BDF8");
    if (glowColEl) glowColEl.value = parsedGlow.hex;
    if (glowColTxt) glowColTxt.value = String(state.glowColor || "#38BDF8");
    var boxColEl = document.getElementById("tm-ctrl-box-color");
    var boxHexEl = document.getElementById("tm-ctrl-box-color-hex");
    var parsedBox = parseAnyCssColor(state.boxColor, "#2B82F6");
    if (boxColEl) boxColEl.value = parsedBox.hex;
    if (boxHexEl) boxHexEl.value = String(state.boxColor || "#2B82F6");
    var wigToggle = document.getElementById("tm-toggle-wiggle");
    var mbToggle = document.getElementById("tm-toggle-motionblur");
    if (wigToggle) wigToggle.checked = !!state.wiggleEnabled;
    if (mbToggle) mbToggle.checked = !!state.motionBlurEnabled;
    var beSel = document.getElementById("tm-ctrl-backend");
    if (beSel) beSel.value = state.backendPreference;
    var fbChk = document.getElementById("tm-ctrl-fallback");
    if (fbChk) fbChk.checked = !!state.allowFallback;
    syncPair("tm-ctrl-overshoot", "tm-ctrl-overshoot-num", state.overshoot);
    syncPair("tm-ctrl-spring", "tm-ctrl-spring-num", state.springStrength);
    syncPair("tm-ctrl-damping", "tm-ctrl-damping-num", state.damping);
    syncPair("tm-ctrl-loop", "tm-ctrl-loop-num", state.loopCount);

    var orderS = document.getElementById("tm-ctrl-order");
    var seedEl = document.getElementById("tm-ctrl-seed");
    var easeS = document.getElementById("tm-ctrl-ease");
    var outEaseS = document.getElementById("tm-ctrl-out-ease");
    var dirS = document.getElementById("tm-ctrl-dir");
    var maskDirS = document.getElementById("tm-ctrl-mask-dir");
    var startColEl = document.getElementById("tm-ctrl-start-color");
    var startColTxt = document.getElementById("tm-ctrl-start-color-text");
    var endColEl = document.getElementById("tm-ctrl-end-color");
    var endColTxt = document.getElementById("tm-ctrl-end-color-text");
    var baseColEl = document.getElementById("tm-ctrl-base-color");
    var baseColTxt = document.getElementById("tm-ctrl-base-color-text");
    var hlColEl = document.getElementById("tm-ctrl-hl-color");
    var hlColTxt = document.getElementById("tm-ctrl-hl-color-text");
    var curChk = document.getElementById("tm-ctrl-cursor");
    var tcIn = document.getElementById("tm-preview-color");
    var tcHex = document.getElementById("tm-preview-color-hex");
    var parsedTxt = parseAnyCssColor(
      state.textCssColor || state.textColor,
      "#FFFFFF",
    );
    if (tcIn) tcIn.value = parsedTxt.hex;
    if (tcHex) tcHex.value = state.textCssColor || parsedTxt.hex;
    if (TM.preview && typeof TM.preview.setTextColor === "function") {
      TM.preview.setTextColor(
        state.textCssColor || state.textColor || "#FFFFFF",
      );
    }
    var scrFreq = document.getElementById("tm-ctrl-scramble-freq");
    var poolEl = document.getElementById("tm-ctrl-charpool");
    var bezEl = document.getElementById("tm-ctrl-bezier");
    if (orderS) orderS.value = state.order;
    if (seedEl) seedEl.value = state.seed;
    if (easeS) easeS.value = state.ease;
    if (outEaseS) outEaseS.value = state.outEase || "";
    if (dirS) dirS.value = state.direction;
    if (maskDirS) maskDirS.value = state.maskDirection;
    if (startColEl)
      startColEl.value = parseAnyCssColor(state.startColor, "#2563EB").hex;
    if (startColTxt) startColTxt.value = String(state.startColor || "#2563EB");
    if (endColEl)
      endColEl.value = parseAnyCssColor(state.endColor, "#FFFFFF").hex;
    if (endColTxt) endColTxt.value = String(state.endColor || "#FFFFFF");
    if (baseColEl)
      baseColEl.value = parseAnyCssColor(state.baseColor, "#FFFFFF").hex;
    if (baseColTxt) baseColTxt.value = String(state.baseColor || "#FFFFFF");
    if (hlColEl)
      hlColEl.value = parseAnyCssColor(state.highlightColor, "#FFD400").hex;
    if (hlColTxt) hlColTxt.value = String(state.highlightColor || "#FFD400");
    if (curChk) curChk.checked = !!state.showCursor;
    if (scrFreq) scrFreq.value = state.scrambleFreq;
    if (poolEl) poolEl.value = state.charPool;
    if (bezEl) bezEl.value = state.bezier.join(", ");

    syncCurveGridUI();
    syncOrderSegUI();
    syncPhaseSegUI();
    syncUnitSegUI();
    syncSpeedSegUI();
    syncTextStyleUI();
    syncAlignAndPosUI();
    syncKeyframesUI();
    syncCaptionsUI();

    var advBtnsSync =
      typeof document !== "undefined" && document.querySelectorAll
        ? document.querySelectorAll("#tm-adv-target-seg button")
        : [];
    for (var ab = 0; ab < advBtnsSync.length; ab++) {
      advBtnsSync[ab].classList.toggle(
        "active",
        advBtnsSync[ab].getAttribute("data-target") === state.targeting,
      );
    }
  }

  function scheduleStageUpdate() {
    if (paramDebounce) global.clearTimeout(paramDebounce);
    paramDebounce = global.setTimeout(updateStage, 18);
  }

  function bindBarControl(id, key, opts) {
    opts = opts || {};
    if (!TM.inspector || typeof TM.inspector.bindBarSlider !== "function")
      return;
    TM.inspector.bindBarSlider({
      id: id,
      format: READOUT_FORMATS[id],
      onChange: function (val) {
        if (typeof opts.toState === "function") {
          state[key] = opts.toState(val);
        } else {
          state[key] = val;
        }
        if (typeof opts.afterChange === "function") opts.afterChange(val);
        if (key === "distance" || key === "rotation") {
          state.motionDirty = state.motionDirty || {};
          state.motionDirty[key] = true;
        }
        if (key === "speed") syncSpeedSegUI();
        if (!opts.designOnly) scheduleStageUpdate();
      },
    });
  }

  function bindRangePair(rId, nId, key) {
    var r = document.getElementById(rId);
    if (!r) return;
    if (document.getElementById(rId + "-fill")) {
      bindBarControl(rId, key);
      return;
    }
    var n = document.getElementById(nId);
    var rd = document.getElementById(rId + "-readout");
    if (!n) return;
    TM.inspector.paintRange(r);
    updateReadout(rId, state[key]);
    r.addEventListener("input", function () {
      state[key] = Number(r.value);
      if (key === "distance" || key === "rotation") {
        state.motionDirty = state.motionDirty || {};
        state.motionDirty[key] = true;
      }
      n.value = r.value;
      TM.inspector.paintRange(r);
      updateReadout(rId, state[key]);
      if (key === "speed") syncSpeedSegUI();
      scheduleStageUpdate();
    });
    n.addEventListener("input", function () {
      var v = Number(n.value);
      if (isFinite(v)) {
        state[key] = v;
        if (key === "distance" || key === "rotation") {
          state.motionDirty = state.motionDirty || {};
          state.motionDirty[key] = true;
        }
        r.value = String(Math.max(Number(r.min), Math.min(Number(r.max), v)));
        TM.inspector.paintRange(r);
        updateReadout(rId, v);
        if (key === "speed") syncSpeedSegUI();
        scheduleStageUpdate();
      }
    });
    if (rd) {
      rd.addEventListener("click", function () {
        rd.hidden = true;
        n.hidden = false;
        if (typeof n.focus === "function") n.focus();
        if (typeof n.select === "function") n.select();
      });
      n.addEventListener("blur", function () {
        n.hidden = true;
        rd.hidden = false;
        updateReadout(rId, state[key]);
      });
      n.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === "Escape") n.blur();
      });
    }
  }

  function populateFontSelect(query, srcFilter) {
    var sel = document.getElementById("tm-font-select");
    if (!sel) return;
    var fonts = global.TM_SYSTEM_FONTS || [];
    var q = String(query || "").toLowerCase();
    sel.innerHTML = "";
    var added = 0;
    for (var i = 0; i < fonts.length && added < 220; i++) {
      var f = fonts[i];
      if (srcFilter && srcFilter !== "all" && f[3] !== srcFilter) continue;
      var label = f[0] + " — " + f[1] + (f[3] === "u" ? " [User]" : "");
      if (q && label.toLowerCase().indexOf(q) === -1) continue;
      var opt = document.createElement("option");
      opt.value = f[2];
      opt.setAttribute("data-idx", String(i));
      opt.textContent = label;
      sel.appendChild(opt);
      added++;
    }
    if (added === 0) {
      var none = document.createElement("option");
      none.textContent = "No matching fonts";
      sel.appendChild(none);
    }
  }

  function buildFontFamilyOptionsHTML() {
    var html =
      '<option value="system" data-ps="Arial-BoldMT" data-path="">System Sans-Serif</option>';
    var fonts = global.TM_SYSTEM_FONTS || [];
    var seen = {};
    for (var i = 0; i < fonts.length; i++) {
      var f = fonts[i];
      if (!f || !f[0]) continue;
      var fam = String(f[0]);
      var existing = seen[fam];
      var isPreferredStyle = /^(Regular|Medium|SemiBold|Bold)$/i.test(
        String(f[1] || ""),
      );
      if (!existing || (isPreferredStyle && !existing.pref)) {
        seen[fam] = { entry: f, pref: isPreferredStyle };
      }
    }
    var famNames = Object.keys(seen).sort();
    for (var j = 0; j < famNames.length; j++) {
      var item = seen[famNames[j]].entry;
      var tag = item[3] === "u" ? " ★" : "";
      html +=
        '<option value="' +
        escapeHtml(item[0]) +
        '" data-ps="' +
        escapeHtml(item[2] || item[0]) +
        '" data-path="' +
        escapeHtml(item[4] || "") +
        '">' +
        escapeHtml(item[0] + tag) +
        "</option>";
    }
    return html;
  }

  function applyFontPreview(entry) {
    if (!entry) return;
    state.fontPs = entry[2];
    if (!loadedFontStyle) {
      loadedFontStyle = document.createElement("style");
      document.head.appendChild(loadedFontStyle);
    }
    var fam = "TMStudioFont_" + entry[2].replace(/[^a-zA-Z0-9_]/g, "");
    var url = "file:///" + entry[4].replace(/^\/+/, "").replace(/\\/g, "/");
    loadedFontStyle.textContent =
      '@font-face{font-family:"' +
      fam +
      '";src:url("' +
      url +
      '");} ' +
      '#tm-preview-copy,.tm-card-glyph{font-family:"' +
      fam +
      '","Segoe UI",sans-serif;}';
    var info = document.getElementById("tm-font-info");
    if (info)
      info.textContent =
        (entry[3] === "u" ? "[Downloaded] " : "[System] ") +
        entry[0] +
        " (" +
        entry[2] +
        ")";
  }

  function barSliderRow(rowId, label, rId, min, max, step, val) {
    return TM.inspector.buildBarSliderHTML({
      rowId: rowId,
      id: rId,
      label: label,
      min: min,
      max: max,
      step: step,
      value: val,
      format: READOUT_FORMATS[rId],
    });
  }

  function rangeRow(id, label, rId, nId, min, max, step, val) {
    return (
      '<div class="tm-form-row" id="' +
      id +
      '">' +
      '<span class="tm-label">' +
      label +
      "</span>" +
      '<input id="' +
      rId +
      '" class="tm-range" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      val +
      '"/>' +
      '<span class="tm-val-readout" id="' +
      rId +
      '-readout" title="Click to edit exact value">' +
      escapeHtml(formatReadout(rId, val)) +
      "</span>" +
      '<input id="' +
      nId +
      '" class="tm-num tm-num-inline" type="number" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      val +
      '" hidden/>' +
      "</div>"
    );
  }

  function buildHTML(part) {
    var hostId = TM.host.getHostId();
    var caps = TM.capabilities.get(hostId);
    var isPproHost = hostId === "PPRO";
    var ulTitle = isPproHost
      ? "Underline (AE / Preview only)"
      : "Underline (mode/thickness preview-only in AE)";
    var mbBadge = isPproHost
      ? ' <span class="tm-row-meta">(AE/Preview)</span>'
      : "";
    var strokeBadge = isPproHost
      ? ' <span class="tm-row-meta">(AE/Preview)</span>'
      : "";
    var textColorLabel = isPproHost ? "Text Color*" : "Text Color";
    var textColorTitle = isPproHost
      ? "Text Color is AE / Preview / MOGRT only in Premiere Pro"
      : "Text Color";
    var hlBadge = isPproHost
      ? ' <span class="tm-row-meta">(AE/Preview)</span>'
      : "";
    var hlTitle = isPproHost
      ? "Active Word Highlight color (Preview & After Effects native; Premiere Whole Graphic is single fill color)"
      : "Highlight active word during playback";

    var catOptsHtml = "";
    for (var i = 0; i < CATEGORIES.length; i++) {
      var c = CATEGORIES[i];
      catOptsHtml +=
        '<option value="' +
        c.id +
        '"' +
        (c.id === state.category ? " selected" : "") +
        ">" +
        escapeHtml(c.label) +
        "</option>";
    }

    var galleryMarkup = "";
    if (part !== "inspector") {
      galleryMarkup =
        '  <div class="tm-compact-toolbar" id="tm-compact-toolbar">' +
        '    <div class="tm-dd-wrap tm-dd-phase" id="tm-phase-wrap">' +
        '      <label class="tm-dd-ext-label" for="tm-phase-trigger">Phase</label>' +
        '      <button type="button" id="tm-phase-trigger" class="tm-dd-trigger" data-tm-select="tm-phase-seg" aria-haspopup="listbox" aria-expanded="false" aria-label="Phase" title="Animation phase">' +
        '        <span class="tm-dd-val">In</span>' +
        '        <svg class="tm-dd-chev" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>' +
        "      </button>" +
        '      <select id="tm-phase-seg" class="tm-dark-select tm-compact-select tm-seg-dir tm-dd-native" aria-hidden="true" tabindex="-1">' +
        '        <option value="in" data-short="In">In</option>' +
        '        <option value="out" data-short="Out">Out</option>' +
        '        <option value="in-out" data-short="In &amp; Out">In &amp; Out</option>' +
        '        <option value="loop" data-short="Loop">Loop</option>' +
        "      </select>" +
        "    </div>" +
        '    <div class="tm-dd-wrap tm-dd-unit" id="tm-target-wrap">' +
        '      <label class="tm-dd-ext-label" for="tm-target-trigger">Unit</label>' +
        '      <button type="button" id="tm-target-trigger" class="tm-dd-trigger" data-tm-select="tm-target-seg" aria-haspopup="listbox" aria-expanded="false" aria-label="Unit" title="Animation text unit">' +
        '        <span class="tm-dd-val">Full text</span>' +
        '        <svg class="tm-dd-chev" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>' +
        "      </button>" +
        '      <select id="tm-target-seg" class="tm-dark-select tm-compact-select tm-seg-unit tm-dd-native" aria-hidden="true" tabindex="-1">' +
        '        <option value="full" data-short="Full text">Full text</option>' +
        '        <option value="letter" data-short="Letter">Letter</option>' +
        '        <option value="word" data-short="Word">Word</option>' +
        '        <option value="line" data-short="Line">Line</option>' +
        "      </select>" +
        "    </div>" +
        '    <div class="tm-dd-wrap tm-dd-speed" id="tm-speed-wrap">' +
        '      <label class="tm-dd-ext-label" for="tm-speed-trigger">Speed</label>' +
        '      <button type="button" id="tm-speed-trigger" class="tm-dd-trigger" data-tm-select="tm-speed-seg" aria-haspopup="listbox" aria-expanded="false" aria-label="Speed" title="Animation speed">' +
        '        <span class="tm-dd-val">1\u00d7</span>' +
        '        <svg class="tm-dd-chev" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>' +
        "      </button>" +
        '      <select id="tm-speed-seg" class="tm-dark-select tm-compact-select tm-seg-speed tm-dd-native" aria-hidden="true" tabindex="-1">' +
        '        <option value="0.6" data-short="0.6\u00d7">0.6\u00d7</option>' +
        '        <option value="1" data-short="1\u00d7" selected>1\u00d7</option>' +
        '        <option value="1.5" data-short="1.5\u00d7">1.5\u00d7</option>' +
        "      </select>" +
        "    </div>" +
        "  </div>" +
        '<div id="tm-gallery-view" class="tm-gallery-view">' +
        '  <div class="tm-filter-customize-row" id="tm-filter-row">' +
        '    <div class="tm-inline-search-box" id="tm-inline-search-box">' +
        '      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '        <circle cx="7" cy="7" r="4.5" />' +
        '        <path d="M10.5 10.5L13.5 13.5" />' +
        "      </svg>" +
        '      <input id="tm-anim-search" class="tm-inline-search-input" type="text" placeholder="Search" aria-label="Search animations" />' +
        '      <button type="button" class="tm-search-clear-btn" id="tm-btn-search-close" title="Clear search" aria-label="Clear search" hidden>&times;</button>' +
        "    </div>" +
        '    <select id="tm-cat-select" class="tm-dark-select tm-cat-select" aria-label="Preset category">' +
        catOptsHtml +
        "</select>" +
        '    <button type="button" class="tm-customize-btn" id="tm-btn-customize" title="Customize animation parameters">' +
        '      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '        <path d="M2.5 4h1.5M7 4h6.5M2.5 8h6.5M12 8h1.5M2.5 12h3M8.5 12h5" />' +
        '        <circle cx="5.5" cy="4" r="1.5" />' +
        '        <circle cx="10.5" cy="8" r="1.5" />' +
        '        <circle cx="7" cy="12" r="1.5" />' +
        "      </svg>" +
        "      <span>Edit</span>" +
        "    </button>" +
        "  </div>" +
        '  <div class="tm-card-grid" id="tm-anim-grid"></div>' +
        "</div>";
      if (part === "gallery") return galleryMarkup;
    }

    var easeOpts = (TM.easing && TM.easing.UI_OPTIONS) || [
      { id: "expoOut", label: "Exponential Out" },
    ];
    var easeHtml = "";
    var outEaseHtml = '<option value="">Same as In Curve</option>';
    for (var e = 0; e < easeOpts.length; e++) {
      easeHtml +=
        '<option value="' +
        easeOpts[e].id +
        '"' +
        (easeOpts[e].id === state.ease ? " selected" : "") +
        ">" +
        escapeHtml(easeOpts[e].label) +
        "</option>";
      outEaseHtml +=
        '<option value="' +
        easeOpts[e].id +
        '"' +
        (easeOpts[e].id === state.outEase ? " selected" : "") +
        ">" +
        escapeHtml(easeOpts[e].label) +
        "</option>";
    }

    var curvePillsHtml = "";
    for (var ci = 0; ci < CURVE_PILLS.length; ci++) {
      var cp = CURVE_PILLS[ci];
      curvePillsHtml +=
        "" +
        '<button type="button" class="tm-curve-pill" data-ease="' +
        cp.id +
        '" aria-pressed="false">' +
        '  <svg width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '    <path d="' +
        cp.path +
        '" />' +
        "  </svg>" +
        "  <span>" +
        escapeHtml(cp.label) +
        "</span>" +
        "</button>";
    }

    var allBuilt = TM.presets.getBuiltInAnimations(hostId);
    var inOpts = "";
    var outOpts = '<option value="">Mirror Current (Auto Out)</option>';
    var loopOpts = '<option value="">None (Hold Static)</option>';
    for (var oi = 0; oi < allBuilt.length; oi++) {
      var bp = allBuilt[oi];
      if (!bp.isAEBuilder && (!bp.phases || bp.phases.indexOf("in") !== -1 || bp.phases.indexOf("in-out") !== -1)) {
        inOpts +=
          '<option value="' +
          escapeHtml(bp.id) +
          '">' +
          escapeHtml(bp.name) +
          "</option>";
      }
      if (bp.phases && bp.phases.indexOf("out") !== -1 && !bp.isAEBuilder) {
        outOpts +=
          '<option value="' +
          escapeHtml(bp.id) +
          '">' +
          escapeHtml(bp.name) +
          "</option>";
      }
      if (bp.phases && bp.phases.indexOf("loop") !== -1 && !bp.isAEBuilder) {
        loopOpts +=
          '<option value="' +
          escapeHtml(bp.id) +
          '">' +
          escapeHtml(bp.name) +
          "</option>";
      }
    }

    return (
      (part === "inspector" ? "" : galleryMarkup) +
      '<div id="tm-customize-view" class="tm-customize-view" hidden>' +
      '  <div class="tm-inspector-subhd">' +
      '    <div class="tm-inspector-subhd-left">' +
      '      <button type="button" class="tm-back-btn" id="tm-btn-back-gallery" title="Back to Animations" aria-label="Back to Animations"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 3L4.5 6l3 3"/></svg><span>In Animations</span></button>' +
      '      <div class="tm-hist-pair">' +
      '        <button type="button" class="tm-icon-ctrl-btn" id="tm-btn-cust-undo" title="Undo (Ctrl+Z)" aria-label="Undo parameter change" disabled><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5h6a3.5 3.5 0 0 1 0 7H8"/><path d="M6 4L3.5 6.5 6 9"/></svg></button>' +
      '        <button type="button" class="tm-icon-ctrl-btn" id="tm-btn-cust-redo" title="Redo (Ctrl+Y)" aria-label="Redo parameter change" disabled><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 6.5h-6a3.5 3.5 0 0 0 0 7H8"/><path d="M10 4l2.5 2.5L10 9"/></svg></button>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-inspector-subhd-right">' +
      '      <button type="button" class="tm-btn-save-inline" id="tm-btn-cust-save">+ Save</button>' +
      '      <button type="button" class="tm-btn-reset-danger" id="tm-btn-cust-reset" title="Reset all Motion, Style, and Layout settings to defaults"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8a4.5 4.5 0 1 0 1.35-3.2L3.25 6.2"/><path d="M3.2 3.2v3h3"/></svg><span>Reset</span></button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-inline-save-box" id="tm-inline-save-box" hidden>' +
      '    <input id="tm-save-preset-name" class="tm-input" type="text" placeholder="Preset name..." aria-label="Custom preset name"/>' +
      '    <button type="button" class="tm-btn primary tm-btn-sm" id="tm-btn-confirm-save">Save</button>' +
      '    <button type="button" class="tm-btn tm-btn-sm" id="tm-btn-cancel-save" title="Cancel save" aria-label="Cancel save">&times;</button>' +
      "  </div>" +
      '  <div class="tm-cust-tabs" id="tm-cust-tabs" role="tablist" aria-label="Customize inspector sections">' +
      '    <button type="button" id="tm-cust-tab-motion" class="active" data-cust-tab="motion" role="tab" aria-selected="true">Motion</button>' +
      '    <button type="button" id="tm-cust-tab-style" data-cust-tab="style" role="tab" aria-selected="false">Style</button>' +
      '    <button type="button" id="tm-cust-tab-layout" data-cust-tab="layout" role="tab" aria-selected="false">Layout</button>' +
      '    <button type="button" id="tm-cust-tab-sfx" data-cust-tab="sfx" role="tab" aria-selected="false" title="Audio &amp; Sound Effects">SFX</button>' +
      "  </div>" +
      '  <div class="tm-customize-scroll" id="tm-customize-scroll">' +
      '  <div class="tm-cust-pane" id="tm-cust-pane-motion">' +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Preset</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-inspector-preset-meta">' +
      '    <span class="tm-preset-heading" id="tm-selected-title">Soft Blur</span>' +
      '    <div class="tm-controls-badges"><span id="tm-exec-indicator" class="tm-status-badge disk" hidden>Preview</span></div>' +
      "  </div>" +
      '  <div id="tm-timing-warn" class="tm-warn-banner" hidden></div>' +
      '  <div id="tm-anim-settings-section">' +
      '    <div class="tm-settings-card" id="tm-anim-settings-card">' +
      '    <div class="tm-bar-row" id="tm-row-family-style" hidden><span class="tm-bar-label">Style</span><select id="tm-ctrl-family-style" class="tm-dark-select" aria-label="Animation Style"></select></div>' +
      '    <div class="tm-bar-row" id="tm-row-direction"><span class="tm-bar-label" id="tm-lbl-direction">Direction</span><div class="tm-dir-seg" id="tm-dir-seg" role="group" aria-label="Direction"></div><select id="tm-ctrl-dir" class="tm-dark-select tm-sr-only" hidden><option value="up">Up</option><option value="down">Down</option><option value="left">Left</option><option value="right">Right</option></select></div>' +
      '    <div class="tm-move" id="tm-row-movement"></div>' +
      barSliderRow(
        "tm-row-bounce",
        "Bounce",
        "tm-ctrl-bounce",
        0,
        200,
        2,
        state.bouncePct,
      ) +
      barSliderRow(
        "tm-row-stiffness",
        "Stiffness",
        "tm-ctrl-stiffness",
        0,
        200,
        2,
        state.stiffnessPct,
      ) +
      barSliderRow(
        "tm-row-blur",
        "Blur",
        "tm-ctrl-blur",
        0,
        200,
        1,
        state.blurIntensity,
      ) +
      barSliderRow(
        "tm-row-distance",
        "Distance",
        "tm-ctrl-distance",
        0,
        1600,
        4,
        state.distance,
      ) +
      barSliderRow(
        "tm-row-scale",
        "Scale",
        "tm-ctrl-scale",
        10,
        300,
        5,
        state.scale,
      ) +
      barSliderRow(
        "tm-row-rotation",
        "Rotation",
        "tm-ctrl-rotation",
        -720,
        720,
        2,
        state.rotation,
      ) +
      barSliderRow(
        "tm-row-tracking",
        "Tracking",
        "tm-ctrl-tracking",
        -100,
        300,
        5,
        state.tracking,
      ) +
      barSliderRow(
        "tm-row-blur-angle",
        "Blur Angle",
        "tm-ctrl-blur-angle",
        -180,
        180,
        5,
        state.blurAngle,
      ) +
      barSliderRow(
        "tm-row-feather",
        "Feather",
        "tm-ctrl-feather",
        0,
        200,
        2,
        state.feather,
      ) +
      barSliderRow(
        "tm-row-mask-bound",
        "Clip Edge",
        "tm-ctrl-mask-bound",
        0,
        90,
        1,
        state.maskBoundaryPct,
      ) +
      barSliderRow(
        "tm-row-opacity",
        "Opacity",
        "tm-ctrl-opacity",
        0,
        100,
        5,
        state.opacity,
      ) +
      barSliderRow(
        "tm-row-intensity",
        "Intensity",
        "tm-ctrl-intensity",
        0,
        200,
        5,
        state.intensity,
      ) +
      barSliderRow(
        "tm-row-overshoot",
        "Overshoot",
        "tm-ctrl-overshoot",
        0.5,
        4,
        0.1,
        state.overshoot,
      ) +
      barSliderRow(
        "tm-row-spring",
        "Strength",
        "tm-ctrl-spring",
        40,
        450,
        10,
        state.springStrength,
      ) +
      barSliderRow(
        "tm-row-damping",
        "Damping",
        "tm-ctrl-damping",
        4,
        32,
        1,
        state.damping,
      ) +
      barSliderRow(
        "tm-row-loop",
        "Loops",
        "tm-ctrl-loop",
        1,
        20,
        1,
        state.loopCount,
      ) +
      barSliderRow(
        "tm-row-wave-amp",
        "Amplitude",
        "tm-ctrl-amp",
        1,
        120,
        1,
        state.amplitude,
      ) +
      '      <div class="tm-bar-row" id="tm-row-mask-dir"><span class="tm-bar-label">Mask Origin</span><select id="tm-ctrl-mask-dir" class="tm-dark-select"><option value="center">Center Outward</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option></select></div>' +
      '      <div class="tm-form-row" id="tm-row-colors"><span class="tm-label">Colors</span><div style="display:flex;align-items:center;gap:5px;flex:1 1 auto;justify-content:flex-end;flex-wrap:wrap"><label class="tm-micro-lbl">Start</label><input id="tm-ctrl-start-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.startColor) +
      '" maxlength="48" aria-label="Start Color CSS"/><input id="tm-ctrl-start-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.startColor, "#2563EB").hex +
      '"/><label class="tm-micro-lbl">End</label><input id="tm-ctrl-end-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.endColor) +
      '" maxlength="48" aria-label="End Color CSS"/><input id="tm-ctrl-end-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.endColor, "#FFFFFF").hex +
      '"/></div></div>' +
      '      <div class="tm-form-row" id="tm-row-caption-colors"><span class="tm-label">Text Colors</span><div style="display:flex;align-items:center;gap:5px;flex:1 1 auto;justify-content:flex-end;flex-wrap:wrap"><span class="tm-micro-lbl">Base</span><input id="tm-ctrl-base-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.baseColor) +
      '" maxlength="48" aria-label="Base Color CSS"/><input id="tm-ctrl-base-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.baseColor, "#FFFFFF").hex +
      '"/><span class="tm-micro-lbl">Active</span><input id="tm-ctrl-hl-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.highlightColor) +
      '" maxlength="48" aria-label="Active Color CSS"/><input id="tm-ctrl-hl-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.highlightColor, "#FFD400").hex +
      '"/></div></div>' +
      '      <div id="tm-row-stroke-glow" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-stroke-w-bar",
        "Stroke",
        "tm-ctrl-stroke-w",
        0,
        20,
        1,
        state.strokeWidth,
      ) +
      barSliderRow(
        "tm-row-glow-bar",
        "Glow",
        "tm-ctrl-glow",
        0,
        100,
        5,
        state.glowIntensity,
      ) +
      "      </div>" +
      '      <div id="tm-row-typing" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-typing-bar",
        "Type Rate",
        "tm-ctrl-typing",
        2,
        40,
        1,
        state.typingSpeed,
      ) +
      '        <div class="tm-form-row"><span class="tm-label">Cursor</span><label class="tm-micro-lbl" style="display:flex;align-items:center;gap:4px"><input id="tm-ctrl-cursor" type="checkbox" checked/>Show Blinking Cursor</label></div>' +
      "      </div>" +
      '      <div class="tm-form-row" id="tm-row-scramble"><span class="tm-label">Scramble Hz</span><input id="tm-ctrl-scramble-freq" class="tm-num" type="number" min="2" max="60" value="' +
      state.scrambleFreq +
      '" style="width:54px"/><input id="tm-ctrl-charpool" class="tm-input" type="text" value="' +
      escapeHtml(state.charPool) +
      '" placeholder="Character pool"/></div>' +
      '      <div id="tm-row-wave-freq" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-freq-bar",
        "Wave Freq",
        "tm-ctrl-freq",
        0.2,
        6,
        0.1,
        state.frequency,
      ) +
      barSliderRow(
        "tm-row-phase-off-bar",
        "Phase Off",
        "tm-ctrl-phase-off",
        0.05,
        3.14,
        0.05,
        state.phaseOffset,
      ) +
      "      </div>" +
      '      <div id="tm-row-shake" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-shake-int-bar",
        "Shake Amp",
        "tm-ctrl-shake-int",
        0,
        250,
        5,
        state.shakeIntensity,
      ) +
      barSliderRow(
        "tm-row-shake-freq-bar",
        "Shake Hz",
        "tm-ctrl-shake-freq",
        1,
        50,
        1,
        state.shakeFrequency,
      ) +
      "      </div>" +
      '      <div id="tm-row-glow-fx" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-glow-rad-bar",
        "Glow Size",
        "tm-ctrl-glow-rad",
        0,
        120,
        2,
        state.glowRadius,
      ) +
      '        <div class="tm-bar-row"><span class="tm-bar-label">Glow Color</span><div class="tm-hex-row"><input id="tm-ctrl-glow-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.glowColor) +
      '" maxlength="48" aria-label="Glow Color CSS"/><input id="tm-ctrl-glow-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.glowColor, "#38BDF8").hex +
      '" title="Glow Color"/></div></div>' +
      "      </div>" +
      '      <div id="tm-row-kinetic-flash" class="tm-bar-group" hidden>' +
      '        <div class="tm-bar-row"><span class="tm-bar-label">Flash Color</span><div class="tm-hex-row"><input id="tm-ctrl-kf-flash-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.flashColor) +
      '" maxlength="48" aria-label="Flash Color CSS"/><input id="tm-ctrl-kf-flash-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.flashColor, "#FFFFFF").hex +
      '" title="Flash peak color"/></div></div>' +
      '        <div class="tm-form-row"><span class="tm-label">Emphasis</span><input id="tm-ctrl-kf-emphasis" class="tm-input" type="text" placeholder="Comma-separated keywords..." value="' +
      escapeHtml(state.emphasisWords) +
      '" title="Emphasized words (condensed bold + accent color + larger size)"/></div>' +
      barSliderRow(
        "tm-row-kf-kw-scale-bar",
        "Keyword %",
        "tm-ctrl-kf-kw-scale",
        140,
        220,
        5,
        state.keywordScalePct,
      ) +
      '        <div class="tm-form-row"><span class="tm-label">BG Word</span><input id="tm-ctrl-kf-bg-word" class="tm-input" type="text" placeholder="Optional oversized word (AE/Preview)" value="' +
      escapeHtml(state.bgWord) +
      '" title="Optional low-opacity oversized background typography layer"/></div>' +
      barSliderRow(
        "tm-row-kf-bg-opacity-bar",
        "BG Opacity",
        "tm-ctrl-kf-bg-opacity",
        2,
        30,
        1,
        state.bgWordOpacity,
      ) +
      barSliderRow(
        "tm-row-kf-bg-scale-bar",
        "BG Scale %",
        "tm-ctrl-kf-bg-scale",
        160,
        420,
        10,
        state.bgWordScale,
      ) +
      "      </div>" +
      '      <div id="tm-row-glitch" class="tm-bar-group">' +
      barSliderRow(
        "tm-row-glitch-int-bar",
        "Glitch",
        "tm-ctrl-glitch-int",
        0,
        150,
        5,
        state.glitchIntensity,
      ) +
      barSliderRow(
        "tm-row-rgb-sep-bar",
        "RGB Sep",
        "tm-ctrl-rgb-sep",
        0,
        150,
        5,
        state.rgbSeparation,
      ) +
      "      </div>" +
      '      <div class="tm-io-pair-grid" id="tm-row-out-preset">' +
      '        <div class="tm-io-col">' +
      '          <span class="tm-io-label">In Preset</span>' +
      '          <select id="tm-ctrl-in-preset" class="tm-dark-select" aria-label="In Preset">' +
      inOpts +
      "</select>" +
      "        </div>" +
      '        <div class="tm-io-col">' +
      '          <span class="tm-io-label">Out Preset</span>' +
      '          <select id="tm-ctrl-out-preset" class="tm-dark-select" aria-label="Out Preset">' +
      outOpts +
      "</select>" +
      "        </div>" +
      "      </div>" +
      '      <div class="tm-bar-row" id="tm-row-loop-preset"><span class="tm-bar-label">Hold Loop</span><select id="tm-ctrl-loop-preset" class="tm-dark-select">' +
      loopOpts +
      "</select></div>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Timing</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-timing-card">' +
      barSliderRow(
        "tm-row-dur",
        "Duration",
        "tm-ctrl-dur",
        0.1,
        3.0,
        0.05,
        Math.min(3.0, state.duration),
      ) +
      barSliderRow(
        "tm-row-in-dur",
        "In duration",
        "tm-ctrl-in-dur",
        0.1,
        3.0,
        0.05,
        Math.min(3.0, state.inDuration),
      ) +
      barSliderRow(
        "tm-row-out-dur",
        "Out duration",
        "tm-ctrl-out-dur",
        0.1,
        3.0,
        0.05,
        Math.min(3.0, state.outDuration),
      ) +
      barSliderRow(
        "tm-row-delay",
        "Start delay",
        "tm-ctrl-delay",
        0,
        5.0,
        0.05,
        state.delay,
      ) +
      barSliderRow(
        "tm-row-hold-dur",
        "Hold",
        "tm-ctrl-hold-dur",
        0,
        5.0,
        0.05,
        state.holdDuration,
      ) +
      '    <div class="tm-bar-row" id="tm-row-ease"><span class="tm-bar-label">Curve</span><select id="tm-ctrl-ease" class="tm-dark-select" aria-label="Easing curve">' +
      easeHtml +
      "</select></div>" +
      '    <div class="tm-bar-row" id="tm-row-out-ease" hidden><span class="tm-bar-label">Out Curve</span><select id="tm-ctrl-out-ease" class="tm-dark-select" aria-label="Out easing curve">' +
      outEaseHtml +
      "</select></div>" +
      barSliderRow(
        "tm-row-speed",
        "Speed",
        "tm-ctrl-speed",
        0.25,
        3,
        0.05,
        state.speed,
      ) +
      '    <div class="tm-form-row" id="tm-row-bezier" hidden><span class="tm-label">Cubic Bezier</span><input id="tm-ctrl-bezier" class="tm-input" type="text" value="0.22, 1, 0.36, 1" placeholder="x1, y1, x2, y2"/></div>' +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" id="tm-group-order-stagger" open><summary class="tm-group-summary"><span>Order and stagger</span><span class="tm-group-chevron" aria-hidden="true">&#9656;</span></summary><div class="tm-group-body">' +
      '  <div class="tm-group-label">KEYFRAMES</div>' +
      '  <div class="tm-settings-card" id="tm-keyframes-card">' +
      '    <div class="tm-bar-row" id="tm-row-kf-interp">' +
      '      <span class="tm-bar-label">Interpolation</span>' +
      '      <select id="tm-kf-interp-sel" class="tm-dark-select" aria-label="Keyframe Interpolation">' +
      '        <option value="autoBezier">Auto Bezier</option>' +
      '        <option value="hold">Hold</option>' +
      '        <option value="linear">Linear</option>' +
      '        <option value="continuous">Continuous</option>' +
      "      </select>" +
      "    </div>" +
      '    <div class="tm-io-pair-grid">' +
      barSliderRow(
        "tm-row-in-dur",
        "In Dur",
        "tm-ctrl-in-dur",
        0.1,
        3.0,
        0.05,
        Math.min(3.0, state.inDuration),
      ) +
      barSliderRow(
        "tm-row-out-dur",
        "Out Dur",
        "tm-ctrl-out-dur",
        0.1,
        3.0,
        0.05,
        Math.min(3.0, state.outDuration),
      ) +
      "    </div>" +
      barSliderRow(
        "tm-row-kf-ease",
        "Ease Pull",
        "tm-ctrl-kf-ease",
        0,
        100,
        1,
        state.kfEase,
      ) +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Order and stagger</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-order-card">' +
      barSliderRow(
        "tm-row-stagger",
        "Stagger",
        "tm-ctrl-stagger",
        0,
        0.5,
        0.005,
        state.stagger / 1000,
      ) +
      barSliderRow(
        "tm-row-clip-stagger",
        "Between clips",
        "tm-ctrl-clip-stagger",
        0,
        1.0,
        0.01,
        (state.clipStaggerMs || 0) / 1000,
      ) +
      '    <div class="tm-bar-row" id="tm-row-order">' +
      '      <span class="tm-bar-label">Order</span>' +
      '      <select id="tm-ctrl-order-sel" class="tm-dark-select" aria-label="Stagger order">' +
      '        <option value="forward">First</option>' +
      '        <option value="reverse">Last</option>' +
      '        <option value="center-out">Center</option>' +
      '        <option value="outside-in">Edges</option>' +
      '        <option value="random">Random</option>' +
      "      </select>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" id="tm-group-advanced"><summary class="tm-group-summary"><span>Advanced</span><span class="tm-group-chevron" aria-hidden="true">&#9656;</span></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-keyframes-card">' +
      '    <div class="tm-order-wrap">' +
      '      <span class="tm-order-title">Interpolation</span>' +
      '      <div class="tm-kf-interp-seg" id="tm-kf-interp-seg" role="group" aria-label="Keyframe Interpolation">' +
      '        <button type="button" class="active" data-interp="autoBezier">Auto Bezier</button>' +
      '        <button type="button" data-interp="hold">Hold</button>' +
      '        <button type="button" data-interp="linear">Linear</button>' +
      '        <button type="button" data-interp="continuous">Continuous</button>' +
      "      </div>" +
      "    </div>" +
      barSliderRow(
        "tm-row-kf-ease",
        "Ease Pull",
        "tm-ctrl-kf-ease",
        0,
        100,
        1,
        state.kfEase,
      ) +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details"><summary class="tm-group-summary"><span>Extra effects</span><span class="tm-group-chevron" aria-hidden="true">&#9656;</span></summary><div class="tm-group-body">' +
      '  <details class="tm-group-details"><summary class="tm-group-summary"><span>Extra effects</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-toggle-card" id="tm-wiggle-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-wiggle-expand" aria-expanded="false">' +
      "        <span>Wiggle</span>" +
      '        <span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span>' +
      "      </button>" +
      '      <label class="tm-ios-switch" title="Enable Wiggle"><input id="tm-toggle-wiggle" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "    </div>" +
      '    <div class="tm-toggle-card-body" id="tm-wiggle-body" hidden>' +
      barSliderRow(
        "tm-row-wiggle-amp",
        "Amplitude",
        "tm-ctrl-wiggle-amp",
        0,
        60,
        1,
        state.wiggleAmp,
      ) +
      barSliderRow(
        "tm-row-wiggle-freq",
        "Frequency",
        "tm-ctrl-wiggle-freq",
        0.5,
        15,
        0.5,
        state.wiggleFreq,
      ) +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-toggle-card" id="tm-motionblur-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-motionblur-expand" aria-expanded="false">' +
      "        <span>Motion Blur" +
      mbBadge +
      "</span>" +
      '        <span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span>' +
      "      </button>" +
      '      <label class="tm-ios-switch" title="Enable Motion Blur"><input id="tm-toggle-motionblur" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "    </div>" +
      '    <div class="tm-toggle-card-body" id="tm-motionblur-body" hidden>' +
      barSliderRow(
        "tm-row-shutter-angle",
        "Shutter Angle",
        "tm-ctrl-shutter-angle",
        0,
        360,
        5,
        state.shutterAngle,
      ) +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-toggle-card" id="tm-more-opts-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-more-opts-toggle" aria-expanded="false">' +
      "        <span>More Settings</span>" +
      '        <div class="tm-toggle-card-right"><span class="tm-row-meta" id="tm-cost-note">LIGHTWEIGHT</span><span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span></div>' +
      "      </button>" +
      "    </div>" +
      '    <div class="tm-toggle-card-body" id="tm-more-opts-body" hidden>' +
      '      <div class="tm-chip-row">' +
      '        <button type="button" class="tm-btn tm-btn-sm" id="tm-jump-effects">Effects Panel</button>' +
      '        <button type="button" class="tm-btn tm-btn-sm" id="tm-jump-plugins">Plugins Panel</button>' +
      "      </div>" +
      '      <div class="tm-form-row"><span class="tm-label">Random Seed</span><input id="tm-ctrl-seed" class="tm-num" type="number" min="1" max="99999" value="' +
      state.seed +
      '" style="flex:1 1 auto" title="Deterministic random seed"/><select id="tm-ctrl-order" class="tm-select" hidden><option value="forward">Forward</option><option value="reverse">Reverse</option><option value="center-out">Center Out</option><option value="outside-in">Outside In</option><option value="random">Random</option><option value="alternating">Alternating</option></select></div>' +
      '      <div class="tm-form-row" id="tm-row-backend"><span class="tm-label">Effect Engine</span><select id="tm-ctrl-backend" class="tm-select" style="flex:1 1 auto"><option value="auto">Auto (Verified Preferred)</option><option value="native">Native Adobe</option><option value="sapphire">Boris FX Sapphire</option><option value="continuum">Boris FX Continuum</option><option value="other">Other Installed</option></select><label class="tm-micro-lbl" style="display:flex;align-items:center;gap:3px" title="Automatically degrade to native effects when plugin unavailable"><input id="tm-ctrl-fallback" type="checkbox" checked/>Fallback</label></div>' +
      '      <div class="tm-note-wrap" id="tm-backend-readout">Engine: Auto</div>' +
      '      <div class="tm-form-row"><span class="tm-label">Extra Scope</span><div class="tm-seg" id="tm-adv-target-seg"><button type="button" data-target="sentence">Sentence</button><button type="button" data-target="paragraph">Paragraph</button><button type="button" data-target="range">Range</button><button type="button" data-target="keyword">Keyword</button></div></div>' +
      '      <div class="tm-form-row" id="tm-row-range-inputs" hidden><span class="tm-label">Char Range</span><input id="tm-ctrl-range-start" class="tm-num" type="number" min="0" value="0" style="width:64px"/><span class="tm-micro-lbl">to</span><input id="tm-ctrl-range-end" class="tm-num" type="number" min="1" value="4" style="width:64px"/></div>' +
      '      <div class="tm-form-row" id="tm-row-keyword-input" hidden><span class="tm-label">Keyword</span><input id="tm-ctrl-keyword" class="tm-input" type="text" placeholder="Exact word or phrase..."/></div>' +
      '      <div class="tm-form-row" id="tm-row-ppro-strategy" hidden><span class="tm-label">Premiere Mode</span><select id="tm-ctrl-ppro-strategy" class="tm-select" style="flex:1 1 auto"><option value="whole-graphic">Native Whole Graphic</option><option value="mogrt">AE MOGRT Template</option><option value="multi-clip">Editable Multi-Clip Split</option></select></div>' +
      '      <div class="tm-form-row"><span class="tm-label">MOGRT File</span><input id="tm-ctrl-mogrt-file" class="tm-input" type="text" placeholder="Optional .mogrt template path/name"/></div>' +
      (hostId === "AEFT"
        ? '      <div class="tm-section-hd"><span class="tm-section-title">AE Layer &amp; MOGRT</span><div style="display:flex;gap:4px"><button id="tm-ae-build-btn" type="button" class="tm-btn tm-btn-sm">Build</button><button id="tm-ae-export-btn" type="button" class="tm-btn tm-btn-sm primary">Export MOGRT</button></div></div>' +
          '      <div class="tm-form-row"><span class="tm-label">Template Name</span><input id="tm-ae-tpl-name" class="tm-input" type="text" value="Custom Text Motion"/></div>' +
          '      <div class="tm-form-row"><span class="tm-label">Font Size</span><input id="tm-ae-size" class="tm-num" type="number" value="96" style="flex:1 1 auto"/><span class="tm-label" style="flex:0 0 42px;text-align:right">Box</span><input id="tm-ae-boxcolor" class="tm-color-swatch" type="color" value="#2d7ff9"/></div>'
        : "") +
      '      <button type="button" class="tm-collapse-hd" id="tm-font-toggle"><span class="tm-section-title">Device Fonts</span><span class="tm-row-meta" id="tm-font-info">' +
      ((global.TM_SYSTEM_FONTS && global.TM_SYSTEM_FONTS.length) || 0) +
      " fonts</span></button>" +
      '      <div class="tm-panel-box" id="tm-font-body" hidden>' +
      '        <div class="tm-toolbar"><input id="tm-font-search" class="tm-input" type="search" placeholder="Filter font family..."/><select id="tm-font-src" class="tm-select"><option value="all">All</option><option value="u">Downloaded</option><option value="s">System</option></select></div>' +
      '        <select id="tm-font-select" class="tm-select" size="5" style="width:100%;height:96px"></select>' +
      "      </div>" +
      (caps.supportsPositionAlign
        ? '      <button type="button" class="tm-collapse-hd" id="tm-align-toggle"><span class="tm-section-title">Position Alignment</span><span class="tm-row-meta">PPRO / AE</span></button>' +
          '      <div class="tm-panel-box" id="tm-align-body" hidden>' +
          '        <div class="tm-form-row"><span class="tm-label">Margin</span><div class="tm-seg" id="tm-align-margin"><button type="button" data-margin="0.06">Tight</button><button type="button" class="active" data-margin="0.12">Safe</button><button type="button" data-margin="0.20">Wide</button></div></div>' +
          '        <div class="tm-align-grid">' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="left" data-v="top">Top L</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="center" data-v="top">Top C</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="right" data-v="top">Top R</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="left" data-v="middle">Mid L</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="center" data-v="middle">Center</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="right" data-v="middle">Mid R</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="left" data-v="bottom">Bot L</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="center" data-v="bottom">Bot C</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-h="right" data-v="bottom">Bot R</button>' +
          "        </div>" +
          '        <div class="tm-chip-row">' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-dist="h">Distribute H</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-dist="v">Distribute V</button>' +
          '          <button type="button" class="tm-btn tm-btn-sm tm-align-btn" data-reset="1">Center Reset</button>' +
          "        </div>" +
          "      </div>"
        : "") +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      "  </div>" +
      '  <div class="tm-cust-pane" id="tm-cust-pane-style" hidden>' +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Brand Styles</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-brand-styles-card">' +
      '    <div class="tm-brand-style-row">' +
      '      <select id="tm-brand-style-select" class="tm-dark-select" aria-label="Saved brand styles"><option value="">Saved brand styles (0)</option></select>' +
      '      <button type="button" class="tm-btn tm-btn-sm primary" id="tm-btn-brand-apply" disabled title="Apply font, colors, stroke, and shadow without changing motion">Apply</button>' +
      '      <button type="button" class="tm-btn tm-btn-sm" id="tm-btn-brand-delete" disabled title="Delete selected brand style" aria-label="Delete selected brand style">&times;</button>' +
      "    </div>" +
      '    <div class="tm-brand-style-save-row">' +
      '      <input id="tm-brand-style-name" class="tm-input" type="text" placeholder="Save font, colors &amp; stroke as..." aria-label="Brand style name" maxlength="48"/>' +
      '      <button type="button" class="tm-btn tm-btn-sm" id="tm-btn-brand-save" title="Save current font, colors, stroke, and shadow separately from motion">Save Style</button>' +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Font</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-text-style-card">' +
      '    <div class="tm-bar-row" id="tm-row-font-family">' +
      '      <span class="tm-bar-label">Font</span>' +
      '      <select id="tm-ctrl-font-family" class="tm-dark-select" aria-label="Font Family">' +
      buildFontFamilyOptionsHTML() +
      "</select>" +
      "    </div>" +
      barSliderRow(
        "tm-row-font-size",
        "Font Size",
        "tm-ctrl-font-size",
        12,
        240,
        1,
        state.fontSize,
      ) +
      '    <div class="tm-bar-row" id="tm-row-text-case">' +
      '      <span class="tm-bar-label">Text Case</span>' +
      '      <div class="tm-text-case-seg" id="tm-text-case-seg" role="group" aria-label="Text Case Transform">' +
      '        <button type="button" id="tm-case-original" class="tm-case-as-typed active" data-case="original" aria-pressed="true" title="As Typed (Original)">As Typed</button>' +
      '        <button type="button" id="tm-style-allcaps" data-case="uppercase" aria-pressed="false" title="UPPERCASE">AA</button>' +
      '        <button type="button" id="tm-case-lowercase" data-case="lowercase" aria-pressed="false" title="lowercase">aa</button>' +
      '        <button type="button" id="tm-case-title" data-case="title" aria-pressed="false" title="Title Case">Aa</button>' +
      '        <button type="button" id="tm-case-sentence" data-case="sentence" aria-pressed="false" title="Sentence case">Sent.</button>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-bar-row" id="tm-row-text-style">' +
      '      <span class="tm-bar-label">Style</span>' +
      '      <div class="tm-style-bar-wrap" role="group" aria-label="Text Styles">' +
      '        <button type="button" class="tm-style-pill active" id="tm-style-bold" data-style="bold" aria-pressed="true" title="Bold">B</button>' +
      '        <button type="button" class="tm-style-pill" id="tm-style-italic" data-style="italic" aria-pressed="false" title="Italic">I</button>' +
      '        <button type="button" class="tm-style-pill" id="tm-style-underline" data-style="underline" aria-pressed="false" title="' +
      ulTitle +
      '">U</button>' +
      '        <button type="button" class="tm-style-pill" id="tm-style-strike" data-style="strikethrough" aria-pressed="false" title="Strikethrough (Preview only)"><s>S</s></button>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-underline-opts" id="tm-underline-opts" hidden>' +
      '      <div class="tm-bar-row">' +
      '        <span class="tm-bar-label">Underline <span class="tm-row-meta">(Preview)</span></span>' +
      '        <div class="tm-ul-mode-seg" id="tm-underline-mode-seg" role="group" aria-label="Underline Mode">' +
      '          <button type="button" class="active" data-ul-mode="full">Full Line</button>' +
      '          <button type="button" data-ul-mode="word">Word-by-Word</button>' +
      "        </div>" +
      "      </div>" +
      barSliderRow(
        "tm-row-underline-thick",
        "Thickness",
        "tm-ctrl-underline-thick",
        1,
        12,
        1,
        state.underlineThickness,
      ) +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Colors</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-colours-card">' +
      '    <div class="tm-bar-row" id="tm-row-text-color" title="' +
      textColorTitle +
      '">' +
      '      <span class="tm-bar-label">' +
      textColorLabel +
      "</span>" +
      '      <div class="tm-hex-row">' +
      '        <input id="tm-preview-color-hex" class="tm-hex-input tm-color-text-input" type="text" value="' +
      escapeHtml(state.textCssColor || state.textColor) +
      '" maxlength="48" placeholder="#Hex / rgb / hsl / oklch" aria-label="Text Color CSS Value"/>' +
      '        <input id="tm-preview-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.textColor, "#FFFFFF").hex +
      '" aria-label="Text Color Picker"/>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-bar-row" id="tm-row-stage-bg">' +
      '      <span class="tm-bar-label">Stage BG</span>' +
      '      <div class="tm-bg-seg" id="tm-bg-group" role="group" aria-label="Preview Stage Background">' +
      '        <button type="button" class="tm-bg-dot active" data-bg="dark">Dark</button>' +
      '        <button type="button" class="tm-bg-dot" data-bg="mid">Mid</button>' +
      '        <button type="button" class="tm-bg-dot" data-bg="light">Light</button>' +
      '        <button type="button" class="tm-bg-dot" data-bg="checker">Grid</button>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Stroke and shadow</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-toggle-card" id="tm-stroke-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-stroke-expand" aria-expanded="false">' +
      "        <span>Stroke" +
      strokeBadge +
      "</span>" +
      '        <span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span>' +
      "      </button>" +
      '      <label class="tm-ios-switch" title="Enable Text Stroke"><input id="tm-toggle-stroke" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "    </div>" +
      '    <div class="tm-toggle-card-body" id="tm-stroke-body" hidden>' +
      barSliderRow(
        "tm-row-text-stroke-w",
        "Width",
        "tm-ctrl-text-stroke-w",
        0,
        20,
        1,
        state.textStrokeWidth,
      ) +
      '      <div class="tm-bar-row" id="tm-row-text-stroke-color">' +
      '        <span class="tm-bar-label">Color</span>' +
      '        <div class="tm-hex-row">' +
      '          <input id="tm-ctrl-text-stroke-color-text" class="tm-hex-input tm-color-text-input" type="text" value="' +
      escapeHtml(state.textStrokeColor) +
      '" maxlength="48" placeholder="#Hex / rgb / hsl / oklch" aria-label="Stroke Color CSS Value"/>' +
      '          <input id="tm-ctrl-text-stroke-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.textStrokeColor, "#000000").hex +
      '" aria-label="Stroke Color Picker"/>' +
      "        </div>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-toggle-card" id="tm-shadow-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-shadow-expand" aria-expanded="false">' +
      "        <span>Drop Shadow</span>" +
      '        <span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span>' +
      "      </button>" +
      '      <label class="tm-ios-switch" title="Enable Drop Shadow"><input id="tm-toggle-shadow" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "    </div>" +
      '    <div class="tm-toggle-card-body" id="tm-shadow-body" hidden>' +
      barSliderRow(
        "tm-row-shadow-opacity",
        "Opacity",
        "tm-ctrl-shadow-opacity",
        0,
        100,
        5,
        state.shadowOpacity,
      ) +
      barSliderRow(
        "tm-row-shadow-softness",
        "Blur",
        "tm-ctrl-shadow-softness",
        0,
        40,
        1,
        state.shadowSoftness,
      ) +
      barSliderRow(
        "tm-row-shadow-distance",
        "Distance",
        "tm-ctrl-shadow-distance",
        0,
        30,
        1,
        state.shadowDistance,
      ) +
      '      <div class="tm-bar-row" id="tm-row-shadow-color">' +
      '        <span class="tm-bar-label">Color</span>' +
      '        <div class="tm-hex-row">' +
      '          <input id="tm-ctrl-shadow-color-text" class="tm-hex-input tm-color-text-input" type="text" value="' +
      escapeHtml(state.shadowColor) +
      '" maxlength="48" placeholder="#Hex / rgb / hsl / oklch" aria-label="Shadow Color CSS Value"/>' +
      '          <input id="tm-ctrl-shadow-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.shadowColor, "#000000").hex +
      '" aria-label="Shadow Color Picker"/>' +
      "        </div>" +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details"><summary class="tm-group-summary"><span>Highlight</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-word-hl-style-card">' +
      '    <div class="tm-bar-row" id="tm-row-word-hl" title="' +
      hlTitle +
      '">' +
      '      <span class="tm-bar-label">Word Color' +
      hlBadge +
      "</span>" +
      '      <div class="tm-cap-row-right">' +
      '        <div class="tm-hex-row" id="tm-word-hl-color-wrap">' +
      '          <input id="tm-ctrl-word-hl-color-text" class="tm-hex-input tm-color-text-input tm-color-mini" type="text" value="' +
      escapeHtml(state.highlightColor) +
      '" maxlength="48" aria-label="Active Word Highlight Color CSS"/>' +
      '          <input id="tm-ctrl-word-hl-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.highlightColor, "#FFD400").hex +
      '" aria-label="Active Word Highlight Color Picker"/>' +
      "        </div>" +
      '        <label class="tm-ios-switch" title="Highlight active word during word animation"><input id="tm-toggle-word-hl" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details"><summary class="tm-group-summary"><span>Box</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div id="tm-caption-box-section">' +
      '    <div class="tm-settings-card" id="tm-caption-box-card">' +
      '      <div class="tm-bar-row" id="tm-row-box-color">' +
      '        <span class="tm-bar-label">Box Color</span>' +
      '        <div class="tm-hex-row">' +
      '          <input id="tm-ctrl-box-color-hex" class="tm-hex-input tm-color-text-input" type="text" value="' +
      escapeHtml(state.boxColor) +
      '" maxlength="48" placeholder="#Hex / rgb / oklch" aria-label="Box Color CSS Value"/>' +
      '          <input id="tm-ctrl-box-color" class="tm-swatch-24x18" type="color" value="' +
      parseAnyCssColor(state.boxColor, "#2B82F6").hex +
      '" aria-label="Box Color Picker"/>' +
      "        </div>" +
      "      </div>" +
      barSliderRow(
        "tm-row-box-padding",
        "Padding",
        "tm-ctrl-box-padding",
        0,
        200,
        2,
        state.boxPadding,
      ) +
      barSliderRow(
        "tm-row-box-roundness",
        "Roundness",
        "tm-ctrl-box-roundness",
        0,
        100,
        1,
        state.boxRoundness,
      ) +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      "  </div>" +
      '  <div class="tm-cust-pane" id="tm-cust-pane-layout" hidden>' +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Position grid</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-layout-card">' +
      '      <div class="tm-pos-grid-wrap">' +
      '        <span class="tm-order-title">Anchor Snap</span>' +
      '        <div class="tm-pos-grid" id="tm-pos-grid" role="group" aria-label="9-Point Position Anchor Grid">' +
      '          <button type="button" class="tm-pos-dot" data-anchor="top-left" title="Top-Left" aria-label="Snap Top Left" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="top-center" title="Top-Center" aria-label="Snap Top Center" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="top-right" title="Top-Right" aria-label="Snap Top Right" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="middle-left" title="Middle-Left" aria-label="Snap Middle Left" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot active" data-anchor="center" title="Center" aria-label="Snap Center" aria-pressed="true" tabindex="0"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="middle-right" title="Middle-Right" aria-label="Snap Middle Right" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="bottom-left" title="Bottom-Left" aria-label="Snap Bottom Left" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="bottom-center" title="Bottom-Center" aria-label="Snap Bottom Center" aria-pressed="false" tabindex="-1"></button>' +
      '          <button type="button" class="tm-pos-dot" data-anchor="bottom-right" title="Bottom-Right" aria-label="Snap Bottom Right" aria-pressed="false" tabindex="-1"></button>' +
      "        </div>" +
      "      </div>" +
      barSliderRow(
        "tm-row-pos-x",
        "Pos X",
        "tm-ctrl-pos-x",
        -960,
        960,
        1,
        state.posX,
      ) +
      barSliderRow(
        "tm-row-pos-y",
        "Pos Y",
        "tm-ctrl-pos-y",
        -540,
        540,
        1,
        state.posY,
      ) +
      '    <div class="tm-bar-row" id="tm-row-layout-sync">' +
      '      <span class="tm-bar-label">Clip Sync</span>' +
      '      <div class="tm-ul-mode-seg" id="tm-layout-sync-seg" role="group" aria-label="Apply layout position to timeline clip">' +
      '        <button type="button" class="active" data-sync="clip" aria-pressed="true">Apply to Clip</button>' +
      '        <button type="button" data-sync="preview" aria-pressed="false">Preview Only</button>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-note-wrap" id="tm-layout-sync-note">Keeps existing timeline clip position until Anchor Snap or Pos X/Y is adjusted.</div>' +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Alignment</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-align-card">' +
      '      <div class="tm-align-col">' +
      '        <div class="tm-align-seg" id="tm-text-align-seg" role="group" aria-label="Text Alignment">' +
      '          <button type="button" data-align="left" aria-pressed="false" title="Align Left">' +
      '            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 2.75h8M2 6h5M2 9.25h7"/></svg>' +
      "            <span>Left</span>" +
      "          </button>" +
      '          <button type="button" class="active" data-align="center" aria-pressed="true" title="Align Center">' +
      '            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 2.75h8M3.5 6h5M2.5 9.25h7"/></svg>' +
      "            <span>Center</span>" +
      "          </button>" +
      '          <button type="button" data-align="right" aria-pressed="false" title="Align Right">' +
      '            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 2.75h8M5 6h5M3 9.25h7"/></svg>' +
      "            <span>Right</span>" +
      "          </button>" +
      "        </div>" +
      "      </div>" +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Spacing</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-spacing-card">' +
      barSliderRow(
        "tm-row-line-height",
        "Line Height",
        "tm-ctrl-line-height",
        0.8,
        2.5,
        0.05,
        state.lineHeight,
      ) +
      barSliderRow(
        "tm-row-word-gap",
        "Word Gap",
        "tm-ctrl-word-gap",
        -20,
        100,
        1,
        state.wordGap,
      )
        .replace(
          'id="tm-row-word-gap"',
          'id="tm-row-word-gap" title="Word Gap (Preview only — unsupported natively in Premiere/AE TextDocument)"',
        )
        .replace(
          '<span class="tm-bar-label" title="Word Gap">Word Gap</span>',
          '<span class="tm-bar-label" title="Word Gap (Preview only)">Word Gap <span class="tm-row-meta">(Preview)</span></span>',
        ) +
      barSliderRow(
        "tm-row-letter-gap",
        "Letter Gap",
        "tm-ctrl-letter-gap",
        -10,
        40,
        0.5,
        state.letterGap,
      ) +
      "  </div>" +
      "  </div></details>" +
      '  <details class="tm-group-details" open><summary class="tm-group-summary"><span>Wrap and safe margin</span><svg class="tm-group-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><div class="tm-group-body">' +
      '  <div class="tm-settings-card" id="tm-caption-wrap-card">' +
      barSliderRow(
        "tm-row-max-words",
        "Words / Line",
        "tm-ctrl-max-words",
        0,
        8,
        1,
        state.maxWordsPerLine,
      ) +
      '    <div class="tm-bar-row" id="tm-row-autowrap">' +
      '      <span class="tm-bar-label">Auto-Wrap</span>' +
      '      <div class="tm-cap-row-right">' +
      '        <span class="tm-row-meta" id="tm-autowrap-hint">Off</span>' +
      '        <label class="tm-ios-switch" title="Auto-wrap caption lines inside safe margin"><input id="tm-toggle-autowrap" type="checkbox"/><span class="tm-ios-slider"></span></label>' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-cap-timings-sub" id="tm-caption-timings-card">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-caption-timings-toggle" aria-expanded="false">' +
      "        <span>Word Timings (SRT / JSON)</span>" +
      '        <div class="tm-toggle-card-right"><span class="tm-row-meta" id="tm-caption-badge">None</span><span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span></div>' +
      "      </button>" +
      '      <div class="tm-toggle-card-body" id="tm-caption-timings-body" hidden>' +
      '        <div class="tm-form-row"><textarea id="tm-ctrl-caption-raw" class="tm-input" rows="2" placeholder="Paste word JSON or SRT cues..." style="height:44px;resize:vertical;width:100%"></textarea></div>' +
      '        <div class="tm-form-row" style="flex-wrap:wrap;gap:4px"><label class="tm-micro-lbl" style="display:flex;align-items:center;gap:4px;flex:1 1 auto"><input id="tm-ctrl-caption-est" type="checkbox"/>Estimate SRT Words</label><input id="tm-ctrl-caption-file" type="file" accept=".srt,.json,.txt" hidden/><button type="button" class="tm-btn tm-btn-sm" id="tm-btn-sync-markers" title="Sync word start times to sequence or comp markers">Sync Markers</button><button type="button" class="tm-btn tm-btn-sm" id="tm-btn-load-caption-file">File</button><button type="button" class="tm-btn tm-btn-sm primary" id="tm-btn-parse-captions">Parse</button><button type="button" class="tm-btn tm-btn-sm" id="tm-btn-clear-captions">Clear</button></div>' +
      '        <div class="tm-note-wrap" id="tm-caption-status">No word timings loaded.</div>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "  </div></details>" +
      "  </div>" +
      '  <div class="tm-cust-pane" id="tm-cust-pane-sfx" hidden>' +
      '    <div class="tm-settings-card tm-sfx-tab-card" id="tm-sfx-body">' +
      '      <div class="tm-chip-row" id="tm-sfx-list"><span class="tm-row-meta">Open inside Premiere / AE to list custom SFX files, or audition built-in synths.</span></div>' +
      "    </div>" +
      "  </div>" +
      "  </div>" +
      "</div>"
    );
  }

  function loadSFXList() {
    if (TM.ui && TM.ui.sfx && typeof TM.ui.sfx.refreshFiles === "function") {
      TM.ui.sfx.refreshFiles();
      return;
    }
    var box = document.getElementById("tm-sfx-list");
    if (!box) return;
    TM.host.callHost("tmListSFX", {}, function (res) {
      if (!res || !res.ok || !res.files || !res.files.length) {
        box.innerHTML =
          '<span class="tm-row-meta">' +
          escapeHtml(
            (res && res.message) || "No SFX found in Documents/TextMotion/SFX.",
          ) +
          "</span>";
        return;
      }
      box.innerHTML = "";
      for (var i = 0; i < res.files.length; i++) {
        (function (fileObj) {
          var fileName = fileObj.name || String(fileObj);
          var filePath = fileObj.path || fileName;
          var b = document.createElement("button");
          b.type = "button";
          b.className = "tm-btn tm-btn-sm";
          b.textContent =
            "+ " + fileName.replace(/\.(wav|mp3|m4a|aif|aiff)$/i, "");
          b.addEventListener("click", function () {
            TM.host.callHost(
              "tmPlaceSFX",
              { path: filePath, file: fileName, name: fileName },
              function (pr) {
                callbacks.onToast(
                  pr.ok ? "Placed SFX " + fileName : pr.message || "SFX failed",
                  !pr.ok,
                );
              },
            );
          });
          box.appendChild(b);
        })(res.files[i]);
      }
    });
  }

  function syncCardSampleText(rawText) {
    var txt =
      rawText !== undefined && rawText !== null && String(rawText).trim()
        ? String(rawText)
        : getPreviewSampleText();
    if (txt === lastSyncedSampleText) return;
    lastSyncedSampleText = txt;
    syncUnitSegUI(txt);
    var grid = document.getElementById("tm-anim-grid");
    if (!grid || !grid.children || !grid.children.length) return;
    var hostId = TM.host.getHostId();
    var all = TM.presets
      .getBuiltInAnimations(hostId)
      .concat(TM.presets.getExtensionSaved());
    var byId = {};
    for (var m = 0; m < all.length; m++) {
      if (all[m] && all[m].id) byId[all[m].id] = all[m];
    }
    for (var i = 0; i < grid.children.length; i++) {
      var cardEl = grid.children[i];
      var pId =
        cardEl && cardEl.getAttribute ? cardEl.getAttribute("data-id") : null;
      if (!pId || !byId[pId]) continue;
      var glyphEl = cardEl.querySelector
        ? cardEl.querySelector(".tm-card-glyph")
        : null;
      if (!glyphEl) continue;
      glyphEl.innerHTML = buildCardGlyphInnerHtml(byId[pId], txt);
    }
  }

  function onHostSelectionChanged() {
    syncCardSampleText();
    syncTimingPreviewAndWarnings(findPreset(state.selectedId));
  }

  function initCustomSelectMenus() {
    if (
      typeof document === "undefined" ||
      !document.body ||
      document._tmCustomSelectBound
    )
      return;
    document._tmCustomSelectBound = true;

    var menuEl = null;
    var activeSel = null;
    var activeTrigger = null;
    var closeTimer = null;
    var handledTriggerClick = false;

    var ensureMenu = function () {
      if (menuEl && menuEl.parentNode) return menuEl;
      menuEl = document.createElement("div");
      menuEl.id = "tm-custom-select-menu";
      menuEl.className = "tm-cselect-menu";
      menuEl.setAttribute("role", "listbox");
      menuEl.hidden = true;
      document.body.appendChild(menuEl);
      return menuEl;
    };

    var closeMenu = function (restoreFocus) {
      if (!menuEl || menuEl.hidden) return;
      var prevFocus = activeTrigger || activeSel;
      if (activeTrigger) {
        activeTrigger.setAttribute("aria-expanded", "false");
        if (activeTrigger.classList) activeTrigger.classList.remove("is-open");
      }
      activeSel = null;
      activeTrigger = null;
      menuEl.classList.remove("open");
      if (closeTimer) global.clearTimeout(closeTimer);
      closeTimer = global.setTimeout(function () {
        if (menuEl && !activeSel) menuEl.hidden = true;
      }, 155);
      if (restoreFocus && prevFocus && typeof prevFocus.focus === "function")
        prevFocus.focus();
    };

    var getEnabledOptions = function () {
      if (!menuEl || !menuEl.querySelectorAll) return [];
      var all = menuEl.querySelectorAll(".tm-cselect-opt");
      var enabled = [];
      for (var i = 0; i < all.length; i++) {
        if (!all[i].disabled) enabled.push(all[i]);
      }
      return enabled;
    };

    var focusOption = function (optBtn) {
      if (!optBtn || optBtn.disabled) return;
      if (typeof optBtn.focus === "function") optBtn.focus();
      if (typeof optBtn.scrollIntoView === "function") {
        try {
          optBtn.scrollIntoView({ block: "nearest" });
        } catch (eSc) {}
      }
    };

    var commitOption = function (optBtn) {
      if (!optBtn || !activeSel || optBtn.disabled) return;
      var val = optBtn.getAttribute("data-val");
      var targetSel = activeSel;
      if (targetSel.value !== val) {
        targetSel.value = val;
        try {
          targetSel.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (eEvt) {
          var legEvt = document.createEvent("Event");
          legEvt.initEvent("change", true, false);
          targetSel.dispatchEvent(legEvt);
        }
      }
      closeMenu(true);
    };

    var openMenu = function (sel, focusInitial, triggerEl) {
      if (!sel || sel.disabled || sel.multiple || Number(sel.size) > 1) return;
      var menu = ensureMenu();
      if (activeSel === sel && !menu.hidden) {
        closeMenu(true);
        return;
      }
      if (closeTimer) {
        global.clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (activeTrigger && activeTrigger !== triggerEl) {
        activeTrigger.setAttribute("aria-expanded", "false");
        if (activeTrigger.classList) activeTrigger.classList.remove("is-open");
      }
      activeSel = sel;
      activeTrigger = triggerEl || null;
      if (activeTrigger) {
        activeTrigger.setAttribute("aria-expanded", "true");
        if (activeTrigger.classList) activeTrigger.classList.add("is-open");
      }
      menu.innerHTML = "";

      var opts = sel.options || [];
      var curVal = sel.value;
      var selectedBtn = null;
      var maxLabelChars = 0;
      for (var i = 0; i < opts.length; i++) {
        var opt = opts[i];
        if (!opt || opt.hidden) continue;
        var optText = opt.textContent || opt.label || opt.value || "";
        if (optText.length > maxLabelChars) maxLabelChars = optText.length;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className =
          "tm-cselect-opt" + (opt.value === curVal ? " selected" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("tabindex", "-1");
        btn.setAttribute(
          "aria-selected",
          opt.value === curVal ? "true" : "false",
        );
        btn.setAttribute("data-val", opt.value);
        if (opt.disabled) btn.disabled = true;
        if ((sel.id === "tm-ctrl-ease" || sel.id === "tm-ctrl-out-ease") && opt.value) {
          var cSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          cSvg.setAttribute("class", "tm-cselect-curve-icon");
          cSvg.setAttribute("width", "14");
          cSvg.setAttribute("height", "14");
          cSvg.setAttribute("viewBox", "0 0 14 14");
          cSvg.setAttribute("fill", "none");
          cSvg.setAttribute("stroke", "currentColor");
          cSvg.setAttribute("stroke-width", "1.4");
          cSvg.setAttribute("stroke-linecap", "round");
          cSvg.setAttribute("stroke-linejoin", "round");
          cSvg.setAttribute("aria-hidden", "true");
          var cPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
          cPath.setAttribute("d", curveIconPathForEase(opt.value));
          cSvg.appendChild(cPath);
          btn.appendChild(cSvg);
        }
        var lbl = document.createElement("span");
        lbl.textContent = optText;
        btn.appendChild(lbl);
        if (opt.value === curVal) {
          var chk = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg",
          );
          chk.setAttribute("width", "11");
          chk.setAttribute("height", "11");
          chk.setAttribute("viewBox", "0 0 12 12");
          chk.setAttribute("fill", "none");
          chk.setAttribute("stroke", "currentColor");
          chk.setAttribute("stroke-width", "1.5");
          chk.setAttribute("stroke-linecap", "round");
          chk.setAttribute("stroke-linejoin", "round");
          var p = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "path",
          );
          p.setAttribute("d", "M2.5 6.2L5 8.7L9.5 3.5");
          chk.appendChild(p);
          btn.appendChild(chk);
          selectedBtn = btn;
        }
        menu.appendChild(btn);
      }

      var anchorEl = triggerEl || sel;
      var rect = anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
      if (!rect) return;
      var vw = global.innerWidth || 380;
      var vh = global.innerHeight || 720;
      var minComfort = Math.max(
        rect.width,
        triggerEl ? 156 : 136,
        Math.round(maxLabelChars * 7.2 + 44),
      );
      var menuW = Math.min(vw - 16, minComfort);
      var idealLeft = rect.left + menuW > vw - 8 ? rect.right - menuW : rect.left;
      var left = Math.max(8, Math.min(idealLeft, vw - menuW - 8));
      var spaceBelow = vh - rect.bottom - 10;
      var spaceAbove = rect.top - 10;
      var openAbove = spaceBelow < 150 && spaceAbove > spaceBelow;

      menu.style.width = Math.round(menuW) + "px";
      menu.style.left = Math.round(left) + "px";
      menu.classList.toggle("open-above", openAbove);
      if (openAbove) {
        menu.style.top = "auto";
        menu.style.bottom = Math.round(vh - rect.top + 4) + "px";
        menu.style.maxHeight = Math.max(96, Math.min(224, spaceAbove)) + "px";
      } else {
        menu.style.bottom = "auto";
        menu.style.top = Math.round(rect.bottom + 4) + "px";
        menu.style.maxHeight = Math.max(96, Math.min(224, spaceBelow)) + "px";
      }

      menu.classList.remove("open");
      menu.hidden = false;
      var enabledOpts = getEnabledOptions();
      var initialFocusBtn =
        selectedBtn && !selectedBtn.disabled ? selectedBtn : enabledOpts[0];
      if (focusInitial && initialFocusBtn) {
        focusOption(initialFocusBtn);
      }
      var showFrame = function () {
        if (!menuEl || !activeSel) return;
        menuEl.classList.add("open");
        var scrollTarget = focusInitial ? initialFocusBtn : selectedBtn;
        if (scrollTarget && typeof scrollTarget.scrollIntoView === "function") {
          try {
            scrollTarget.scrollIntoView({ block: "nearest" });
          } catch (eSc) {}
        }
      };
      if (typeof global.requestAnimationFrame === "function") {
        global.requestAnimationFrame(showFrame);
      } else {
        showFrame();
      }
    };

    document.addEventListener(
      "mousedown",
      function (ev) {
        var target = ev.target;
        if (
          menuEl &&
          !menuEl.hidden &&
          target &&
          menuEl.contains &&
          menuEl.contains(target)
        ) {
          var optBtn = target.closest
            ? target.closest(".tm-cselect-opt")
            : null;
          if (optBtn && activeSel && !optBtn.disabled) {
            ev.preventDefault();
            commitOption(optBtn);
          }
          return;
        }

        var ddTrigger =
          target && target.closest
            ? target.closest("button[data-tm-select]")
            : null;
        if (ddTrigger) {
          var backingId = ddTrigger.getAttribute("data-tm-select");
          var backingSel = backingId ? document.getElementById(backingId) : null;
          if (backingSel && !ddTrigger.disabled) {
            ev.preventDefault();
            handledTriggerClick = true;
            if (typeof ddTrigger.focus === "function") ddTrigger.focus();
            openMenu(backingSel, false, ddTrigger);
            return;
          }
        }

        var sel =
          target && target.closest
            ? target.closest("select.tm-dark-select, select.tm-select")
            : null;
        if (sel && !sel.multiple && !(Number(sel.size) > 1)) {
          ev.preventDefault();
          if (typeof sel.focus === "function") sel.focus();
          openMenu(sel, false);
          return;
        }
        closeMenu(false);
      },
      true,
    );

    document.addEventListener("click", function (ev) {
      if (handledTriggerClick) {
        handledTriggerClick = false;
        return;
      }
      // Pointer clicks (ev.detail > 0) are already handled on mousedown;
      // only open from click on keyboard activation (ev.detail === 0).
      if (ev.detail > 0) return;
      var target = ev.target;
      var ddTrigger =
        target && target.closest ? target.closest("button[data-tm-select]") : null;
      if (ddTrigger && !ddTrigger.disabled) {
        var backingId = ddTrigger.getAttribute("data-tm-select");
        var backingSel = backingId ? document.getElementById(backingId) : null;
        if (backingSel) {
          ev.preventDefault();
          openMenu(backingSel, false, ddTrigger);
        }
      }
    });

    document.addEventListener("keydown", function (ev) {
      var ae = document.activeElement;
      if (menuEl && !menuEl.hidden) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          closeMenu(true);
          return;
        }
        if (ev.key === "Tab") {
          closeMenu(true);
          return;
        }
        var insideMenu = ae && menuEl.contains && menuEl.contains(ae);
        var onTrigger = activeTrigger
          ? ae === activeTrigger
          : activeSel && ae === activeSel;
        if (insideMenu || onTrigger) {
          var enabled = getEnabledOptions();
          var curIdx = enabled.indexOf(ae);
          if (
            ev.key === "ArrowDown" ||
            ev.key === "ArrowUp" ||
            ev.key === "Home" ||
            ev.key === "End"
          ) {
            ev.preventDefault();
            ev.stopPropagation();
            if (!enabled.length) return;
            var targetIdx = 0;
            if (ev.key === "Home") {
              targetIdx = 0;
            } else if (ev.key === "End") {
              targetIdx = enabled.length - 1;
            } else if (curIdx >= 0) {
              targetIdx =
                ev.key === "ArrowDown"
                  ? (curIdx + 1) % enabled.length
                  : (curIdx - 1 + enabled.length) % enabled.length;
            } else {
              var selIdx = -1;
              for (var si = 0; si < enabled.length; si++) {
                if (
                  enabled[si].classList &&
                  enabled[si].classList.contains("selected")
                ) {
                  selIdx = si;
                  break;
                }
              }
              targetIdx =
                selIdx >= 0
                  ? selIdx
                  : ev.key === "ArrowDown"
                    ? 0
                    : enabled.length - 1;
            }
            focusOption(enabled[targetIdx]);
            return;
          }
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopPropagation();
            if (insideMenu && curIdx >= 0) {
              commitOption(enabled[curIdx]);
            } else if (onTrigger) {
              closeMenu(true);
            }
            return;
          }
        }
      }
      if (
        ae &&
        ae.matches &&
        ae.matches("button[data-tm-select]") &&
        !ae.disabled
      ) {
        if (ev.key === " " || ev.key === "Enter" || ev.key === "ArrowDown") {
          var ddId = ae.getAttribute("data-tm-select");
          var ddSel = ddId ? document.getElementById(ddId) : null;
          if (ddSel) {
            ev.preventDefault();
            ev.stopPropagation();
            openMenu(ddSel, true, ae);
          }
          return;
        }
      }
      if (
        ae &&
        ae.matches &&
        ae.matches("select.tm-dark-select, select.tm-select") &&
        !ae.multiple &&
        !(Number(ae.size) > 1)
      ) {
        if (ev.key === " " || ev.key === "Enter" || ev.key === "ArrowDown") {
          ev.preventDefault();
          ev.stopPropagation();
          openMenu(ae, true);
        }
      }
    });

    document.addEventListener(
      "scroll",
      function (ev) {
        if (
          menuEl &&
          !menuEl.hidden &&
          ev.target !== menuEl &&
          !(menuEl.contains && menuEl.contains(ev.target))
        ) {
          closeMenu(false);
        }
      },
      true,
    );

    if (global.addEventListener) {
      global.addEventListener("resize", function () {
        closeMenu(false);
      });
    }
  }

  TM.ui = TM.ui || {};
  TM.ui.animations = {
    syncCardText: function (txt) {
      syncCardSampleText(txt);
    },
    refreshFonts: function () {
      var info = document.getElementById("tm-font-info");
      if (info) {
        info.textContent =
          ((global.TM_SYSTEM_FONTS && global.TM_SYSTEM_FONTS.length) || 0) +
          " fonts";
      }
      var ffSel = document.getElementById("tm-ctrl-font-family");
      if (ffSel) {
        var prevVal = ffSel.value;
        ffSel.innerHTML = buildFontFamilyOptionsHTML();
        if (prevVal) {
          for (var i = 0; i < ffSel.options.length; i++) {
            if (ffSel.options[i].value === prevVal) {
              ffSel.value = prevVal;
              break;
            }
          }
        }
      }
      var fSearch = document.getElementById("tm-font-search");
      var fSrc = document.getElementById("tm-font-src");
      if (document.getElementById("tm-font-select")) {
        populateFontSelect(
          fSearch ? fSearch.value : "",
          fSrc ? fSrc.value : "all",
        );
      }
    },
    refreshGallery: function () {
      renderCards();
    },
    openCustomize: function (open) {
      setInspectorOpen(open !== false);
    },
    setCustomizeTab: function (tab) {
      setCustTab(tab);
    },
    canUndo: function () {
      return historyIndex > 0;
    },
    canRedo: function () {
      return historyIndex >= 0 && historyIndex < historyStack.length - 1;
    },
    undo: function () {
      if (historyIndex <= 0) return false;
      historyIndex -= 1;
      applyStateSnapshot(historyStack[historyIndex].data);
      return true;
    },
    redo: function () {
      if (historyIndex >= historyStack.length - 1) return false;
      historyIndex += 1;
      applyStateSnapshot(historyStack[historyIndex].data);
      return true;
    },
    mount: function (container, opts) {
      rootEl = container;
      loadBrowsePrefs();
      initCustomSelectMenus();
      if (TM.preview && TM.preview.stopAllCardGlyphs)
        TM.preview.stopAllCardGlyphs();
      if (opts) {
        if (opts.onToast) callbacks.onToast = opts.onToast;
        if (opts.onRefresh) callbacks.onRefresh = opts.onRefresh;
      }
      var lazyInsp = !!(opts && opts.lazyInspector);
      progressiveRenderEnabled = !!(opts && opts.progressiveRender);
      inspectorMounted = false;
      ensureInspectorMounted = null;

      if (lazyInsp) {
        rootEl.innerHTML =
          buildHTML("gallery") +
          '<div id="tm-customize-view" class="tm-customize-view" hidden></div>';
      } else {
        rootEl.innerHTML = buildHTML();
      }

      var galViewEl = document.getElementById("tm-gallery-view");
      var inlineSearchEl = document.getElementById("tm-inline-search-box");
      if (galViewEl) galViewEl.hidden = !!state.inspectorOpen;

      var searchCloseBtn = document.getElementById("tm-btn-search-close");
      var searchEl = document.getElementById("tm-anim-search");
      function syncSearchClearBtn() {
        if (!searchCloseBtn) return;
        searchCloseBtn.hidden = !(searchEl && searchEl.value && searchEl.value.length > 0);
      }
      syncSearchClearBtn();
      if (searchCloseBtn) {
        searchCloseBtn.addEventListener("click", function () {
          state.query = "";
          if (searchEl) searchEl.value = "";
          syncSearchClearBtn();
          renderCards();
        });
      }
      if (searchEl) {
        searchEl.addEventListener("input", function () {
          state.query = searchEl.value || "";
          syncSearchClearBtn();
          if (searchTimer) global.clearTimeout(searchTimer);
          searchTimer = global.setTimeout(renderCards, 90);
        });
        searchEl.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape") {
            state.query = "";
            searchEl.value = "";
            syncSearchClearBtn();
            renderCards();
          }
        });
      }

      var catSelect = document.getElementById("tm-cat-select");
      if (catSelect) {
        catSelect.value = state.category || "all";
        catSelect.addEventListener("change", function () {
          state.category = catSelect.value || "all";
          saveBrowsePrefs();
          renderCards();
        });
      }

      var custBtn = document.getElementById("tm-btn-customize");
      if (custBtn) {
        custBtn.addEventListener("click", function () {
          setInspectorOpen(true);
        });
      }

      // Bind gallery toolbar dropdowns immediately (independent of lazy inspector).
      var gPhaseSeg = document.getElementById("tm-phase-seg");
      if (gPhaseSeg) {
        if (gPhaseSeg.tagName === "SELECT") {
          gPhaseSeg.addEventListener("change", function () {
            state.phase = gPhaseSeg.value || "in";
            state.duration = state.phase === "out" ? state.outDuration : state.inDuration;
            syncPair("tm-ctrl-dur", null, state.duration);
            syncContextualControls(findPreset(state.selectedId));
            updateStage();
          });
        } else {
          gPhaseSeg.addEventListener("click", function (ev) {
            var b = ev.target.closest ? ev.target.closest("button") : null;
            if (!b || b.disabled) return;
            state.phase = b.getAttribute("data-phase");
            state.duration = state.phase === "out" ? state.outDuration : state.inDuration;
            syncPair("tm-ctrl-dur", null, state.duration);
            syncContextualControls(findPreset(state.selectedId));
            updateStage();
          });
        }
      }
      var gTgtSeg = document.getElementById("tm-target-seg");
      if (gTgtSeg) {
        if (gTgtSeg.tagName === "SELECT") {
          gTgtSeg.addEventListener("change", function () {
            state.targeting = gTgtSeg.value || "full";
            saveBrowsePrefs();
            if (TM.segmentation && typeof TM.segmentation.segment === "function") {
              var normUnit = state.targeting === "letter" ? "character" : state.targeting;
              TM.segmentation.segment(getPreviewSampleText(), normUnit);
            }
            syncUnitSegUI();
            var advBtns = document.querySelectorAll ? document.querySelectorAll("#tm-adv-target-seg button") : [];
            for (var j = 0; j < advBtns.length; j++) advBtns[j].classList.remove("active");
            syncContextualControls(findPreset(state.selectedId));
            updateStage();
          });
        } else {
          gTgtSeg.addEventListener("click", function (ev) {
            var b = ev.target.closest ? ev.target.closest("button") : null;
            if (!b || b.disabled) return;
            var nextTarget = b.getAttribute("data-target");
            state.targeting = state.targeting === nextTarget ? "full" : nextTarget;
            saveBrowsePrefs();
            if (TM.segmentation && typeof TM.segmentation.segment === "function") {
              var normUnit = state.targeting === "letter" ? "character" : state.targeting;
              TM.segmentation.segment(getPreviewSampleText(), normUnit);
            }
            syncUnitSegUI();
            var advBtns = document.querySelectorAll ? document.querySelectorAll("#tm-adv-target-seg button") : [];
            for (var j = 0; j < advBtns.length; j++) advBtns[j].classList.remove("active");
            syncContextualControls(findPreset(state.selectedId));
            updateStage();
          });
        }
      }
      var gSpdSeg = document.getElementById("tm-speed-seg");
      if (gSpdSeg) {
        if (gSpdSeg.tagName === "SELECT") {
          gSpdSeg.addEventListener("change", function () {
            state.speed = Number(gSpdSeg.value) || 1;
            syncPair("tm-ctrl-speed", "tm-ctrl-speed-num", state.speed);
            syncSpeedSegUI();
            updateStage();
          });
        } else {
          gSpdSeg.addEventListener("click", function (ev) {
            var b = ev.target.closest ? ev.target.closest("button") : null;
            if (!b || b.disabled) return;
            state.speed = Number(b.getAttribute("data-speed")) || 1;
            syncPair("tm-ctrl-speed", "tm-ctrl-speed-num", state.speed);
            syncSpeedSegUI();
            updateStage();
          });
        }
      }

      function bindInspectorControls() {
        if (inspectorMounted) return;
        inspectorMounted = true;
        var custViewEl = document.getElementById("tm-customize-view");
        if (lazyInsp && custViewEl && !document.getElementById("tm-btn-back-gallery")) {
          var tmpWrap = document.createElement("div");
          tmpWrap.innerHTML = buildHTML("inspector");
          var builtView = tmpWrap.firstChild;
          if (builtView && custViewEl.parentNode) {
            custViewEl.parentNode.replaceChild(builtView, custViewEl);
            custViewEl = builtView;
          }
        }
        if (custViewEl) custViewEl.hidden = !state.inspectorOpen;
        syncCustTabsUI();

        var custTabMap = {
          "tm-cust-tab-motion": "motion",
          "tm-cust-tab-style": "style",
          "tm-cust-tab-layout": "layout",
          "tm-cust-tab-sfx": "sfx",
        };
        for (var ctId in custTabMap) {
          if (Object.prototype.hasOwnProperty.call(custTabMap, ctId)) {
            (function (btnId, tabName) {
              var btnEl = document.getElementById(btnId);
              if (btnEl) {
                btnEl.addEventListener("click", function () {
                  setCustTab(tabName);
                });
              }
            })(ctId, custTabMap[ctId]);
          }
        }

        var backBtn = document.getElementById("tm-btn-back-gallery");
        if (backBtn) {
          backBtn.addEventListener("click", function () {
            setInspectorOpen(false);
          });
        }

      var custSaveBtn = document.getElementById("tm-btn-cust-save");
      var inlineSaveBox = document.getElementById("tm-inline-save-box");
      if (inlineSaveBox) inlineSaveBox.hidden = true;
      var inlineSaveInput = document.getElementById("tm-save-preset-name");
      var confirmSaveBtn = document.getElementById("tm-btn-confirm-save");
      var cancelSaveBtn = document.getElementById("tm-btn-cancel-save");
      if (custSaveBtn && inlineSaveBox) {
        custSaveBtn.addEventListener("click", function () {
          inlineSaveBox.hidden = !inlineSaveBox.hidden;
          if (!inlineSaveBox.hidden && inlineSaveInput) {
            var cur = findPreset(state.selectedId);
            inlineSaveInput.value =
              (cur ? cur.name : "Custom") +
              " (" +
              Math.round(Number(state.duration) * 1000) +
              "ms)";
            if (typeof inlineSaveInput.focus === "function")
              inlineSaveInput.focus();
            if (typeof inlineSaveInput.select === "function")
              inlineSaveInput.select();
          }
        });
      }
      if (confirmSaveBtn) {
        confirmSaveBtn.addEventListener("click", function () {
          var nm =
            inlineSaveInput && inlineSaveInput.value
              ? inlineSaveInput.value.trim()
              : "";
          TM.ui.animations.savePreset(nm);
          if (inlineSaveBox) inlineSaveBox.hidden = true;
        });
      }
      if (cancelSaveBtn && inlineSaveBox) {
        cancelSaveBtn.addEventListener("click", function () {
          inlineSaveBox.hidden = true;
        });
      }
      if (inlineSaveInput) {
        inlineSaveInput.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            TM.ui.animations.savePreset(inlineSaveInput.value.trim());
            if (inlineSaveBox) inlineSaveBox.hidden = true;
          } else if (ev.key === "Escape") {
            if (inlineSaveBox) inlineSaveBox.hidden = true;
          }
        });
      }

      var custResetBtn = document.getElementById("tm-btn-cust-reset");
      if (custResetBtn) {
        custResetBtn.addEventListener("click", function () {
          TM.ui.animations.reset();
        });
      }

      var custUndoBtn = document.getElementById("tm-btn-cust-undo");
      var custRedoBtn = document.getElementById("tm-btn-cust-redo");
      if (custUndoBtn) {
        custUndoBtn.addEventListener("click", function () {
          TM.ui.animations.undo();
        });
      }
      if (custRedoBtn) {
        custRedoBtn.addEventListener("click", function () {
          TM.ui.animations.redo();
        });
      }
      if (custViewEl) {
        custViewEl.addEventListener("pointerdown", function (ev) {
          var tg = ev && ev.target;
          if (
            tg &&
            (tg.type === "range" ||
              (tg.classList && tg.classList.contains("tm-bar-range")))
          ) {
            isPointerDragging = true;
          }
        });
      }
      if (!historyDragListenersBound && typeof document !== "undefined" && document.addEventListener) {
        historyDragListenersBound = true;
        var finishRangeDrag = function () {
          if (isPointerDragging) {
            isPointerDragging = false;
            recordHistorySnapshot(true);
          }
        };
        document.addEventListener("pointerup", finishRangeDrag);
        document.addEventListener("pointercancel", finishRangeDrag);
      }

      var curveGrid = document.getElementById("tm-curve-grid");
      if (curveGrid) {
        curveGrid.addEventListener("click", function (ev) {
          var pill = ev.target.closest
            ? ev.target.closest(".tm-curve-pill")
            : null;
          if (!pill) return;
          state.ease = pill.getAttribute("data-ease") || "expoOut";
          var easeDrop = document.getElementById("tm-ctrl-ease");
          if (easeDrop) easeDrop.value = state.ease;
          syncContextualControls(findPreset(state.selectedId));
          updateStage();
        });
      }

      var orderSel = document.getElementById("tm-ctrl-order-sel");
      if (orderSel) {
        orderSel.addEventListener("change", function () {
          state.order = orderSel.value || "forward";
          var ordDrop = document.getElementById("tm-ctrl-order");
          if (ordDrop) ordDrop.value = state.order;
          syncOrderSegUI();
          updateStage();
          recordHistorySnapshot(true);
        });
      }

      var moreTog = document.getElementById("tm-more-opts-toggle");
      var moreBody = document.getElementById("tm-more-opts-body");
      var moreCard = document.getElementById("tm-more-opts-card");
      if (moreBody) moreBody.hidden = true;
      if (moreTog && moreBody) {
        moreTog.addEventListener("click", function () {
          moreBody.hidden = !moreBody.hidden;
          moreTog.setAttribute(
            "aria-expanded",
            moreBody.hidden ? "false" : "true",
          );
          if (moreCard && moreCard.classList)
            moreCard.classList.toggle("open", !moreBody.hidden);
        });
      }

      var jumpFx = document.getElementById("tm-jump-effects");
      var jumpPlug = document.getElementById("tm-jump-plugins");
      var openDiagTab = function (tabName) {
        if (TM.diagnostics && typeof TM.diagnostics.setOpen === "function") {
          TM.diagnostics.setOpen(true);
        } else {
          var drawer = document.getElementById("tm-diag-drawer");
          var animTab = document.getElementById("tab-animations");
          var gearBtn = document.getElementById("tm-btn-settings");
          var shell = document.getElementById("tm-shell");
          if (drawer) drawer.hidden = false;
          if (animTab) animTab.hidden = true;
          if (shell && shell.classList) shell.classList.add("is-settings-open");
          if (gearBtn && gearBtn.classList) gearBtn.classList.add("active");
        }
        if (TM.nav && typeof TM.nav.go === "function") TM.nav.go(tabName);
      };
      if (jumpFx)
        jumpFx.addEventListener("click", function () {
          openDiagTab("effects");
        });
      if (jumpPlug)
        jumpPlug.addEventListener("click", function () {
          openDiagTab("plugins");
        });

      var wigExp = document.getElementById("tm-wiggle-expand");
      var wigBody = document.getElementById("tm-wiggle-body");
      if (wigBody) wigBody.hidden = true;
      var wigCard = document.getElementById("tm-wiggle-card");
      var wigChk = document.getElementById("tm-toggle-wiggle");
      if (wigExp && wigBody) {
        wigExp.addEventListener("click", function () {
          wigBody.hidden = !wigBody.hidden;
          wigExp.setAttribute(
            "aria-expanded",
            wigBody.hidden ? "false" : "true",
          );
          if (wigCard && wigCard.classList)
            wigCard.classList.toggle("open", !wigBody.hidden);
        });
      }
      if (wigChk) {
        wigChk.addEventListener("change", function () {
          state.wiggleEnabled = !!this.checked;
          if (state.wiggleEnabled && wigBody && wigBody.hidden) {
            wigBody.hidden = false;
            if (wigExp) wigExp.setAttribute("aria-expanded", "true");
            if (wigCard && wigCard.classList) wigCard.classList.add("open");
          }
          updateStage();
        });
      }

      var mbExp = document.getElementById("tm-motionblur-expand");
      var mbBody = document.getElementById("tm-motionblur-body");
      if (mbBody) mbBody.hidden = true;
      var mbCard = document.getElementById("tm-motionblur-card");
      var mbChk = document.getElementById("tm-toggle-motionblur");
      var ulOptsInit = document.getElementById("tm-underline-opts");
      if (ulOptsInit) ulOptsInit.hidden = !state.textUnderline;

      var brandSel = document.getElementById("tm-brand-style-select");
      var brandApplyBtn = document.getElementById("tm-btn-brand-apply");
      var brandDelBtn = document.getElementById("tm-btn-brand-delete");
      var brandNameInp = document.getElementById("tm-brand-style-name");
      var brandSaveBtn = document.getElementById("tm-btn-brand-save");
      syncBrandStylesDropdown();
      if (brandSel) {
        brandSel.addEventListener("change", function () {
          var hasVal = !!brandSel.value;
          if (brandApplyBtn) brandApplyBtn.disabled = !hasVal;
          if (brandDelBtn) brandDelBtn.disabled = !hasVal;
        });
      }
      if (brandSaveBtn && brandNameInp) {
        brandSaveBtn.addEventListener("click", function () {
          var nm = String(brandNameInp.value || "").trim();
          if (!nm) {
            if (callbacks.onToast) callbacks.onToast("Enter a brand style name first.", true);
            return;
          }
          if (!TM.presets || typeof TM.presets.saveBrandStyle !== "function") return;
          var savedStyle = TM.presets.saveBrandStyle(nm, extractBrandStyleFromState());
          if (!savedStyle) return;
          brandNameInp.value = "";
          syncBrandStylesDropdown(savedStyle.id);
          if (callbacks.onToast) {
            callbacks.onToast('Saved brand style "' + savedStyle.name + '" (motion untouched).', false);
          }
        });
      }
      if (brandApplyBtn && brandSel) {
        brandApplyBtn.addEventListener("click", function () {
          var id = brandSel.value;
          if (!id || !TM.presets || typeof TM.presets.getBrandStyles !== "function") return;
          var allBrands = TM.presets.getBrandStyles();
          var found = null;
          for (var bi = 0; bi < allBrands.length; bi++) {
            if (allBrands[bi] && allBrands[bi].id === id) { found = allBrands[bi]; break; }
          }
          if (!found || !applyBrandStyleToState(found.style)) return;
          var ffSel = document.getElementById("tm-ctrl-font-family");
          var missingFont = "";
          if (ffSel) {
            var wantFont = found.style.fontFamily || "system";
            var hasFont = false;
            if (ffSel.options) {
              for (var fi = 0; fi < ffSel.options.length; fi++) {
                if (ffSel.options[fi].value === wantFont) { hasFont = true; break; }
              }
            }
            ffSel.value = hasFont ? wantFont : "system";
            if (!hasFont && wantFont && wantFont !== "system") missingFont = wantFont;
          }
          syncPair("tm-ctrl-font-size", null, state.fontSize);
          var strokeBodyEl = document.getElementById("tm-stroke-body");
          if (strokeBodyEl) strokeBodyEl.hidden = !state.strokeEnabled;
          var shadowBodyEl = document.getElementById("tm-shadow-body");
          if (shadowBodyEl) shadowBodyEl.hidden = !state.shadowEnabled;
          syncTextStyleUI();
          syncContextualControls(findPreset(state.selectedId));
          pushDesignLive();
          updateStage();
          if (callbacks.onToast) {
            if (missingFont) {
              callbacks.onToast('Applied "' + found.name + '". Font "' + missingFont + '" is not installed — using fallback.', true);
            } else {
              callbacks.onToast('Applied brand style "' + found.name + '" to current preset.', false);
            }
          }
        });
      }
      if (brandDelBtn && brandSel) {
        brandDelBtn.addEventListener("click", function () {
          var id = brandSel.value;
          if (!id || !TM.presets || typeof TM.presets.deleteBrandStyle !== "function") return;
          TM.presets.deleteBrandStyle(id);
          syncBrandStylesDropdown("");
          if (callbacks.onToast) callbacks.onToast("Deleted brand style.", false);
        });
      }

      var fontFamilySel = document.getElementById("tm-ctrl-font-family");
      if (fontFamilySel) {
        fontFamilySel.addEventListener("change", function () {
          var opt = this.options && this.options[this.selectedIndex];
          state.fontFamily = this.value || "system";
          state.fontPs =
            (opt && opt.getAttribute && opt.getAttribute("data-ps")) ||
            "Arial-BoldMT";
          state.fontPath =
            (opt && opt.getAttribute && opt.getAttribute("data-path")) || "";
          markDesignDirty("fontFamily");
          pushDesignLive();
        });
      }

      bindBarControl("tm-ctrl-font-size", "fontSize", {
        designOnly: true,
        afterChange: function (v) {
          state.aeFontSize = v;
          markDesignDirty("fontSize");
          pushDesignLive();
        },
      });

      var styleBtns = {
        "tm-style-bold": "textBold",
        "tm-style-italic": "textItalic",
        "tm-style-underline": "textUnderline",
        "tm-style-strike": "textStrikethrough",
      };
      for (var stId in styleBtns) {
        if (Object.prototype.hasOwnProperty.call(styleBtns, stId)) {
          (function (btnId, propKey) {
            var stBtn = document.getElementById(btnId);
            if (stBtn) {
              stBtn.addEventListener("click", function () {
                state[propKey] = !state[propKey];
                markDesignDirty(propKey);
                syncTextStyleUI();
                pushDesignLive();
              });
            }
          })(stId, styleBtns[stId]);
        }
      }

      var caseBtnMap = {
        "tm-case-original": "original",
        "tm-style-allcaps": "uppercase",
        "tm-case-lowercase": "lowercase",
        "tm-case-title": "title",
        "tm-case-sentence": "sentence",
      };
      for (var cbId in caseBtnMap) {
        if (Object.prototype.hasOwnProperty.call(caseBtnMap, cbId)) {
          (function (btnId, nextCase) {
            var btnEl = document.getElementById(btnId);
            if (btnEl) {
              btnEl.addEventListener("click", function () {
                state.textCase = nextCase;
                state.textAllCaps = nextCase === "uppercase";
                markDesignDirty("textCase");
                syncTextStyleUI();
                pushDesignLive();
              });
            }
          })(cbId, caseBtnMap[cbId]);
        }
      }

      var ulModeSeg = document.getElementById("tm-underline-mode-seg");
      if (ulModeSeg) {
        ulModeSeg.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("button") : null;
          if (!b) return;
          state.underlineMode = b.getAttribute("data-ul-mode") || "full";
          markDesignDirty("underlineMode");
          syncTextStyleUI();
          pushDesignLive();
        });
      }

      bindBarControl("tm-ctrl-underline-thick", "underlineThickness", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("underlineThickness");
          pushDesignLive();
        },
      });

      var bindCssColorControl = function (
        pickerId,
        textId,
        getFallback,
        onValid,
      ) {
        var pEl = document.getElementById(pickerId);
        var tEl = document.getElementById(textId);
        if (pEl) {
          pEl.addEventListener("input", function () {
            var res = parseAnyCssColor(this.value, getFallback());
            if (tEl) tEl.value = res.hex;
            onValid(res, res.hex);
          });
        }
        if (tEl) {
          var commitTextColor = function (liveOnly) {
            var raw = String(tEl.value || "").trim();
            var res = parseAnyCssColor(raw, getFallback());
            if (res.ok) {
              var displayVal = /^#/.test(res.raw) ? res.hex : res.raw;
              if (!liveOnly) tEl.value = displayVal;
              if (pEl) pEl.value = res.hex;
              onValid(res, displayVal);
            } else if (!liveOnly) {
              tEl.value = String(getFallback() || "#FFFFFF");
            }
          };
          tEl.addEventListener("input", function () {
            commitTextColor(true);
          });
          tEl.addEventListener("change", function () {
            commitTextColor(false);
          });
          tEl.addEventListener("blur", function () {
            commitTextColor(false);
          });
          tEl.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter") {
              commitTextColor(false);
              if (typeof tEl.blur === "function") tEl.blur();
            }
          });
        }
      };

      var txtColEl = document.getElementById("tm-preview-color");
      var txtColHex = document.getElementById("tm-preview-color-hex");
      bindCssColorControl(
        "tm-preview-color",
        "tm-preview-color-hex",
        function () {
          return state.textCssColor || state.textColor || "#FFFFFF";
        },
        function (res, displayVal) {
          state.textColor = res.hex;
          state.textCssColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          var activeP = findPreset(state.selectedId);
          if (!activeP || !activeP.proceduralDefaults || !activeP.proceduralDefaults.baseColor) {
            state.baseColor = res.hex;
            var baseColPickerEl = document.getElementById("tm-ctrl-base-color");
            var baseColTxtEl = document.getElementById("tm-ctrl-base-color-text");
            if (baseColPickerEl) baseColPickerEl.value = res.hex;
            if (baseColTxtEl) baseColTxtEl.value = state.textCssColor;
          }
          if (TM.preview && typeof TM.preview.setTextColor === "function")
            TM.preview.setTextColor(state.textCssColor);
          markDesignDirty("textColor");
          pushDesignLive();
        },
      );

      var strokeExp = document.getElementById("tm-stroke-expand");
      var strokeBody = document.getElementById("tm-stroke-body");
      var strokeCard = document.getElementById("tm-stroke-card");
      var strokeChk = document.getElementById("tm-toggle-stroke");
      if (strokeBody) strokeBody.hidden = true;
      if (strokeExp && strokeBody) {
        strokeExp.addEventListener("click", function () {
          strokeBody.hidden = !strokeBody.hidden;
          strokeExp.setAttribute(
            "aria-expanded",
            strokeBody.hidden ? "false" : "true",
          );
          if (strokeCard && strokeCard.classList)
            strokeCard.classList.toggle("open", !strokeBody.hidden);
        });
      }
      if (strokeChk) {
        strokeChk.addEventListener("change", function () {
          state.strokeEnabled = !!this.checked;
          if (state.strokeEnabled && strokeBody && strokeBody.hidden) {
            strokeBody.hidden = false;
            if (strokeExp) strokeExp.setAttribute("aria-expanded", "true");
            if (strokeCard && strokeCard.classList)
              strokeCard.classList.add("open");
          }
          markDesignDirty("stroke");
          pushDesignLive();
        });
      }
      bindBarControl("tm-ctrl-text-stroke-w", "textStrokeWidth", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("stroke");
          pushDesignLive();
        },
      });
      bindCssColorControl(
        "tm-ctrl-text-stroke-color",
        "tm-ctrl-text-stroke-color-text",
        function () {
          return state.textStrokeColor || "#000000";
        },
        function (res) {
          state.textStrokeColor = res.hex;
          markDesignDirty("stroke");
          pushDesignLive();
        },
      );

      var shadowExp = document.getElementById("tm-shadow-expand");
      var shadowBody = document.getElementById("tm-shadow-body");
      var shadowCard = document.getElementById("tm-shadow-card");
      var shadowChk = document.getElementById("tm-toggle-shadow");
      if (shadowBody) shadowBody.hidden = true;
      if (shadowExp && shadowBody) {
        shadowExp.addEventListener("click", function () {
          shadowBody.hidden = !shadowBody.hidden;
          shadowExp.setAttribute(
            "aria-expanded",
            shadowBody.hidden ? "false" : "true",
          );
          if (shadowCard && shadowCard.classList)
            shadowCard.classList.toggle("open", !shadowBody.hidden);
        });
      }
      if (shadowChk) {
        shadowChk.addEventListener("change", function () {
          state.shadowEnabled = !!this.checked;
          if (state.shadowEnabled && shadowBody && shadowBody.hidden) {
            shadowBody.hidden = false;
            if (shadowExp) shadowExp.setAttribute("aria-expanded", "true");
            if (shadowCard && shadowCard.classList)
              shadowCard.classList.add("open");
          }
          markDesignDirty("shadow");
          pushDesignLive();
        });
      }
      bindBarControl("tm-ctrl-shadow-opacity", "shadowOpacity", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("shadow");
          pushDesignLive();
        },
      });
      bindBarControl("tm-ctrl-shadow-distance", "shadowDistance", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("shadow");
          pushDesignLive();
        },
      });
      bindBarControl("tm-ctrl-shadow-softness", "shadowSoftness", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("shadow");
          pushDesignLive();
        },
      });
      bindCssColorControl(
        "tm-ctrl-shadow-color",
        "tm-ctrl-shadow-color-text",
        function () {
          return state.shadowColor || "#000000";
        },
        function (res) {
          state.shadowColor = res.hex;
          markDesignDirty("shadow");
          pushDesignLive();
        },
      );

      var bgSegEl = document.getElementById("tm-bg-group");
      if (bgSegEl) {
        bgSegEl.addEventListener("click", function (ev) {
          var d = ev.target.closest ? ev.target.closest(".tm-bg-dot") : null;
          if (!d) return;
          var bg = d.getAttribute("data-bg") || "dark";
          state.stageBg = bg;
          var dots = bgSegEl.querySelectorAll(".tm-bg-dot");
          for (var i = 0; i < dots.length; i++)
            dots[i].classList.toggle("active", dots[i] === d);
          if (TM.preview && typeof TM.preview.setBackground === "function")
            TM.preview.setBackground(bg);
          if (
            bg === "light" &&
            String(state.textColor || "#FFFFFF").toUpperCase() === "#FFFFFF"
          ) {
            state.textColor = "#141416";
            state.textCssColor = "#141416";
            if (txtColEl) txtColEl.value = "#141416";
            if (txtColHex) txtColHex.value = "#141416";
            if (TM.preview && typeof TM.preview.setTextColor === "function")
              TM.preview.setTextColor("#141416");
            pushDesignLive();
          } else if (
            bg === "dark" &&
            String(state.textColor || "").toUpperCase() === "#141416"
          ) {
            state.textColor = "#FFFFFF";
            state.textCssColor = "#FFFFFF";
            if (txtColEl) txtColEl.value = "#FFFFFF";
            if (txtColHex) txtColHex.value = "#FFFFFF";
            if (TM.preview && typeof TM.preview.setTextColor === "function")
              TM.preview.setTextColor("#FFFFFF");
            pushDesignLive();
          }
        });
      }

      bindBarControl("tm-ctrl-line-height", "lineHeight", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("lineHeight");
          pushDesignLive();
        },
      });
      bindBarControl("tm-ctrl-word-gap", "wordGap", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("wordGap");
          pushDesignLive();
        },
      });
      bindBarControl("tm-ctrl-letter-gap", "letterGap", {
        designOnly: true,
        afterChange: function () {
          markDesignDirty("letterGap");
          pushDesignLive();
        },
      });

      var textAlignSeg = document.getElementById("tm-text-align-seg");
      if (textAlignSeg) {
        textAlignSeg.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("button") : null;
          if (!b) return;
          state.textAlign = b.getAttribute("data-align") || "center";
          markDesignDirty("textAlign");
          syncAlignAndPosUI();
          pushDesignLive();
        });
      }

      var posGridEl = document.getElementById("tm-pos-grid");
      if (posGridEl) {
        var activatePosDot = function (dot) {
          var anc = dot.getAttribute("data-anchor") || "center";
          var coords = ANCHOR_PRESETS[anc] || { x: 0, y: 0 };
          state.posAnchor = anc;
          state.posX = coords.x;
          state.posY = coords.y;
          state.explicitPosition = true;
          syncPair("tm-ctrl-pos-x", null, state.posX);
          syncPair("tm-ctrl-pos-y", null, state.posY);
          syncAlignAndPosUI();
          pushDesignLive();
        };
        posGridEl.addEventListener("click", function (ev) {
          var dot = ev.target.closest ? ev.target.closest(".tm-pos-dot") : null;
          if (!dot) return;
          activatePosDot(dot);
        });
        posGridEl.addEventListener("keydown", function (ev) {
          var dot = ev.target.closest ? ev.target.closest(".tm-pos-dot") : null;
          if (!dot) return;
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopPropagation();
            activatePosDot(dot);
            return;
          }
          if (
            ev.key !== "ArrowRight" &&
            ev.key !== "ArrowLeft" &&
            ev.key !== "ArrowDown" &&
            ev.key !== "ArrowUp"
          ) {
            return;
          }
          ev.preventDefault();
          var dots = posGridEl.querySelectorAll
            ? posGridEl.querySelectorAll(".tm-pos-dot")
            : [];
          var idx = -1;
          for (var i = 0; i < dots.length; i++) {
            if (dots[i] === dot) {
              idx = i;
              break;
            }
          }
          if (idx < 0) return;
          var row = Math.floor(idx / 3);
          var col = idx % 3;
          if (ev.key === "ArrowRight") col = Math.min(2, col + 1);
          else if (ev.key === "ArrowLeft") col = Math.max(0, col - 1);
          else if (ev.key === "ArrowDown") row = Math.min(2, row + 1);
          else if (ev.key === "ArrowUp") row = Math.max(0, row - 1);
          var nextIdx = row * 3 + col;
          if (nextIdx >= dots.length || nextIdx === idx) return;
          for (var j = 0; j < dots.length; j++) {
            if (typeof dots[j].setAttribute === "function")
              dots[j].setAttribute("tabindex", j === nextIdx ? "0" : "-1");
          }
          if (typeof dots[nextIdx].focus === "function") dots[nextIdx].focus();
        });
      }

      var layoutSyncSeg = document.getElementById("tm-layout-sync-seg");
      if (layoutSyncSeg) {
        layoutSyncSeg.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("button") : null;
          if (!b) return;
          state.syncLayoutToClip = b.getAttribute("data-sync") !== "preview";
          syncAlignAndPosUI();
        });
      }

      bindBarControl("tm-ctrl-pos-x", "posX", {
        designOnly: true,
        afterChange: function () {
          state.explicitPosition = true;
          syncAlignAndPosUI();
          pushDesignLive();
        },
      });
      bindBarControl("tm-ctrl-pos-y", "posY", {
        designOnly: true,
        afterChange: function () {
          state.explicitPosition = true;
          syncAlignAndPosUI();
          pushDesignLive();
        },
      });

      var kfInterpSel = document.getElementById("tm-kf-interp-sel");
      if (kfInterpSel) {
        kfInterpSel.addEventListener("change", function () {
          state.kfInterpolation = kfInterpSel.value || "autoBezier";
          syncKeyframesUI();
          scheduleStageUpdate();
          recordHistorySnapshot(true);
        });
      }

      bindBarControl("tm-ctrl-in-dur", "inDuration", {
        afterChange: function (v) {
          if (state.phase !== "out") {
            state.duration = v;
            syncPair("tm-ctrl-dur", null, v);
          }
        },
      });
      bindBarControl("tm-ctrl-out-dur", "outDuration", {
        afterChange: function (v) {
          if (state.phase === "out") {
            state.duration = v;
            syncPair("tm-ctrl-dur", null, v);
          }
        },
      });
      bindBarControl("tm-ctrl-kf-ease", "kfEase");
      if (mbExp && mbBody) {
        mbExp.addEventListener("click", function () {
          mbBody.hidden = !mbBody.hidden;
          mbExp.setAttribute("aria-expanded", mbBody.hidden ? "false" : "true");
          if (mbCard && mbCard.classList)
            mbCard.classList.toggle("open", !mbBody.hidden);
        });
      }
      if (mbChk) {
        mbChk.addEventListener("change", function () {
          state.motionBlurEnabled = !!this.checked;
          if (state.motionBlurEnabled && mbBody && mbBody.hidden) {
            mbBody.hidden = false;
            if (mbExp) mbExp.setAttribute("aria-expanded", "true");
            if (mbCard && mbCard.classList) mbCard.classList.add("open");
          }
          updateStage();
        });
      }

      // Gallery toolbar dropdowns are already bound in bindGalleryToolbar above; previewTextEl is coalesced in panel.js.

      var advSeg = document.getElementById("tm-adv-target-seg");
      if (advSeg) {
        advSeg.addEventListener("click", function (ev) {
          var b = ev.target.closest ? ev.target.closest("button") : null;
          if (!b) return;
          state.targeting = b.getAttribute("data-target");
          saveBrowsePrefs();
          var tBtns = document.querySelectorAll("#tm-target-seg button");
          for (var i = 0; i < tBtns.length; i++)
            tBtns[i].classList.remove("active");
          var aBtns = advSeg.querySelectorAll("button");
          for (var j = 0; j < aBtns.length; j++)
            aBtns[j].classList.toggle("active", aBtns[j] === b);
          syncContextualControls(findPreset(state.selectedId));
          updateStage();
        });
      }
      var rsIn = document.getElementById("tm-ctrl-range-start");
      var reIn = document.getElementById("tm-ctrl-range-end");
      var kwIn = document.getElementById("tm-ctrl-keyword");
      var stratSel = document.getElementById("tm-ctrl-ppro-strategy");
      var mogrtIn = document.getElementById("tm-ctrl-mogrt-file");
      if (rsIn)
        rsIn.addEventListener("input", function () {
          state.rangeStart = Math.max(0, Number(this.value) || 0);
          scheduleStageUpdate();
        });
      if (reIn)
        reIn.addEventListener("input", function () {
          state.rangeEnd = Math.max(1, Number(this.value) || 1);
          scheduleStageUpdate();
        });
      if (kwIn)
        kwIn.addEventListener("input", function () {
          state.keyword = this.value;
          scheduleStageUpdate();
        });
      if (stratSel)
        stratSel.addEventListener("change", function () {
          state.pproStrategy = this.value;
          syncUnitSegUI();
          syncTimingPreviewAndWarnings(findPreset(state.selectedId));
        });
      if (mogrtIn)
        mogrtIn.addEventListener("input", function () {
          state.mogrtFile = this.value.trim();
          syncTimingPreviewAndWarnings(findPreset(state.selectedId));
        });

      var capTimTog = document.getElementById("tm-caption-timings-toggle");
      var capTimBody = document.getElementById("tm-caption-timings-body");
      var capTimCard = document.getElementById("tm-caption-timings-card");
      if (capTimTog && capTimBody) {
        capTimTog.addEventListener("click", function () {
          capTimBody.hidden = !capTimBody.hidden;
          capTimTog.setAttribute(
            "aria-expanded",
            capTimBody.hidden ? "false" : "true",
          );
          if (capTimCard && capTimCard.classList) {
            capTimCard.classList.toggle("open", !capTimBody.hidden);
          }
        });
      }

      bindBarControl("tm-ctrl-max-words", "maxWordsPerLine", {
        toState: function (v) {
          return Math.max(0, Math.round(Number(v) || 0));
        },
        afterChange: function () {
          markDesignDirty("wrap");
          syncCaptionsUI();
          syncUnitSegUI();
          pushDesignLive();
          updateStage();
        },
      });

      var autoWrapChk = document.getElementById("tm-toggle-autowrap");
      if (autoWrapChk) {
        autoWrapChk.addEventListener("change", function () {
          state.autoWrap = !!this.checked;
          markDesignDirty("wrap");
          syncCaptionsUI();
          syncUnitSegUI();
          pushDesignLive();
          updateStage();
        });
      }

      var wordHlChk = document.getElementById("tm-toggle-word-hl");
      if (wordHlChk) {
        wordHlChk.addEventListener("change", function () {
          state.wordHighlightEnabled = !!this.checked;
          markDesignDirty("wordHighlight");
          if (state.wordHighlightEnabled && state.targeting === "full") {
            state.targeting = "word";
            syncUnitSegUI();
          }
          syncCaptionsUI();
          syncContextualControls(findPreset(state.selectedId));
          updateStage();
        });
      }

      bindCssColorControl(
        "tm-ctrl-word-hl-color",
        "tm-ctrl-word-hl-color-text",
        function () {
          return state.highlightColor || "#FFD400";
        },
        function (res, displayVal) {
          state.highlightColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          var otherPicker = document.getElementById("tm-ctrl-hl-color");
          var otherTxt = document.getElementById("tm-ctrl-hl-color-text");
          if (otherPicker) otherPicker.value = res.hex;
          if (otherTxt) otherTxt.value = state.highlightColor;
          scheduleStageUpdate();
        },
      );

      var syncMarkersBtn = document.getElementById("tm-btn-sync-markers");
      if (syncMarkersBtn) {
        syncMarkersBtn.addEventListener("click", function () {
          var statEl = document.getElementById("tm-caption-status");
          if (!TM.host || !TM.host.isCEP || !TM.host.isCEP()) {
            var offlineMsg = "Open in Premiere / AE to sync sequence markers.";
            if (statEl) statEl.textContent = offlineMsg;
            if (TM.ui.onToast) TM.ui.onToast(offlineMsg, true);
            return;
          }
          TM.host.callHost("tmGetMarkers", {}, function (res) {
            if (!res || !res.ok || !res.markers || !res.markers.length) {
              var emptyMsg = (res && res.message) || "No sequence/comp markers found.";
              if (statEl) statEl.textContent = emptyMsg;
              if (TM.ui.onToast) TM.ui.onToast(emptyMsg, true);
              return;
            }
            var txtInp = document.getElementById("tm-preview-text");
            var curTxt = txtInp && txtInp.value ? String(txtInp.value).trim() : "";
            var sampleTxt = curTxt || "Make it pop";
            var selState = TM.selection && TM.selection.getState ? TM.selection.getState() : {};
            var fps = selState && selState.fps ? Number(selState.fps) : 30;
            var synced = TM.captionTiming && TM.captionTiming.fromMarkers
              ? TM.captionTiming.fromMarkers(res.markers, res.clipStartSec, sampleTxt, {
                  fps: fps,
                  unitDuration: state.duration,
                })
              : null;
            if (!synced || !synced.hasWordTimings) {
              var failMsg = (synced && synced.warning) || "No markers at or after clip start.";
              if (statEl) statEl.textContent = failMsg;
              if (TM.ui.onToast) TM.ui.onToast(failMsg, true);
              return;
            }
            state.captionTimings = synced;
            if (state.targeting === "full") {
              state.targeting = "word";
              syncUnitSegUI();
              syncContextualControls(findPreset(state.selectedId));
            }
            var okMsg =
              "Synced " +
              synced.matchedCount +
              "/" +
              synced.wordCount +
              " word(s) to markers @ " +
              Number(synced.fps).toFixed(2).replace(/\.00$/, "") +
              "fps" +
              (synced.matchedCount < synced.wordCount ? " (remaining estimated)." : ".");
            if (statEl) statEl.textContent = okMsg;
            if (TM.ui.onToast) TM.ui.onToast(okMsg, false);
            syncCaptionsUI();
            updateStage();
          });
        });
      }

      var loadCapFileBtn = document.getElementById("tm-btn-load-caption-file");
      var capFileInput = document.getElementById("tm-ctrl-caption-file");
      var clearCapBtn = document.getElementById("tm-btn-clear-captions");
      if (loadCapFileBtn && capFileInput) {
        loadCapFileBtn.addEventListener("click", function () {
          capFileInput.click();
        });
        capFileInput.addEventListener("change", function () {
          var f = this.files && this.files[0];
          if (!f || typeof FileReader === "undefined") return;
          var reader = new FileReader();
          reader.onload = function () {
            var rawEl = document.getElementById("tm-ctrl-caption-raw");
            if (rawEl) rawEl.value = String(reader.result || "");
            var pBtn = document.getElementById("tm-btn-parse-captions");
            if (pBtn) pBtn.click();
          };
          reader.readAsText(f);
        });
      }
      if (clearCapBtn) {
        clearCapBtn.addEventListener("click", function () {
          var rawEl = document.getElementById("tm-ctrl-caption-raw");
          var statEl = document.getElementById("tm-caption-status");
          if (rawEl) rawEl.value = "";
          state.captionTimings = null;
          if (statEl) statEl.textContent = "Cleared word timings.";
          syncCaptionsUI();
          updateStage();
        });
      }

      var parseCapBtn = document.getElementById("tm-btn-parse-captions");
      if (parseCapBtn) {
        parseCapBtn.addEventListener("click", function () {
          var rawEl = document.getElementById("tm-ctrl-caption-raw");
          var estChk = document.getElementById("tm-ctrl-caption-est");
          var statEl = document.getElementById("tm-caption-status");
          var raw = rawEl && rawEl.value ? rawEl.value.trim() : "";
          if (!raw || !TM.captionTiming) {
            state.captionTimings = null;
            if (statEl) statEl.textContent = "Cleared word timings.";
            syncCaptionsUI();
            updateStage();
            return;
          }
          try {
            var txtInp = document.getElementById("tm-preview-text");
            var curTxt = txtInp && txtInp.value ? String(txtInp.value).trim() : "";
            var passSrc = curTxt && curTxt !== "Make it pop" ? curTxt : undefined;
            var parsedCap =
              raw.charAt(0) === "{" || raw.charAt(0) === "["
                ? TM.captionTiming.parseWordTranscriptJSON(raw, passSrc)
                : TM.captionTiming.parseSRT(raw, {
                    allowEstimatedWords: !!(estChk && estChk.checked),
                  });
            state.captionTimings = parsedCap.hasWordTimings ? parsedCap : null;
            var extractedCaptionText = "";
            if (parsedCap.cues && parsedCap.cues.length) {
              var cTexts = [];
              for (var ci = 0; ci < parsedCap.cues.length; ci++) {
                if (parsedCap.cues[ci].text) cTexts.push(parsedCap.cues[ci].text);
              }
              extractedCaptionText = cTexts.join("\n");
            } else if (parsedCap.words && parsedCap.words.length) {
              var wTexts = [];
              for (var wi = 0; wi < parsedCap.words.length; wi++) {
                if (parsedCap.words[wi].word) wTexts.push(parsedCap.words[wi].word);
              }
              extractedCaptionText = wTexts.join(" ");
            }
            if (extractedCaptionText && (!curTxt || curTxt === "Make it pop")) {
              if (txtInp) txtInp.value = extractedCaptionText;
              if (TM.preview && typeof TM.preview.setText === "function") {
                TM.preview.setText(extractedCaptionText);
              }
              syncCardSampleText(extractedCaptionText);
            }
            if (statEl) {
              statEl.textContent = parsedCap.hasWordTimings
                ? "Loaded " +
                  parsedCap.words.length +
                  " words (" +
                  parsedCap.timingMode +
                  (parsedCap.estimated ? ", estimated" : "") +
                  ")."
                : parsedCap.cues && parsedCap.cues.length
                  ? "Parsed " +
                    parsedCap.cues.length +
                    " SRT cue(s); check 'Estimate SRT words' for per-word timing."
                  : parsedCap.warning || "No word-level timings found.";
            }
            if (parsedCap.hasWordTimings && state.targeting === "full") {
              state.targeting = "word";
              syncUnitSegUI();
              syncContextualControls(findPreset(state.selectedId));
            }
            syncCaptionsUI();
            updateStage();
          } catch (eCap) {
            if (statEl)
              statEl.textContent = "Caption parse error: " + eCap.message;
          }
        });
      }

      bindBarControl("tm-ctrl-typing", "typingSpeed");
      bindBarControl("tm-ctrl-amp", "amplitude");
      bindBarControl("tm-ctrl-freq", "frequency");
      bindBarControl("tm-ctrl-phase-off", "phaseOffset");
      bindBarControl("tm-ctrl-stroke-w", "strokeWidth");
      bindBarControl("tm-ctrl-glow", "glowIntensity");
      bindBarControl("tm-ctrl-glow-rad", "glowRadius");
      bindBarControl("tm-ctrl-kf-kw-scale", "keywordScalePct");
      bindBarControl("tm-ctrl-kf-bg-opacity", "bgWordOpacity");
      bindBarControl("tm-ctrl-kf-bg-scale", "bgWordScale");
      bindCssColorControl(
        "tm-ctrl-kf-flash-color",
        "tm-ctrl-kf-flash-color-text",
        function () {
          return state.flashColor || "#FFFFFF";
        },
        function (res, displayVal) {
          state.flashColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          scheduleStageUpdate();
        },
      );
      var kfEmphEl = document.getElementById("tm-ctrl-kf-emphasis");
      if (kfEmphEl)
        kfEmphEl.addEventListener("input", function () {
          state.emphasisWords = this.value;
          scheduleStageUpdate();
        });
      var kfBgEl = document.getElementById("tm-ctrl-kf-bg-word");
      if (kfBgEl)
        kfBgEl.addEventListener("input", function () {
          state.bgWord = this.value;
          scheduleStageUpdate();
        });
      bindBarControl("tm-ctrl-shake-int", "shakeIntensity");
      bindBarControl("tm-ctrl-shake-freq", "shakeFrequency");
      bindBarControl("tm-ctrl-glitch-int", "glitchIntensity");
      bindBarControl("tm-ctrl-rgb-sep", "rgbSeparation");
      var glowColPicker = document.getElementById("tm-ctrl-glow-color");
      var backendSel = document.getElementById("tm-ctrl-backend");
      var fallbackChk = document.getElementById("tm-ctrl-fallback");
      bindCssColorControl(
        "tm-ctrl-glow-color",
        "tm-ctrl-glow-color-text",
        function () {
          return state.glowColor || "#38BDF8";
        },
        function (res, displayVal) {
          state.glowColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          scheduleStageUpdate();
        },
      );
      if (backendSel)
        backendSel.addEventListener("change", function () {
          state.backendPreference = this.value;
          syncTimingPreviewAndWarnings(findPreset(state.selectedId));
          updateStage();
          renderCards();
        });
      if (fallbackChk)
        fallbackChk.addEventListener("change", function () {
          state.allowFallback = !!this.checked;
          syncTimingPreviewAndWarnings(findPreset(state.selectedId));
          updateStage();
          renderCards();
        });
      var orderSel = document.getElementById("tm-ctrl-order");
      var seedInput = document.getElementById("tm-ctrl-seed");
      var curCheckbox = document.getElementById("tm-ctrl-cursor");
      var scrFreqIn = document.getElementById("tm-ctrl-scramble-freq");
      var charPoolIn = document.getElementById("tm-ctrl-charpool");
      var baseColPicker = document.getElementById("tm-ctrl-base-color");
      var hlColPicker = document.getElementById("tm-ctrl-hl-color");
      if (orderSel)
        orderSel.addEventListener("change", function () {
          state.order = this.value;
          updateStage();
        });
      if (seedInput)
        seedInput.addEventListener("input", function () {
          state.seed = Math.max(1, Number(this.value) || 1337);
          scheduleStageUpdate();
        });
      if (curCheckbox)
        curCheckbox.addEventListener("change", function () {
          state.showCursor = !!this.checked;
          updateStage();
        });
      if (scrFreqIn)
        scrFreqIn.addEventListener("input", function () {
          state.scrambleFreq = Math.max(2, Number(this.value) || 20);
          scheduleStageUpdate();
        });
      if (charPoolIn)
        charPoolIn.addEventListener("input", function () {
          state.charPool = this.value || "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
          scheduleStageUpdate();
        });
      bindCssColorControl(
        "tm-ctrl-base-color",
        "tm-ctrl-base-color-text",
        function () {
          return state.baseColor || "#FFFFFF";
        },
        function (res, displayVal) {
          state.baseColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          scheduleStageUpdate();
        },
      );
      bindCssColorControl(
        "tm-ctrl-hl-color",
        "tm-ctrl-hl-color-text",
        function () {
          return state.highlightColor || "#FFD400";
        },
        function (res, displayVal) {
          state.highlightColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          var whPicker = document.getElementById("tm-ctrl-word-hl-color");
          var whTxt = document.getElementById("tm-ctrl-word-hl-color-text");
          if (whPicker) whPicker.value = res.hex;
          if (whTxt) whTxt.value = state.highlightColor;
          scheduleStageUpdate();
        },
      );

      bindBarControl("tm-ctrl-stagger", "stagger", {
        toState: function (vSec) {
          return Math.max(0, Math.round(Number(vSec) * 1000));
        },
      });
      bindBarControl("tm-ctrl-clip-stagger", "clipStaggerMs", {
        toState: function (vSec) {
          return Math.max(0, Math.round(Number(vSec) * 1000));
        },
      });
      bindBarControl("tm-ctrl-bounce", "bouncePct", {
        afterChange: function (pct) {
          state.overshoot = Number((0.5 + (pct / 100) * 1.2).toFixed(2));
          syncPair("tm-ctrl-overshoot", null, state.overshoot);
        },
      });
      bindBarControl("tm-ctrl-stiffness", "stiffnessPct", {
        afterChange: function (pct) {
          state.springStrength = Math.round(60 + (pct / 100) * 140);
          syncPair("tm-ctrl-spring", null, state.springStrength);
        },
      });
      bindBarControl("tm-ctrl-box-padding", "boxPadding");
      bindBarControl("tm-ctrl-box-roundness", "boxRoundness");
      bindBarControl("tm-ctrl-wiggle-amp", "wiggleAmp");
      bindBarControl("tm-ctrl-wiggle-freq", "wiggleFreq");
      bindBarControl("tm-ctrl-shutter-angle", "shutterAngle");

      bindCssColorControl(
        "tm-ctrl-box-color",
        "tm-ctrl-box-color-hex",
        function () {
          return state.boxColor || "#2B82F6";
        },
        function (res, displayVal) {
          var nextCol = res.css && res.css !== res.hex ? res.css : displayVal;
          state.boxColor = nextCol;
          state.highlightColor = nextCol;
          state.aeBoxColor = res.hex;
          scheduleStageUpdate();
        },
      );

      bindBarControl("tm-ctrl-dur", "duration", {
        afterChange: function (v) {
          if (state.phase === "out") {
            state.outDuration = v;
            syncPair("tm-ctrl-out-dur", null, v);
          } else {
            state.inDuration = v;
            syncPair("tm-ctrl-in-dur", null, v);
          }
        },
      });
      bindRangePair("tm-ctrl-delay", "tm-ctrl-delay-num", "delay");
      bindBarControl("tm-ctrl-hold-dur", "holdDuration");
      bindRangePair("tm-ctrl-speed", "tm-ctrl-speed-num", "speed");
      bindRangePair("tm-ctrl-intensity", "tm-ctrl-intensity-num", "intensity");
      bindRangePair("tm-ctrl-distance", "tm-ctrl-distance-num", "distance");
      bindRangePair("tm-ctrl-scale", "tm-ctrl-scale-num", "scale");
      bindRangePair("tm-ctrl-rotation", "tm-ctrl-rotation-num", "rotation");
      bindRangePair("tm-ctrl-tracking", "tm-ctrl-tracking-num", "tracking");
      var inPresetSel = document.getElementById("tm-ctrl-in-preset");
      var outPresetSel = document.getElementById("tm-ctrl-out-preset");
      var loopPresetSel = document.getElementById("tm-ctrl-loop-preset");
      if (inPresetSel)
        inPresetSel.addEventListener("change", function () {
          var nextP = findPreset(this.value);
          if (!nextP) return;
          var keepOut = state.outPresetId;
          var keepInDur = state.inDuration;
          var keepOutDur = state.outDuration;
          var keepPhase = state.phase;
          selectPresetObj(nextP, true);
          state.outPresetId = keepOut;
          state.inDuration = keepInDur;
          state.outDuration = keepOutDur;
          state.phase = keepPhase;
          syncControlInputs();
          updateStage();
        });
      if (outPresetSel)
        outPresetSel.addEventListener("change", function () {
          state.outPresetId = this.value;
          updateStage();
        });
      if (loopPresetSel)
        loopPresetSel.addEventListener("change", function () {
          state.loopPresetId = this.value;
          updateStage();
        });
      bindRangePair("tm-ctrl-blur", "tm-ctrl-blur-num", "blurIntensity");
      bindRangePair(
        "tm-ctrl-blur-angle",
        "tm-ctrl-blur-angle-num",
        "blurAngle",
      );
      bindRangePair(
        "tm-ctrl-mask-bound",
        "tm-ctrl-mask-bound-num",
        "maskBoundaryPct",
      );
      bindRangePair("tm-ctrl-feather", "tm-ctrl-feather-num", "feather");
      bindRangePair("tm-ctrl-opacity", "tm-ctrl-opacity-num", "opacity");
      bindRangePair("tm-ctrl-overshoot", "tm-ctrl-overshoot-num", "overshoot");

      var maskDirSel = document.getElementById("tm-ctrl-mask-dir");
      if (maskDirSel) {
        maskDirSel.addEventListener("change", function () {
          state.maskDirection = this.value;
          updateStage();
        });
      }
      bindCssColorControl(
        "tm-ctrl-start-color",
        "tm-ctrl-start-color-text",
        function () {
          return state.startColor || "#2563EB";
        },
        function (res, displayVal) {
          state.startColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          scheduleStageUpdate();
        },
      );
      bindCssColorControl(
        "tm-ctrl-end-color",
        "tm-ctrl-end-color-text",
        function () {
          return state.endColor || "#FFFFFF";
        },
        function (res, displayVal) {
          state.endColor =
            res.css && res.css !== res.hex ? res.css : displayVal;
          scheduleStageUpdate();
        },
      );
      bindRangePair("tm-ctrl-spring", "tm-ctrl-spring-num", "springStrength");
      bindRangePair("tm-ctrl-damping", "tm-ctrl-damping-num", "damping");
      bindRangePair("tm-ctrl-loop", "tm-ctrl-loop-num", "loopCount");

      var easeEl = document.getElementById("tm-ctrl-ease");
      if (easeEl) {
        easeEl.addEventListener("change", function () {
          state.ease = this.value;
          syncContextualControls(findPreset(state.selectedId));
          updateStage();
        });
      }
      var outEaseEl = document.getElementById("tm-ctrl-out-ease");
      if (outEaseEl) {
        outEaseEl.addEventListener("change", function () {
          state.outEase = this.value;
          syncContextualControls(findPreset(state.selectedId));
          updateStage();
        });
      }
      var dirEl = document.getElementById("tm-ctrl-dir");
      if (dirEl) {
        dirEl.value = state.direction || "up";
        dirEl.addEventListener("change", function () {
          state.direction = this.value;
          saveBrowsePrefs();
          updateStage();
        });
      }
      var bezInput = document.getElementById("tm-ctrl-bezier");
      if (bezInput) {
        bezInput.addEventListener("input", function () {
          var parts = this.value.split(",").map(function (s) {
            return Number(s.trim());
          });
          if (parts.length === 4 && parts.every(isFinite)) {
            state.bezier = [
              Math.max(0, Math.min(1, parts[0])),
              parts[1],
              Math.max(0, Math.min(1, parts[2])),
              parts[3],
            ];
            scheduleStageUpdate();
          }
        });
      }

      var fontTog = document.getElementById("tm-font-toggle");
      var fontBody = document.getElementById("tm-font-body");
      var fontsPopulated = false;
      if (fontTog && fontBody) {
        fontTog.addEventListener("click", function () {
          fontBody.hidden = !fontBody.hidden;
          if (!fontBody.hidden && !fontsPopulated) {
            fontsPopulated = true;
            populateFontSelect("", "all");
          }
        });
      }
      var fSearch = document.getElementById("tm-font-search");
      var fSrc = document.getElementById("tm-font-src");
      var fSelect = document.getElementById("tm-font-select");
      if (fSearch && fSrc) {
        fSearch.addEventListener("input", function () {
          populateFontSelect(fSearch.value, fSrc.value);
        });
        fSrc.addEventListener("change", function () {
          populateFontSelect(fSearch.value, fSrc.value);
        });
      }
      if (fSelect) {
        fSelect.addEventListener("change", function () {
          var opt = this.options[this.selectedIndex];
          var idx = opt ? Number(opt.getAttribute("data-idx")) : -1;
          if (
            idx >= 0 &&
            global.TM_SYSTEM_FONTS &&
            global.TM_SYSTEM_FONTS[idx]
          ) {
            applyFontPreview(global.TM_SYSTEM_FONTS[idx]);
          }
        });
      }

      var alignTog = document.getElementById("tm-align-toggle");
      var alignBody = document.getElementById("tm-align-body");
      if (alignTog && alignBody) {
        alignTog.addEventListener("click", function () {
          alignBody.hidden = !alignBody.hidden;
        });
        var mSeg = document.getElementById("tm-align-margin");
        if (mSeg) {
          mSeg.addEventListener("click", function (ev) {
            var b = ev.target.closest ? ev.target.closest("button") : null;
            if (!b) return;
            state.alignMargin = Number(b.getAttribute("data-margin")) || 0.12;
            var allB = mSeg.querySelectorAll("button");
            for (var i = 0; i < allB.length; i++)
              allB[i].classList.toggle("active", allB[i] === b);
          });
        }
        alignBody.addEventListener("click", function (ev) {
          var btn = ev.target.closest
            ? ev.target.closest(".tm-align-btn")
            : null;
          if (!btn) return;
          TM.host.callHost(
            "tmAlignClips",
            {
              h: btn.getAttribute("data-h"),
              v: btn.getAttribute("data-v"),
              target: state.alignTarget,
              margin: state.alignMargin,
              reset: btn.getAttribute("data-reset") === "1",
              distribute: btn.getAttribute("data-dist") || null,
            },
            function (res) {
              callbacks.onToast(
                res.ok ? "Aligned clip(s)." : res.message || "Alignment failed",
                !res.ok,
              );
            },
          );
        });
      }

      var sfxLoaded = false;
      function mountSfxTab() {
        var sfxBody = document.getElementById("tm-sfx-body");
        if (!sfxBody) return;
        if (!sfxLoaded) {
          if (TM.ui && TM.ui.sfx && typeof TM.ui.sfx.mount === "function") {
            sfxLoaded = true;
            TM.ui.sfx.mount(sfxBody, callbacks);
          } else if (typeof TM.loadLazyGroup === "function") {
            TM.loadLazyGroup("sfx", function (ok) {
              sfxLoaded = true;
              if (ok && TM.ui && TM.ui.sfx && typeof TM.ui.sfx.mount === "function") {
                TM.ui.sfx.mount(sfxBody, callbacks);
              } else {
                loadSFXList();
              }
            });
          } else {
            sfxLoaded = true;
            loadSFXList();
          }
        } else if (TM.ui && TM.ui.sfx && typeof TM.ui.sfx.refreshFiles === "function") {
          TM.ui.sfx.refreshFiles();
        }
      }
      ensureSfxMounted = mountSfxTab;
      if (state.custTab === "sfx") {
        mountSfxTab();
      }

      var expBtn = document.getElementById("tm-ae-export-btn");
      if (expBtn)
        expBtn.addEventListener("click", function () {
          TM.ui.animations.exportAE();
        });
      var buildBtn = document.getElementById("tm-ae-build-btn");
      if (buildBtn)
        buildBtn.addEventListener("click", function () {
          TM.ui.animations.buildAELayer();
        });

        syncControlInputs();
        syncContextualControls(findPreset(state.selectedId));
        syncHistoryButtons();
      } // end bindInspectorControls

      ensureInspectorMounted = bindInspectorControls;
      TM.selection.onChange(onHostSelectionChanged);

      historyStack = [];
      historyIndex = -1;
      if (!lazyInsp || state.inspectorOpen) {
        bindInspectorControls();
      }
      selectPresetObj(findPreset(state.selectedId));
      syncHistoryButtons();
    },
    setMode: function (mode) {
      if (mode === "combine" || mode === "replace_props") state.mode = mode;
      else state.mode = "replace";
    },
    selectById: function (id) {
      selectPresetObj(findPreset(id));
    },
    refreshTimingWarnings: function () {
      syncTimingPreviewAndWarnings(findPreset(state.selectedId));
    },
    reset: function () {
      var preset = findPreset(state.selectedId);
      state.duration =
        (preset && (preset.defaultDuration || preset.duration)) || 0.65;
      state.inDuration = state.duration;
      state.outDuration = state.duration;
      state.kfInterpolation = "autoBezier";
      state.kfEase = 33;
      state.fontFamily = "system";
      state.fontPath = "";
      state.fontPs = "Arial-BoldMT";
      state.fontSize = 64;
      state.textBold = true;
      state.textItalic = false;
      state.textUnderline = false;
      state.textStrikethrough = false;
      state.underlineMode = "full";
      state.underlineThickness = 2;
      state.textAllCaps = false;
      state.textCase = "original";
      state.textColor = "#FFFFFF";
      state.textCssColor = "#FFFFFF";
      state.strokeEnabled = false;
      var rstStBody = document.getElementById("tm-stroke-body");
      var rstStExp = document.getElementById("tm-stroke-expand");
      var rstStCard = document.getElementById("tm-stroke-card");
      if (rstStBody) rstStBody.hidden = true;
      if (rstStExp) rstStExp.setAttribute("aria-expanded", "false");
      if (rstStCard && rstStCard.classList) rstStCard.classList.remove("open");
      state.textStrokeWidth = 4;
      state.textStrokeColor = "#000000";
      state.shadowEnabled = false;
      var rstShBody = document.getElementById("tm-shadow-body");
      var rstShExp = document.getElementById("tm-shadow-expand");
      var rstShCard = document.getElementById("tm-shadow-card");
      if (rstShBody) rstShBody.hidden = true;
      if (rstShExp) rstShExp.setAttribute("aria-expanded", "false");
      if (rstShCard && rstShCard.classList) rstShCard.classList.remove("open");
      state.shadowOpacity = 75;
      state.shadowDistance = 12;
      state.shadowSoftness = 18;
      state.shadowColor = "#000000";
      state.stageBg = "dark";
      state.syncLayoutToClip = true;
      state.lineHeight = 1.2;
      state.wordGap = 0;
      state.letterGap = 0;
      state.textAlign = "center";
      state.posAnchor = "center";
      state.posX = 0;
      state.posY = 0;
      state.explicitPosition = false;
      state.dirtyDesign = {};
      state.motionDirty = { distance: false, rotation: false };
      state.maxWordsPerLine = 0;
      state.autoWrap = false;
      state.wordHighlightEnabled = !!(
        preset && preset.proceduralMode === "active-word"
      );
      state.delay = 0;
      state.holdDuration = 0.4;
      state.speed = 1;
      state.stagger = Math.round(
        ((preset && preset.defaultStagger) || 0.035) * 1000,
      );
      state.intensity = 100;
      state.overshoot = 1.7;
      state.bouncePct = 100;
      state.springStrength = 180;
      state.stiffnessPct = 100;
      state.damping = 14;
      state.loopCount = 2;
      state.boxColor = "#2B82F6";
      state.boxPadding = 100;
      state.boxRoundness = 40;
      state.wiggleEnabled = false;
      state.wiggleAmp = 8;
      state.wiggleFreq = 4;
      state.motionBlurEnabled = false;
      state.shutterAngle = 180;
      state.order = (preset && preset.defaultOrder) || "forward";
      state.ease =
        preset && TM.easing
          ? TM.easing.normalizeName(
              preset.defaultEasing || preset.ease || "expoOut",
            )
          : "expoOut";
      state.outEase = "";
      state.direction = "up";
      var rTr =
        preset &&
        preset.keyframes &&
        state.phase === "loop" &&
        preset.keyframes.loop
          ? preset.keyframes.loop
          : (preset &&
              preset.keyframes &&
              (preset.keyframes["in"] ||
                preset.keyframes.loop ||
                preset.keyframes.out)) ||
            (preset && preset.tracks) ||
            {};
      state.distance = maxAbsTrack(rTr.posY || rTr.posX, 48);
      state.rotation = maxAbsTrack(rTr.rotation, 12);
      state.scale = 100;
      state.blurIntensity = maxAbsTrack(
        rTr.blur || rTr.dirBlurLength || rTr.radialBlur,
        20,
      );
      state.blurAngle =
        rTr.dirBlurAngle && rTr.dirBlurAngle.length
          ? Math.round(rTr.dirBlurAngle[0].v)
          : 90;
      state.feather =
        preset &&
        preset.channelDefaults &&
        isFinite(preset.channelDefaults.feather)
          ? Number(preset.channelDefaults.feather)
          : 0;
      state.maskDirection = "center";
      state.maskBoundaryPct = 44;
      state.opacity = 100;
      if (rTr.color && rTr.color.length >= 2) {
        state.startColor = String(rTr.color[0].v || "#2563EB");
        state.endColor = String(rTr.color[rTr.color.length - 1].v || "#FFFFFF");
      }
      syncControlInputs();
      syncContextualControls(preset);
      syncPhaseSegUI();
      syncSpeedSegUI();
      syncUnitSegUI();
      pushDesignLive();
      updateStage();
      callbacks.onToast("Animation parameters reset.");
    },
    savePreset: function (customName) {
      var base = findPreset(state.selectedId);
      if (!base) return;
      var cfg = currentParams(base);
      var itemName =
        customName && String(customName).trim()
          ? String(customName).trim()
          : base.name +
            " (" +
            Math.round(Number(state.duration) * 1000) +
            "ms)";
      var item = {
        schemaVersion: 5,
        id: "saved-" + Date.now(),
        name: itemName,
        category: "saved",
        hosts: base.hosts || ["PPRO", "AEFT"],
        scopes: base.scopes || ["full"],
        anchor:
          state.phase === "out"
            ? "end"
            : state.phase === "loop"
              ? "loop"
              : "start",
        phases: [state.phase],
        defaultDuration: state.duration,
        defaultStagger: Number(state.stagger || 0) / 1000,
        defaultEasing: state.ease,
        outPresetId: state.outPresetId || null,
        loopPresetId: state.loopPresetId || null,
        keyframes: base.keyframes,
        channels: base.channels || {},
        channelDefaults: base.channelDefaults || {},
        requiredEffects: base.requiredEffects || [],
        hostRequiredEffects: base.hostRequiredEffects || null,
        optionalPlugins: base.optionalPlugins || [],
        pluginStrategies: base.pluginStrategies || [],
        nativeFallback: base.nativeFallback || null,
        tracks: base.tracks,
        controls: base.controls,
        savedConfig: {
          phase: cfg.phase,
          movement: cfg.movement ? deepCloneVal(cfg.movement) : undefined,
          direction: cfg.direction,
          axis: cfg.axis,
          rotDirection: cfg.rotDirection,
          scope: cfg.scope,
          duration: cfg.duration,
          holdDuration: cfg.holdDuration,
          delay: cfg.delay,
          easing: cfg.easing,
          outEase: cfg.outEase,
          staggerMs: cfg.staggerMs,
          bouncePct: state.bouncePct,
          stiffnessPct: state.stiffnessPct,
          boxColor: state.boxColor,
          boxPadding: state.boxPadding,
          boxRoundness: state.boxRoundness,
          wiggleEnabled: !!state.wiggleEnabled,
          wiggleAmp: state.wiggleAmp,
          wiggleFreq: state.wiggleFreq,
          motionBlurEnabled: !!state.motionBlurEnabled,
          shutterAngle: state.shutterAngle,
          typography: cfg.typography,
          spacing: cfg.spacing,
          layout: cfg.layout,
          keyframes: cfg.keyframes,
          colors: {
            startColor: cfg.startColor,
            endColor: cfg.endColor,
            glowColor: cfg.glowColor,
            baseColor: cfg.baseColor,
            highlightColor: cfg.highlightColor,
          },
          backendPreference: cfg.backendPreference,
          allowFallback: cfg.allowFallback,
          outPresetId: state.outPresetId || null,
          loopPresetId: state.loopPresetId || null,
        },
      };
      TM.presets.saveExtensionPreset(item, function (res) {
        callbacks.onToast(
          res && res.ok === false
            ? res.message || "File save failed"
            : 'Saved "' + item.name + '".',
          !!(res && res.ok === false),
        );
        if (state.category === "saved") renderCards();
      });
    },
    buildAELayer: function () {
      var base = findPreset(state.selectedId) || {
        id: "letter-fade-up",
        name: "Letter Fade Up",
      };
      var sizeEl = document.getElementById("tm-ae-size");
      var boxEl = document.getElementById("tm-ae-boxcolor");
      var txtEl = document.getElementById("tm-preview-text");
      var colEl = document.getElementById("tm-preview-color");
      var design = currentDesignPayload();
      var rawBuildText = (txtEl && txtEl.value) || "Make it pop";
      var buildCase =
        (design && design.typography && design.typography.textCase) ||
        state.textCase ||
        (state.textAllCaps ? "uppercase" : "original");
      var casedBuildText =
        TM.segmentation &&
        typeof TM.segmentation.applyTextCase === "function"
          ? TM.segmentation.applyTextCase(rawBuildText, buildCase)
          : rawBuildText;
      TM.host.callHost(
        "ae_build",
        {
          builder: base.isAEBuilder ? base.id : "letter-fade-up",
          phase: state.phase || "in",
          text: casedBuildText,
          font: state.fontPs,
          size: Number(state.fontSize) || (sizeEl ? Number(sizeEl.value) : 96),
          duration: state.duration,
          speed: Number(state.speed) || 1,
          stagger: isFinite(Number(state.stagger)) ? Number(state.stagger) : 30,
          distance: isFinite(Number(state.distance)) ? Number(state.distance) : 60,
          motionBlur: {
            enabled: !!state.motionBlurEnabled,
            shutterAngle: isFinite(Number(state.shutterAngle))
              ? Number(state.shutterAngle)
              : 180,
          },
          textColor: (colEl && colEl.value) || "#ffffff",
          boxColor: (boxEl && boxEl.value) || "#2d7ff9",
          stroke: !!state.strokeEnabled,
          strokeColor: state.textStrokeColor || "#000000",
          strokeWidth: Number(state.textStrokeWidth) || 4,
          shadow: !!state.shadowEnabled,
          shadowColor: state.shadowColor || "#000000",
          shadowOpacity: Number(state.shadowOpacity),
          shadowDist: Number(state.shadowDistance),
          shadowSoft: Number(state.shadowSoftness),
          typography: design.typography,
          spacing: design.spacing,
          layout: design.layout,
          keyframes: design.keyframes,
        },
        function (res) {
          var bMsg = res.ok
            ? 'Built AE layer "' + res.layerName + '"'
            : res.message || "AE build failed";
          if (res.ok && res.partialNotices && res.partialNotices.length) {
            bMsg += " — " + res.partialNotices[0];
          }
          callbacks.onToast(bMsg, !res.ok);
          callbacks.onRefresh();
        },
      );
    },
    exportAE: function () {
      var base = findPreset(state.selectedId) || {
        id: "letter-fade-up",
        name: "Letter Fade Up",
      };
      var sizeEl = document.getElementById("tm-ae-size");
      var boxEl = document.getElementById("tm-ae-boxcolor");
      var tplEl = document.getElementById("tm-ae-tpl-name");
      var txtEl = document.getElementById("tm-preview-text");
      var colEl = document.getElementById("tm-preview-color");
      TM.host.callHost(
        "ae_exportTemplate",
        {
          name: (tplEl && tplEl.value) || base.name,
          builder: base.isAEBuilder ? base.id : "letter-fade-up",
          text: (txtEl && txtEl.value) || "Hello World",
          font: state.fontPs,
          size: sizeEl ? Number(sizeEl.value) : 96,
          duration: state.duration,
          textColor: (colEl && colEl.value) || "#ffffff",
          boxColor: (boxEl && boxEl.value) || "#2d7ff9",
          controls: ["Text", "Speed", "Stagger", "Distance", "Text Color"],
        },
        function (r) {
          callbacks.onToast(
            r.ok ? "Exported MOGRT template!" : r.message || "Export failed",
            !r.ok,
          );
        },
      );
    },
    isApplying: function () {
      return isApplying;
    },
    applySelected: function () {
      if (isApplying) return;
      var base = findPreset(state.selectedId);
      if (!base) {
        callbacks.onToast("Select an animation first.", true);
        return;
      }

      var showUndoToast = function (msg, onUndo) {
        callbacks.onToast(msg, false);
        var box = document.getElementById("tm-toast");
        if (
          !box ||
          typeof document.createElement !== "function" ||
          !box.appendChild
        ) {
          return;
        }
        box.textContent = "";
        box.className = "tm-toast has-action";
        var textEl = document.createElement("span");
        textEl.className = "tm-toast-text";
        textEl.textContent = msg;
        var actBtn = document.createElement("button");
        actBtn.type = "button";
        actBtn.className = "tm-toast-action";
        actBtn.textContent = "Undo";
        actBtn.addEventListener("click", function () {
          box.hidden = true;
          box.className = "tm-toast";
          if (typeof onUndo === "function") onUndo();
        });
        box.appendChild(textEl);
        box.appendChild(actBtn);
        box.hidden = false;
      };

      var isReplaceProps = state.mode === "replace_props";
      var rollbackSnap = isReplaceProps ? captureStateSnapshot() : null;
      if (isReplaceProps) {
        recordHistorySnapshot(true);
      }

      var sizeEl = document.getElementById("tm-ae-size");
      var boxEl = document.getElementById("tm-ae-boxcolor");
      var txtEl = document.getElementById("tm-preview-text");
      var colEl = document.getElementById("tm-preview-color");
      var cfg = currentParams(base);
      var hostDesign = buildHostDesignOverrides();
      cfg.typography = hostDesign.typography;
      cfg.spacing = hostDesign.spacing;
      cfg.layout = hostDesign.layout;

      setApplyBusy(true);
      try {
        TM.controller.apply(
          base,
          cfg,
          {
            scope: state.targeting,
            pproStrategy: state.pproStrategy,
            mogrtFile: state.mogrtFile,
            backendPreference: state.backendPreference,
            allowFallback: state.allowFallback,
            rangeStart: state.rangeStart,
            rangeEnd: state.rangeEnd,
            keyword: state.keyword,
            captionTimings: state.captionTimings,
            mode: state.mode,
            font: hostDesign.typography ? hostDesign.typography.fontPs : "",
            aeSize:
              hostDesign.typography && hostDesign.typography.fontSize
                ? Number(hostDesign.typography.fontSize)
                : Number(state.fontSize) || (sizeEl ? Number(sizeEl.value) : 96),
            typography: hostDesign.typography,
            spacing: hostDesign.spacing,
            layout: hostDesign.layout,
            keyframes: cfg.keyframes,
            textColor: (colEl && colEl.value) || "#ffffff",
            boxColor: (boxEl && boxEl.value) || "#2d7ff9",
            previewText: (txtEl && txtEl.value) || "Make it pop",
          },
          function (res) {
            setApplyBusy(false);
            if (!res || !res.ok) {
              callbacks.onToast((res && res.message) || "Apply failed", true);
              return;
            }
            var appliedCount = Number(res.applied) || 0;
            var noun =
              TM.host.getHostId() === "AEFT"
                ? appliedCount === 1
                  ? "layer"
                  : "layers"
                : appliedCount === 1
                  ? "clip"
                  : "clips";
            var msg = res.layerName
              ? 'Built AE layer "' + res.layerName + '"'
              : "Applied " + base.name + " to " + appliedCount + " " + noun;
            if (res.failed) {
              msg += " — " + res.failed + " failed";
            } else if (res.skippedAudio) {
              msg += " (" + res.skippedAudio + " audio skipped)";
            }
            if (res.warnings && res.warnings.length) {
              msg += " — " + res.warnings[0];
            }
            if (isReplaceProps && rollbackSnap) {
              var hostIdNow = TM.host.getHostId();
              var hostLabel =
                hostIdNow === "AEFT"
                  ? "After Effects"
                  : hostIdNow === "PPRO"
                    ? "Premiere Pro"
                    : "host";
              showUndoToast(msg, function () {
                applyStateSnapshot(rollbackSnap.data);
                if (hostIdNow === "PPRO" && TM.host && typeof TM.host.callHost === "function") {
                  TM.host.callHost("tmRestorePrevious", {}, function (rRes) {
                    if (rRes && rRes.ok) {
                      callbacks.onToast(
                        "Undid " + base.name + " on " + (rRes.restoredClips || 0) + " clip(s).",
                        false,
                      );
                      callbacks.onRefresh();
                    } else {
                      callbacks.onToast(
                        (rRes && rRes.message) ||
                          "Restored settings. Use Ctrl+Z in Premiere Pro to revert timeline keyframes.",
                        !(rRes && rRes.ok),
                      );
                    }
                  });
                } else {
                  var undoMsg =
                    hostIdNow === "AEFT"
                      ? "Restored settings snapshot. Use Ctrl+Z in " +
                        hostLabel +
                        " to revert timeline keyframes."
                      : "Restored settings snapshot.";
                  callbacks.onToast(undoMsg, false);
                }
              });
            } else {
              callbacks.onToast(msg, false);
            }
            callbacks.onRefresh();
          },
        );
      } catch (eApply) {
        setApplyBusy(false);
        callbacks.onToast((eApply && eApply.message) || "Apply failed", true);
      }
    },
  };
})(window);
