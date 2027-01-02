(function (global) {
  "use strict";

  var TM = (global.TM = global.TM || {});
  var STORAGE_KEY = "tmSfxPresets";
  var LINK_STORAGE_KEY = "tmSfxLinkEnabled";
  var BUILTIN_ORDER = ["pop", "click", "impact", "whoosh", "riser"];

  var mountedRoot = null;
  var callbacksRef = {};
  var audioCtx = null;
  var activeSourceNode = null;
  var filesLoadedOnce = false;
  var dragSide = null;
  var openMenuEl = null;
  var openMenuTrigger = null;
  var openMenuCleanup = null;
  var advOpen = false;
  var TRIGGER_OPTIONS = [
    { value: "once", label: "Once" },
    { value: "word", label: "Word" },
    { value: "letter", label: "Letter" },
    { value: "markers", label: "Markers" }
  ];
  var ANCHOR_OPTIONS = [
    { value: "playhead", label: "Playhead" },
    { value: "clipStart", label: "Clip start" }
  ];
  var CHEVRON_SVG =
    '<svg class="tm-dd-chev" width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">' +
    '<path d="M2.25 3.75L5 6.5L7.75 3.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";
  var CHECK_SVG =
    '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">' +
    '<path d="M2.5 6.2L5 8.7L9.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  var state = {
    sourceType: "synth", // synth | file
    sourceKey: "pop",
    sourceName: "Pop",
    sourcePath: "",
    source: "pop", // synth string or AudioBuffer
    params: cloneDefaults(),
    trigger: "once", // once | word | letter | markers
    anchor: "playhead", // playhead | clipStart
    offset: 0,
    markerHits: [],
    playWithAnim: true,
    linkPreset: readLinkEnabled(),
    userFiles: []
  };

  function readLinkEnabled() {
    try {
      return !!(global.localStorage && global.localStorage.getItem(LINK_STORAGE_KEY) === "1");
    } catch (e) {
      return false;
    }
  }

  function writeLinkEnabled(val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LINK_STORAGE_KEY, val ? "1" : "0");
      }
    } catch (e) {}
  }

  function cloneDefaults() {
    var src = (TM.sfx && TM.sfx.DEFAULTS) || {};
    var out = {}, k;
    for (k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
    }
    return out;
  }

  function cloneObj(o) {
    var out = {}, k;
    for (k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k)) out[k] = o[k];
    }
    return out;
  }

  function escapeHtml(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg, isErr) {
    if (callbacksRef && typeof callbacksRef.onToast === "function") {
      callbacksRef.onToast(msg, !!isErr);
    }
  }

  function ensureAudioCtx() {
    if (audioCtx) {
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        try { audioCtx.resume(); } catch (eRes) {}
      }
      return audioCtx;
    }
    var Ctor = global.AudioContext || global.webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch (eCtx) {
      audioCtx = null;
    }
    return audioCtx;
  }

  var activeSourceNode = null;
  var playbackRafId = null;
  var playbackProgress = null;

  function stopPlayback() {
    if (playbackRafId !== null && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(playbackRafId);
      playbackRafId = null;
    }
    playbackProgress = null;
    if (mountedRoot) {
      var pBtn = mountedRoot.querySelector("#tm-sfx-play-btn");
      if (pBtn) pBtn.classList.remove("is-playing");
    }
    if (activeSourceNode) {
      try { activeSourceNode.stop(); } catch (eStop) {}
      try { activeSourceNode.disconnect(); } catch (eDisc) {}
      activeSourceNode = null;
    }
  }

  function getPreviewSpeed() {
    if (TM.preview && typeof TM.preview.getSpeed === "function") {
      var sp = Number(TM.preview.getSpeed());
      if (isFinite(sp) && sp > 0) return sp;
    }
    return 1;
  }

  function getHits(forPreview) {
    var mode = state.trigger || "once";
    var rawHits = [0];
    if (mode === "markers") {
      rawHits = state.markerHits && state.markerHits.length ? state.markerHits : [0];
    } else if (mode !== "once" && TM.preview && typeof TM.preview.getHitTimes === "function") {
      rawHits = TM.preview.getHitTimes(mode);
    }
    if (!rawHits || !rawHits.length) rawHits = [0];
    var spd = forPreview ? getPreviewSpeed() : 1;
    var out = [];
    for (var i = 0; i < rawHits.length && i < 200; i++) {
      var t = Number(rawHits[i]);
      if (isFinite(t) && t >= 0) out.push(t / spd);
    }
    return out.length ? out : [0];
  }

  function audition(withAnim) {
    if (!TM.sfx) return;
    var ctx = ensureAudioCtx();
    if (!ctx) {
      toast("Web Audio is unavailable in this environment.", true);
      return;
    }
    var hits = getHits(!!withAnim);
    TM.sfx.render(state.source, state.params, hits).then(function (buf) {
      stopPlayback();
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      activeSourceNode = src;
      var startCtxTime = ctx.currentTime;
      var playDur = Math.max(0.05, Number(buf && buf.duration) || 0.25);
      var pBtn = mountedRoot && mountedRoot.querySelector("#tm-sfx-play-btn");
      if (pBtn) pBtn.classList.add("is-playing");
      src.onended = function () {
        if (activeSourceNode === src) {
          activeSourceNode = null;
          if (playbackRafId !== null && typeof global.cancelAnimationFrame === "function") {
            global.cancelAnimationFrame(playbackRafId);
            playbackRafId = null;
          }
          playbackProgress = null;
          if (pBtn) pBtn.classList.remove("is-playing");
          drawWaveform();
        }
      };
      if (withAnim && TM.preview && typeof TM.preview.replay === "function") {
        TM.preview.replay();
      }
      src.start(0);
      if (typeof global.requestAnimationFrame === "function") {
        var tickWave = function () {
          if (activeSourceNode !== src) return;
          var prog = Math.max(0, Math.min(1, (ctx.currentTime - startCtxTime) / playDur));
          playbackProgress = prog;
          drawWaveform();
          if (prog < 1) {
            playbackRafId = global.requestAnimationFrame(tickWave);
          } else {
            playbackRafId = null;
          }
        };
        playbackRafId = global.requestAnimationFrame(tickWave);
      }
    }).catch(function (e) {
      toast("Sound preview failed: " + (e && e.message ? e.message : e), true);
    });
  }

  function loadSavedPresets() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function savePresetsList(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list || []));
      }
    } catch (e) {}
  }

  function formatHz(hz) {
    hz = Math.round(Number(hz) || 0);
    return hz >= 1000 ? (hz / 1000).toFixed(hz >= 10000 ? 0 : 1) + "kHz" : hz + "Hz";
  }

  function formatMs(sec) {
    var s = Number(sec) || 0;
    return s < 1 ? Math.round(s * 1000) + "ms" : s.toFixed(2) + "s";
  }

  function formatPan(p) {
    p = Number(p) || 0;
    if (Math.abs(p) < 0.03) return "C";
    return (p < 0 ? "L" : "R") + Math.round(Math.abs(p) * 100);
  }

  function syncMarkersThen(cb) {
    if (!TM.host || typeof TM.host.callHost !== "function") {
      state.markerHits = [0];
      toast("Open in Premiere / AE to sync sequence markers.", true);
      if (cb) cb(false);
      return;
    }
    TM.host.callHost("tmGetMarkers", {}, function (res) {
      if (!res || !res.ok || !res.markers || !res.markers.length) {
        state.markerHits = [0];
        toast((res && res.message) || "No sequence/comp markers found.", true);
        if (cb) cb(false);
        return;
      }
      var base = Number(res.clipStartSec) || 0;
      var hits = [];
      for (var i = 0; i < res.markers.length; i++) {
        var rel = Number(res.markers[i].timeSec) - base;
        if (isFinite(rel) && rel >= 0) hits.push(Number(rel.toFixed(4)));
      }
      if (!hits.length) {
        // Fallback: shift relative to earliest marker
        var firstT = Number(res.markers[0].timeSec) || 0;
        for (var j = 0; j < res.markers.length; j++) {
          hits.push(Math.max(0, Number(((Number(res.markers[j].timeSec) || 0) - firstT).toFixed(4))));
        }
      }
      state.markerHits = hits.slice(0, 200);
      toast("Synced " + state.markerHits.length + " marker hit(s).", false);
      if (cb) cb(true);
    });
  }

  function syncBarFill(id) {
    if (!mountedRoot) return;
    var el = mountedRoot.querySelector("#" + id);
    if (!el) return;
    var min = Number(el.getAttribute ? el.getAttribute("min") : el.min) || 0;
    var max = Number(el.getAttribute ? el.getAttribute("max") : el.max);
    if (!isFinite(max) || max <= min) max = min + 1;
    var val = Number(el.value);
    if (!isFinite(val)) val = min;
    var pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    var fill = mountedRoot.querySelector("#" + id + "-fill");
    var thumb = mountedRoot.querySelector("#" + id + "-thumb");
    if (fill) fill.style.width = pct.toFixed(1) + "%";
    if (thumb) thumb.style.left = "calc(" + pct.toFixed(1) + "% - 1.5px)";
  }

  function updateValueLabels() {
    if (!mountedRoot) return;
    var p = state.params;
    var setTxt = function (id, txt) {
      var el = mountedRoot.querySelector("#" + id);
      if (el) el.textContent = txt;
    };
    setTxt("tm-sfx-val-gain", (p.gainDb > 0 ? "+" : "") + Number(p.gainDb).toFixed(1) + " dB");
    setTxt("tm-sfx-val-pan", formatPan(p.pan));
    setTxt("tm-sfx-val-speed", Number(p.speed).toFixed(2) + "x");
    var semi = Math.round(Number(p.pitchSemitones) || 0);
    setTxt("tm-sfx-val-pitch", (semi > 0 ? "+" : "") + semi + " st");
    setTxt("tm-sfx-val-fadein", formatMs(p.fadeIn));
    setTxt("tm-sfx-val-fadeout", formatMs(p.fadeOut));
    setTxt("tm-sfx-val-hp", formatHz(p.highPass));
    setTxt("tm-sfx-val-lp", formatHz(p.lowPass));
    setTxt("tm-sfx-val-reverb", Math.round(p.reverb * 100) + "%");
    setTxt("tm-sfx-val-offset", (state.offset > 0 ? "+" : "") + Number(state.offset).toFixed(2) + " s");
    var sIds = ["tm-sfx-gain", "tm-sfx-pan", "tm-sfx-speed", "tm-sfx-pitch", "tm-sfx-fadein", "tm-sfx-fadeout", "tm-sfx-hp", "tm-sfx-lp", "tm-sfx-reverb", "tm-sfx-offset"];
    for (var si = 0; si < sIds.length; si++) syncBarFill(sIds[si]);
    var dur = TM.sfx ? TM.sfx.getDuration(state.source) : 0;
    var effDur = Math.max(0.002, (dur - p.trimStart - p.trimEnd) / Math.max(0.5, p.speed));
    setTxt("tm-sfx-dur-meta", formatMs(effDur));
  }

  function findOptionLabel(opts, val, fallback) {
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].value === val) return opts[i].label;
    }
    return fallback || val;
  }

  function closeSfxMenu(restoreFocus) {
    if (openMenuCleanup) {
      openMenuCleanup();
      openMenuCleanup = null;
    }
    var trig = openMenuTrigger;
    var menu = openMenuEl;
    openMenuTrigger = null;
    openMenuEl = null;
    if (trig) {
      trig.classList.remove("is-open");
      trig.setAttribute("aria-expanded", "false");
      if (restoreFocus && typeof trig.focus === "function") {
        try { trig.focus(); } catch (eF) {}
      }
    }
    if (menu && menu.parentNode) {
      menu.parentNode.removeChild(menu);
    }
  }

  function openSfxMenu(triggerEl, menuId, groups, selectedValue, onSelect) {
    if (!triggerEl || typeof document === "undefined" || !document.body) return;
    if (openMenuTrigger === triggerEl) {
      closeSfxMenu(true);
      return;
    }
    closeSfxMenu(false);

    var menu = document.createElement("div");
    menu.id = menuId;
    menu.className = "tm-cselect-menu tm-sfx-cselect-menu";
    menu.setAttribute("role", "listbox");

    var optButtons = [];
    for (var g = 0; g < groups.length; g++) {
      var grp = groups[g];
      if (grp.heading) {
        var hdr = document.createElement("div");
        hdr.className = "tm-sfx-dd-group";
        hdr.setAttribute("role", "presentation");
        hdr.textContent = grp.heading;
        menu.appendChild(hdr);
      }
      if (!grp.items || !grp.items.length) {
        if (grp.emptyText) {
          var emp = document.createElement("div");
          emp.className = "tm-sfx-dd-empty";
          emp.setAttribute("role", "presentation");
          emp.textContent = grp.emptyText;
          menu.appendChild(emp);
        }
        continue;
      }
      for (var i = 0; i < grp.items.length; i++) {
        (function (item) {
          var btn = document.createElement("button");
          btn.type = "button";
          var isSel = item.value === selectedValue;
          btn.className = "tm-cselect-opt" + (isSel ? " selected" : "");
          btn.setAttribute("role", "option");
          btn.setAttribute("aria-selected", isSel ? "true" : "false");
          if (item.title || item.label) btn.title = item.title || item.label;
          btn.innerHTML = "<span>" + escapeHtml(item.label) + "</span>" + (isSel ? CHECK_SVG : "");
          btn.addEventListener("click", function () {
            closeSfxMenu(true);
            onSelect(item);
          });
          menu.appendChild(btn);
          optButtons.push(btn);
        })(grp.items[i]);
      }
    }

    document.body.appendChild(menu);
    var rect = triggerEl.getBoundingClientRect();
    var vw = global.innerWidth || document.documentElement.clientWidth || 420;
    var vh = global.innerHeight || document.documentElement.clientHeight || 640;
    var desiredW = Math.max(rect.width, Math.min(vw - 12, menuId === "tm-sfx-sound-menu" ? Math.max(rect.width, 220) : rect.width));
    var left = Math.max(6, Math.min(rect.left, vw - desiredW - 6));
    menu.style.width = Math.round(desiredW) + "px";
    menu.style.left = Math.round(left) + "px";

    var spaceBelow = vh - rect.bottom - 8;
    var estH = Math.min(224, menu.scrollHeight || 160);
    if (spaceBelow < estH && rect.top > spaceBelow) {
      menu.classList.add("open-above");
      menu.style.top = Math.max(6, Math.round(rect.top - Math.min(estH, rect.top - 8) - 4)) + "px";
      menu.style.maxHeight = Math.max(88, Math.round(rect.top - 12)) + "px";
    } else {
      menu.style.top = Math.round(rect.bottom + 4) + "px";
      menu.style.maxHeight = Math.max(88, Math.min(224, Math.round(spaceBelow))) + "px";
    }

    triggerEl.classList.add("is-open");
    triggerEl.setAttribute("aria-expanded", "true");
    openMenuEl = menu;
    openMenuTrigger = triggerEl;

    var onDocDown = function (ev) {
      if (!menu.contains(ev.target) && !triggerEl.contains(ev.target)) {
        closeSfxMenu(false);
      }
    };
    var onDocKey = function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeSfxMenu(true);
        return;
      }
      if (!optButtons.length) return;
      var curIdx = optButtons.indexOf(document.activeElement);
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        var next = curIdx < 0 ? 0 : (curIdx + 1) % optButtons.length;
        optButtons[next].focus();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        var prev = curIdx <= 0 ? optButtons.length - 1 : curIdx - 1;
        optButtons[prev].focus();
      } else if (ev.key === "Home") {
        ev.preventDefault();
        optButtons[0].focus();
      } else if (ev.key === "End") {
        ev.preventDefault();
        optButtons[optButtons.length - 1].focus();
      }
    };
    var onWinResize = function () { closeSfxMenu(false); };
    document.addEventListener("mousedown", onDocDown, true);
    document.addEventListener("keydown", onDocKey, true);
    global.addEventListener("resize", onWinResize);
    openMenuCleanup = function () {
      document.removeEventListener("mousedown", onDocDown, true);
      document.removeEventListener("keydown", onDocKey, true);
      global.removeEventListener("resize", onWinResize);
    };

    if (typeof global.requestAnimationFrame === "function") {
      global.requestAnimationFrame(function () {
        if (openMenuEl === menu) menu.classList.add("open");
      });
    } else {
      menu.classList.add("open");
    }
    var selBtn = menu.querySelector(".tm-cselect-opt.selected") || optButtons[0];
    if (selBtn && typeof selBtn.focus === "function") {
      try { selBtn.focus({ preventScroll: true }); } catch (eSf) {}
    }
  }

  function getSoundTriggerMeta() {
    if (state.sourceType === "file") {
      var full = state.sourceKey || state.sourceName || "Imported file";
      return { value: "file:" + (state.sourcePath || full), label: state.sourceName || full, title: full };
    }
    var lbl = (TM.sfx && TM.sfx.SYNTH[state.sourceKey] && TM.sfx.SYNTH[state.sourceKey].label) || state.sourceName || state.sourceKey;
    return { value: "synth:" + state.sourceKey, label: lbl, title: lbl };
  }

  function buildSoundGroups() {
    var builtinItems = BUILTIN_ORDER.map(function (key) {
      var lbl = (TM.sfx && TM.sfx.SYNTH[key] && TM.sfx.SYNTH[key].label) || key;
      return { value: "synth:" + key, kind: "synth", key: key, label: lbl, title: lbl };
    });
    var fileItems = (state.userFiles || []).map(function (fileObj) {
      var fileName = fileObj.name || String(fileObj);
      var filePath = fileObj.path || fileName;
      var display = fileName.replace(/\.(wav|mp3|m4a|aif|aiff)$/i, "");
      return {
        value: "file:" + filePath,
        kind: "file",
        key: fileName,
        path: filePath,
        label: display,
        title: fileName,
        buffer: fileObj._buffer || null
      };
    });
    return [
      { heading: "Built-in", items: builtinItems },
      {
        heading: "My files",
        items: fileItems,
        emptyText: "No imported files yet."
      }
    ];
  }

  function syncDropdownLabels() {
    if (!mountedRoot) return;
    var sTrig = mountedRoot.querySelector("#tm-sfx-sound-trigger");
    if (sTrig) {
      var meta = getSoundTriggerMeta();
      var sv = sTrig.querySelector(".tm-dd-val");
      if (sv) sv.textContent = meta.label;
      sTrig.title = meta.title;
      sTrig.setAttribute("aria-label", "Sound: " + meta.title);
    }
    var tTrig = mountedRoot.querySelector("#tm-sfx-trigger-trigger");
    if (tTrig) {
      var tLbl = findOptionLabel(TRIGGER_OPTIONS, state.trigger, "Once");
      var tv = tTrig.querySelector(".tm-dd-val");
      if (tv) tv.textContent = tLbl;
      tTrig.title = "Trigger: " + tLbl;
      tTrig.setAttribute("aria-label", "Trigger: " + tLbl);
    }
    var aTrig = mountedRoot.querySelector("#tm-sfx-anchor-trigger");
    if (aTrig) {
      var aLbl = findOptionLabel(ANCHOR_OPTIONS, state.anchor, "Playhead");
      var av = aTrig.querySelector(".tm-dd-val");
      if (av) av.textContent = aLbl;
      aTrig.title = "Timing: " + aLbl;
      aTrig.setAttribute("aria-label", "Timing: " + aLbl);
    }
  }

  function syncControlsFromState() {
    if (!mountedRoot) return;
    var p = state.params;
    var setVal = function (id, v) {
      var el = mountedRoot.querySelector("#" + id);
      if (el) el.value = String(v);
    };
    setVal("tm-sfx-gain", p.gainDb);
    setVal("tm-sfx-pan", p.pan);
    setVal("tm-sfx-speed", p.speed);
    setVal("tm-sfx-pitch", Math.round(Number(p.pitchSemitones) || 0));
    setVal("tm-sfx-fadein", p.fadeIn);
    setVal("tm-sfx-fadeout", p.fadeOut);
    setVal("tm-sfx-hp", p.highPass);
    setVal("tm-sfx-lp", p.lowPass);
    setVal("tm-sfx-reverb", Math.round(p.reverb * 100));
    setVal("tm-sfx-offset", state.offset);
    var revEl = mountedRoot.querySelector("#tm-sfx-reverse");
    if (revEl) revEl.checked = !!p.reverse;
    var pwaEl = mountedRoot.querySelector("#tm-sfx-play-anim");
    if (pwaEl) pwaEl.checked = !!state.playWithAnim;
    var linkEl = mountedRoot.querySelector("#tm-sfx-link-preset");
    if (linkEl) linkEl.checked = !!state.linkPreset;

    syncDropdownLabels();
    updateValueLabels();
    drawWaveform();
  }

  function drawWaveform() {
    if (!mountedRoot || !TM.sfx) return;
    var canvas = mountedRoot.querySelector("#tm-sfx-wave");
    if (!canvas || typeof canvas.getContext !== "function") return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var w = canvas.width || 300;
    var h = canvas.height || 52;
    ctx.clearRect(0, 0, w, h);

    // Background well
    ctx.fillStyle = "#111214";
    ctx.fillRect(0, 0, w, h);

    // Subtle center baseline
    var mid = h / 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(0, Math.floor(mid), w, 1);

    var dur = Math.max(0.01, TM.sfx.getDuration(state.source));
    var ts = Math.max(0, Math.min(dur - 0.01, Number(state.params.trimStart) || 0));
    var te = Math.max(0, Math.min(dur - ts - 0.01, Number(state.params.trimEnd) || 0));
    var startX = (ts / dur) * w;
    var endX = w - (te / dur) * w;
    var playX = (typeof playbackProgress === "number" && playbackProgress >= 0)
      ? startX + Math.min(1, playbackProgress) * Math.max(1, endX - startX)
      : null;

    var peaks = TM.sfx.computePeaks(state.source, 72);
    if (state.params.reverse) peaks = peaks.slice().reverse();
    var barW = w / peaks.length;
    for (var i = 0; i < peaks.length; i++) {
      var bx = i * barW;
      var amp = Math.max(2, peaks[i] * (h * 0.42));
      var inside = bx + barW >= startX && bx <= endX;
      var played = inside && playX !== null && bx <= playX;
      ctx.fillStyle = !inside ? "#36383e" : (played ? "#ffd479" : "#f2b33d");
      ctx.fillRect(Math.round(bx) + 1, Math.round(mid - amp), Math.max(1, Math.floor(barW) - 2), Math.round(amp * 2));
    }

    // Dimmed trimmed regions
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    if (startX > 0) ctx.fillRect(0, 0, startX, h);
    if (endX < w) ctx.fillRect(endX, 0, w - endX, h);

    // Trim handles
    ctx.fillStyle = "#f5bf59";
    ctx.fillRect(Math.max(0, startX - 1), 0, 2, h);
    ctx.fillRect(Math.min(w - 2, endX - 1), 0, 2, h);
    ctx.fillRect(Math.max(0, startX - 3), 0, 6, 3);
    ctx.fillRect(Math.min(w - 6, endX - 3), 0, 6, 3);

    // Live playback playhead
    if (playX !== null) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(startX, 0, Math.max(0, playX - startX), h);
      var px = Math.max(1, Math.min(w - 2, Math.round(playX)));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 1, 0, 2, h);
    }
  }

  function renderSavedPresetsList() {
    if (!mountedRoot) return;
    var box = mountedRoot.querySelector("#tm-sfx-saved-list");
    if (!box) return;
    var list = loadSavedPresets();
    if (!list.length) {
      box.innerHTML = '<span class="tm-row-meta">No saved sound presets yet.</span>';
      return;
    }
    box.innerHTML = "";
    list.forEach(function (preset, idx) {
      var row = document.createElement("div");
      row.className = "tm-sfx-saved-item";
      var name = preset.name || "Sound " + (idx + 1);
      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "tm-btn tm-btn-sm tm-sfx-saved-load";
      loadBtn.textContent = name;
      loadBtn.title = name;
      loadBtn.setAttribute("aria-label", "Load sound preset " + name);
      loadBtn.addEventListener("click", function () {
        if (preset.source && TM.sfx && TM.sfx.SYNTH[preset.source]) {
          state.sourceType = "synth";
          state.sourceKey = preset.source;
          state.sourceName = TM.sfx.SYNTH[preset.source].label || preset.source;
          state.source = preset.source;
          state.sourcePath = "";
        }
        state.params = TM.sfx ? TM.sfx.mergeParams(preset.params) : cloneObj(preset.params || {});
        if (preset.trigger) state.trigger = preset.trigger;
        if (preset.anchor) state.anchor = preset.anchor;
        if (isFinite(Number(preset.offset))) state.offset = Number(preset.offset);
        syncControlsFromState();
        audition(false);
      });
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tm-btn tm-btn-sm tm-sfx-del-btn";
      delBtn.textContent = "×";
      delBtn.title = "Delete " + name;
      delBtn.setAttribute("aria-label", "Delete sound preset " + name);
      delBtn.addEventListener("click", function () {
        var next = loadSavedPresets();
        next.splice(idx, 1);
        savePresetsList(next);
        renderSavedPresetsList();
      });
      row.appendChild(loadBtn);
      row.appendChild(delBtn);
      box.appendChild(row);
    });
  }

  function renderUserFiles() {
    syncDropdownLabels();
  }

  function refreshFiles() {
    if (!TM.host || typeof TM.host.callHost !== "function") {
      syncDropdownLabels();
      return;
    }
    TM.host.callHost("tmListSFX", {}, function (res) {
      if (!res || !res.ok || !res.files || !res.files.length) {
        state.userFiles = [];
        syncDropdownLabels();
        return;
      }
      state.userFiles = res.files;
      syncDropdownLabels();
    });
  }

  function loadCustomFilePath(filePath, fileName) {
    var ctx = ensureAudioCtx();
    if (!ctx || !TM.sfx) {
      toast("Audio decoding is unavailable here.", true);
      return;
    }
    TM.sfx.decodeFile(filePath, ctx).then(function (buf) {
      state.sourceType = "file";
      state.sourceKey = fileName;
      state.sourceName = fileName.replace(/\.(wav|mp3|m4a|aif|aiff)$/i, "");
      state.sourcePath = filePath;
      state.source = buf;
      state.params.trimStart = 0;
      state.params.trimEnd = 0;
      syncControlsFromState();
      renderUserFiles();
      audition(state.playWithAnim);
    }).catch(function (e) {
      toast("Could not load audio: " + (e && e.message ? e.message : e), true);
    });
  }

  function loadBrowserFile(file) {
    var ctx = ensureAudioCtx();
    if (!file || !ctx) return;
    var reader = new FileReader();
    reader.onload = function () {
      ctx.decodeAudioData(reader.result.slice(0)).then(function (buf) {
        state.sourceType = "file";
        state.sourceKey = file.name;
        state.sourceName = file.name.replace(/\.(wav|mp3|m4a|aif|aiff)$/i, "");
        state.sourcePath = file.name;
        state.source = buf;
        var exists = false;
        for (var fi = 0; fi < state.userFiles.length; fi++) {
          if ((state.userFiles[fi].path || state.userFiles[fi].name) === file.name) {
            state.userFiles[fi]._buffer = buf;
            exists = true;
            break;
          }
        }
        if (!exists) {
          state.userFiles.push({ name: file.name, path: file.name, _buffer: buf });
        }
        state.params.trimStart = 0;
        state.params.trimEnd = 0;
        syncControlsFromState();
        audition(state.playWithAnim);
      }).catch(function (e) {
        toast("Could not decode audio: " + (e && e.message ? e.message : e), true);
      });
    };
    reader.readAsArrayBuffer(file);
  }

  function addToTimeline() {
    if (!TM.sfx) return;
    if (!TM.host || typeof TM.host.callHost !== "function") {
      toast("Open inside Premiere Pro or After Effects to place audio.", true);
      return;
    }
    var hits = getHits(false);
    var name = state.sourceName || state.sourceKey || "SFX";
    TM.host.callHost("tmListSFX", {}, function (list) {
      if (!list || !list.ok || !list.folder) {
        toast((list && list.message) || "Could not locate Documents/TextMotion/SFX folder.", true);
        return;
      }
      TM.sfx.render(state.source, state.params, hits).then(function (buf) {
        var wavBytes = TM.sfx.toWav(buf);
        var wavPath = TM.sfx.saveWav(list.folder, name, wavBytes);
        TM.host.callHost("tmPlaceSFX", {
          path: wavPath,
          name: name,
          duration: buf.duration,
          anchor: state.anchor,
          offset: state.offset
        }, function (res) {
          toast(res && res.ok ? "Sound added on " + (res.track || "timeline") : (res && res.message) || "Sound failed", !(res && res.ok));
        });
      }).catch(function (e) {
        toast("Sound failed: " + (e && e.message ? e.message : e), true);
      });
    });
  }

  function sliderRow(id, label, min, max, step, val, valId) {
    var pct = Math.max(0, Math.min(100, ((Number(val) - min) / Math.max(0.0001, max - min)) * 100));
    var bipolar = min < 0 && max > 0 ? " is-bipolar" : "";
    return (
      '<div class="tm-bar-row tm-sfx-bar-row">' +
      '  <label class="tm-bar-label" for="' + id + '">' + label + "</label>" +
      '  <div class="tm-bar-track-wrap' + bipolar + '">' +
      '    <div class="tm-bar-fill" id="' + id + '-fill" style="width:' + pct.toFixed(1) + '%"></div>' +
      '    <div class="tm-bar-thumb" id="' + id + '-thumb" style="left:calc(' + pct.toFixed(1) + '% - 1.5px)"></div>' +
      '    <input type="range" class="tm-bar-range tm-sfx-range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" />' +
      "  </div>" +
      '  <span class="tm-sfx-val" id="' + valId + '"></span>' +
      "</div>"
    );
  }

  function buildHTML() {
    var soundMeta = getSoundTriggerMeta();
    var trigLbl = findOptionLabel(TRIGGER_OPTIONS, state.trigger, "Once");
    var anchorLbl = findOptionLabel(ANCHOR_OPTIONS, state.anchor, "Playhead");

    return (
      '<div class="tm-sfx-studio">' +
      '  <div class="tm-settings-card tm-sfx-card">' +
      '    <div class="tm-sfx-sound-row">' +
      '      <button type="button" class="tm-dd-trigger tm-sfx-dd-trigger" id="tm-sfx-sound-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="tm-sfx-sound-menu" title="' + escapeHtml(soundMeta.title) + '">' +
      '        <span class="tm-dd-val">' + escapeHtml(soundMeta.label) + "</span>" +
               CHEVRON_SVG +
      "      </button>" +
      '      <button type="button" class="tm-btn tm-sfx-import-file-btn" id="tm-sfx-browse-btn" title="Import audio file" aria-label="Import audio file">Import</button>' +
      '      <input type="file" id="tm-sfx-file-input" accept="audio/*,.wav,.mp3,.m4a,.aif,.aiff" hidden />' +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-sfx-wave-wrap">' +
      '    <div class="tm-sfx-wave-hd">' +
      '      <span class="tm-sfx-wave-title">Waveform</span>' +
      '      <span class="tm-sfx-dur-badge" id="tm-sfx-dur-meta">0ms</span>' +
      "    </div>" +
      '    <canvas id="tm-sfx-wave" class="tm-sfx-wave" width="316" height="56" title="Drag left or right edge to trim" aria-label="Sound waveform trim preview"></canvas>' +
      '    <div class="tm-sfx-transport">' +
      '      <button type="button" class="tm-btn tm-sfx-play-btn" id="tm-sfx-play-btn" aria-label="Preview sound" title="Preview sound">&#9654; Preview</button>' +
      '      <label class="tm-sfx-check" title="Play sound synchronized with animation preview"><input type="checkbox" id="tm-sfx-play-anim" checked aria-label="Play sound with animation preview" /> <span>Sync animation</span></label>' +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-settings-card tm-sfx-card">' +
      '    <div class="tm-sfx-controls">' +
             sliderRow("tm-sfx-gain", "Volume", -24, 6, 0.5, state.params.gainDb, "tm-sfx-val-gain") +
             sliderRow("tm-sfx-pan", "Pan", -1, 1, 0.05, state.params.pan, "tm-sfx-val-pan") +
             sliderRow("tm-sfx-speed", "Speed", 0.5, 2, 0.05, state.params.speed, "tm-sfx-val-speed") +
             sliderRow("tm-sfx-pitch", "Pitch", -12, 12, 1, Math.round(Number(state.params.pitchSemitones) || 0), "tm-sfx-val-pitch") +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-toggle-card' + (advOpen ? " open" : "") + '" id="tm-sfx-advanced-card">' +
      '    <div class="tm-toggle-card-hd">' +
      '      <button type="button" class="tm-toggle-card-trigger" id="tm-sfx-advanced-toggle" aria-expanded="' + (advOpen ? "true" : "false") + '" aria-controls="tm-sfx-advanced-body">' +
      '        <span>Advanced</span>' +
      '        <span class="tm-toggle-card-right"><span class="tm-row-meta">Fades · EQ · Reverb</span><span class="tm-chevron-glyph" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3l3 3-3 3"/></svg></span></span>' +
      "      </button>" +
      "    </div>" +
      '    <div class="tm-toggle-card-body tm-sfx-controls" id="tm-sfx-advanced-body"' + (advOpen ? "" : " hidden") + ">" +
             sliderRow("tm-sfx-fadein", "Fade in", 0, 0.5, 0.005, state.params.fadeIn, "tm-sfx-val-fadein") +
             sliderRow("tm-sfx-fadeout", "Fade out", 0, 1, 0.01, state.params.fadeOut, "tm-sfx-val-fadeout") +
             sliderRow("tm-sfx-hp", "Low cut", 20, 4000, 10, state.params.highPass, "tm-sfx-val-hp") +
             sliderRow("tm-sfx-lp", "High cut", 500, 20000, 100, state.params.lowPass, "tm-sfx-val-lp") +
             sliderRow("tm-sfx-reverb", "Reverb", 0, 100, 1, Math.round(state.params.reverb * 100), "tm-sfx-val-reverb") +
      '      <div class="tm-sfx-toggles-row">' +
      '        <label class="tm-sfx-check"><input type="checkbox" id="tm-sfx-reverse" /> <span>Reverse</span></label>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-settings-card tm-sfx-card">' +
      '    <div class="tm-sfx-controls">' +
      '      <div class="tm-bar-row tm-sfx-dd-row">' +
      '        <label class="tm-bar-label" for="tm-sfx-trigger-trigger">Trigger</label>' +
      '        <button type="button" class="tm-dd-trigger tm-sfx-dd-trigger tm-sfx-dd-span" id="tm-sfx-trigger-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="tm-sfx-trigger-menu" title="Trigger: ' + escapeHtml(trigLbl) + '">' +
      '          <span class="tm-dd-val">' + escapeHtml(trigLbl) + "</span>" +
                 CHEVRON_SVG +
      "        </button>" +
      "      </div>" +
      '      <div class="tm-bar-row tm-sfx-dd-row">' +
      '        <label class="tm-bar-label" for="tm-sfx-anchor-trigger">Timing</label>' +
      '        <button type="button" class="tm-dd-trigger tm-sfx-dd-trigger tm-sfx-dd-span" id="tm-sfx-anchor-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="tm-sfx-anchor-menu" title="Timing: ' + escapeHtml(anchorLbl) + '">' +
      '          <span class="tm-dd-val">' + escapeHtml(anchorLbl) + "</span>" +
                 CHEVRON_SVG +
      "        </button>" +
      "      </div>" +
             sliderRow("tm-sfx-offset", "Offset", -2, 2, 0.05, state.offset, "tm-sfx-val-offset") +
      '      <div class="tm-sfx-toggles-row tm-sfx-link-row">' +
      '        <label class="tm-sfx-check" title="Automatically switch sound when selecting a linked animation preset"><input type="checkbox" id="tm-sfx-link-preset" aria-label="Link sound to selected animation preset" /> <span>Link to preset</span></label>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="tm-sfx-actions">' +
      '    <button type="button" class="tm-btn tm-sfx-act-btn" id="tm-sfx-reset-btn">Reset</button>' +
      '    <button type="button" class="tm-btn tm-sfx-act-btn" id="tm-sfx-save-preset-btn" aria-label="Save sound preset">Save</button>' +
      '    <button type="button" class="tm-btn primary tm-sfx-add-btn" id="tm-sfx-add-btn">Add sound</button>' +
      "  </div>" +
      '  <div class="tm-settings-card tm-sfx-card tm-sfx-presets-bar">' +
      '    <div class="tm-sfx-head">' +
      '      <span class="tm-sfx-section-lbl">Saved presets</span>' +
      '      <div class="tm-sfx-preset-io">' +
      '        <button type="button" class="tm-btn tm-sfx-io-btn" id="tm-sfx-export-btn">Export</button>' +
      '        <button type="button" class="tm-btn tm-sfx-io-btn" id="tm-sfx-import-btn">Import</button>' +
      '        <input type="file" id="tm-sfx-import-input" accept="application/json,.json" hidden />' +
      "      </div>" +
      "    </div>" +
      '    <div class="tm-sfx-saved-list" id="tm-sfx-saved-list"></div>' +
      "  </div>" +
      "</div>"
    );
  }

  function bindEvents() {
    if (!mountedRoot) return;
    var soundTrig = mountedRoot.querySelector("#tm-sfx-sound-trigger");
    if (soundTrig) {
      soundTrig.addEventListener("click", function () {
        var curVal = getSoundTriggerMeta().value;
        openSfxMenu(soundTrig, "tm-sfx-sound-menu", buildSoundGroups(), curVal, function (item) {
          if (item.kind === "synth") {
            state.sourceType = "synth";
            state.sourceKey = item.key;
            state.sourceName = item.label;
            state.source = item.key;
            state.sourcePath = "";
            state.params.trimStart = 0;
            state.params.trimEnd = 0;
            syncControlsFromState();
            audition(state.playWithAnim);
          } else if (item.buffer) {
            state.sourceType = "file";
            state.sourceKey = item.key;
            state.sourceName = item.label;
            state.sourcePath = item.path || item.key;
            state.source = item.buffer;
            state.params.trimStart = 0;
            state.params.trimEnd = 0;
            syncControlsFromState();
            audition(state.playWithAnim);
          } else {
            loadCustomFilePath(item.path, item.key);
          }
        });
      });
    }

    var advCard = mountedRoot.querySelector("#tm-sfx-advanced-card");
    var advToggle = mountedRoot.querySelector("#tm-sfx-advanced-toggle");
    var advBody = mountedRoot.querySelector("#tm-sfx-advanced-body");
    if (advToggle && advBody && advCard) {
      advToggle.addEventListener("click", function () {
        advOpen = !advOpen;
        advBody.hidden = !advOpen;
        advToggle.setAttribute("aria-expanded", advOpen ? "true" : "false");
        advCard.classList.toggle("open", advOpen);
        if (advOpen) updateValueLabels();
      });
    }

    var browseBtn = mountedRoot.querySelector("#tm-sfx-browse-btn");
    var fileInp = mountedRoot.querySelector("#tm-sfx-file-input");
    if (browseBtn && fileInp) {
      browseBtn.addEventListener("click", function () {
        fileInp.value = "";
        fileInp.click();
      });
      fileInp.addEventListener("change", function () {
        if (fileInp.files && fileInp.files[0]) {
          loadBrowserFile(fileInp.files[0]);
        }
      });
    }

    var playBtn = mountedRoot.querySelector("#tm-sfx-play-btn");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        audition(state.playWithAnim);
      });
    }
    var pwa = mountedRoot.querySelector("#tm-sfx-play-anim");
    if (pwa) {
      pwa.addEventListener("change", function () {
        state.playWithAnim = !!pwa.checked;
      });
    }

    var bindSlider = function (id, key, scale, onDone) {
      var el = mountedRoot.querySelector("#" + id);
      if (!el) return;
      el.addEventListener("input", function () {
        var v = Number(el.value) * (scale || 1);
        if (key === "offset") state.offset = v;
        else state.params[key] = v;
        updateValueLabels();
        drawWaveform();
      });
      el.addEventListener("change", function () {
        if (typeof onDone === "function") onDone();
      });
    };
    bindSlider("tm-sfx-gain", "gainDb", 1, function () { audition(false); });
    bindSlider("tm-sfx-pan", "pan", 1, function () { audition(false); });
    bindSlider("tm-sfx-speed", "speed", 1, function () { audition(false); });
    bindSlider("tm-sfx-pitch", "pitchSemitones", 1, function () { audition(false); });
    bindSlider("tm-sfx-fadein", "fadeIn", 1, function () { audition(false); });
    bindSlider("tm-sfx-fadeout", "fadeOut", 1, function () { audition(false); });
    bindSlider("tm-sfx-hp", "highPass", 1, function () { audition(false); });
    bindSlider("tm-sfx-lp", "lowPass", 1, function () { audition(false); });
    bindSlider("tm-sfx-reverb", "reverb", 0.01, function () { audition(false); });
    bindSlider("tm-sfx-offset", "offset", 1);

    var revEl = mountedRoot.querySelector("#tm-sfx-reverse");
    if (revEl) {
      revEl.addEventListener("change", function () {
        state.params.reverse = !!revEl.checked;
        drawWaveform();
        audition(false);
      });
    }
    var linkEl = mountedRoot.querySelector("#tm-sfx-link-preset");
    if (linkEl) {
      linkEl.addEventListener("change", function () {
        state.linkPreset = !!linkEl.checked;
        writeLinkEnabled(state.linkPreset);
      });
    }

    var trigSel = mountedRoot.querySelector("#tm-sfx-trigger-trigger");
    if (trigSel) {
      trigSel.addEventListener("click", function () {
        var opts = TRIGGER_OPTIONS.map(function (o) { return { value: o.value, label: o.label, title: o.label }; });
        openSfxMenu(trigSel, "tm-sfx-trigger-menu", [{ items: opts }], state.trigger, function (item) {
          state.trigger = item.value || "once";
          syncControlsFromState();
          if (state.trigger === "markers") {
            syncMarkersThen(function (ok) {
              if (ok) audition(state.playWithAnim);
            });
          } else {
            audition(state.playWithAnim);
          }
        });
      });
    }
    var ancSel = mountedRoot.querySelector("#tm-sfx-anchor-trigger");
    if (ancSel) {
      ancSel.addEventListener("click", function () {
        var opts = ANCHOR_OPTIONS.map(function (o) { return { value: o.value, label: o.label, title: o.label }; });
        openSfxMenu(ancSel, "tm-sfx-anchor-menu", [{ items: opts }], state.anchor, function (item) {
          state.anchor = item.value || "playhead";
          syncControlsFromState();
        });
      });
    }

    // Waveform drag-to-trim
    var wave = mountedRoot.querySelector("#tm-sfx-wave");
    if (wave) {
      var updateTrim = function (clientX) {
        var rect = wave.getBoundingClientRect ? wave.getBoundingClientRect() : null;
        if (!rect || !rect.width || !TM.sfx) return;
        var dur = Math.max(0.02, TM.sfx.getDuration(state.source));
        var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        var sec = ratio * dur;
        if (dragSide === "start") {
          state.params.trimStart = Math.max(0, Math.min(dur - state.params.trimEnd - 0.02, sec));
        } else if (dragSide === "end") {
          state.params.trimEnd = Math.max(0, Math.min(dur - state.params.trimStart - 0.02, dur - sec));
        }
        updateValueLabels();
        drawWaveform();
      };
      wave.addEventListener("pointerdown", function (ev) {
        var rect = wave.getBoundingClientRect ? wave.getBoundingClientRect() : null;
        if (!rect || !rect.width || !TM.sfx) return;
        var dur = Math.max(0.02, TM.sfx.getDuration(state.source));
        var ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        var startR = state.params.trimStart / dur;
        var endR = 1 - state.params.trimEnd / dur;
        dragSide = Math.abs(ratio - startR) <= Math.abs(ratio - endR) ? "start" : "end";
        if (wave.setPointerCapture && ev.pointerId !== undefined) {
          try { wave.setPointerCapture(ev.pointerId); } catch (eCap) {}
        }
        updateTrim(ev.clientX);
      });
      wave.addEventListener("pointermove", function (ev) {
        if (!dragSide) return;
        updateTrim(ev.clientX);
      });
      var endDrag = function () {
        if (!dragSide) return;
        dragSide = null;
        audition(false);
      };
      wave.addEventListener("pointerup", endDrag);
      wave.addEventListener("pointercancel", endDrag);
    }

    var resetBtn = mountedRoot.querySelector("#tm-sfx-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.params = cloneDefaults();
        state.trigger = "once";
        state.anchor = "playhead";
        state.offset = 0;
        syncControlsFromState();
        toast("Sound parameters reset.", false);
      });
    }

    var saveBtn = mountedRoot.querySelector("#tm-sfx-save-preset-btn");
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        var defaultName = state.sourceName + " preset";
        var nm = typeof global.prompt === "function" ? global.prompt("Sound preset name:", defaultName) : defaultName;
        if (!nm) return;
        var list = loadSavedPresets();
        list.push({
          name: String(nm).trim().slice(0, 48),
          source: state.sourceType === "synth" ? state.sourceKey : "pop",
          params: cloneObj(state.params),
          trigger: state.trigger,
          anchor: state.anchor,
          offset: state.offset
        });
        savePresetsList(list);
        renderSavedPresetsList();
        toast("Saved sound preset: " + nm, false);
      });
    }

    var expBtn = mountedRoot.querySelector("#tm-sfx-export-btn");
    if (expBtn) {
      expBtn.addEventListener("click", function () {
        var json = JSON.stringify(loadSavedPresets(), null, 2);
        if (typeof Blob === "function" && global.URL && global.URL.createObjectURL) {
          var url = global.URL.createObjectURL(new Blob([json], { type: "application/json" }));
          var a = document.createElement("a");
          a.href = url;
          a.download = "tyvani-sfx-presets.json";
          a.click();
          global.setTimeout(function () { global.URL.revokeObjectURL(url); }, 1000);
        }
        toast("Exported sound presets.", false);
      });
    }

    var impBtn = mountedRoot.querySelector("#tm-sfx-import-btn");
    var impInp = mountedRoot.querySelector("#tm-sfx-import-input");
    if (impBtn && impInp) {
      impBtn.addEventListener("click", function () {
        impInp.value = "";
        impInp.click();
      });
      impInp.addEventListener("change", function () {
        var f = impInp.files && impInp.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try {
            var parsed = JSON.parse(String(r.result || "[]"));
            if (!Array.isArray(parsed)) throw new Error("Expected JSON array.");
            var clean = parsed.filter(function (x) { return x && typeof x === "object" && x.name; });
            savePresetsList(loadSavedPresets().concat(clean));
            renderSavedPresetsList();
            toast("Imported " + clean.length + " sound preset(s).", false);
          } catch (e) {
            toast("Invalid preset JSON: " + (e && e.message ? e.message : e), true);
          }
        };
        r.readAsText(f);
      });
    }

    var addBtn = mountedRoot.querySelector("#tm-sfx-add-btn");
    if (addBtn) {
      addBtn.addEventListener("click", addToTimeline);
    }
  }

  TM.ui = TM.ui || {};
  TM.ui.sfx = {
    mount: function (container, callbacks) {
      if (!container) return;
      closeSfxMenu(false);
      mountedRoot = container;
      callbacksRef = callbacks || callbacksRef || {};
      mountedRoot.innerHTML = buildHTML();
      bindEvents();
      syncControlsFromState();
      renderSavedPresetsList();
      if (!filesLoadedOnce) {
        filesLoadedOnce = true;
        refreshFiles();
      } else {
        renderUserFiles();
      }
    },
    refreshFiles: refreshFiles,
    onPresetSelected: function (presetId) {
      if (!state.linkPreset || !TM.sfx || !TM.sfx.PRESET_SOUND_LINKS) return false;
      var mapped = TM.sfx.PRESET_SOUND_LINKS[presetId];
      if (!mapped || !TM.sfx.SYNTH[mapped]) return false;
      state.sourceType = "synth";
      state.sourceKey = mapped;
      state.sourceName = TM.sfx.SYNTH[mapped].label || mapped;
      state.source = mapped;
      state.sourcePath = "";
      state.params.trimStart = 0;
      state.params.trimEnd = 0;
      if (mountedRoot) syncControlsFromState();
      return true;
    },
    audition: audition,
    getState: function () { return state; }
  };
})(typeof window !== "undefined" ? window : globalThis);
