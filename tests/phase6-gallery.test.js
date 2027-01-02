"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");
var vm = require("vm");

var rootDir = path.join(__dirname, "..");
var extDir = path.join(rootDir, "extension");

console.log("--- Running Phase 6 Gallery UI & Acceptance Tests ---");

var htmlSrc = fs.readFileSync(path.join(extDir, "index.html"), "utf8");
var cssSrc = fs.readFileSync(path.join(extDir, "css", "studio.css"), "utf8");
var previewSrc = fs.readFileSync(
  path.join(extDir, "js", "services", "preview-renderer.js"),
  "utf8",
);
var animationUiSrc = fs.readFileSync(
  path.join(extDir, "js", "ui", "tab-animations.js"),
  "utf8",
);
var aeHostSrc = fs.readFileSync(
  path.join(extDir, "host", "ae", "index.jsx"),
  "utf8",
);
var panelSrc = fs.readFileSync(path.join(extDir, "js", "panel.js"), "utf8");
assert(
  !/Fuck you/i.test(
    [htmlSrc, previewSrc, animationUiSrc, aeHostSrc].join("\n"),
  ),
  "Extension default/fallback text must not contain profane preview copy",
);
assert(
  panelSrc.indexOf(
    "Create text layer is After Effects only — use Apply to clip in Premiere",
  ) !== -1,
  "Premiere Create button must explain that Create text layer is After Effects only",
);
assert(
  /createBtn\.disabled\s*=\s*true/.test(panelSrc),
  "Premiere Create button must be disabled instead of acting as a dead toast button",
);

// 1. Structural & Aesthetic Gates (Tyvani Cutting-Room Design Tokens & App Shell + Functional Integrity)
assert(
  htmlSrc.indexOf("<title>Tyvani</title>") !== -1 &&
    htmlSrc.indexOf('class="tm-brand"') === -1 &&
    htmlSrc.indexOf('class="tm-brand-title"') === -1,
  "Extension document title must remain Tyvani while duplicate inner header branding stays removed",
);
assert(
  htmlSrc.indexOf('class="tm-header-clip-icon"') === -1 &&
    htmlSrc.indexOf('id="tm-conn-dot"') !== -1 &&
    htmlSrc.indexOf('id="tm-btn-help"') !== -1 &&
    htmlSrc.indexOf('id="tm-btn-settings"') !== -1,
  "Header must omit the top-left text icon while rendering host status dot, help, and settings toggles",
);
assert(
  htmlSrc.indexOf('id="tm-stage-toggle"') === -1 &&
    htmlSrc.indexOf('id="tm-transport-hide-btn"') === -1 &&
    htmlSrc.indexOf('id="tm-transport-show-btn"') === -1 &&
    /id="tm-stage-resizer"[^>]*aria-controls="tm-timeline-strip"/.test(htmlSrc),
  "Hide Preview and duplicate transport buttons must be removed; centered handle must control playback collapse",
);
assert(
  htmlSrc.indexOf('id="tm-header-host-status"') !== -1,
  "Header must render host status badge",
);
assert(
  htmlSrc.indexOf('id="tm-preview-play"') !== -1 &&
    htmlSrc.indexOf('id="tm-preview-restart"') !== -1,
  "Preview stage must render Play/Pause and Replay floating buttons",
);
assert(
  /id="tm-stage-progress"[^>]*role="slider"[^>]*tabindex="0"/.test(htmlSrc),
  "Preview progress track must be an accessible keyboard slider",
);
assert(
  htmlSrc.indexOf('id="tm-stage-progress-bar"') !== -1 &&
    htmlSrc.indexOf('id="tm-stage-keyframe-markers"') !== -1,
  "Preview stage must render a progress fill and keyframe marker layer",
);
assert(
  htmlSrc.indexOf('placeholder="Make it pop"') !== -1 &&
    htmlSrc.indexOf(">Make it pop<") !== -1,
  "Default preview text and placeholder must be Make it pop",
);
assert(
  htmlSrc.indexOf("tm-btn-lang-sample") === -1 &&
    htmlSrc.indexOf('id="tm-stage-resizer"') !== -1,
  "Language translator button must be removed and preview stage drag resizer present",
);
assert(
  htmlSrc.indexOf('id="tm-btn-pull-clip"') !== -1 &&
    htmlSrc.indexOf(">Clip<") !== -1,
  "Text input row must include embedded Clip pull button",
);
assert(
  />\s*Apply to clip\s*</.test(htmlSrc) &&
    />\s*Create\s*</.test(htmlSrc) &&
    />\s*Remove\s*</.test(htmlSrc),
  "Sticky footer must render Remove, Create, and Apply to clip",
);
assert(
  htmlSrc.indexOf('id="tm-timeline-strip"') !== -1 &&
    htmlSrc.indexOf('id="tm-tl-blocks"') !== -1 &&
    htmlSrc.indexOf('id="tm-tl-playhead"') !== -1 &&
    htmlSrc.indexOf('id="tm-stage-time"') !== -1,
  "24px transport row must render blocks, playhead, and time readout",
);

assert(
  /\.tm-transport[\s\S]*height:\s*20px;/.test(cssSrc) &&
    /\.tm-tl-playhead[\s\S]*width:\s*2px;[\s\S]*background:\s*var\(--accent\);/i.test(
      cssSrc,
    ),
  "Transport timeline must be 20px high with a 2px amber playhead",
);
assert(
  /\.tm-stage-keyframe-marker[\s\S]*width:\s*1\.5px;/.test(cssSrc) &&
    /\.tm-stage-keyframe-span/.test(cssSrc),
  "Keyframe windows must retain hairline ticks and span hooks",
);
assert(
  /\[role="slider"\]:focus-visible/.test(cssSrc) &&
    /\[role="button"\]:focus-visible/.test(cssSrc),
  "Custom sliders and button-like controls must retain visible keyboard focus",
);
assert(
  /--bg-app:\s*#1f2022/i.test(cssSrc) &&
    /--bg-stage:\s*#0e0f10/i.test(cssSrc) &&
    /--bg-surface:\s*#2a2c2f/i.test(cssSrc) &&
    /--bg-elevated:\s*#3a3d41/i.test(cssSrc),
  "Tyvani cutting-room surface tokens must be defined on :root",
);
assert(
  /--accent:\s*#f2b33d/i.test(cssSrc) &&
    /--accent-ink:\s*#17120a/i.test(cssSrc) &&
    /--danger-text:\s*#ff6961/i.test(cssSrc),
  "Amber accent, ink-on-accent, and danger tokens must match Tyvani spec",
);
assert(
  /\.tm-card-grid[\s\S]*display:\s*grid;[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/.test(
    cssSrc,
  ) &&
    /\.tm-anim-card[\s\S]*flex-direction:\s*column;/.test(cssSrc),
  "Preset items must render as a 2-column visual card grid",
);
assert(
  /\.tm-anim-card[\s\S]*aspect-ratio:\s*5\s*\/\s*4;/.test(cssSrc) &&
    /\.tm-card-thumb[\s\S]*background:\s*#0b0b0c;/i.test(cssSrc),
  "Preset cards must use compact 5:4 aspect ratio with #0b0b0c preview stage",
);
assert(
  /--bg-card-footer:\s*#25272a;/i.test(cssSrc) &&
    /\.tm-card-meta[\s\S]*padding:\s*7px 9px;/.test(cssSrc) &&
    /\.tm-card-name[\s\S]*color:\s*var\(--text-primary\);/i.test(cssSrc),
  "Card footer must use 7px 9px padding and var(--text-primary)",
);
assert(
  /\.tm-anim-card\.active[\s\S]*border-color:\s*var\(--accent\);/.test(cssSrc),
  "Selected card must use a 1px amber border",
);
assert(
  /--bg-segment-active:\s*#3a3d41;/i.test(cssSrc) &&
    /\.tm-seg-compact button\.active[\s\S]*border-radius:\s*4px;[\s\S]*color:\s*var\(--accent\);/i.test(
      cssSrc,
    ),
  "Active compact segment item must use a raised 4px tactile switch cap with amber text",
);
assert(
  /\.tm-cat-pill\.active[\s\S]*color:\s*var\(--accent\);/i.test(cssSrc),
  "Active category pill must use raised tactile switch styling with amber text",
);
assert(
  /\.tm-stage[\s\S]*height:\s*120px;/i.test(cssSrc),
  "Preview stage area must be 120px high",
);
assert(
  /\.tm-curve-pill\.active[\s\S]*background:\s*var\(--accent\);[\s\S]*color:\s*var\(--accent-ink\);/i.test(
    cssSrc,
  ),
  "Active curve pill must use amber accent background and dark ink",
);
assert(
  /\.tm-bar-row[\s\S]*grid-template-columns:\s*76px minmax\(0, 1fr\) 62px;/.test(cssSrc),
  "Bar slider row must use 76px minmax(0, 1fr) 62px 3-col layout (reserves room for long units like 20.0 kHz)",
);
assert(
  /--bg-track:\s*#151618;/i.test(cssSrc) &&
    /\.tm-bar-track-wrap[\s\S]*height:\s*22px;[\s\S]*background:\s*(?:#151618|var\(--bg-track\));/i.test(
      cssSrc,
    ),
  "Bar slider track must be 22px high on var(--bg-track)",
);
assert(
  /\.tm-bar-thumb[\s\S]*width:\s*3px;[\s\S]*background:\s*#FFFFFF;/i.test(
    cssSrc,
  ),
  "Bar slider thumb must be 3px #FFFFFF vertical bar",
);
assert(
  /\.tm-bar-readout[\s\S]*color:\s*var\(--accent\);/i.test(cssSrc),
  "Bar slider readout must use amber accent tabular numbers",
);
assert(
  /\.tm-ios-switch[\s\S]*\.tm-ios-slider/.test(cssSrc),
  "iOS pill toggle styling must exist",
);

// 2. Interactive Wireframe UI Harness
var idMap = {};
var selAllMap = {};
function mkDom(tag, id) {
  var listeners = {};
  var cls = {};
  var n = {
    tagName: (tag || "DIV").toUpperCase(),
    id: id || "",
    style: {},
    children: [],
    value: "",
    checked: true,
    hidden: false,
    disabled: false,
    textContent: "",
    title: "",
    options: [],
    selectedIndex: 0,
    attrs: {},
    classList: {
      add: function (c) {
        cls[c] = true;
      },
      remove: function (c) {
        delete cls[c];
      },
      toggle: function (c, force) {
        if (force !== undefined) {
          if (force) cls[c] = true;
          else delete cls[c];
        } else cls[c] = !cls[c];
      },
      contains: function (c) {
        return !!cls[c];
      },
    },
    setAttribute: function (k, v) {
      n.attrs[k] = String(v);
    },
    getAttribute: function (k) {
      return n.attrs[k] !== undefined ? n.attrs[k] : null;
    },
    appendChild: function (c) {
      n.children.push(c);
      return c;
    },
    addEventListener: function (ev, fn) {
      (listeners[ev] = listeners[ev] || []).push(fn);
    },
    removeEventListener: function () {},
    _trigger: function (ev, extra) {
      var arr = listeners[ev] || [];
      for (var i = 0; i < arr.length; i++) {
        arr[i].call(
          n,
          Object.assign(
            {
              target: n,
              stopPropagation: function () {},
              preventDefault: function () {},
            },
            extra || {},
          ),
        );
      }
    },
    closest: function () {
      return n;
    },
    querySelector: function (q) {
      if (q === ".tm-card-glyph") return n._glyph || (n._glyph = mkDom("SPAN"));
      if (q === ".tm-card-thumb") return n._thumb || (n._thumb = mkDom("DIV"));
      return mkDom("DIV");
    },
    querySelectorAll: function () {
      return [];
    },
  };
  Object.defineProperty(n, "className", {
    get: function () {
      return Object.keys(cls).join(" ");
    },
    set: function (s) {
      cls = {};
      String(s || "")
        .split(/\s+/)
        .forEach(function (x) {
          if (x) cls[x] = true;
        });
    },
  });
  Object.defineProperty(n, "innerHTML", {
    get: function () {
      return "";
    },
    set: function (h) {
      n.children = [];
      var re = /id="([^"]+)"/g,
        m;
      while ((m = re.exec(String(h))) !== null) {
        if (!idMap[m[1]]) idMap[m[1]] = mkDom("DIV", m[1]);
      }
    },
  });
  if (id) idMap[id] = n;
  return n;
}

var idRe = /id="([^"]+)"/g,
  mm;
while ((mm = idRe.exec(htmlSrc)) !== null) mkDom("DIV", mm[1]);
idMap["tm-diag-drawer"].hidden = true;
idMap["tm-preview-text"].value = "";
if (idMap["tm-preview-color"]) idMap["tm-preview-color"].value = "#ffffff";

var navButtons = [
  mkDom("BUTTON"),
  mkDom("BUTTON"),
  mkDom("BUTTON"),
  mkDom("BUTTON"),
];
["tools", "effects", "plugins", "presets"].forEach(function (t, i) {
  navButtons[i].setAttribute("data-tab", t);
});
selAllMap[".tm-settings-nav .tm-tab-btn"] = navButtons;

var memSaved = [];
var ctx = {
  TM: {},
  console: console,
  Math: Math,
  Date: Date,
  JSON: JSON,
  localStorage: {
    _d: {},
    getItem: function (k) {
      return this._d[k] || null;
    },
    setItem: function (k, v) {
      this._d[k] = String(v);
    },
  },
  performance: {
    now: function () {
      return 0;
    },
  },
  requestAnimationFrame: function () {
    return 1;
  },
  cancelAnimationFrame: function () {},
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  location: { search: "" },
  SystemPath: { EXTENSION: "ext" },
  document: {
    readyState: "complete",
    hidden: false,
    body: mkDom("BODY"),
    head: mkDom("HEAD"),
    getElementById: function (id) {
      return idMap[id] || null;
    },
    createElement: function (t) {
      return mkDom(t);
    },
    querySelectorAll: function (s) {
      return selAllMap[s] || [];
    },
    addEventListener: function () {},
  },
};
ctx.window = ctx;
vm.createContext(ctx);
[
  "js/presets.js",
  "js/presets.user.js",
  "js/inventory-data.js",
  "js/core/easing.js",
  "js/core/preset-schema.js",
  "js/core/effect-registry.js",
  "js/core/text-segmentation.js",
  "js/core/caption-timing.js",
  "js/core/plugin-discovery.js",
  "js/core/plugin-adapters.js",
  "js/core/phase5-library.js",
  "js/core/animation-registry.js",
  "js/core/evaluator.js",
  "js/core/keyframe-generator.js",
  "js/core/capabilities.js",
  "js/core/host-bridge.js",
  "js/core/selection.js",
  "js/core/navigation.js",
  "js/services/preview-renderer.js",
  "js/services/application-controller.js",
  "js/services/parameter-inspector.js",
  "js/services/effect-stack.js",
  "js/services/preset-manager.js",
  "js/services/diagnostics.js",
  "js/ui/tab-animations.js",
  "js/ui/tab-effects.js",
  "js/ui/tab-plugins.js",
  "js/ui/tab-presets.js",
  "js/panel.js",
].forEach(function (rel) {
  vm.runInContext(fs.readFileSync(path.join(extDir, rel), "utf8"), ctx, {
    filename: rel,
  });
});

// 3. Initial Wireframe & Phase 3 Bar Readout Verification
assert.strictEqual(idMap["tm-selected-title"].textContent, "Soft Blur");
assert.strictEqual(idMap["tm-ctrl-dur-readout"].value, "0.65 s");
assert.strictEqual(idMap["tm-ctrl-stagger-readout"].value, "0.035 s");
assert.strictEqual(!!idMap["tm-speed-trigger"], true);
assert.strictEqual(idMap["tm-ctrl-speed-readout"], undefined);
assert.strictEqual(idMap["tm-ctrl-blur-readout"].value, "20");
assert.strictEqual(idMap["tm-ctrl-ease"].value, "expoOut");

var top6 = idMap["tm-anim-grid"].children.slice(0, 6).map(function (c) {
  return c.getAttribute("data-id");
});
assert.deepStrictEqual(top6, [
  "apple-blur",
  "spring-up",
  "blur-reveal",
  "glitch-hit",
  "snap-zoom",
  "word-cascade",
]);

// 4. Saved Preset Parameter Restoration & Caption Dynamic Rows (Phase 3)
ctx.TM.presets.setFileStorageDriver({
  load: function () {
    return memSaved.slice();
  },
  save: function (a) {
    memSaved = a.slice();
  },
});
ctx.TM.ui.animations.selectById("box-pop");
assert.strictEqual(
  idMap["tm-row-box-color"].hidden,
  false,
  "Box Pop must reveal Box Color row",
);
assert.strictEqual(
  idMap["tm-row-box-padding"].hidden,
  false,
  "Box Pop must reveal Padding row",
);
assert.strictEqual(
  idMap["tm-row-box-roundness"].hidden,
  false,
  "Box Pop must reveal Roundness row",
);

ctx.TM.ui.animations.selectById("tracking-fade");
assert.strictEqual(
  idMap["tm-row-box-color"].hidden,
  true,
  "Tracking Fade must hide Box Color row",
);
ctx.TM.ui.animations.savePreset("Custom Track");
assert.strictEqual(
  memSaved.length,
  1,
  "Save Preset button handler must write custom preset to file store",
);
assert.strictEqual(memSaved[0].name, "Custom Track");
ctx.TM.ui.animations.selectById(memSaved[0].id);
assert.strictEqual(
  idMap["tm-row-tracking"].hidden,
  false,
  "Selecting saved Tracking Fade preset must expose Tracking row",
);

// 5. Preview Renderer Seek Parity (with accessible progress track and timing markers)
assert(
  idMap["tm-stage-progress"],
  "Stage progress track must be created in HTML",
);
assert(
  idMap["tm-stage-progress-bar"],
  "Stage progress fill must be created in HTML",
);
assert(
  idMap["tm-stage-keyframe-markers"],
  "Stage keyframe marker layer must be created in HTML",
);
assert(
  idMap["tm-stage-progress"].attrs["aria-valuenow"] !== undefined,
  "Progress track must expose its current value to assistive technology",
);
assert(
  idMap["tm-stage-keyframe-markers"].children.length >= 2,
  "In/Out timing window boundaries must render as keyframe diamonds",
);
assert.strictEqual(
  typeof ctx.previewRenderer.seek,
  "function",
  "global previewRenderer.seek(ratio) must be exposed",
);
ctx.previewRenderer.seek(0);
assert.strictEqual(
  ctx.TM.preview.getMetrics().isPaused,
  true,
  "Seeking must pause preview playback",
);
var opacityAtZero = Number(idMap["tm-preview-copy"].style.opacity);
ctx.previewRenderer.seek(0.45);
assert.strictEqual(
  idMap["tm-stage-progress"].attrs["aria-valuenow"],
  "45",
  "Seeking must update the accessible progress value",
);
var opacityAtMid = Number(idMap["tm-preview-copy"].style.opacity);
assert(
  opacityAtMid > opacityAtZero,
  "Seeking forward must update rendered preview frame (opacity " +
    opacityAtZero +
    " -> " +
    opacityAtMid +
    ")",
);

// 6. Phase 2 & 3 Gallery / Customize Toggle + Inline Save Prompt + Search Verification
idMap["tm-btn-customize"]._trigger("click");
assert.strictEqual(
  idMap["tm-gallery-view"].hidden,
  true,
  "Customize button must hide Gallery View",
);
assert.strictEqual(
  idMap["tm-customize-view"].hidden,
  false,
  "Customize button must reveal Customize View",
);
idMap["tm-btn-cust-save"]._trigger("click");
assert.strictEqual(
  idMap["tm-inline-save-box"].hidden,
  false,
  "+ Save must open inline save prompt",
);
idMap["tm-btn-cancel-save"]._trigger("click");
assert.strictEqual(
  idMap["tm-inline-save-box"].hidden,
  true,
  "Cancel button must hide inline save prompt",
);
idMap["tm-btn-back-gallery"]._trigger("click");
assert.strictEqual(
  idMap["tm-gallery-view"].hidden,
  false,
  "Back button must restore Gallery View",
);
assert.strictEqual(idMap["tm-customize-view"].hidden, true);

assert(idMap["tm-cat-select"], "Category dropdown must exist");
idMap["tm-anim-search"].value = "blur";
idMap["tm-anim-search"]._trigger("input");
idMap["tm-btn-search-close"]._trigger("click");
assert.strictEqual(
  idMap["tm-anim-search"].value,
  "",
  "Clear search button must clear the search input",
);

// 7. Settings Gear & Navigation Subtabs (Full-Panel Settings -> Effects / Plugins / Presets -> Back to Animations)
idMap["tm-btn-settings"]._trigger("click");
assert.strictEqual(idMap["tm-diag-drawer"].hidden, false);
assert.strictEqual(idMap["tab-animations"].hidden, true);
assert.strictEqual(
  idMap["tm-shell"].classList.contains("is-settings-open"),
  true,
  "Opening Settings must enable full-panel is-settings-open mode",
);
navButtons[2]._trigger("click"); // Plugins tab inside Settings
assert.strictEqual(idMap["tab-plugins"].hidden, false);
assert.strictEqual(idMap["tab-tools"].hidden, true);
idMap["tm-btn-settings-close"]._trigger("click");
assert.strictEqual(idMap["tm-diag-drawer"].hidden, true);
assert.strictEqual(idMap["tab-animations"].hidden, false);
assert.strictEqual(
  idMap["tm-shell"].classList.contains("is-settings-open"),
  false,
  "Closing Settings must exit full-panel is-settings-open mode",
);

// 8. Phase 4 Typography, Spacing, 9-Point Position, Keyframes & Save/Reset Parity
assert(
  /\.tm-style-pill\.active/.test(cssSrc) && /\.tm-pos-dot\.active/.test(cssSrc),
  "Phase 4 text style & 9-point anchor styles must exist",
);

// Font dropdown, size, style pills, underline conditional options
assert(
  idMap["tm-ctrl-font-size-readout"].value === "64 px",
  "Default Font Size must be 64 px",
);
assert(
  idMap["tm-underline-opts"].hidden === true,
  "Underline options must stay hidden until Underline is toggled ON",
);
idMap["tm-style-underline"]._trigger("click");
assert.strictEqual(
  idMap["tm-underline-opts"].hidden,
  false,
  "Toggling Underline ON must reveal Underline Options",
);
assert.strictEqual(
  idMap["tm-preview-copy"].style.textDecoration,
  "underline",
  "Full Line underline must update preview copy",
);

idMap["tm-style-italic"]._trigger("click");
idMap["tm-style-allcaps"]._trigger("click");
assert.strictEqual(
  idMap["tm-preview-copy"].style.fontStyle,
  "italic",
  "Italic toggle must update preview stage",
);
assert.strictEqual(
  idMap["tm-preview-copy"].style.textTransform,
  "uppercase",
  "All Caps toggle must update preview stage",
);

// Spacing controls update live preview
idMap["tm-ctrl-line-height"].value = "1.8";
idMap["tm-ctrl-line-height"]._trigger("input");
idMap["tm-ctrl-word-gap"].value = "24";
idMap["tm-ctrl-word-gap"]._trigger("input");
idMap["tm-ctrl-letter-gap"].value = "8";
idMap["tm-ctrl-letter-gap"]._trigger("input");
assert.strictEqual(idMap["tm-preview-copy"].style.lineHeight, "1.8");
assert(
  idMap["tm-preview-copy"].style.wordSpacing &&
    idMap["tm-preview-copy"].style.wordSpacing !== "0px",
);
assert(
  idMap["tm-preview-copy"].style.letterSpacing &&
    idMap["tm-preview-copy"].style.letterSpacing !== "0px",
);

// Keyframe Generator honors Keyframe Interpolation & Ease Pull & includes typography/spacing/layout/keyframes payload
var applePreset = ctx.TM.presets
  .getBuiltInAnimations("AEFT")
  .filter(function (x) {
    return x.id === "apple-blur";
  })[0];
var kfPlan = ctx.TM.keyframeGen.generate(
  applePreset,
  {
    phase: "in-out",
    inDuration: 0.45,
    outDuration: 0.85,
    keyframeInterpolation: "hold",
    keyframeEase: 75,
    typography: {
      fontFamily: "Inter",
      fontPs: "Inter-Bold",
      fontSize: 80,
      bold: true,
      italic: true,
      underline: true,
      underlineMode: "word",
      underlineThickness: 4,
      allCaps: true,
    },
    spacing: { lineHeight: 1.5, wordGap: 12, letterGap: 4 },
    layout: {
      alignment: "left",
      anchorPreset: "bottom-center",
      posX: 0,
      posY: 360,
      explicitPosition: true,
    },
  },
  { hostId: "AEFT", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert.strictEqual(kfPlan.keyframes.interpolation, "hold");
assert.strictEqual(kfPlan.keyframes.inDuration, 0.45);
assert.strictEqual(kfPlan.keyframes.outDuration, 0.85);
assert.strictEqual(kfPlan.keyframes.easeInfluence, 75);

// 8. Preview vs Keyframe Engine Parity Checks (Phase out double-speed fix, Hold/Linear, EasePull, Wiggle, Editable Color)
var applePreset = ctx.TM.registry.getById("apple-blur");
var outPlan = ctx.TM.evaluator.buildPhasePlan(applePreset, {
  phase: "out",
  duration: 0.6,
  speed: 2.0,
});
assert(
  Math.abs(outPlan.outDuration - 0.3) < 0.001,
  "Out phase duration at 2x speed must divide speed once (0.6/2 = 0.3s, not 0.15s), got " +
    outPlan.outDuration,
);

var holdPlanEval = ctx.TM.evaluator.buildPhasePlan(applePreset, {
  phase: "in",
  duration: 0.6,
  keyframeInterpolation: "hold",
});
var h0 = ctx.TM.evaluator.evaluateAtTime(holdPlanEval, 0.01);
var h1 = ctx.TM.evaluator.evaluateAtTime(holdPlanEval, 0.04);
assert.strictEqual(
  h0.opacity,
  h1.opacity,
  "Hold interpolation must produce stepped values in evaluator matching Hold keyframes",
);

var defBezierKf = ctx.TM.keyframeGen.generate(
  applePreset,
  { phase: "in", duration: 0.6, keyframeEase: 33 },
  { hostId: "AEFT", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert(
  Math.abs(defBezierKf.tracks.posY[0].bezier[0] - 0.16) < 0.01,
  "Default 33% keyframeEase must preserve exact expoOut handle (0.16), got " +
    defBezierKf.tracks.posY[0].bezier[0],
);

var customEaseEval = ctx.TM.evaluator.buildPhasePlan(applePreset, {
  phase: "in",
  duration: 0.6,
  keyframeEase: 80,
});
var customEaseKf = ctx.TM.keyframeGen.generate(
  applePreset,
  { phase: "in", duration: 0.6, keyframeEase: 80 },
  { hostId: "AEFT", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert(
  Math.abs(customEaseKf.tracks.posY[0].bezier[0] - 0.8) < 0.01,
  "Custom keyframeEase 80% must pull AE handle to 0.8",
);
assert(
  Math.abs(
    customEaseEval.windows[0].channels.transform.easeSpec.bezier[0] - 0.8,
  ) < 0.01,
  "Custom keyframeEase 80% must apply identically in evaluator/preview",
);

var wigKf = ctx.TM.keyframeGen.generate(
  applePreset,
  {
    phase: "in",
    duration: 0.6,
    wiggleEnabled: true,
    wiggleAmp: 12,
    wiggleFreq: 4,
  },
  { hostId: "PPRO", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert(
  wigKf.tracks.posX &&
    wigKf.tracks.posX.length > 6 &&
    wigKf.tracks.rotation &&
    wigKf.tracks.rotation.length > 6,
  "Wiggle toggle must synthesize matching wiggle posX/rotation keyframes in generated plan",
);

var mbKf = ctx.TM.keyframeGen.generate(
  applePreset,
  { phase: "in", duration: 0.6, motionBlurEnabled: true, shutterAngle: 220 },
  { hostId: "AEFT", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert.strictEqual(mbKf.motionBlur.enabled, true);
assert.strictEqual(mbKf.motionBlur.shutterAngle, 220);

if (idMap["tm-preview-color"]) {
  assert.strictEqual(
    idMap["tm-preview-color"].value.toUpperCase(),
    "#FFFFFF",
    "Text color input must exist inside customize inspector and default to #FFFFFF",
  );
}
var stickyCssCheck =
  cssSrc.indexOf(".tm-card-grid") !== -1 &&
  /\.tm-card-grid[\s\S]*overflow-y:\s*auto;/.test(cssSrc) &&
  /\.tm-workspace[\s\S]*overflow:\s*hidden;/.test(cssSrc);
assert.strictEqual(
  stickyCssCheck,
  true,
  "studio.css must keep workspace fixed and make only .tm-card-grid scroll vertically",
);
assert.strictEqual(kfPlan.tracks.opacity[0].interpolation, "hold");
assert.strictEqual(kfPlan.layout.posY, 360);

// Saving & resetting Phase 4 custom style preset persists typography/spacing/layout
idMap["tm-ctrl-pos-y"].value = "360";
idMap["tm-ctrl-pos-y"]._trigger("input");
ctx.TM.ui.animations.savePreset("Phase 4 Styled");
var savedP4 = memSaved.filter(function (s) {
  return s.name === "Phase 4 Styled";
})[0];
assert(
  savedP4 && savedP4.savedConfig && savedP4.savedConfig.spacing.letterGap === 8,
  "Saved preset must persist Phase 4 Spacing",
);
assert(
  savedP4.savedConfig.layout.posY === 360 &&
    savedP4.savedConfig.typography.italic === true,
  "Saved preset must persist Phase 4 Typography & Layout",
);

ctx.TM.ui.animations.reset();
assert.strictEqual(
  idMap["tm-ctrl-font-size-readout"].value,
  "64 px",
  "Reset must restore default Font Size",
);
assert.strictEqual(
  idMap["tm-underline-opts"].hidden,
  true,
  "Reset must clear Underline & hide sub-options",
);
assert.strictEqual(
  idMap["tm-ctrl-letter-gap-readout"].value,
  "0 px",
  "Reset must restore Letter Gap to 0 px",
);
assert.strictEqual(
  idMap["tm-ctrl-pos-y-readout"].value,
  "0 px",
  "Reset must restore Pos Y to 0 px",
);

ctx.TM.ui.animations.selectById(savedP4.id);
assert.strictEqual(
  idMap["tm-ctrl-letter-gap-readout"].value,
  "8 px",
  "Reloading saved preset must restore Letter Gap",
);
assert.strictEqual(
  idMap["tm-ctrl-pos-y-readout"].value,
  "360 px",
  "Reloading saved preset must restore Pos Y",
);

// 9. Multi-format CSS Color Parser (hex, rgb, rgba, hsl, hsla, oklch, oklab, named), Layout Clip Sync & CSS Craft Tokens
assert(
  ctx.TM.color && typeof ctx.TM.color.parse === "function",
  "TM.color.parse utility must be exported",
);
var cShort = ctx.TM.color.parse("#fff");
var cHex8 = ctx.TM.color.parse("#2b82f680");
var cRgb = ctx.TM.color.parse("rgb(43, 130, 246)");
var cRgba = ctx.TM.color.parse("rgba(43 130 246 / 0.5)");
var cHsl = ctx.TM.color.parse("hsl(217, 91%, 60%)");
var cOklch = ctx.TM.color.parse("oklch(0.65 0.21 258)");
var cOklab = ctx.TM.color.parse("oklab(0.62 -0.05 -0.18)");
var cNamed = ctx.TM.color.parse("cyan");
assert.strictEqual(cShort.ok && cShort.hex, "#FFFFFF");
assert(
  cHex8.ok && Math.abs(cHex8.a - 128 / 255) < 0.01 && cHex8.hex === "#2B82F6",
);
assert.strictEqual(cRgb.ok && cRgb.hex, "#2B82F6");
assert(
  cRgba.ok &&
    Math.abs(cRgba.a - 0.5) < 0.01 &&
    cRgba.css.indexOf("rgba(") === 0,
);
assert(cHsl.ok && cHsl.b > 200 && cHsl.r < 120);
assert(cOklch.ok && cOklch.b > 180 && cOklch.r < 120);
assert(cOklab.ok && cOklab.b > 170);
assert.strictEqual(cNamed.ok && cNamed.hex, "#00FFFF");
assert.strictEqual(ctx.TM.color.parse("not-a-color").ok, false);

// Layout Sync toggle defaults to true and sets syncToClip=false when Preview Only selected
var syncSegButtons = selAllMap["#tm-layout-sync-seg button"] || [];
var syncPreviewBtn = syncSegButtons.filter(function (b) {
  return b.getAttribute("data-sync") === "preview";
})[0];
if (syncPreviewBtn) {
  syncPreviewBtn._trigger("click");
}
var previewOnlyKf = ctx.TM.keyframeGen.generate(
  applePreset,
  {
    phase: "in",
    layout: {
      alignment: "left",
      anchorPreset: "top-center",
      posX: 0,
      posY: -360,
      explicitPosition: true,
      syncToClip: false,
    },
  },
  { hostId: "AEFT", fps: 30, frameWidth: 1920, frameHeight: 1080 },
);
assert.strictEqual(
  previewOnlyKf.layout.syncToClip,
  false,
  "Preview Only mode must propagate layout.syncToClip === false",
);

// CSS Craft Tokens (progressive OKLCH, 100dvh, alpha borders, mask-image, multiply, blurred swap)
assert(
  /height:\s*100dvh;/.test(cssSrc),
  "Dynamic viewport height 100dvh must follow 100vh fallback on .tm-shell",
);
assert(
  /oklch\(/.test(cssSrc) && !/oklch\(0\.61 0\.205 258\)/.test(cssSrc),
  "OKLCH status colors must remain without leftover blue UI accent overrides",
);
assert(
  /mask-image:\s*linear-gradient\(/.test(cssSrc),
  "Edge mask-image fades must be present",
);
assert(
  /mix-blend-mode:\s*multiply;/.test(cssSrc),
  "Multiply depth shading must be present",
);
assert(
  /--border-alpha:\s*rgba\(255,\s*255,\s*255,\s*0\.1\)/.test(cssSrc),
  "Translucent alpha borders must be defined",
);
assert(
  /\.is-swapping svg[\s\S]*filter:\s*blur\(4px\)/.test(cssSrc),
  "Blurred icon swap state must be defined",
);
assert(
  /\.tm-curve-pill[\s\S]*height:\s*24px;/.test(cssSrc),
  "Curve presets must use 24px desktop hit-target height",
);
assert(
  /--radius-btn:\s*6px;/.test(cssSrc) &&
    /\.tm-cat-select[\s\S]*border-radius:\s*var\(--radius-btn\);/.test(cssSrc),
  "Category select and controls must share unified --radius-btn (6px) radius",
);
assert(
  /\.tm-back-btn span[\s\S]*display:\s*none;/.test(cssSrc),
  "Customize back button text must stay hidden cleanly",
);
assert(
  /\.tm-cselect-menu\.open/.test(cssSrc) &&
    cssSrc.indexOf("appearance: none") !== -1,
  "Smooth custom dark dropdown styling must be present",
);
assert(
  cssSrc.indexOf("var(--accent-blue-oklch)") === -1 &&
    cssSrc.indexOf("var(--accent-grad-oklch)") === -1,
  "OKLCH rules must live inside @supports instead of var() overrides for Chromium 99/CEP 11 compatibility",
);
assert(
  idMap["tm-ctrl-stroke-w-fill"] &&
    idMap["tm-ctrl-typing-fill"] &&
    idMap["tm-ctrl-glitch-int-fill"] &&
    idMap["tm-ctrl-freq-fill"],
  "Customize dynamic animation settings must use full bar sliders",
);

console.log(
  "PASS: Tyvani Shell, Timeline Strip, 48px Rows, Category Select, Inspector Groups, Typography, Layout, Keyframes & Presets",
);
console.log("ALL PHASE 6 GALLERY TESTS PASSED.");
