(function (global) {
  "use strict";

  var TM = (global.TM = global.TM || {});

  var stageCardEl = null;
  var stageEl = null;
  var bgWordEl = null;
  var clipEl = null;
  var copyEl = null;
  var progressTrackEl = null;
  var progressEl = null;
  var keyframeMarkersEl = null;
  var tlBlocksEl = null;
  var tlTicksEl = null;
  var tlPlayheadEl = null;
  var tlTimecodeEl = null;
  var tlSpeedEl = null;
  var tlPlayBtn = null;
  var modeChipEl = null;
  var playBtn = null;
  var fontStyleEl = null;
  var lastLoadedFontKey = "";
  var wordUlRendered = false;
  var lastWordUlKey = "";

  var activeDesign = {
    typography: {
      fontFamily: "system",
      fontPs: "Arial-BoldMT",
      fontPath: "",
      fontSize: 64,
      bold: true,
      italic: false,
      underline: false,
      underlineMode: "full",
      underlineThickness: 2,
      strikethrough: false,
      allCaps: false,
      textCase: "original",
      strokeEnabled: false,
      strokeWidth: 4,
      strokeColor: "#000000",
      shadowEnabled: false,
      shadowOpacity: 75,
      shadowDistance: 12,
      shadowSoftness: 18,
      shadowColor: "#000000",
    },
    spacing: {
      lineHeight: 1.2,
      wordGap: 0,
      letterGap: 0,
    },
    layout: {
      alignment: "center",
      anchorPreset: "center",
      posX: 0,
      posY: 0,
      maxWordsPerLine: 0,
      autoWrap: false,
    },
  };

  function getWrappedDisplayText() {
    var typ = (activeDesign && activeDesign.typography) || {};
    var lay = (activeDesign && activeDesign.layout) || {};
    var disp = String(activeSampleText || "");
    var tc = typ.textCase || (typ.allCaps ? "uppercase" : "original");
    if (tc && tc !== "original" && TM.segmentation && typeof TM.segmentation.applyTextCase === "function") {
      disp = TM.segmentation.applyTextCase(disp, tc);
    }
    var maxW = Math.max(0, Math.floor(Number(lay.maxWordsPerLine || activeParams.maxWordsPerLine) || 0));
    var autoW = !!(lay.autoWrap || activeParams.autoWrap);
    if ((maxW > 0 || autoW) && TM.segmentation && typeof TM.segmentation.wrapText === "function") {
      return TM.segmentation.wrapText(disp, {
        maxWordsPerLine: maxW,
        autoWrap: autoW,
        aspectRatio: lay.aspectRatio || "16:9",
      });
    }
    return disp;
  }

  var rafId = null;
  var paused = false;
  var stageHidden = false;
  var loopStartMs = 0;
  var pauseOffsetMs = 0;
  var lastRenderMs = 0;
  var TARGET_INTERVAL_MS = 1000 / 30; // card loops and heavy previews
  var STAGE_INTERVAL_MS = 1000 / 60;
  // rAF timestamps jitter; without slack a frame arriving 0.1ms early is skipped
  var FRAME_SLACK_MS = 4;

  // Per-character spans break cursive joining in Arabic script
  var JOINING_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
  function shapingSafeScope(text, scope) {
    return /^char/i.test(scope || "") && JOINING_SCRIPT_RE.test(text || "") ? "word" : scope;
  }
  var HOLD_TAIL_MS = 380;

  var reducedMotionQuery = null;
  var reducedMotionActive = false;
  var explicitUserPlayback = false;
  var reducedMotionChangeHandler = null;

  function getStaticFrameMs(cycle) {
    var ph =
      (activePlan && activePlan.phase) ||
      (activeParams && activeParams.phase) ||
      "in";
    if (ph === "out") return 0;
    if (ph === "in-out") return Math.round(cycle.animMs * 0.5);
    return Math.min(cycle.cycleMs, cycle.animMs);
  }

  function isReducedMotion() {
    if (reducedMotionQuery) {
      return !!reducedMotionActive;
    }
    if (typeof global.matchMedia === "function") {
      try {
        var mq = global.matchMedia("(prefers-reduced-motion: reduce)");
        reducedMotionActive = !!(mq && mq.matches);
        return reducedMotionActive;
      } catch (eRmCheck) {}
    }
    return !!reducedMotionActive;
  }

  function syncReducedMotionState(nextVal) {
    var wasReduced = reducedMotionActive;
    reducedMotionActive = !!nextVal;
    if (reducedMotionActive && !wasReduced) {
      while (cardLoops.length) stopCardLoopFor(cardLoops[0].el);
      if (!explicitUserPlayback && !paused) {
        paused = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
        setPlayButtonUI(true);
        if (activePreset && copyEl) {
          ensureActivePlan();
          var rmCycle = getCycleMetrics();
          var rmElapsed = getStaticFrameMs(rmCycle);
          pauseOffsetMs = rmElapsed;
          syncProgressUI(rmElapsed / rmCycle.cycleMs);
          renderCycleFrame(rmElapsed, rmCycle.animMs);
        }
      }
    }
  }

  function bindReducedMotionListener() {
    if (reducedMotionQuery || typeof global.matchMedia !== "function") return;
    try {
      reducedMotionQuery = global.matchMedia(
        "(prefers-reduced-motion: reduce)",
      );
      if (!reducedMotionQuery) return;
      reducedMotionActive = !!reducedMotionQuery.matches;
      if (reducedMotionActive && !explicitUserPlayback) {
        paused = true;
      }
      reducedMotionChangeHandler = function (ev) {
        syncReducedMotionState(
          ev && ev.matches !== undefined ? ev.matches : reducedMotionQuery.matches,
        );
      };
      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener(
          "change",
          reducedMotionChangeHandler,
        );
      } else if (typeof reducedMotionQuery.addListener === "function") {
        reducedMotionQuery.addListener(reducedMotionChangeHandler);
      }
    } catch (eRm) {}
  }

  function unbindReducedMotionListener() {
    if (!reducedMotionQuery || !reducedMotionChangeHandler) return;
    try {
      if (typeof reducedMotionQuery.removeEventListener === "function") {
        reducedMotionQuery.removeEventListener(
          "change",
          reducedMotionChangeHandler,
        );
      } else if (typeof reducedMotionQuery.removeListener === "function") {
        reducedMotionQuery.removeListener(reducedMotionChangeHandler);
      }
    } catch (eRmOff) {}
    reducedMotionChangeHandler = null;
    reducedMotionQuery = null;
  }

  var activeSampleText = "Make it pop";
  var isScrubbing = false;
  var activeTextColor = "#ffffff";
  var activePreset = null;
  var activeParams = {};
  var activePlan = null;
  var activeGranularPlan = null;
  var activeScope = "full";
  var activeModeLabel = "live"; // live | approx
  var activeBackendSuite = "native";

  // Cached reusable DOM unit structures (zero per-frame element allocation)
  var lastSegKey = "";
  var unitEntries = []; // [{ el, schedIdx, token, prevText }]
  var cursorEl = null;

  var cardLoops = [];

  function clearCardGlyphStyles(glyphEl) {
    if (!glyphEl || !glyphEl.style) return;
    if (glyphEl.querySelector && glyphEl.querySelector(".tm-mini-unit")) {
      glyphEl.textContent = glyphEl.textContent;
    }
    glyphEl.style.transform = "";
    glyphEl.style.transformOrigin = "";
    glyphEl.style.letterSpacing = "";
    glyphEl.style.webkitTextStroke = "";
    glyphEl.style.opacity = "";
    glyphEl.style.filter = "";
    glyphEl.style.color = "";
    glyphEl.style.clipPath = "";
    glyphEl.style.webkitMaskImage = "";
    glyphEl.style.maskImage = "";
    glyphEl.style.textShadow = "";
    glyphEl.style.backgroundColor = "";
    glyphEl.style.backgroundImage = "";
    glyphEl.style.backgroundSize = "";
    glyphEl.style.backgroundRepeat = "";
    glyphEl.style.backgroundPosition = "";
    glyphEl.style.webkitBackgroundClip = "";
    glyphEl.style.backgroundClip = "";
    glyphEl.style.webkitTextFillColor = "";
    glyphEl.style.padding = "";
    glyphEl.style.paddingBottom = "";
    glyphEl.style.borderRadius = "";
  }

  function normalizeCardScope(rawScope, preset) {
    var fallback = "full";
    if (preset && preset.defaultScope) {
      fallback = preset.defaultScope;
    } else if (preset && preset.scopes && preset.scopes.length) {
      if (preset.scopes[0] === "word" || preset.scopes[0] === "character") {
        fallback = preset.scopes[0];
      } else if (preset.scopes.length === 1) {
        fallback = preset.scopes[0];
      }
    }
    if (!rawScope || rawScope === "full" || rawScope === "line") {
      return fallback;
    }
    if (rawScope === "letter") return "character";
    return rawScope;
  }

  function buildCardGlyphSetup(glyphEl, preset, opts) {
    var isPoster = !!(opts && opts.poster);
    var cardPhase = isPoster
      ? preset.defaultPhase === "loop"
        ? "loop"
        : "in"
      : preset.defaultPhase || "in";
    var cardDur = preset.defaultDuration || 0.6;
    var hasMiniBox =
      glyphEl.querySelector && glyphEl.querySelector(".tm-mini-box");
    var requestedScope =
      !isPoster && opts && opts.scope ? opts.scope : null;
    var cardScope = hasMiniBox
      ? "full"
      : normalizeCardScope(requestedScope, preset);
    var useCardGranular =
      !preset.isAEBuilder &&
      !hasMiniBox &&
      (!!preset.proceduralMode ||
        cardScope === "word" ||
        cardScope === "character") &&
      TM.evaluator &&
      typeof TM.evaluator.buildGranularPlan === "function";
    var cardText = glyphEl.textContent || "Make it pop";
    var cardGranular = useCardGranular
      ? TM.evaluator.buildGranularPlan(preset, cardText, shapingSafeScope(cardText, cardScope), {
          phase: cardPhase,
          duration: cardDur,
        })
      : null;
    var plan =
      !preset.isAEBuilder && TM.evaluator && !cardGranular
        ? TM.evaluator.buildPhasePlan(preset, {
            phase: cardPhase,
            duration: cardDur,
          })
        : {
            phase: cardPhase,
            totalDuration:
              (cardGranular && cardGranular.totalDuration) || cardDur,
          };

    var cardUnitSpans = [];
    if (
      cardGranular &&
      cardGranular.segmentation &&
      glyphEl.ownerDocument &&
      typeof document !== "undefined" &&
      document.createElement
    ) {
      if (glyphEl.querySelector && glyphEl.querySelector(".tm-mini-unit")) {
        glyphEl.textContent = cardText;
      }
      var cToks = cardGranular.segmentation.tokens || [];
      var animIdxMap = {};
      for (var cui = 0; cui < cardGranular.segmentation.units.length; cui++) {
        animIdxMap[cardGranular.segmentation.units[cui].id] = cui;
      }
      glyphEl.textContent = "";
      for (var cti = 0; cti < cToks.length; cti++) {
        var ct = cToks[cti];
        if (ct.isNewline) {
          glyphEl.appendChild(document.createTextNode(" "));
          continue;
        }
        if (ct.isWhitespace) {
          glyphEl.appendChild(document.createTextNode(ct.text));
          continue;
        }
        var uSp = document.createElement("span");
        uSp.className = "tm-mini-unit";
        uSp.style.display = "inline-block";
        uSp.textContent = ct.text;
        glyphEl.appendChild(uSp);
        if (ct.animatable) {
          cardUnitSpans.push({
            el: uSp,
            schedIdx:
              animIdxMap[ct.id] !== undefined
                ? animIdxMap[ct.id]
                : cardUnitSpans.length,
            token: ct,
            prevText: ct.text,
          });
        }
      }
    }
    return {
      plan: plan,
      cardPhase: cardPhase,
      cardGranular: cardGranular,
      cardUnitSpans: cardUnitSpans,
      hasMiniBox: !!hasMiniBox,
    };
  }

  function scorePosterDeviation(st) {
    if (!st) return 0;
    var op = st.opacity !== undefined ? Number(st.opacity) : 100;
    var dx = Math.abs(Number(st.posX) || 0) / 40;
    var dy = Math.abs(Number(st.posY) || 0) / 30;
    var dsx = Math.abs((st.scaleX !== undefined ? Number(st.scaleX) : 100) - 100) / 22;
    var dsy = Math.abs((st.scaleY !== undefined ? Number(st.scaleY) : 100) - 100) / 22;
    var drot = Math.abs(Number(st.rotation) || 0) / 14;
    var dtilt = (Math.abs(Number(st.tilt3d) || 0) + Math.abs(Number(st.swivel3d) || 0)) / 25;
    var dblur = (Number(st.blur) || 0) / 10 + (Number(st.dirBlurLength) || 0) / 12;
    var drgb = (Number(st.rgbSeparation) || 0) / 40;
    var dglow = (Number(st.glowIntensity) || 0) / 50;
    var dop = Math.abs(100 - op) / 45;
    return dx + dy + dsx + dsy + drot + dtilt + dblur + drgb + dglow + dop;
  }

  function pickPosterTime(setup, preset) {
    var dur = (setup.plan && setup.plan.totalDuration) || preset.defaultDuration || 0.6;
    if (setup.cardGranular && setup.cardUnitSpans && setup.cardUnitSpans.length > 1) {
      return Math.min(setup.cardGranular.totalDuration, setup.cardGranular.totalDuration * 0.44);
    }
    if (setup.cardPhase === "loop") {
      return dur * 0.25;
    }
    if (preset.isAEBuilder || !TM.evaluator) {
      return dur * 0.4;
    }
    var pid = preset.id || "";
    if (pid === "glitch-hit") {
      return dur * 0.42;
    }
    var s0 = TM.evaluator.evaluateAtTime(setup.plan, 0);
    var sPeak = scorePosterDeviation(s0);
    var candidates = [0.42, 0.35, 0.28, 0.22, 0.16, 0.12, 0.1, 0.08, 0.5];
    var bestT = dur * 0.42;
    var bestScore = -1e9;
    var targetDev = sPeak > 0.2 ? Math.max(0.7, Math.min(2.6, sPeak * 0.48)) : 0.8;
    for (var i = 0; i < candidates.length; i++) {
      var t = dur * candidates[i];
      var st = TM.evaluator.evaluateAtTime(setup.plan, t);
      var op = st.opacity !== undefined ? Number(st.opacity) : 100;
      if (op < 42) continue;
      var dev = scorePosterDeviation(st);
      var fit = -Math.abs(dev - targetDev);
      if (candidates[i] >= 0.35 && candidates[i] <= 0.5) fit += 0.05;
      if (op >= 55 && op <= 92) fit += 0.08;
      if (fit > bestScore) {
        bestScore = fit;
        bestT = t;
      }
    }
    return bestT;
  }

  function applyCardPosterFrame(glyphEl, preset) {
    if (!glyphEl || !preset || !glyphEl.style) return;
    clearCardGlyphStyles(glyphEl);
    var setup = buildCardGlyphSetup(glyphEl, preset, { poster: true });
    var tSec = pickPosterTime(setup, preset);
    var posScale = 0.22;
    if (preset.isAEBuilder) {
      var p = Math.min(1, tSec / Math.max(0.01, setup.plan.totalDuration || 0.6));
      var ep = TM.easing
        ? TM.easing.evaluate(preset.defaultEasing || "cubicOut", p)
        : p;
      applyVisualState(glyphEl, getAEPreviewState(preset.id, ep, true), 0.72, null);
      if (Number(glyphEl.style.opacity) < 0.5) glyphEl.style.opacity = "0.75";
      return;
    }
    if (setup.cardGranular && setup.cardUnitSpans.length) {
      for (var i = 0; i < setup.cardUnitSpans.length; i++) {
        var cu = setup.cardUnitSpans[i];
        var cst = TM.evaluator.evaluateUnitAtTime(
          setup.cardGranular,
          cu.schedIdx,
          tSec,
          cu.token,
        );
        if (cst.displayText !== undefined && cst.displayText !== cu.prevText) {
          cu.prevText = cst.displayText;
          cu.el.textContent = cst.displayText;
        }
        applyVisualState(cu.el, cst, 0.24, null);
        if (cu.el.style.opacity !== "" && Number(cu.el.style.opacity) < 0.28) {
          cu.el.style.opacity = "0.28";
        }
      }
      return;
    }
    if (!TM.evaluator) return;
    var st = TM.evaluator.evaluateAtTime(setup.plan, tSec);
    if (setup.hasMiniBox && st.opacity !== undefined && st.opacity < 78) {
      st = Object.assign({}, st, { opacity: 82 });
    }
    applyVisualState(glyphEl, st, posScale, null);
    // Keep blur poster frames distinct and readable inside 80x46px rows.
    if (glyphEl.style.filter && glyphEl.style.filter.indexOf("blur(") === 0) {
      var bm = glyphEl.style.filter.match(/blur\(([\d.]+)px\)/);
      if (bm) {
        var maxBlur = preset.id === "apple-blur" ? 1.1 : 1.75;
        if (Number(bm[1]) > maxBlur) {
          glyphEl.style.filter = "blur(" + maxBlur.toFixed(1) + "px)";
        }
      }
    }
    if (preset.id === "apple-blur") {
      glyphEl.style.opacity = "0.82";
      glyphEl.style.transform = "translate(0px, 3px)";
    } else if (preset.id === "blur-reveal") {
      glyphEl.style.opacity = "0.68";
    }
    // Keep Glitch Hit's RGB split crisp and legible on 11px thumbnail glyphs.
    if (preset.id === "glitch-hit") {
      glyphEl.style.textShadow =
        "-2px -0.5px 0 rgba(255,40,80,0.92), 2px 0.5px 0 rgba(0,224,255,0.92)";
      glyphEl.style.opacity = "0.94";
    }
    // Give pure scale/zoom poster frames (e.g. Snap Zoom) subtle motion contrast.
    if (
      !glyphEl.style.filter &&
      (preset.id === "snap-zoom" || preset.id === "fast-zoom") &&
      Math.abs((st.scaleX !== undefined ? st.scaleX : 100) - 100) > 6
    ) {
      glyphEl.style.filter = "blur(0.4px)";
    }
  }

  function stopCardLoopFor(glyphEl, restorePreset) {
    var savedPreset = restorePreset || null;
    for (var i = cardLoops.length - 1; i >= 0; i--) {
      if (cardLoops[i].el === glyphEl) {
        if (cardLoops[i].raf) global.cancelAnimationFrame(cardLoops[i].raf);
        if (cardLoops[i].io && typeof cardLoops[i].io.disconnect === "function") {
          try { cardLoops[i].io.disconnect(); } catch (eIoD) {}
        }
        if (!savedPreset && cardLoops[i].preset) savedPreset = cardLoops[i].preset;
        cardLoops.splice(i, 1);
      }
    }
    if (savedPreset && glyphEl) {
      applyCardPosterFrame(glyphEl, savedPreset);
    } else {
      clearCardGlyphStyles(glyphEl);
    }
  }

  function buildDirectionalShadow(angleDeg, lenPx) {
    if (!lenPx || lenPx < 1.5) return "";
    var rad = (((Number(angleDeg) || 90) - 90) * Math.PI) / 180;
    var dx = Math.cos(rad);
    var dy = Math.sin(rad);
    var spread = Math.min(28, lenPx * 0.24);
    var s1 =
      (dx * spread * 0.45).toFixed(1) +
      "px " +
      (dy * spread * 0.45).toFixed(1) +
      "px " +
      (spread * 0.35).toFixed(1) +
      "px rgba(255,255,255,0.28)";
    var s2 =
      (-dx * spread * 0.45).toFixed(1) +
      "px " +
      (-dy * spread * 0.45).toFixed(1) +
      "px " +
      (spread * 0.35).toFixed(1) +
      "px rgba(255,255,255,0.28)";
    var s3 =
      (dx * spread * 0.9).toFixed(1) +
      "px " +
      (dy * spread * 0.9).toFixed(1) +
      "px " +
      (spread * 0.6).toFixed(1) +
      "px rgba(255,255,255,0.16)";
    return s1 + ", " + s2 + ", " + s3;
  }

  function getStageMotionScale(fallbackScale) {
    if (!copyEl) return fallbackScale || 0.36;
    var hostSz = Math.max(
      24,
      Number(
        (activeDesign &&
          activeDesign.typography &&
          activeDesign.typography.fontSize) ||
          64,
      ),
    );
    var renderedPx = 0;
    try {
      renderedPx =
        parseFloat(copyEl.style.fontSize) ||
        (global.getComputedStyle
          ? parseFloat(global.getComputedStyle(copyEl).fontSize)
          : 0) ||
        0;
    } catch (eFs) {}
    if (!renderedPx || !isFinite(renderedPx)) return fallbackScale || 0.36;
    return Math.max(0.24, Math.min(0.75, renderedPx / hostSz));
  }

  function buildFeatheredClipMask(topP, rightP, botP, leftP, feather) {
    var fPct = Math.max(1, Math.min(28, Number(feather) * 0.28));
    var grads = [];
    if (topP > 0.05 || botP > 0.05) {
      var tStart = Math.max(0, topP);
      var tEnd = Math.min(100, tStart + fPct);
      var bEnd = Math.max(0, 100 - botP);
      var bStart = Math.max(tEnd, bEnd - fPct);
      grads.push(
        "linear-gradient(to bottom, transparent " +
          tStart.toFixed(1) +
          "%, #000 " +
          tEnd.toFixed(1) +
          "%, #000 " +
          bStart.toFixed(1) +
          "%, transparent " +
          bEnd.toFixed(1) +
          "%)",
      );
    }
    if (leftP > 0.05 || rightP > 0.05) {
      var lStart = Math.max(0, leftP);
      var lEnd = Math.min(100, lStart + fPct);
      var rEnd = Math.max(0, 100 - rightP);
      var rStart = Math.max(lEnd, rEnd - fPct);
      grads.push(
        "linear-gradient(to right, transparent " +
          lStart.toFixed(1) +
          "%, #000 " +
          lEnd.toFixed(1) +
          "%, #000 " +
          rStart.toFixed(1) +
          "%, transparent " +
          rEnd.toFixed(1) +
          "%)",
      );
    }
    return grads.join(", ");
  }

  function applyVisualState(el, st, posScale, clipContainer) {
    if (!el || !st) return;
    var scale = posScale || getStageMotionScale(0.36);
    var rawX = st.posX || 0;
    var rawY = st.posY || 0;
    if (
      el === copyEl &&
      stageEl &&
      activePreset &&
      activePreset.capabilities &&
      activePreset.capabilities.offscreenTravel &&
      activeParams.distance === undefined
    ) {
      var hostStageW = (stageEl && stageEl.clientWidth) || 340;
      var hostStageH = (stageEl && stageEl.clientHeight) || 170;
      var minStageOffX =
        hostStageW * 0.5 + (copyEl.offsetWidth || 100) * 0.5 + 16;
      var minStageOffY =
        hostStageH * 0.5 + (copyEl.offsetHeight || 40) * 0.5 + 16;
      if (Math.abs(rawX) >= 500)
        rawX =
          (rawX < 0 ? -1 : 1) * (minStageOffX / scale) * (Math.abs(rawX) / 980);
      if (Math.abs(rawY) >= 350)
        rawY =
          (rawY < 0 ? -1 : 1) * (minStageOffY / scale) * (Math.abs(rawY) / 980);
    }
    var x = rawX * scale;
    var y = rawY * scale;
    var sx = (st.scaleX !== undefined ? st.scaleX : 100) / 100;
    var sy = (st.scaleY !== undefined ? st.scaleY : 100) / 100;
    var rot = st.rotation || 0;
    var op = Math.max(
      0,
      Math.min(1, (st.opacity !== undefined ? st.opacity : 100) / 100),
    );

    var tf = [];
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05)
      tf.push("translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)");
    if (st.tilt3d || st.swivel3d) {
      tf.push("perspective(420px)");
      if (Math.abs(st.tilt3d || 0) > 0.05)
        tf.push("rotateX(" + Number(st.tilt3d).toFixed(2) + "deg)");
      if (Math.abs(st.swivel3d || 0) > 0.05)
        tf.push("rotateY(" + Number(st.swivel3d).toFixed(2) + "deg)");
    }
    if (Math.abs(sx - 1) > 0.002 || Math.abs(sy - 1) > 0.002)
      tf.push("scale(" + sx.toFixed(3) + "," + sy.toFixed(3) + ")");
    if (Math.abs(rot) > 0.05) tf.push("rotate(" + rot.toFixed(2) + "deg)");
    var totalSkew =
      (st.skewX || 0) +
      (st.distortionAmount > 1
        ? Math.sin((st.distortionAmount || 0) * 0.35) *
          Math.min(14, st.distortionAmount * 0.14)
        : 0);
    if (Math.abs(totalSkew) > 0.2) {
      tf.push("skewX(" + totalSkew.toFixed(1) + "deg)");
    }
    if (st.anchorX || st.anchorY) {
      var oxPct = Math.max(
        0,
        Math.min(100, 50 + Number(st.anchorX || 0) * 0.5),
      );
      var oyPct = Math.max(
        0,
        Math.min(100, 50 + Number(st.anchorY || 0) * 0.5),
      );
      el.style.transformOrigin =
        oxPct.toFixed(1) + "% " + oyPct.toFixed(1) + "%";
    } else {
      el.style.transformOrigin = "";
    }
    el.style.transform = tf.length ? tf.join(" ") : "none";
    var baseLetterPx =
      el === copyEl && activeDesign && activeDesign.spacing
        ? (Number(activeDesign.spacing.letterGap) || 0) * scale
        : 0;
    var trackPx =
      st.tracking && Math.abs(st.tracking) > 0.2
        ? st.tracking * 0.16 * (scale / 0.36)
        : 0;
    var netLetter = baseLetterPx + trackPx;
    el.style.letterSpacing =
      Math.abs(netLetter) > 0.05 || baseLetterPx !== 0
        ? netLetter.toFixed(2) + "px"
        : "";
    el.style.opacity = op.toFixed(3);

    var blurRatio = scale / 0.36;
    var blurPx = (st.blur || 0) * 0.35 * blurRatio;
    if (st.radialBlur > 0.5)
      blurPx += Math.min(16, st.radialBlur * 0.13 * blurRatio);
    var shadows = [];
    if (st.dirBlurLength > 0.5) {
      blurPx += Math.min(12, st.dirBlurLength * 0.08 * blurRatio);
      shadows.push(
        buildDirectionalShadow(st.dirBlurAngle, st.dirBlurLength * blurRatio),
      );
    }
    if (st.glowIntensity > 0.5) {
      var gr = Math.max(
        4,
        Math.min(30, (st.glowRadius || 12) * 0.85 * blurRatio),
      );
      var gAlpha = Math.max(0.2, Math.min(1, st.glowIntensity / 100));
      var gc = st.glowColor || st.color || "#38BDF8";
      shadows.push("0 0 " + gr.toFixed(0) + "px " + gc);
      if (gAlpha > 0.55) {
        shadows.push("0 0 " + Math.round(gr * 1.7) + "px " + gc);
      }
    }
    var isBrowserDemo =
      TM.host &&
      typeof TM.host.getHostId === "function" &&
      TM.host.getHostId() === "BROWSER";
    if (
      st.rgbSeparation > 0.5 &&
      (activeBackendSuite !== "native" || isBrowserDemo)
    ) {
      var rgbOff = Math.max(
        2,
        Math.min(18, st.rgbSeparation * 0.16 * blurRatio),
      );
      var rgbY = (rgbOff * 0.15).toFixed(1);
      shadows.push((-rgbOff).toFixed(1) + "px -" + rgbY + "px 0 rgba(255,40,80,0.92)");
      shadows.push(rgbOff.toFixed(1) + "px " + rgbY + "px 0 rgba(0,224,255,0.92)");
    }
    var useLightSweep =
      st.highlightIntensity > 0.5 && st.lightSweepPosition >= -0.2;
    if (useLightSweep) {
      var swNorm = Math.max(
        0,
        Math.min(1, ((Number(st.lightSweepPosition) || 0) + 0.15) / 1.3),
      );
      var swPeak = Math.sin(swNorm * Math.PI);
      if (swPeak > 0.08) {
        var swAlpha = Math.min(
          0.42,
          swPeak * (st.highlightIntensity / 100) * 0.42,
        );
        var swBlur = Math.max(6, Math.min(16, 12 * blurRatio));
        shadows.push(
          "0 0 " +
            swBlur.toFixed(0) +
            "px rgba(125,211,252," +
            swAlpha.toFixed(2) +
            ")",
        );
      }
    }
    var typDesign = (activeDesign && activeDesign.typography) || {};
    if (st.shadowOpacity > 1 && st.shadowDistance > 0.5) {
      var sd = Math.max(2, Math.min(18, st.shadowDistance * 0.45 * blurRatio));
      var sa = Math.max(0.1, Math.min(0.85, st.shadowOpacity / 100));
      shadows.push(
        (sd * 0.7).toFixed(1) +
          "px " +
          sd.toFixed(1) +
          "px " +
          Math.round((st.shadowSoftness || 10) * 0.4) +
          "px rgba(0,0,0," +
          sa.toFixed(2) +
          ")",
      );
    } else if (
      typDesign.shadowEnabled &&
      Number(typDesign.shadowOpacity) > 0 &&
      (el === copyEl || activeGranularPlan)
    ) {
      var dDist = Math.max(
        0,
        Math.min(
          28,
          (isFinite(Number(typDesign.shadowDistance))
            ? Number(typDesign.shadowDistance)
            : 12) *
            0.45 *
            blurRatio,
        ),
      );
      var dSoft = Math.max(
        0,
        Math.round(
          (isFinite(Number(typDesign.shadowSoftness))
            ? Number(typDesign.shadowSoftness)
            : 18) *
            0.4 *
            blurRatio,
        ),
      );
      var dAlpha = Math.max(
        0.02,
        Math.min(1, Number(typDesign.shadowOpacity) / 100),
      );
      var shRgb =
        TM.color && typeof TM.color.parse === "function"
          ? TM.color.parse(String(typDesign.shadowColor || "#000000"))
          : null;
      var shCss =
        shRgb && shRgb.ok
          ? "rgba(" +
            shRgb.r +
            "," +
            shRgb.g +
            "," +
            shRgb.b +
            "," +
            dAlpha.toFixed(2) +
            ")"
          : "rgba(0,0,0," + dAlpha.toFixed(2) + ")";
      shadows.push(
        (dDist * 0.7).toFixed(1) +
          "px " +
          dDist.toFixed(1) +
          "px " +
          dSoft +
          "px " +
          shCss,
      );
    }
    el.style.textShadow = shadows.length ? shadows.join(", ") : "";
    el.style.filter = blurPx > 0.15 ? "blur(" + blurPx.toFixed(1) + "px)" : "";
    var effStrokeW =
      st.strokeWidth && st.strokeWidth > 0.5
        ? Number(st.strokeWidth)
        : typDesign.strokeEnabled &&
            Number(typDesign.strokeWidth) > 0.5 &&
            (el === copyEl || activeGranularPlan)
          ? Number(typDesign.strokeWidth)
          : 0;
    var effStrokeCol =
      st.strokeColor ||
      (typDesign.strokeEnabled ? typDesign.strokeColor : "") ||
      "#000000";
    if (effStrokeW > 0.5 && (el === copyEl || activeGranularPlan)) {
      el.style.webkitTextStroke =
        Math.min(6, effStrokeW * Math.max(0.22, blurRatio * 0.35)).toFixed(1) +
        "px " +
        effStrokeCol;
      el.style.paintOrder = "stroke fill";
    } else if (el === copyEl || activeGranularPlan) {
      el.style.webkitTextStroke = "";
      el.style.paintOrder = "";
    }

    el.style.color = st.color ? st.color : activeTextColor;

    // Real visual implementations for Box Pop, Underline Draw & Light Sweep sheen
    var activeId = activePreset && activePreset.id ? activePreset.id : "";
    var isBoxPop = activeId === "box-pop" && el === copyEl;
    var isUnderlineDraw = activeId === "underline-draw" && el === copyEl;
    if (isBoxPop) {
      var boxCol = (activeDesign && activeDesign.boxColor) || "#1D64D8";
      el.style.backgroundColor = boxCol;
      el.style.padding = "4px 12px";
      el.style.borderRadius = "8px";
    } else if (el === copyEl) {
      el.style.backgroundColor = "";
      el.style.padding = "";
      el.style.borderRadius = "";
    }

    if (useLightSweep) {
      var baseCol = st.color ? st.color : activeTextColor;
      var beamCol = st.glowColor || "#E0F2FE";
      var sweepNorm = Math.max(
        0,
        Math.min(1, ((Number(st.lightSweepPosition) || 0) + 0.15) / 1.3),
      );
      var sweepPct = (1 - sweepNorm) * 100;
      el.style.backgroundColor = baseCol;
      el.style.backgroundImage =
        "linear-gradient(110deg, " +
        baseCol +
        " 0%, " +
        baseCol +
        " 36%, #38BDF8 43%, #FFFFFF 50%, " +
        beamCol +
        " 55%, #38BDF8 59%, " +
        baseCol +
        " 66%, " +
        baseCol +
        " 100%)";
      el.style.backgroundRepeat = "no-repeat";
      el.style.backgroundSize = "300% 100%";
      el.style.backgroundPosition = sweepPct.toFixed(1) + "% 0";
      el.style.webkitBackgroundClip = "text";
      el.style.backgroundClip = "text";
      el.style.webkitTextFillColor = "transparent";
      el.style.paddingBottom = "";
    } else if (isUnderlineDraw) {
      var linePct = Math.max(0, Math.min(100, 100 - (st.wipeCompletion || 0)));
      var lineCol = st.color ? st.color : activeTextColor;
      el.style.backgroundImage = "linear-gradient(" + lineCol + ", " + lineCol + ")";
      el.style.backgroundRepeat = "no-repeat";
      el.style.backgroundPosition = "0 100%";
      el.style.backgroundSize = linePct.toFixed(1) + "% 2.5px";
      el.style.paddingBottom = "4px";
      el.style.webkitBackgroundClip = "";
      el.style.backgroundClip = "";
      el.style.webkitTextFillColor = "";
    } else if (el === copyEl) {
      el.style.backgroundImage = "";
      el.style.backgroundRepeat = "";
      el.style.backgroundPosition = "";
      el.style.backgroundSize = "";
      el.style.paddingBottom = "";
      el.style.webkitBackgroundClip = "";
      el.style.backgroundClip = "";
      el.style.webkitTextFillColor = "";
    }

    var hasCropSides =
      st.cropTop > 0.05 ||
      st.cropBottom > 0.05 ||
      st.cropLeft > 0.05 ||
      st.cropRight > 0.05;
    var feather = st.cropFeather || st.wipeFeather || st.maskFeather || 0;
    if (clipContainer) {
      if (st.maskClipping > 0.5) {
        clipContainer.style.overflow = "hidden";
        clipContainer.style.clipPath = "inset(0px)";
        if (feather > 1) {
          var fPct = Math.min(35, feather * 0.25);
          var maskGrad =
            "linear-gradient(to top, transparent 0%, #000 " +
            fPct.toFixed(0) +
            "%, #000 100%)";
          clipContainer.style.webkitMaskImage = maskGrad;
          clipContainer.style.maskImage = maskGrad;
        } else {
          clipContainer.style.webkitMaskImage = "";
          clipContainer.style.maskImage = "";
        }
      } else if (hasCropSides) {
        clipContainer.style.overflow = "hidden";
        var topN = Math.max(0, Math.min(100, st.cropTop));
        var rightN = Math.max(0, Math.min(100, st.cropRight));
        var botN = Math.max(0, Math.min(100, st.cropBottom));
        var leftN = Math.max(0, Math.min(100, st.cropLeft));
        clipContainer.style.clipPath =
          "inset(" +
          topN.toFixed(2) +
          "% " +
          rightN.toFixed(2) +
          "% " +
          botN.toFixed(2) +
          "% " +
          leftN.toFixed(2) +
          "%)";
        var cropGrad =
          feather > 1
            ? buildFeatheredClipMask(topN, rightN, botN, leftN, feather)
            : "";
        clipContainer.style.webkitMaskImage = cropGrad;
        clipContainer.style.maskImage = cropGrad;
      } else if (st.wipeCompletion > 0.5 && !isUnderlineDraw) {
        clipContainer.style.overflow = "hidden";
        var wcN = Math.max(0, Math.min(100, st.wipeCompletion));
        var ang = Number(st.wipeAngle || 270);
        var isFromLeft = Math.abs(ang - 90) < 30;
        clipContainer.style.clipPath = isFromLeft
          ? "inset(0 0 0 " + wcN.toFixed(2) + "%)"
          : "inset(0 " + wcN.toFixed(2) + "% 0 0)";
        var wipeGrad =
          feather > 1
            ? buildFeatheredClipMask(
                0,
                isFromLeft ? 0 : wcN,
                0,
                isFromLeft ? wcN : 0,
                feather,
              )
            : "";
        clipContainer.style.webkitMaskImage = wipeGrad;
        clipContainer.style.maskImage = wipeGrad;
      } else {
        clipContainer.style.overflow = "visible";
        clipContainer.style.clipPath = "";
        clipContainer.style.webkitMaskImage = "";
        clipContainer.style.maskImage = "";
      }
    }
  }

  function syncBackgroundWordLayer() {
    if (!stageEl || typeof document === "undefined" || !document.createElement) return;
    var rawBg = activePreset && activePreset.id === "kinetic-flash"
      ? String((activeParams && activeParams.bgWord) || "").trim()
      : "";
    if (!rawBg) {
      if (bgWordEl) bgWordEl.hidden = true;
      return;
    }
    if (!bgWordEl) {
      bgWordEl = document.getElementById("tm-stage-bg-word");
      if (!bgWordEl) {
        bgWordEl = document.createElement("div");
        bgWordEl.id = "tm-stage-bg-word";
        bgWordEl.className = "tm-stage-bg-word";
        bgWordEl.setAttribute("aria-hidden", "true");
        if (stageEl.firstChild && typeof stageEl.insertBefore === "function") {
          stageEl.insertBefore(bgWordEl, stageEl.firstChild);
        } else if (typeof stageEl.appendChild === "function") {
          stageEl.appendChild(bgWordEl);
        }
      }
    }
    var bgOp = Math.max(0, Math.min(40, Number(activeParams && activeParams.bgWordOpacity !== undefined ? activeParams.bgWordOpacity : 10)));
    var bgSc = Math.max(120, Math.min(480, Number(activeParams && activeParams.bgWordScale !== undefined ? activeParams.bgWordScale : 280))) / 100;
    bgWordEl.hidden = false;
    if (bgWordEl.textContent !== rawBg) bgWordEl.textContent = rawBg;
    bgWordEl.style.opacity = (bgOp / 100).toFixed(2);
    bgWordEl.style.transform = "translate(-50%, -50%) scale(" + bgSc.toFixed(2) + ")";
  }

  function rebuildUnitSpansIfNeeded(granularPlan) {
    if (!copyEl || !granularPlan || !granularPlan.segmentation) return;
    var seg = granularPlan.segmentation;
    var key =
      seg.scope +
      "|" +
      (seg.sourceText || activeSampleText) +
      "|" +
      (activeParams.keyword || "") +
      "|" +
      (activeParams.emphasisWords || "") +
      "|" +
      (activeParams.keywordScalePct || 165) +
      "|" +
      (granularPlan.proceduralMode || "") +
      "|" +
      (activeParams.rangeStart || 0) +
      "|" +
      (activeParams.rangeEnd || -1);
    if (key === lastSegKey && unitEntries.length > 0) return;

    lastSegKey = key;
    unitEntries = [];
    copyEl.textContent = "";

    var animLookup = {};
    for (var ui = 0; ui < seg.units.length; ui++) {
      animLookup[seg.units[ui].id] = ui;
    }

    for (var ti = 0; ti < seg.tokens.length; ti++) {
      var tok = seg.tokens[ti];
      if (tok.isNewline) {
        if (typeof document.createElement === "function") {
          copyEl.appendChild(document.createElement("br"));
        }
        continue;
      }
      var sp = document.createElement("span");
      sp.className = tok.animatable
        ? "tm-unit"
        : tok.isWhitespace
          ? "tm-unit-ws"
          : "tm-unit-static";
      sp.style.display = "inline-block";
      sp.textContent = tok.text;
      if (tok.isWhitespace) {
        sp.style.whiteSpace = "pre";
      }
      copyEl.appendChild(sp);
      if (tok.animatable) {
        var sIdx =
          animLookup[tok.id] !== undefined
            ? animLookup[tok.id]
            : unitEntries.length;
        var schedEntry =
          granularPlan.schedules && granularPlan.schedules[sIdx];
        if (
          granularPlan.proceduralMode === "kinetic-flash" &&
          schedEntry &&
          schedEntry.isEmphasized
        ) {
          var kwPct = Math.max(
            140,
            Math.min(
              220,
              (granularPlan.proceduralParams &&
                granularPlan.proceduralParams.keywordScalePct) ||
                165,
            ),
          );
          sp.className = "tm-unit tm-unit-emphasis";
          sp.style.fontWeight = "800";
          sp.style.fontStretch = "condensed";
          sp.style.fontSize = kwPct + "%";
          sp.style.lineHeight = "0.95";
          sp.style.transformOrigin = "50% 78%";
        }
        unitEntries.push({
          el: sp,
          schedIdx: sIdx,
          token: tok,
          prevText: tok.text,
        });
      }
    }

    if (
      granularPlan.proceduralMode === "typewriter" ||
      granularPlan.proceduralMode === "reverse-typewriter"
    ) {
      cursorEl = document.createElement("span");
      cursorEl.className = "tm-preview-cursor";
      cursorEl.textContent =
        (granularPlan.proceduralParams &&
          granularPlan.proceduralParams.cursorChar) ||
        "|";
      cursorEl.style.display = "inline-block";
      copyEl.appendChild(cursorEl);
    } else {
      cursorEl = null;
    }
  }

  function clearUnitSpans() {
    lastSegKey = "";
    wordUlRendered = false;
    lastWordUlKey = "";
    unitEntries = [];
    cursorEl = null;
    if (copyEl) copyEl.textContent = getWrappedDisplayText();
  }

  function getAEPreviewState(presetId, p, isGlyph) {
    var dist = isGlyph ? 12 : 24;
    if (presetId === "letter-scale-pop") {
      var sc =
        p < 0.7 ? 0.35 + (p / 0.7) * 0.77 : 1.12 - ((p - 0.7) / 0.3) * 0.12;
      return {
        posX: 0,
        posY: 0,
        scaleX: sc * 100,
        scaleY: sc * 100,
        rotation: 0,
        opacity: Math.min(100, p * 250),
        blur: 0,
        cropTop: 0,
        cropBottom: 0,
        cropLeft: 0,
        cropRight: 0,
        maskClipping: 0,
      };
    }
    if (presetId === "typewriter" || presetId === "decoder") {
      var op = p < 0.35 ? 20 + (p / 0.35) * 80 : 100;
      return {
        posX: 0,
        posY: 0,
        scaleX: 96 + p * 4,
        scaleY: 96 + p * 4,
        rotation: 0,
        opacity: op,
        blur: 0,
        cropTop: 0,
        cropBottom: 0,
        cropLeft: 0,
        cropRight: 0,
        maskClipping: 0,
      };
    }
    if (
      presetId === "box-pop" ||
      presetId === "ae-box-highlight" ||
      presetId === "karaoke-box"
    ) {
      var bsc =
        p < 0.65 ? 0.84 + (p / 0.65) * 0.22 : 1.06 - ((p - 0.65) / 0.35) * 0.06;
      return {
        posX: 0,
        posY: 0,
        scaleX: bsc * 100,
        scaleY: bsc * 100,
        rotation: 0,
        opacity: 100,
        blur: 0,
        cropTop: 0,
        cropBottom: 0,
        cropLeft: 0,
        cropRight: 0,
        maskClipping: 0,
      };
    }
    if (presetId === "odds-split") {
      return {
        posX: 0,
        posY: (1 - p) * -dist,
        scaleX: 100,
        scaleY: 100,
        rotation: 0,
        opacity: p * 100,
        blur: 0,
        cropTop: 0,
        cropBottom: 0,
        cropLeft: 0,
        cropRight: 0,
        maskClipping: 0,
      };
    }
    return {
      posX: 0,
      posY: (1 - p) * dist,
      scaleX: 100,
      scaleY: 100,
      rotation: 0,
      opacity: Math.min(100, p * 140),
      blur: 0,
      cropTop: 0,
      cropBottom: 0,
      cropLeft: 0,
      cropRight: 0,
      maskClipping: 0,
    };
  }

  function renderGranularFrame(tSec, elapsedMs) {
    if (!activeGranularPlan) return;
    var pp = activeGranularPlan.proceduralParams || {};
    var isTypewriter =
      activeGranularPlan.proceduralMode === "typewriter" ||
      activeGranularPlan.proceduralMode === "reverse-typewriter";
    var isMaskedSlide = !!(
      activePreset &&
      activePreset.channelDefaults &&
      activePreset.channelDefaults.stationaryMask
    );
    if (clipEl) {
      clipEl.style.overflow = isMaskedSlide ? "hidden" : "visible";
      clipEl.style.clipPath = isMaskedSlide ? "inset(0px)" : "";
    }

    for (var i = 0; i < unitEntries.length; i++) {
      var u = unitEntries[i];
      var ust = TM.evaluator.evaluateUnitAtTime(
        activeGranularPlan,
        u.schedIdx,
        tSec,
        u.token,
      );
      if (ust.displayText !== undefined && ust.displayText !== u.prevText) {
        u.prevText = ust.displayText;
        u.el.textContent = ust.displayText;
      }
      if (isTypewriter) {
        u.el.style.display = ust.visible ? "inline-block" : "none";
      } else {
        u.el.style.display = "inline-block";
      }
      var typGr = (activeDesign && activeDesign.typography) || {};
      var strokePx = Number(
        ust.strokeWidth !== undefined
          ? ust.strokeWidth
          : pp.strokeWidth !== undefined
            ? pp.strokeWidth
            : typGr.strokeEnabled
              ? typGr.strokeWidth || 0
              : 0,
      );
      var strokeCol =
        (typGr.strokeEnabled && typGr.strokeColor) || "#000000";
      if (strokePx > 0) {
        u.el.style.webkitTextStroke =
          Math.min(6, strokePx * 0.35).toFixed(1) + "px " + strokeCol;
        u.el.style.paintOrder = "stroke fill";
      } else {
        u.el.style.webkitTextStroke = "";
        u.el.style.paintOrder = "";
      }
      u.el.style.color = ust.color ? ust.color : activeTextColor;
      applyVisualState(
        u.el,
        applyPostChannelEffects(
          ust,
          elapsedMs,
          Math.round(activeGranularPlan.totalDuration * 1000),
        ),
        getStageMotionScale(0.36),
        null,
      );
      if (ust.bgColor && ust.bgColor !== "transparent") {
        u.el.style.backgroundColor = ust.bgColor;
        u.el.style.borderRadius = "4px";
        u.el.style.padding = "0 4px";
      } else if (activeGranularPlan.proceduralMode === "active-word-box") {
        u.el.style.backgroundColor = "transparent";
        u.el.style.borderRadius = "";
        u.el.style.padding = "";
      }
    }

    if (cursorEl) {
      var blinkHz = pp.cursorBlinkHz || 2;
      var blinkPhase = Math.floor((elapsedMs / 1000) * blinkHz * 2) % 2 === 0;
      cursorEl.style.opacity = pp.showCursor && blinkPhase ? "1" : "0";
      cursorEl.style.color = activeTextColor;
    }
  }

  var PLAY_SVG =
    '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3.25 2.4a.5.5 0 0 1 .76-.43l5.75 3.6a.5.5 0 0 1 0 .86l-5.75 3.6a.5.5 0 0 1-.76-.43V2.4z"/></svg>';
  var PAUSE_SVG =
    '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.5" y="2.25" width="2.4" height="7.5" rx="0.6"/><rect x="7.1" y="2.25" width="2.4" height="7.5" rx="0.6"/></svg>';

  var lastPlayIconState = null;

  function setPlayButtonUI(isPaused) {
    if (!playBtn) return;
    var changed =
      lastPlayIconState !== null && lastPlayIconState !== !!isPaused;
    lastPlayIconState = !!isPaused;
    if (
      changed &&
      playBtn.classList &&
      typeof global.setTimeout === "function"
    ) {
      playBtn.classList.add("is-swapping");
      global.setTimeout(function () {
        if (!playBtn) return;
        playBtn.innerHTML = isPaused ? PLAY_SVG : PAUSE_SVG;
        if (playBtn.classList) playBtn.classList.remove("is-swapping");
      }, 75);
    } else {
      playBtn.innerHTML = isPaused ? PLAY_SVG : PAUSE_SVG;
    }
    playBtn.title = isPaused ? "Play Preview" : "Pause Preview";
    playBtn.setAttribute(
      "aria-label",
      isPaused ? "Play Preview" : "Pause Preview",
    );
    playBtn.setAttribute("aria-pressed", isPaused ? "false" : "true");
    if (tlPlayBtn) {
      tlPlayBtn.innerHTML = isPaused ? PLAY_SVG : PAUSE_SVG;
      tlPlayBtn.title = isPaused ? "Play Preview (Space)" : "Pause Preview (Space)";
      tlPlayBtn.setAttribute("aria-label", isPaused ? "Play Preview" : "Pause Preview");
      tlPlayBtn.setAttribute("aria-pressed", isPaused ? "false" : "true");
    }
  }

  function formatTimecode(sec) {
    var s = Math.max(0, Number(sec) || 0);
    var mins = Math.floor(s / 60);
    var rem = s - mins * 60;
    var whole = Math.floor(rem);
    var tenths = Math.floor((rem - whole) * 10);
    return (
      (mins < 10 ? "0" : "") +
      mins +
      ":" +
      (whole < 10 ? "0" : "") +
      whole +
      "." +
      tenths
    );
  }

  function getCycleMetrics() {
    var durSec = (activePlan && activePlan.totalDuration) || 0.6;
    var animMs = Math.max(200, Math.round(durSec * 1000));
    var tailMs = activePlan && activePlan.phase === "loop" ? 0 : HOLD_TAIL_MS;
    return {
      animMs: animMs,
      tailMs: tailMs,
      cycleMs: animMs + tailMs,
    };
  }

  function syncKeyframeMarkers() {
    if (!keyframeMarkersEl) return;
    keyframeMarkersEl.innerHTML = "";
    if (!activePlan) return;

    var totalSec = Math.max(0.01, Number(activePlan.totalDuration) || 0.6);
    var windows = activePlan.windows || [];
    var markers = [];
    var ranges = [];
    var byTime = {};
    function addMarker(timeSec, phase, edge, kind) {
      var sec = Number(timeSec);
      if (!isFinite(sec)) return;
      sec = Math.max(0, Math.min(totalSec, sec));
      var key = sec.toFixed(4);
      if (byTime[key]) {
        if (byTime[key].label.indexOf(phase) === -1)
          byTime[key].label += " / " + phase + " " + edge;
        if (kind === "out") byTime[key].kind = "out";
        return;
      }
      var marker = { timeSec: sec, label: phase + " " + edge, kind: kind || "in" };
      byTime[key] = marker;
      markers.push(marker);
    }

    for (var i = 0; i < windows.length; i++) {
      var win = windows[i];
      if (!win || (win.kind !== "in" && win.kind !== "out")) continue;
      var label = win.kind === "in" ? "In" : "Out";
      var wStart = Math.max(0, Math.min(totalSec, Number(win.startSec) || 0));
      var wEnd = Math.max(wStart, Math.min(totalSec, Number(win.endSec) || wStart));
      ranges.push({ startSec: wStart, endSec: wEnd, kind: win.kind });
      addMarker(wStart, label, "Start", win.kind);
      addMarker(wEnd, label, "End", win.kind);
    }

    if (!markers.length) {
      var phase = activePlan.phase || activeParams.phase || "in";
      if (phase === "out") {
        var outDur = Math.min(
          totalSec,
          Math.max(0.01, Number(activeParams.outDuration) || totalSec),
        );
        var os = Math.max(0, totalSec - outDur);
        ranges.push({ startSec: os, endSec: totalSec, kind: "out" });
        addMarker(os, "Out", "Start", "out");
        addMarker(totalSec, "Out", "End", "out");
      } else {
        var k = phase === "loop" ? "loop" : "in";
        var l = phase === "loop" ? "Loop" : "In";
        ranges.push({ startSec: 0, endSec: totalSec, kind: k });
        addMarker(0, l, "Start", k);
        addMarker(totalSec, l, "End", k);
      }
    }

    var cycleSec = Math.max(0.01, getCycleMetrics().cycleMs / 1000);
    if (tlBlocksEl) {
      tlBlocksEl.innerHTML = "";
      function addBlock(kind, label, sSec, eSec) {
        var lp = Math.max(0, Math.min(100, (sSec / cycleSec) * 100));
        var rp = Math.max(lp, Math.min(100, (eSec / cycleSec) * 100));
        var w = rp - lp;
        if (w < 1) return;
        var b = document.createElement("div");
        b.className = "tm-tl-block is-" + kind;
        b.style.left = lp.toFixed(2) + "%";
        b.style.width = w.toFixed(2) + "%";
        b.textContent = w >= 12 ? label : "";
        tlBlocksEl.appendChild(b);
      }
      var cursor = 0;
      var sortedRanges = ranges.slice().sort(function (a, b) {
        return a.startSec - b.startSec;
      });
      for (var br = 0; br < sortedRanges.length; br++) {
        var seg = sortedRanges[br];
        if (seg.startSec - cursor > 0.02) {
          addBlock("hold", "Hold", cursor, seg.startSec);
        }
        addBlock(
          seg.kind,
          seg.kind === "out" ? "Out" : seg.kind === "loop" ? "Loop" : "In",
          seg.startSec,
          seg.endSec,
        );
        if (seg.endSec > cursor) cursor = seg.endSec;
      }
      if (cycleSec - cursor > 0.02) {
        addBlock("hold", "Hold", cursor, cycleSec);
      }
    }
    if (tlTicksEl) {
      tlTicksEl.innerHTML = "";
      var tgt = activeScope || (activeParams && activeParams.targeting);
      if (
        (tgt === "letter" || tgt === "word" || tgt === "character") &&
        activeGranularPlan &&
        activeGranularPlan.schedules &&
        activeGranularPlan.schedules.length > 1
      ) {
        for (var ti = 0; ti < activeGranularPlan.schedules.length; ti++) {
          var ts = Number(activeGranularPlan.schedules[ti].startSec);
          if (!isFinite(ts)) continue;
          var tPct = Math.max(0, Math.min(100, (ts / cycleSec) * 100));
          var tk = document.createElement("div");
          tk.className = "tm-tl-tick";
          tk.style.left = tPct.toFixed(2) + "%";
          tlTicksEl.appendChild(tk);
        }
      }
    }
    for (var r = 0; r < ranges.length; r++) {
      var span = document.createElement("span");
      span.className = "tm-stage-keyframe-span is-" + ranges[r].kind;
      var leftPct = Math.max(0, Math.min(100, (ranges[r].startSec / cycleSec) * 100));
      var rightPct = Math.max(leftPct, Math.min(100, (ranges[r].endSec / cycleSec) * 100));
      span.style.left = leftPct.toFixed(2) + "%";
      span.style.width = Math.max(0, rightPct - leftPct).toFixed(2) + "%";
      keyframeMarkersEl.appendChild(span);
    }

    for (var m = 0; m < markers.length; m++) {
      var node = document.createElement("span");
      node.className = "tm-stage-keyframe-marker is-" + markers[m].kind;
      node.title =
        markers[m].label + " at " + markers[m].timeSec.toFixed(2) + "s";
      var pct = Math.max(0, Math.min(100, (markers[m].timeSec / cycleSec) * 100));
      node.style.left = pct.toFixed(2) + "%";
      if (pct <= 0.5) node.style.transform = "translateX(0)";
      else if (pct >= 99.5) node.style.transform = "translateX(-100%)";
      keyframeMarkersEl.appendChild(node);
    }
  }

  function syncProgressUI(ratio) {
    var clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    var pct = clamped * 100;
    if (progressEl) {
      progressEl.style.width = pct.toFixed(2) + "%";
    }
    if (tlPlayheadEl) {
      tlPlayheadEl.style.left = pct.toFixed(2) + "%";
    }
    if (tlTimecodeEl) {
      var cMs = getCycleMetrics().cycleMs;
      tlTimecodeEl.textContent = ((clamped * cMs) / 1000).toFixed(1) + "s";
    }
    if (tlSpeedEl) {
      var spd =
        activeParams && activeParams.speed ? Number(activeParams.speed) : 1;
      if (!isFinite(spd) || spd <= 0) spd = 1;
      tlSpeedEl.textContent =
        spd.toFixed(1).replace(/\.0$/, "") + "x";
    }
    if (progressTrackEl) {
      progressTrackEl.setAttribute("aria-valuenow", String(Math.round(pct)));
      progressTrackEl.setAttribute("aria-valuetext", Math.round(pct) + "%");
    }
  }

  function syncDesignFromParams(params) {
    if (!params || typeof params !== "object") return;
    if (params.typography && typeof params.typography === "object") {
      for (var tk in params.typography) {
        if (Object.prototype.hasOwnProperty.call(params.typography, tk)) {
          activeDesign.typography[tk] = params.typography[tk];
        }
      }
    }
    if (params.spacing && typeof params.spacing === "object") {
      for (var sk in params.spacing) {
        if (Object.prototype.hasOwnProperty.call(params.spacing, sk)) {
          activeDesign.spacing[sk] = params.spacing[sk];
        }
      }
    }
    if (params.layout && typeof params.layout === "object") {
      for (var lk in params.layout) {
        if (Object.prototype.hasOwnProperty.call(params.layout, lk)) {
          activeDesign.layout[lk] = params.layout[lk];
        }
      }
    }
  }

  function syncNonGranularWordUnderline(ulActive, ulMode, thickPx, strikeActive) {
    if (!copyEl || activeGranularPlan) return;
    var dispText = getWrappedDisplayText();
    if (ulActive && ulMode === "word") {
      var key = String(dispText) + "|" + thickPx + "|" + (strikeActive ? "1" : "0");
      if (wordUlRendered && lastWordUlKey === key) return;
      lastWordUlKey = key;
      copyEl.textContent = "";
      var parts = String(dispText || "").split(/(\s+)/);
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          if (typeof document.createTextNode === "function") {
            copyEl.appendChild(document.createTextNode(part));
          } else {
            var spTxt = document.createElement("span");
            spTxt.textContent = part;
            spTxt.style.whiteSpace = "pre";
            copyEl.appendChild(spTxt);
          }
        } else {
          var wSpan = document.createElement("span");
          wSpan.className = "tm-word-ul";
          wSpan.textContent = part;
          wSpan.style.textDecoration = strikeActive ? "underline line-through" : "underline";
          wSpan.style.textDecorationThickness = thickPx + "px";
          wSpan.style.textUnderlineOffset = "4px";
          wSpan.style.textDecorationSkipInk = "none";
          copyEl.appendChild(wSpan);
        }
      }
      wordUlRendered = true;
    } else if (wordUlRendered) {
      wordUlRendered = false;
      lastWordUlKey = "";
      copyEl.textContent = dispText;
    } else {
      copyEl.textContent = dispText;
    }
  }

  function applyTextDesignStyles() {
    if (!copyEl) return;
    var typ = activeDesign.typography || {};
    var sp = activeDesign.spacing || {};
    var lay = activeDesign.layout || {};

    var fontStack =
      '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif';
    var famName =
      typ.fontFamily && typ.fontFamily !== "system"
        ? String(typ.fontFamily)
        : "";
    if (famName) {
      var sanitizedFam =
        "TMUserFont_" +
        String(typ.fontPs || famName).replace(/[^a-zA-Z0-9_]/g, "");
      if (
        typ.fontPath &&
        lastLoadedFontKey !== sanitizedFam + "|" + typ.fontPath &&
        document.head
      ) {
        lastLoadedFontKey = sanitizedFam + "|" + typ.fontPath;
        if (!fontStyleEl) {
          fontStyleEl = document.createElement("style");
          fontStyleEl.id = "tm-preview-fontface";
          document.head.appendChild(fontStyleEl);
        }
        var url =
          "file:///" +
          String(typ.fontPath).replace(/^\/+/, "").replace(/\\/g, "/");
        fontStyleEl.textContent =
          '@font-face{font-family:"' +
          sanitizedFam +
          '";src:url("' +
          url +
          '");}';
      }
      copyEl.style.fontFamily =
        '"' +
        (typ.fontPath ? sanitizedFam : famName.replace(/"/g, "")) +
        '", "' +
        famName.replace(/"/g, "") +
        '", ' +
        fontStack;
    } else {
      copyEl.style.fontFamily = "";
    }

    var sz = isFinite(Number(typ.fontSize)) ? Number(typ.fontSize) : 64;
    copyEl.style.fontSize =
      Math.max(9, Math.min(48, Math.round(sz * 0.36))) + "px";
    copyEl.style.fontWeight = typ.bold === false ? "400" : "700";
    copyEl.style.fontStyle = typ.italic ? "italic" : "normal";
    copyEl.style.textTransform =
      typ.textCase === "uppercase" || (!typ.textCase && typ.allCaps)
        ? "uppercase"
        : "none";

    var lh = isFinite(Number(sp.lineHeight)) ? Number(sp.lineHeight) : 1.2;
    var wg = isFinite(Number(sp.wordGap)) ? Number(sp.wordGap) : 0;
    var lg = isFinite(Number(sp.letterGap)) ? Number(sp.letterGap) : 0;
    copyEl.style.lineHeight = String(Number(lh.toFixed(2)));
    copyEl.style.wordSpacing = wg !== 0 ? Math.round(wg * 0.36) + "px" : "";
    if (Math.abs(lg) > 0.05 && !activeGranularPlan) {
      copyEl.style.letterSpacing = (lg * 0.36).toFixed(2) + "px";
    } else if (!activeGranularPlan && !copyEl.style.letterSpacing) {
      copyEl.style.letterSpacing = "";
    }
    if (activeGranularPlan && unitEntries.length) {
      copyEl.style.letterSpacing =
        Math.abs(lg) > 0.05 ? (lg * 0.36).toFixed(2) + "px" : "";
    }

    var ulOn = !!typ.underline;
    var strikeOn = !!typ.strikethrough;
    var ulMode = typ.underlineMode === "word" ? "word" : "full";
    var ulThick = Math.max(
      1,
      Math.min(12, Number(typ.underlineThickness) || 2),
    );
    var copyDecs = [];
    if (ulOn && ulMode === "full") copyDecs.push("underline");
    if (strikeOn && !(ulOn && ulMode === "word")) copyDecs.push("line-through");
    if (copyDecs.length) {
      copyEl.style.textDecoration = copyDecs.join(" ");
      copyEl.style.textDecorationThickness = ulThick + "px";
      copyEl.style.textUnderlineOffset = "4px";
      copyEl.style.textDecorationSkipInk = "none";
    } else {
      copyEl.style.textDecoration = "";
      copyEl.style.textDecorationThickness = "";
      copyEl.style.textUnderlineOffset = "";
      copyEl.style.textDecorationSkipInk = "";
    }
    if (activeGranularPlan && unitEntries.length) {
      for (var ui = 0; ui < unitEntries.length; ui++) {
        var uEl = unitEntries[ui].el;
        var uDecs = [];
        if (ulOn && ulMode === "word") uDecs.push("underline");
        if (strikeOn) uDecs.push("line-through");
        if (uDecs.length) {
          uEl.style.textDecoration = uDecs.join(" ");
          uEl.style.textDecorationThickness = ulThick + "px";
          uEl.style.textUnderlineOffset = "4px";
          uEl.style.textDecorationSkipInk = "none";
        } else {
          uEl.style.textDecoration = "";
          uEl.style.textDecorationThickness = "";
        }
      }
      if (strikeOn) copyEl.style.textDecoration = "";
    } else {
      syncNonGranularWordUnderline(ulOn, ulMode, ulThick, strikeOn);
    }

    var align = lay.alignment || "center";
    copyEl.style.textAlign = align;
    if (clipEl) {
      clipEl.style.textAlign = align;
      clipEl.style.maxWidth = lay.autoWrap ? "84%" : "100%";
    }
    if (stageEl) stageEl.style.justifyContent = "center";

    var refW =
      isFinite(Number(lay.refWidth)) && Number(lay.refWidth) > 0
        ? Number(lay.refWidth)
        : 1920;
    var refH =
      isFinite(Number(lay.refHeight)) && Number(lay.refHeight) > 0
        ? Number(lay.refHeight)
        : 1080;
    var px = isFinite(Number(lay.posX)) ? Number(lay.posX) : 0;
    var py = isFinite(Number(lay.posY)) ? Number(lay.posY) : 0;
    var nx =
      lay.normX !== undefined && isFinite(Number(lay.normX))
        ? Number(lay.normX)
        : px / refW;
    var ny =
      lay.normY !== undefined && isFinite(Number(lay.normY))
        ? Number(lay.normY)
        : py / refH;
    if (clipEl && clipEl !== stageEl) {
      var stW = (stageEl && stageEl.clientWidth) ? stageEl.clientWidth : 340;
      var stH = (stageEl && stageEl.clientHeight) ? stageEl.clientHeight : 170;
      var dx = Math.max(-stW * 0.48, Math.min(stW * 0.48, nx * stW));
      var dy = Math.max(-stH * 0.46, Math.min(stH * 0.46, ny * stH));
      clipEl.style.transform =
        Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1
          ? "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)"
          : "";
    }
    if (typ.cssColor) {
      activeTextColor = typ.cssColor;
    } else if (typ.color) {
      activeTextColor = typ.color;
    }
    if (!activePreset && !activeGranularPlan) {
      if (typ.strokeEnabled && Number(typ.strokeWidth) > 0.5) {
        copyEl.style.webkitTextStroke =
          Math.min(6, Number(typ.strokeWidth) * 0.35).toFixed(1) +
          "px " +
          (typ.strokeColor || "#000000");
        copyEl.style.paintOrder = "stroke fill";
      } else {
        copyEl.style.webkitTextStroke = "";
        copyEl.style.paintOrder = "";
      }
      if (typ.shadowEnabled && Number(typ.shadowOpacity) > 0) {
        var sDist = Math.max(0, Math.min(28, (Number(typ.shadowDistance) || 12) * 0.45));
        var sSoft = Math.max(0, Math.round((Number(typ.shadowSoftness) || 18) * 0.4));
        var sAlp = Math.max(0.02, Math.min(1, Number(typ.shadowOpacity) / 100));
        var sColObj =
          TM.color && typeof TM.color.parse === "function"
            ? TM.color.parse(String(typ.shadowColor || "#000000"))
            : null;
        var sCss =
          sColObj && sColObj.ok
            ? "rgba(" + sColObj.r + "," + sColObj.g + "," + sColObj.b + "," + sAlp.toFixed(2) + ")"
            : "rgba(0,0,0," + sAlp.toFixed(2) + ")";
        copyEl.style.textShadow =
          (sDist * 0.7).toFixed(1) + "px " + sDist.toFixed(1) + "px " + sSoft + "px " + sCss;
      } else {
        copyEl.style.textShadow = "";
      }
    }
  }

  function applyPostChannelEffects(st, elapsedMs, animMs) {
    if (!st) return st;
    var needsClone =
      activeParams.wiggleEnabled || activeParams.motionBlurEnabled;
    if (!needsClone) return st;
    var out = {},
      k;
    for (k in st) {
      if (Object.prototype.hasOwnProperty.call(st, k)) out[k] = st[k];
    }
    if (
      activeParams.wiggleEnabled &&
      (elapsedMs <= animMs || (activePlan && activePlan.phase === "loop"))
    ) {
      var wt = (elapsedMs || 0) / 1000;
      var spanSec = Math.max(0.08, (animMs || 650) / 1000);
      var freq = Math.max(0.5, Number(activeParams.wiggleFreq) || 4);
      var amp = Math.max(0, Number(activeParams.wiggleAmp) || 8);
      if (
        TM.evaluator &&
        typeof TM.evaluator.computeWiggleOffset === "function"
      ) {
        var wo = TM.evaluator.computeWiggleOffset(
          wt,
          spanSec,
          amp,
          freq,
          !!(activePlan && activePlan.phase === "loop"),
        );
        out.posX = (out.posX || 0) + wo.dx;
        out.posY = (out.posY || 0) + wo.dy;
        out.rotation = (out.rotation || 0) + wo.dRot;
      } else {
        out.posX = (out.posX || 0) + Math.sin(wt * Math.PI * 2 * freq) * amp;
        out.posY =
          (out.posY || 0) +
          Math.cos(wt * Math.PI * 2 * freq * 1.37) * (amp * 0.65);
      }
    }
    if (activeParams.motionBlurEnabled) {
      var p = animMs > 0 ? Math.min(1, (elapsedMs || 0) / animMs) : 0;
      var shutter = Math.max(
        0,
        Math.min(
          360,
          Number(
            activeParams.shutterAngle !== undefined
              ? activeParams.shutterAngle
              : 180,
          ),
        ),
      );
      if (p < 0.96 && shutter > 0) {
        var boost = (shutter / 180) * 14 * Math.sin(Math.min(1, p) * Math.PI);
        out.dirBlurLength = Math.max(out.dirBlurLength || 0, boost);
      }
    }
    return out;
  }

  function applyBoxDecoration() {
    if (!copyEl) return;
    var id = activePreset && activePreset.id ? activePreset.id : "";
    var isBoxCap =
      id === "box-pop" ||
      id === "ae-box-highlight" ||
      id === "karaoke-box" ||
      id === "callout-pop";
    if (isBoxCap && activeParams.boxColor) {
      var padPct =
        activeParams.boxPadding !== undefined
          ? Number(activeParams.boxPadding)
          : 100;
      var radPct =
        activeParams.boxRoundness !== undefined
          ? Number(activeParams.boxRoundness)
          : 40;
      var pxPadX = Math.round(4 + (padPct / 100) * 10);
      var pxPadY = Math.round(2 + (padPct / 100) * 5);
      copyEl.style.backgroundColor = activeParams.boxColor;
      copyEl.style.padding = pxPadY + "px " + pxPadX + "px";
      copyEl.style.borderRadius = Math.round((radPct / 100) * 16) + "px";
    } else {
      copyEl.style.backgroundColor = "";
      copyEl.style.padding = "";
      copyEl.style.borderRadius = "";
    }
  }

  function renderCycleFrame(elapsedMs, animMs) {
    if (!copyEl) return;
    applyTextDesignStyles();
    applyBoxDecoration();
    syncBackgroundWordLayer();
    if (activePreset && activePreset.isAEBuilder) {
      var p = Math.min(1, elapsedMs / Math.max(1, animMs));
      var easedP = TM.easing
        ? TM.easing.evaluate(activePreset.defaultEasing || "cubicOut", p)
        : p;
      applyVisualState(
        copyEl,
        applyPostChannelEffects(
          getAEPreviewState(activePreset.id, easedP, false),
          elapsedMs,
          animMs,
        ),
        1,
        clipEl,
      );
    } else if (activeGranularPlan) {
      var gtSec = Math.min(activeGranularPlan.totalDuration, elapsedMs / 1000);
      renderGranularFrame(gtSec, elapsedMs);
    } else if (activePlan && TM.evaluator) {
      var tSec = Math.min(activePlan.totalDuration, elapsedMs / 1000);
      var st = TM.evaluator.evaluateAtTime(activePlan, tSec);
      applyVisualState(
        copyEl,
        applyPostChannelEffects(st, elapsedMs, animMs),
        getStageMotionScale(0.36),
        clipEl,
      );
    }
  }

  function ensureActivePlan() {
    if (activePlan) return;
    if (activePreset && TM.evaluator && !activePreset.isAEBuilder) {
      activePlan = TM.evaluator.buildPhasePlan(activePreset, activeParams);
    } else {
      activePlan = {
        phase: "in",
        totalDuration:
          (activePreset &&
            (activePreset.defaultDuration || activePreset.duration)) ||
          0.65,
        tracks: {
          opacity: [
            { tSec: 0, v: 0 },
            { tSec: 0.65, v: 100 },
          ],
        },
      };
    }
  }

  function renderFrame(nowMs) {
    if (paused || stageHidden || document.hidden || !activePlan || !copyEl) {
      rafId = null;
      return;
    }
    rafId = global.requestAnimationFrame(renderFrame);
    var cycle = getCycleMetrics();
    var elapsedMs = (nowMs - loopStartMs) % cycle.cycleMs;
    syncProgressUI(elapsedMs / cycle.cycleMs);

    // Adaptive FPS step: throttle gracefully to ~20 FPS on huge >200-unit previews to protect i3 CPU
    var units = unitEntries.length;
    var minInterval =
      units > 200 ? 1000 / 20 : units > 60 ? TARGET_INTERVAL_MS : STAGE_INTERVAL_MS;
    if (nowMs - lastRenderMs < minInterval - FRAME_SLACK_MS) return;
    lastRenderMs = nowMs;

    renderCycleFrame(elapsedMs, cycle.animMs);
  }

  function startStageLoop(resetClock) {
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!copyEl || !activePreset) return;
    copyEl.style.color = activeTextColor;
    copyEl.style.transform = "";
    copyEl.style.transformOrigin = "";
    copyEl.style.opacity = "1";
    copyEl.style.filter = "";
    copyEl.style.textShadow = "";
    if (clipEl) {
      clipEl.style.overflow = "visible";
      clipEl.style.clipPath = "";
      clipEl.style.webkitMaskImage = "";
      clipEl.style.maskImage = "";
    }

    var scope = activeScope === "letter" ? "character" : activeScope || "full";
    var useGranular =
      !activePreset.isAEBuilder &&
      (scope !== "full" || !!activePreset.proceduralMode) &&
      TM.evaluator &&
      typeof TM.evaluator.buildGranularPlan === "function";

    if (useGranular) {
      activeGranularPlan = TM.evaluator.buildGranularPlan(
        activePreset,
        activeSampleText,
        shapingSafeScope(activeSampleText, scope),
        activeParams,
      );
      var granWins =
        (activeGranularPlan.basePlan &&
          activeGranularPlan.basePlan.windows) ||
        null;
      if (
        activeGranularPlan.schedules &&
        activeGranularPlan.schedules.length &&
        activeGranularPlan.proceduralMode !== "wave"
      ) {
        var inSMin = Infinity;
        var inEMax = 0;
        var outSMin = Infinity;
        var outEMax = 0;
        for (var gw = 0; gw < activeGranularPlan.schedules.length; gw++) {
          var gs = activeGranularPlan.schedules[gw];
          if (gs.startSec < inSMin) inSMin = gs.startSec;
          if (gs.endSec > inEMax) inEMax = gs.endSec;
          if (gs.outStartSec !== null && gs.outStartSec !== undefined) {
            if (gs.outStartSec < outSMin) outSMin = gs.outStartSec;
            if (gs.outEndSec > outEMax) outEMax = gs.outEndSec;
          }
        }
        if (isFinite(inSMin) && inEMax > inSMin) {
          granWins = [
            {
              kind:
                activeGranularPlan.phase === "out"
                  ? "out"
                  : activeGranularPlan.phase === "loop"
                    ? "loop"
                    : "in",
              startSec: inSMin,
              endSec: inEMax,
            },
          ];
          if (
            activeGranularPlan.phase === "in-out" &&
            isFinite(outSMin) &&
            outEMax > outSMin
          ) {
            granWins.push({
              kind: "out",
              startSec: outSMin,
              endSec: outEMax,
            });
          }
        }
      }
      activePlan = {
        phase: activeGranularPlan.phase,
        totalDuration: activeGranularPlan.totalDuration,
        windows: granWins,
      };
      rebuildUnitSpansIfNeeded(activeGranularPlan);
    } else if (!activePreset.isAEBuilder && TM.evaluator) {
      activeGranularPlan = null;
      clearUnitSpans();
      activePlan = TM.evaluator.buildPhasePlan(
        activePreset,
        activeParams,
        undefined,
      );
    } else {
      activeGranularPlan = null;
      clearUnitSpans();
      var aeSpd = Math.max(0.25, Math.min(4, Number(activeParams.speed) || 1));
      var aeBaseDur =
        Number(activeParams.duration) || activePreset.defaultDuration || 0.7;
      activePlan = {
        phase: "in",
        totalDuration: Math.max(0.1, aeBaseDur / aeSpd),
      };
    }
    syncKeyframeMarkers();

    if (resetClock !== false || loopStartMs <= 0) {
      loopStartMs = performance.now();
      pauseOffsetMs = 0;
      syncProgressUI(0);
    } else {
      var updCycle = getCycleMetrics();
      if (pauseOffsetMs > updCycle.cycleMs) {
        pauseOffsetMs = updCycle.cycleMs;
      }
      if (!paused && !stageHidden && !document.hidden) {
        var curEl = Math.max(0, performance.now() - loopStartMs) % updCycle.cycleMs;
        loopStartMs = performance.now() - curEl;
        syncProgressUI(curEl / updCycle.cycleMs);
      } else {
        syncProgressUI((pauseOffsetMs || 0) / updCycle.cycleMs);
      }
    }
    lastRenderMs = 0;
    applyTextDesignStyles();

    if (paused || stageHidden || document.hidden) {
      var pausedCycle = getCycleMetrics();
      if (
        resetClock !== false &&
        isReducedMotion() &&
        !explicitUserPlayback
      ) {
        pauseOffsetMs = getStaticFrameMs(pausedCycle);
      }
      if (!stageHidden && !document.hidden) {
        var holdElapsed = Math.max(
          0,
          Math.min(pausedCycle.cycleMs, pauseOffsetMs || 0),
        );
        syncProgressUI(holdElapsed / pausedCycle.cycleMs);
        renderCycleFrame(holdElapsed, pausedCycle.animMs);
      }
      return;
    }
    rafId = global.requestAnimationFrame(renderFrame);
  }

  function updateModeBadge() {
    if (!modeChipEl) return;
    var isPlugin = activeBackendSuite && activeBackendSuite !== "native";
    if (activeModeLabel === "approx") {
      modeChipEl.textContent = isPlugin
        ? "Approx Preview (" + activeBackendSuite.toUpperCase() + ")"
        : "Approximate Preview";
      modeChipEl.className = "tm-mode-chip approx";
      modeChipEl.title =
        (activePreset &&
          activePreset.previewConfig &&
          activePreset.previewConfig.approxReason) ||
        "Approximate visual representation of host/plugin behavior.";
    } else {
      var unitSuffix =
        activeGranularPlan && activeGranularPlan.segmentation
          ? " · " +
            activeGranularPlan.segmentation.unitCount +
            " " +
            activeScope
          : "";
      modeChipEl.textContent = "Shared Engine (30 FPS" + unitSuffix + ")";
      modeChipEl.className = "tm-mode-chip";
      modeChipEl.title = "Evaluated from TM.segmentation + TM.evaluator.";
    }
  }

  TM.preview = {
    init: function () {
      stageCardEl = document.getElementById("tm-stage-card");
      stageEl = document.getElementById("tm-stage");
      copyEl = document.getElementById("tm-preview-copy");
      progressTrackEl = document.getElementById("tm-stage-progress");
      progressEl = document.getElementById("tm-stage-progress-bar");
      keyframeMarkersEl = document.getElementById("tm-stage-keyframe-markers");
      tlBlocksEl = document.getElementById("tm-tl-blocks");
      tlTicksEl = document.getElementById("tm-tl-ticks");
      tlPlayheadEl = document.getElementById("tm-tl-playhead");
      tlTimecodeEl =
        document.getElementById("tm-stage-time") ||
        document.getElementById("tm-tl-timecode");
      tlSpeedEl = document.getElementById("tm-tl-speed");
      tlPlayBtn = document.getElementById("tm-tl-play");
      modeChipEl = document.getElementById("tm-preview-mode");
      playBtn = document.getElementById("tm-preview-play");
      if (tlPlayBtn) {
        tlPlayBtn.addEventListener("click", function () {
          if (TM.preview && typeof TM.preview.togglePlay === "function") {
            TM.preview.togglePlay();
          }
        });
      }

      bindReducedMotionListener();

      if (stageEl && copyEl && !document.getElementById("tm-preview-clip")) {
        if (
          copyEl.parentNode &&
          typeof copyEl.parentNode.insertBefore === "function"
        ) {
          clipEl = document.createElement("div");
          clipEl.id = "tm-preview-clip";
          clipEl.className = "tm-preview-clip";
          copyEl.parentNode.insertBefore(clipEl, copyEl);
          clipEl.appendChild(copyEl);
        } else {
          clipEl = stageEl;
        }
      } else {
        clipEl = document.getElementById("tm-preview-clip") || stageEl;
      }

      if (typeof global.ResizeObserver === "function" && stageEl) {
        try {
          var ro = new global.ResizeObserver(function () {
            applyTextDesignStyles();
          });
          ro.observe(stageEl);
        } catch (eRo) {}
      } else if (typeof global.addEventListener === "function") {
        global.addEventListener("resize", applyTextDesignStyles);
      }
      applyTextDesignStyles();

      if (copyEl && copyEl.addEventListener) {
        copyEl.addEventListener("click", function () {
          var txtInp = document.getElementById("tm-preview-text");
          if (txtInp) {
            if (typeof txtInp.focus === "function") txtInp.focus();
            if (typeof txtInp.select === "function") txtInp.select();
          }
        });
      }

      if (playBtn) {
        setPlayButtonUI(paused);
        playBtn.addEventListener("click", function () {
          if (TM.preview && typeof TM.preview.togglePlay === "function") {
            TM.preview.togglePlay();
          }
        });
      }

      var restartBtn = document.getElementById("tm-preview-restart");
      if (restartBtn) {
        restartBtn.addEventListener("click", function () {
          if (TM.preview && typeof TM.preview.replay === "function") {
            TM.preview.replay();
          }
        });
      }

      if (progressTrackEl) {
        var seekFromPointer = function (ev) {
          var rect = progressTrackEl.getBoundingClientRect
            ? progressTrackEl.getBoundingClientRect()
            : null;
          if (!rect || !rect.width) return;
          var ratio = Math.max(
            0,
            Math.min(1, (ev.clientX - rect.left) / rect.width),
          );
          TM.preview.seek(ratio);
        };
        progressTrackEl.addEventListener("pointerdown", function (ev) {
          if (ev.preventDefault) ev.preventDefault();
          isScrubbing = true;
          if (stageCardEl && stageCardEl.classList)
            stageCardEl.classList.add("is-scrubbing");
          if (progressTrackEl.setPointerCapture && ev.pointerId !== undefined) {
            try {
              progressTrackEl.setPointerCapture(ev.pointerId);
            } catch (eCap) {}
          }
          seekFromPointer(ev);
        });
        progressTrackEl.addEventListener("pointermove", function (ev) {
          if (!isScrubbing) return;
          seekFromPointer(ev);
        });
        var stopScrub = function (ev) {
          if (!isScrubbing) return;
          isScrubbing = false;
          if (stageCardEl && stageCardEl.classList)
            stageCardEl.classList.remove("is-scrubbing");
          if (
            progressTrackEl.releasePointerCapture &&
            ev &&
            ev.pointerId !== undefined
          ) {
            try {
              progressTrackEl.releasePointerCapture(ev.pointerId);
            } catch (eRel) {}
          }
        };
        progressTrackEl.addEventListener("pointerup", stopScrub);
        progressTrackEl.addEventListener("pointercancel", stopScrub);
        progressTrackEl.addEventListener("click", function (ev) {
          seekFromPointer(ev);
        });
        progressTrackEl.addEventListener("keydown", function (ev) {
          var cycle = getCycleMetrics();
          var curMs = paused
            ? pauseOffsetMs
            : (performance.now() - loopStartMs) % cycle.cycleMs;
          var curRatio = Math.max(0, Math.min(1, curMs / cycle.cycleMs));
          if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
            ev.preventDefault();
            TM.preview.seek(Math.max(0, curRatio - 0.05));
          } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
            ev.preventDefault();
            TM.preview.seek(Math.min(1, curRatio + 0.05));
          } else if (ev.key === "Home") {
            ev.preventDefault();
            TM.preview.seek(0);
          } else if (ev.key === "End") {
            ev.preventDefault();
            TM.preview.seek(1);
          }
        });
      }

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          // A paused preview already holds its position; do not recompute it
          if (!paused) {
            var cycle = getCycleMetrics();
            pauseOffsetMs = (performance.now() - loopStartMs) % cycle.cycleMs;
          }
          if (rafId) {
            global.cancelAnimationFrame(rafId);
            rafId = null;
          }
          while (cardLoops.length) stopCardLoopFor(cardLoops[0].el);
        } else if (
          !paused &&
          !stageHidden &&
          activePreset &&
          (!isReducedMotion() || explicitUserPlayback)
        ) {
          loopStartMs = performance.now() - pauseOffsetMs;
          startStageLoop(false);
        }
      });

      updateModeBadge();
    },
    togglePlay: function () {
      var cycle = getCycleMetrics();
      if (paused) {
        explicitUserPlayback = true;
        paused = false;
        var resumeOffset =
          pauseOffsetMs >= cycle.animMs ? 0 : pauseOffsetMs;
        pauseOffsetMs = resumeOffset;
        loopStartMs = performance.now() - resumeOffset;
        setPlayButtonUI(false);
        startStageLoop(false);
      } else {
        explicitUserPlayback = false;
        pauseOffsetMs = (performance.now() - loopStartMs) % cycle.cycleMs;
        paused = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
        setPlayButtonUI(true);
      }
      return !paused;
    },
    replay: function () {
      explicitUserPlayback = true;
      paused = false;
      pauseOffsetMs = 0;
      setPlayButtonUI(false);
      startStageLoop(true);
      return true;
    },
    seek: function (ratio) {
      var r = Math.max(0, Math.min(1, Number(ratio) || 0));
      explicitUserPlayback = false;
      paused = true;
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      setPlayButtonUI(true);
      ensureActivePlan();
      var cycle = getCycleMetrics();
      var elapsedMs = r * cycle.cycleMs;
      pauseOffsetMs = elapsedMs;
      lastRenderMs = 0;
      syncProgressUI(r);
      renderCycleFrame(elapsedMs, cycle.animMs);
      return r;
    },
    setPaused: function (isPaused) {
      paused = !!isPaused;
      if (paused) explicitUserPlayback = false;
      setPlayButtonUI(paused);
      if (paused && rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    setStageHidden: function (hidden) {
      var next = !!hidden;
      if (next === stageHidden) return;
      if (next) {
        if (!paused && activePlan) {
          var cyc = getCycleMetrics();
          pauseOffsetMs = (performance.now() - loopStartMs) % cyc.cycleMs;
        }
        stageHidden = true;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        stageHidden = false;
        applyTextDesignStyles();
        if (activePreset) {
          if (
            !paused &&
            !document.hidden &&
            (!isReducedMotion() || explicitUserPlayback)
          ) {
            loopStartMs = performance.now() - (pauseOffsetMs || 0);
            startStageLoop(false);
          } else {
            ensureActivePlan();
            var curCyc = getCycleMetrics();
            var holdMs = Math.max(0, Math.min(curCyc.cycleMs, pauseOffsetMs || 0));
            lastRenderMs = 0;
            syncProgressUI(holdMs / curCyc.cycleMs);
            renderCycleFrame(holdMs, curCyc.animMs);
          }
        }
      }
    },
    isStageHidden: function () {
      return !!stageHidden;
    },
    setText: function (txt) {
      activeSampleText =
        txt !== undefined && txt !== null && String(txt).length > 0
          ? String(txt)
          : "Make it pop";
      wordUlRendered = false;
      lastWordUlKey = "";
      if (activePreset) startStageLoop(false);
      else {
        if (copyEl) copyEl.textContent = getWrappedDisplayText();
        applyTextDesignStyles();
      }
    },
    setScope: function (scope) {
      activeScope = scope || "full";
      if (activePreset) startStageLoop(true);
    },
    setBackground: function (bgMode) {
      if (!stageEl) return;
      stageEl.className = "tm-stage bg-" + (bgMode || "dark");
    },
    syncLayoutBox: applyTextDesignStyles,
    setTextColor: function (hex) {
      activeTextColor = hex || "#ffffff";
      if (copyEl) copyEl.style.color = activeTextColor;
    },
    setAccuracyMode: function (mode) {
      activeModeLabel = mode === "approx" ? "approx" : "live";
      updateModeBadge();
    },
    playPreset: function (preset, paramsOrDur, easeName, opts) {
      activePreset = preset;
      if (paramsOrDur && typeof paramsOrDur === "object") {
        activeParams = paramsOrDur;
        if (paramsOrDur.scope) activeScope = paramsOrDur.scope;
        syncDesignFromParams(paramsOrDur);
      } else {
        activeParams = {
          duration:
            paramsOrDur ||
            (preset && (preset.defaultDuration || preset.duration)) ||
            0.6,
          easing:
            easeName ||
            (preset && (preset.defaultEasing || preset.ease)) ||
            "cubicOut",
        };
      }
      var prefBackend =
        (paramsOrDur && paramsOrDur.resolvedBackend) ||
        (paramsOrDur && paramsOrDur.backendPreference) ||
        "native";
      activeBackendSuite = prefBackend;
      var hasPluginFx = !!(
        preset &&
        ((preset.pluginStrategies && preset.pluginStrategies.length) ||
          prefBackend !== "native")
      );
      var isApprox = !!(
        preset &&
        (preset.isAEBuilder ||
          (preset.previewConfig &&
            preset.previewConfig.fidelity === "approximate") ||
          preset.motionBlur ||
          hasPluginFx)
      );
      activeModeLabel = isApprox ? "approx" : "live";
      if (isReducedMotion()) {
        explicitUserPlayback = false;
        paused = true;
        setPlayButtonUI(true);
      }
      var shouldResetClock = !(opts && opts.resetClock === false);
      startStageLoop(shouldResetClock);
      updateModeBadge();
    },
    applyTextDesign: function (designObj) {
      var prevCase =
        (activeDesign && activeDesign.typography && activeDesign.typography.textCase) ||
        "original";
      syncDesignFromParams(designObj);
      var nextCase =
        (activeDesign && activeDesign.typography && activeDesign.typography.textCase) ||
        "original";
      if (designObj && designObj.typography) {
        activeParams.textCase = nextCase;
      }
      if (prevCase !== nextCase && activePreset && activeGranularPlan) {
        startStageLoop(false);
        return;
      }
      applyTextDesignStyles();
      if (activePreset && (paused || stageHidden || document.hidden)) {
        var c = getCycleMetrics();
        renderCycleFrame(pauseOffsetMs || 0, c.animMs);
      }
    },
    renderCardGlyphPoster: function (glyphEl, preset) {
      applyCardPosterFrame(glyphEl, preset);
    },
    playCardGlyph: function (glyphEl, preset, opts) {
      if (!glyphEl || !preset || document.hidden || isReducedMotion()) {
        stopCardLoopFor(glyphEl, preset);
        return;
      }
      // Performance safeguard: never run simultaneous loops on multiple rows.
      while (cardLoops.length) {
        stopCardLoopFor(cardLoops[0].el, cardLoops[0].preset);
      }
      clearCardGlyphStyles(glyphEl);
      var speed = Math.max(0.25, Math.min(3, Number(opts && opts.speed) || 1));
      var setup = buildCardGlyphSetup(glyphEl, preset, {
        poster: false,
        scope: opts && opts.scope,
      });
      var cardGranular = setup.cardGranular;
      var cardUnitSpans = setup.cardUnitSpans;
      var plan = setup.plan;

      var entry = {
        el: glyphEl,
        preset: preset,
        raf: null,
        io: null,
        start: performance.now(),
        last: 0,
      };
      if (typeof global.IntersectionObserver === "function") {
        try {
          var cardRoot = glyphEl.closest ? glyphEl.closest(".tm-anim-card") : glyphEl;
          var gridRoot = document.getElementById ? document.getElementById("tm-anim-grid") : null;
          entry.io = new global.IntersectionObserver(
            function (entries) {
              for (var ie = 0; ie < entries.length; ie++) {
                if (!entries[ie].isIntersecting) {
                  stopCardLoopFor(glyphEl, preset);
                  return;
                }
              }
            },
            { root: gridRoot || null, threshold: 0.05 },
          );
          if (cardRoot) entry.io.observe(cardRoot);
        } catch (eIo) {}
      }
      cardLoops.push(entry);

      var animMs = Math.max(
        200,
        Math.round(((plan.totalDuration || 0.6) * 1000) / speed),
      );
      var tailMs = plan.phase === "loop" ? 0 : Math.round(280 / speed);
      var cycleMs = animMs + tailMs;

      function tick(now) {
        if (document.hidden || cardLoops.indexOf(entry) === -1) return;
        entry.raf = global.requestAnimationFrame(tick);
        if (now - entry.last < TARGET_INTERVAL_MS - FRAME_SLACK_MS) return;
        entry.last = now;
        var elapsed = (now - entry.start) % cycleMs;
        var logicalSec = Math.min(
          plan.totalDuration || 0.6,
          (elapsed * speed) / 1000,
        );
        if (preset.isAEBuilder) {
          var p = Math.min(1, elapsed / animMs);
          var ep = TM.easing
            ? TM.easing.evaluate(preset.defaultEasing || "cubicOut", p)
            : p;
          applyVisualState(
            glyphEl,
            getAEPreviewState(preset.id, ep, true),
            0.72,
            null,
          );
        } else if (cardGranular && cardUnitSpans.length) {
          var gtSec = Math.min(
            cardGranular.totalDuration,
            (elapsed * speed) / 1000,
          );
          for (var i = 0; i < cardUnitSpans.length; i++) {
            var cu = cardUnitSpans[i];
            var cst = TM.evaluator.evaluateUnitAtTime(
              cardGranular,
              cu.schedIdx,
              gtSec,
              cu.token,
            );
            if (
              cst.displayText !== undefined &&
              cst.displayText !== cu.prevText
            ) {
              cu.prevText = cst.displayText;
              cu.el.textContent = cst.displayText;
            }
            applyVisualState(cu.el, cst, 0.24, null);
          }
        } else {
          var st = TM.evaluator.evaluateAtTime(plan, logicalSec);
          applyVisualState(glyphEl, st, 0.22, null);
        }
      }
      entry.raf = global.requestAnimationFrame(tick);
    },
    stopCardGlyph: function (glyphEl, preset) {
      stopCardLoopFor(glyphEl, preset);
    },
    stopAllCardGlyphs: function () {
      while (cardLoops.length)
        stopCardLoopFor(cardLoops[0].el, cardLoops[0].preset);
    },
    destroy: function () {
      unbindReducedMotionListener();
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      while (cardLoops.length) stopCardLoopFor(cardLoops[0].el);
      clearUnitSpans();
    },
    getHitTimes: function (mode) {
      var m = String(mode || "once").toLowerCase();
      if (m === "once" || m === "full") return [0];
      var targetScope = m === "letter" || m === "character" ? "character" : "word";
      var plan = null;
      if (
        activeGranularPlan &&
        activeGranularPlan.segmentation &&
        activeGranularPlan.segmentation.scope === targetScope &&
        activeGranularPlan.schedules &&
        activeGranularPlan.schedules.length
      ) {
        plan = activeGranularPlan;
      } else if (
        activePreset &&
        !activePreset.isAEBuilder &&
        TM.evaluator &&
        typeof TM.evaluator.buildGranularPlan === "function"
      ) {
        plan = TM.evaluator.buildGranularPlan(
          activePreset,
          activeSampleText,
          shapingSafeScope(activeSampleText, targetScope),
          activeParams
        );
      }
      if (!plan || !plan.schedules || !plan.schedules.length) return [0];
      var out = [];
      for (var i = 0; i < plan.schedules.length; i++) {
        var s = Number(plan.schedules[i].startSec);
        if (isFinite(s) && s >= 0) out.push(s);
      }
      out.sort(function (a, b) { return a - b; });
      if (out.length > 200) out = out.slice(0, 200);
      return out.length ? out : [0];
    },
    getSpeed: function () {
      var spd = activeParams && activeParams.speed ? Number(activeParams.speed) : 1;
      return isFinite(spd) && spd > 0 ? spd : 1;
    },
    getMetrics: function () {
      return {
        activeCardLoops: cardLoops.length,
        cachedUnitCount: unitEntries.length,
        isRunning: !!rafId,
        isPaused: !!paused,
        isStageHidden: !!stageHidden,
      };
    },
  };
  // Expose both TM.preview and global previewRenderer alias for scrubbing API parity
  global.previewRenderer = TM.preview;
})(window);
