(function () {
  "use strict";

  var REDUCED_MOTION =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    rawText: "Go big now",
    preset: "fade-up",
    unit: "word",
    speed: 1,
    ease: "smooth",
    duration: 0.65,
    stagger: 0.06,
    order: "first",
    textCase: "original",
    bold: true,
    italic: false,
    underline: false,
    strike: false,
    color: "#FFFFFF",
    stroke: false,
    shadow: false,
    lineHeight: 1.2,
    letterGap: 0,
    align: "center",
    posX: 0,
    posY: 0,
    playing: !REDUCED_MOTION,
    progress: REDUCED_MOTION ? 1 : 0,
  };

  var EASE = {
    linear: function (t) { return t; },
    smooth: function (t) { return 1 - Math.pow(1 - t, 3); },
    overshoot: function (t) {
      var c1 = 1.70158;
      var c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    spring: function (t) {
      if (t === 0 || t === 1) return t;
      return 1 - Math.exp(-6.5 * t) * Math.cos(10.5 * t);
    },
    bounce: function (t) {
      var n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
  };

  var textLayer = document.getElementById("demo-text-layer");
  var progressEl = document.getElementById("demo-progress");
  var progressBar = document.getElementById("demo-progress-bar");
  var playBtn = document.getElementById("demo-play-btn");
  var toastEl = document.getElementById("demo-toast");
  var unitNodes = [];
  var rafId = 0;
  var lastTs = 0;
  var toastTimer = 0;

  function formatCase(text, mode) {
    var s = String(text || "");
    if (mode === "uppercase") return s.toUpperCase();
    if (mode === "lowercase") return s.toLowerCase();
    if (mode === "title") {
      return s.replace(/\S+/g, function (w) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      });
    }
    if (mode === "sentence") {
      var lo = s.toLowerCase();
      return lo.replace(/(^|[.!?\n]\s*)([a-z])/g, function (_, p, c) {
        return p + c.toUpperCase();
      });
    }
    return s;
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.hidden = true;
    }, 2600);
  }

  function totalCycleDuration() {
    var count = Math.max(1, unitNodes.length);
    var activeLen = state.duration + (count - 1) * state.stagger;
    return Math.max(0.9, activeLen / Math.max(0.3, state.speed) + 0.7);
  }

  function buildUnits() {
    if (!textLayer) return;
    var formatted = formatCase(state.rawText || "Go big now", state.textCase);
    textLayer.innerHTML = "";
    unitNodes = [];

    textLayer.style.fontWeight = state.bold ? "700" : "400";
    textLayer.style.fontStyle = state.italic ? "italic" : "normal";
    var dec = [];
    if (state.underline) dec.push("underline");
    if (state.strike) dec.push("line-through");
    textLayer.style.textDecoration = dec.join(" ") || "none";
    textLayer.style.color = state.color;
    textLayer.style.webkitTextStroke = state.stroke ? "1.5px #1d64d8" : "0px transparent";
    textLayer.style.paintOrder = "stroke fill";
    textLayer.style.textShadow = state.shadow ? "0 8px 18px rgba(0, 0, 0, 0.85)" : "none";
    textLayer.style.lineHeight = String(state.lineHeight);
    textLayer.style.letterSpacing = state.letterGap + "px";
    textLayer.style.textAlign = state.align;
    textLayer.style.transform = "translate(" + state.posX + "px, " + state.posY + "px)";

    var lines = formatted.split(/\n/);
    if (state.unit === "line") {
      lines.forEach(function (ln) {
        var span = document.createElement("span");
        span.className = "demo-unit demo-line";
        span.textContent = ln;
        textLayer.appendChild(span);
        unitNodes.push(span);
      });
    } else if (state.unit === "word") {
      lines.forEach(function (ln, li) {
        var lineEl = document.createElement("span");
        lineEl.className = "demo-line";
        var words = ln.split(/(\s+)/);
        words.forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) {
            var sp = document.createElement("span");
            sp.className = "demo-space";
            sp.textContent = w;
            lineEl.appendChild(sp);
          } else {
            var u = document.createElement("span");
            u.className = "demo-unit";
            u.textContent = w;
            lineEl.appendChild(u);
            unitNodes.push(u);
          }
        });
        if (li < lines.length - 1) lineEl.appendChild(document.createElement("br"));
        textLayer.appendChild(lineEl);
      });
    } else {
      lines.forEach(function (ln) {
        var lineEl = document.createElement("span");
        lineEl.className = "demo-line";
        for (var i = 0; i < ln.length; i++) {
          var ch = ln[i];
          if (ch === " ") {
            var sp = document.createElement("span");
            sp.className = "demo-space";
            sp.textContent = " ";
            lineEl.appendChild(sp);
          } else {
            var u = document.createElement("span");
            u.className = "demo-unit";
            u.textContent = ch;
            lineEl.appendChild(u);
            unitNodes.push(u);
          }
        }
        textLayer.appendChild(lineEl);
      });
    }
    renderFrame();
  }

  function orderIndex(i, count) {
    if (state.order === "last") return count - 1 - i;
    if (state.order === "center") {
      var mid = (count - 1) / 2;
      return Math.abs(i - mid);
    }
    return i;
  }

  function renderFrame() {
    var count = unitNodes.length;
    var total = totalCycleDuration();
    var elapsed = state.progress * total * state.speed;
    var easeFn = EASE[state.ease] || EASE.smooth;

    for (var i = 0; i < count; i++) {
      var node = unitNodes[i];
      var delay = orderIndex(i, count) * state.stagger;
      var rawP = (elapsed - delay) / Math.max(0.05, state.duration);
      var t = Math.max(0, Math.min(1, rawP));
      var e = easeFn(t);
      var inv = 1 - e;

      var op = Math.max(0, Math.min(1, t * 1.4));
      var tx = 0;
      var ty = 0;
      var sc = 1;
      var blur = 0;

      if (state.preset === "fade-up") {
        ty = inv * 24;
      } else if (state.preset === "pop") {
        sc = 0.55 + e * 0.45;
      } else if (state.preset === "slide") {
        tx = inv * -36;
      } else if (state.preset === "blur-in") {
        blur = Math.max(0, (1 - Math.min(1, e)) * 12);
        sc = 0.94 + Math.min(1.05, e) * 0.06;
      }

      node.style.opacity = String(op.toFixed(3));
      node.style.transform =
        "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + sc.toFixed(3) + ")";
      node.style.filter = blur > 0.1 ? "blur(" + blur.toFixed(1) + "px)" : "none";
    }

    var pct = Math.round(state.progress * 100);
    if (progressBar) progressBar.style.width = pct + "%";
    if (progressEl) progressEl.setAttribute("aria-valuenow", String(pct));
  }

  function syncPlayButton() {
    if (!playBtn) return;
    playBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
    playBtn.setAttribute("aria-label", state.playing ? "Pause preview" : "Play preview");
    playBtn.innerHTML = state.playing
      ? '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.5" y="2.2" width="2.4" height="7.6" rx="0.6"/><rect x="7.1" y="2.2" width="2.4" height="7.6" rx="0.6"/></svg>'
      : '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 2.1l6.8 3.9L3 9.9V2.1z"/></svg>';
  }

  function tick(ts) {
    if (!state.playing) {
      rafId = 0;
      return;
    }
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;
    state.progress += dt / totalCycleDuration();
    if (state.progress >= 1) state.progress = 0;
    renderFrame();
    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    lastTs = 0;
    if (!rafId && state.playing) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function replay() {
    state.progress = 0;
    state.playing = true;
    syncPlayButton();
    renderFrame();
    startLoop();
  }

  function bindGroup(id, attr, onSelect) {
    var root = document.getElementById(id);
    if (!root) return;
    root.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn || !root.contains(btn)) return;
      root.querySelectorAll("button").forEach(function (b) {
        var act = b === btn;
        b.classList.toggle("active", act);
        if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", act ? "true" : "false");
      });
      onSelect(btn.getAttribute(attr), btn);
    });
  }

  // Controls
  document.getElementById("demo-text-input").addEventListener("input", function (ev) {
    state.rawText = ev.target.value;
    buildUnits();
  });

  bindGroup("demo-presets", "data-preset", function (val) {
    state.preset = val;
    replay();
  });
  bindGroup("demo-unit-seg", "data-unit", function (val) {
    state.unit = val;
    buildUnits();
    replay();
  });
  bindGroup("demo-speed-seg", "data-speed", function (val) {
    state.speed = Number(val) || 1;
    replay();
  });
  bindGroup("demo-ease-row", "data-ease", function (val) {
    state.ease = val;
    replay();
  });
  bindGroup("demo-order-seg", "data-order", function (val) {
    state.order = val;
    replay();
  });
  bindGroup("demo-case-seg", "data-case", function (val) {
    state.textCase = val;
    buildUnits();
  });
  bindGroup("demo-align-seg", "data-align", function (val) {
    state.align = val;
    buildUnits();
  });

  document.querySelectorAll(".fmt-pill").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-fmt");
      state[key] = !state[key];
      btn.classList.toggle("active", state[key]);
      btn.setAttribute("aria-pressed", state[key] ? "true" : "false");
      buildUnits();
    });
  });

  var hexInp = document.getElementById("demo-color-hex");
  var colPicker = document.getElementById("demo-color-picker");
  colPicker.addEventListener("input", function () {
    state.color = colPicker.value.toUpperCase();
    hexInp.value = state.color;
    buildUnits();
  });
  hexInp.addEventListener("input", function () {
    if (/^#[0-9a-fA-F]{6}$/.test(hexInp.value.trim())) {
      state.color = hexInp.value.trim().toUpperCase();
      colPicker.value = state.color.toLowerCase();
      buildUnits();
    }
  });

  document.getElementById("demo-stroke").addEventListener("change", function (ev) {
    state.stroke = ev.target.checked;
    buildUnits();
  });
  document.getElementById("demo-shadow").addEventListener("change", function (ev) {
    state.shadow = ev.target.checked;
    buildUnits();
  });

  function bindRange(id, outId, fmt, onChange) {
    var inp = document.getElementById(id);
    var out = document.getElementById(outId);
    inp.addEventListener("input", function () {
      var v = Number(inp.value);
      out.textContent = fmt(v);
      onChange(v);
    });
  }

  bindRange("demo-duration", "demo-duration-out", function (v) { return v.toFixed(2) + "s"; }, function (v) {
    state.duration = v;
    renderFrame();
  });
  bindRange("demo-stagger", "demo-stagger-out", function (v) { return Math.round(v * 1000) + "ms"; }, function (v) {
    state.stagger = v;
    renderFrame();
  });
  bindRange("demo-line-height", "demo-line-height-out", function (v) { return v.toFixed(2).replace(/\.00$/, "") + "x"; }, function (v) {
    state.lineHeight = v;
    buildUnits();
  });
  bindRange("demo-letter-gap", "demo-letter-gap-out", function (v) { return v + "px"; }, function (v) {
    state.letterGap = v;
    buildUnits();
  });

  // 3-tab switcher
  document.querySelectorAll(".cust-tabs button").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var id = tab.getAttribute("data-tab");
      document.querySelectorAll(".cust-tabs button").forEach(function (t) {
        var act = t === tab;
        t.classList.toggle("active", act);
        t.setAttribute("aria-selected", act ? "true" : "false");
      });
      document.querySelectorAll(".cust-pane").forEach(function (p) {
        p.hidden = p.id !== "pane-" + id;
      });
    });
  });

  // 9-point Anchor Grid with roving tabindex & 2D arrow keys
  var posGrid = document.getElementById("demo-pos-grid");
  var posDots = Array.prototype.slice.call(posGrid.querySelectorAll(".pos-dot"));
  function activateDot(dot) {
    posDots.forEach(function (d) {
      var act = d === dot;
      d.classList.toggle("active", act);
      d.setAttribute("aria-pressed", act ? "true" : "false");
      d.setAttribute("tabindex", act ? "0" : "-1");
    });
    state.posX = Number(dot.getAttribute("data-x")) || 0;
    state.posY = Number(dot.getAttribute("data-y")) || 0;
    buildUnits();
  }
  posGrid.addEventListener("click", function (ev) {
    var dot = ev.target.closest(".pos-dot");
    if (dot) activateDot(dot);
  });
  posGrid.addEventListener("keydown", function (ev) {
    var dot = ev.target.closest(".pos-dot");
    if (!dot) return;
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      activateDot(dot);
      return;
    }
    var idx = posDots.indexOf(dot);
    if (idx < 0) return;
    var row = Math.floor(idx / 3);
    var col = idx % 3;
    if (ev.key === "ArrowRight") col = Math.min(2, col + 1);
    else if (ev.key === "ArrowLeft") col = Math.max(0, col - 1);
    else if (ev.key === "ArrowDown") row = Math.min(2, row + 1);
    else if (ev.key === "ArrowUp") row = Math.max(0, row - 1);
    else return;
    ev.preventDefault();
    var next = posDots[row * 3 + col];
    posDots.forEach(function (d) { d.setAttribute("tabindex", d === next ? "0" : "-1"); });
    next.focus();
  });

  // Play / Replay / Scrubbing
  playBtn.addEventListener("click", function () {
    state.playing = !state.playing;
    syncPlayButton();
    if (state.playing) startLoop();
  });
  document.getElementById("demo-replay-btn").addEventListener("click", replay);

  function scrubToClientX(clientX) {
    var rect = progressEl.getBoundingClientRect();
    state.playing = false;
    state.progress = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    syncPlayButton();
    renderFrame();
  }
  var scrubbing = false;
  progressEl.addEventListener("pointerdown", function (ev) {
    scrubbing = true;
    scrubToClientX(ev.clientX);
    if (progressEl.setPointerCapture) progressEl.setPointerCapture(ev.pointerId);
  });
  progressEl.addEventListener("pointermove", function (ev) {
    if (scrubbing) scrubToClientX(ev.clientX);
  });
  window.addEventListener("pointerup", function () { scrubbing = false; });
  progressEl.addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
      ev.preventDefault();
      state.playing = false;
      state.progress = Math.max(0, state.progress - 0.05);
      syncPlayButton();
      renderFrame();
    } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
      ev.preventDefault();
      state.playing = false;
      state.progress = Math.min(1, state.progress + 0.05);
      syncPlayButton();
      renderFrame();
    } else if (ev.key === "Home") {
      ev.preventDefault();
      state.playing = false;
      state.progress = 0;
      syncPlayButton();
      renderFrame();
    } else if (ev.key === "End") {
      ev.preventDefault();
      state.playing = false;
      state.progress = 1;
      syncPlayButton();
      renderFrame();
    }
  });

  // Global shortcuts outside inputs/buttons
  document.addEventListener("keydown", function (ev) {
    var t = ev.target;
    var tag = t && t.tagName ? t.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
    if (ev.key === " ") {
      ev.preventDefault();
      state.playing = !state.playing;
      syncPlayButton();
      if (state.playing) startLoop();
    } else if (String(ev.key).toLowerCase() === "r") {
      ev.preventDefault();
      replay();
    }
  });

  document.getElementById("demo-apply-btn").addEventListener("click", function () {
    showToast('Applied "' + state.preset + '" in demo mode — install inside Premiere / AE to apply to clips.');
  });
  document.getElementById("demo-create-btn").addEventListener("click", function () {
    showToast("Create builds a new animated text layer inside After Effects.");
  });

  // Update badge preview switcher
  var BADGE_PREVIEWS = {
    bugfix: { cls: "is-bugfix", label: "BUG FIX", diff: "v1.0.2 \u2192 v1.0.3", sum: "Fixes slider responsiveness and trims changelog noise in release notes.", cta: "Update Now" },
    feature: { cls: "is-feature", label: "FEATURE", diff: "v1.0.3 \u2192 v1.1.0", sum: "Adds new bounce presets, 0.6x/1x/1.5x speed pills, and live auto-updates.", cta: "Update Now" },
    version: { cls: "is-version", label: "MAJOR", diff: "v1.1.0 \u2192 v2.0.0", sum: "Major engine upgrade with refreshed presets and faster timeline writes.", cta: "Update Now" },
    native: { cls: "is-native", label: "NATIVE", diff: "v1.0.3 \u2192 v1.0.4", sum: "Includes updated TextMotionNative.aex binary — download and restart host.", cta: "Download Release" },
  };
  document.getElementById("updater-badge-list").addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    var info = BADGE_PREVIEWS[b.getAttribute("data-type")];
    if (!info) return;
    document.querySelectorAll("#updater-badge-list .upd-badge").forEach(function (el) {
      el.classList.toggle("active", el === b);
    });
    var bp = document.getElementById("bp-badge");
    bp.className = "upd-badge " + info.cls;
    bp.textContent = info.label;
    document.getElementById("bp-diff").textContent = info.diff;
    document.getElementById("bp-sum").textContent = info.sum;
    document.getElementById("bp-cta").textContent = info.cta;
  });

  // Copy command buttons
  document.querySelectorAll(".copy-btn[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.getAttribute("data-copy"));
      if (!target || !navigator.clipboard) return;
      navigator.clipboard.writeText(target.textContent).then(function () {
        var orig = btn.textContent;
        btn.textContent = "Copied";
        window.setTimeout(function () { btn.textContent = orig; }, 1400);
      }).catch(function () {});
    });
  });

  // Screenshot lightbox
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightbox-img");
  var lbCap = document.getElementById("lightbox-caption");
  function closeLb() { lb.hidden = true; }
  document.querySelectorAll(".shot-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      lbImg.src = btn.getAttribute("data-shot");
      lbImg.alt = btn.getAttribute("data-caption");
      lbCap.textContent = btn.getAttribute("data-caption");
      lb.hidden = false;
    });
  });
  document.getElementById("lightbox-close").addEventListener("click", closeLb);
  document.getElementById("lightbox-backdrop").addEventListener("click", closeLb);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !lb.hidden) closeLb();
  });

  // Live latest release tag badge (silent offline fallback)
  if (typeof window.fetch === "function") {
    window.fetch("https://api.github.com/repos/Rajendra-Oad/text-ui/releases/latest", {
      headers: { Accept: "application/vnd.github+json" },
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (data && data.tag_name) {
        var lv = document.getElementById("live-version");
        var navLink = document.getElementById("nav-release-link");
        if (lv) lv.textContent = data.tag_name;
        if (navLink) navLink.textContent = "Release " + data.tag_name;
      }
    }).catch(function () {});
  }

  buildUnits();
  syncPlayButton();
  startLoop();
})();
