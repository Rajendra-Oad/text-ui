(function () {
  "use strict";

  // Switch embedded real-panel dock width (360 / 380 / 440)
  var frameShell = document.getElementById("live-frame-shell");
  var widthSeg = document.getElementById("frame-width-seg");
  if (widthSeg && frameShell) {
    widthSeg.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn) return;
      var w = Number(btn.getAttribute("data-width")) || 380;
      frameShell.style.width = w + "px";
      widthSeg.querySelectorAll("button").forEach(function (b) {
        var act = b === btn;
        b.classList.toggle("active", act);
        b.setAttribute("aria-pressed", act ? "true" : "false");
      });
    });
  }

  // Update badge preview switcher
  var BADGE_PREVIEWS = {
    bugfix: { cls: "is-bugfix", label: "BUG FIX", diff: "v1.0.2 \u2192 v1.0.3", sum: "Fixes slider responsiveness and trims changelog noise in release notes.", cta: "Update Now" },
    feature: { cls: "is-feature", label: "FEATURE", diff: "v1.0.3 \u2192 v1.1.0", sum: "Adds new bounce presets, 0.6x/1x/1.5x speed pills, and live auto-updates.", cta: "Update Now" },
    version: { cls: "is-version", label: "MAJOR", diff: "v1.1.0 \u2192 v2.0.0", sum: "Major engine upgrade with refreshed presets and faster timeline writes.", cta: "Update Now" },
    native: { cls: "is-native", label: "NATIVE", diff: "v1.0.3 \u2192 v1.0.4", sum: "Includes updated TextMotionNative.aex binary — download and restart host.", cta: "Download Release" },
  };
  var badgeList = document.getElementById("updater-badge-list");
  if (badgeList) {
    badgeList.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      var info = BADGE_PREVIEWS[b.getAttribute("data-type")];
      if (!info) return;
      badgeList.querySelectorAll(".upd-badge").forEach(function (el) {
        el.classList.toggle("active", el === b);
      });
      var bp = document.getElementById("bp-badge");
      bp.className = "upd-badge " + info.cls;
      bp.textContent = info.label;
      document.getElementById("bp-diff").textContent = info.diff;
      document.getElementById("bp-sum").textContent = info.sum;
      document.getElementById("bp-cta").textContent = info.cta;
    });
  }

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
  function closeLb() { if (lb) lb.hidden = true; }
  document.querySelectorAll(".shot-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      lbImg.src = btn.getAttribute("data-shot");
      lbImg.alt = btn.getAttribute("data-caption");
      lbCap.textContent = btn.getAttribute("data-caption");
      lb.hidden = false;
    });
  });
  var lbClose = document.getElementById("lightbox-close");
  var lbBack = document.getElementById("lightbox-backdrop");
  if (lbClose) lbClose.addEventListener("click", closeLb);
  if (lbBack) lbBack.addEventListener("click", closeLb);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && lb && !lb.hidden) closeLb();
  });

  // Live latest release badge (silent offline fallback)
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
})();
