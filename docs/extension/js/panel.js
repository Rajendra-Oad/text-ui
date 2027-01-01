(function (global) {
  "use strict";

  var TM = (global.TM = global.TM || {});

  function el(tagId) {
    return document.getElementById(tagId);
  }

  var toastTimer = null;
  function showToast(msg, isErr) {
    var box = el("tm-toast");
    if (!box) return;
    box.textContent = msg;
    box.className = "tm-toast" + (isErr ? " err" : "");
    box.hidden = false;
    if (toastTimer) global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () {
      box.hidden = true;
    }, 3800);
  }

  var mountedTabs = {
    animations: false,
    effects: false,
    plugins: false,
    presets: false,
  };
  var lastBridgeInfo = {
    host: "BROWSER",
    loaded: false,
    error: "",
    cepActive: false,
  };
  var lastHostText = "";
  var isConnectingHost = false;
  var globalShortcutsBound = false;

  function bindGlobalShortcuts() {
    if (globalShortcutsBound || !document.addEventListener) return;
    globalShortcutsBound = true;
    document.addEventListener("keydown", function (ev) {
      if (!ev || ev.isComposing) return;
      var tg = ev.target || document.activeElement;
      var tag = tg && tg.tagName ? tg.tagName.toUpperCase() : "";
      var inpType =
        tag === "INPUT" && tg.type ? String(tg.type).toLowerCase() : "";
      var isTextEntry =
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (tg && tg.isContentEditable) ||
        (tag === "INPUT" &&
          inpType !== "range" &&
          inpType !== "checkbox" &&
          inpType !== "radio" &&
          inpType !== "button" &&
          inpType !== "submit" &&
          inpType !== "color" &&
          inpType !== "file");

      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !isTextEntry) {
        var modKey = String(ev.key || "").toLowerCase();
        if (modKey === "z" && !ev.shiftKey) {
          if (
            TM.ui &&
            TM.ui.animations &&
            typeof TM.ui.animations.undo === "function"
          ) {
            ev.preventDefault();
            TM.ui.animations.undo();
          }
          return;
        }
        if (modKey === "y" || (modKey === "z" && ev.shiftKey)) {
          if (
            TM.ui &&
            TM.ui.animations &&
            typeof TM.ui.animations.redo === "function"
          ) {
            ev.preventDefault();
            TM.ui.animations.redo();
          }
          return;
        }
      }

      if (ev.ctrlKey || ev.metaKey || ev.altKey || isTextEntry) return;

      var isInteractive =
        tag === "BUTTON" ||
        tag === "A" ||
        (tag === "INPUT" &&
          (inpType === "checkbox" ||
            inpType === "radio" ||
            inpType === "button" ||
            inpType === "submit")) ||
        (tg &&
          tg.getAttribute &&
          tg.getAttribute("role") === "button");

      if (ev.key === " " || ev.code === "Space") {
        if (isInteractive) return;
        ev.preventDefault();
        if (TM.preview && typeof TM.preview.togglePlay === "function") {
          TM.preview.togglePlay();
        }
      } else if (String(ev.key || "").toLowerCase() === "r") {
        ev.preventDefault();
        if (TM.preview && typeof TM.preview.replay === "function") {
          TM.preview.replay();
        }
      }
    });
  }

  function inspectActiveClip() {
    var hostId = TM.host.getHostId();
    var fn = hostId === "AEFT" ? "ae_inspectLayer" : "tmInspectClip";
    TM.host.callHost(fn, {}, function (res) {
      TM.selection.setInspectedClip(res);
      TM.diagnostics.log("Inspect " + hostId, res);
      if (mountedTabs.effects && TM.ui.effects.refreshStack) {
        TM.ui.effects.refreshStack({
          onInspect: inspectActiveClip,
          onClearAnimation: clearClipKeys,
        });
      }
      if (!res.ok) showToast(res.message || "Inspect failed", true);
      else showToast("Inspected active clip/layer.");
    });
  }

  var CLEAR_CONFIRM_MS = 4000;
  var clearConfirmState = {
    btn: null,
    timer: null,
    armedUntil: 0,
    clipKey: "",
    origText: "",
    origTitle: "",
    origAria: null,
  };

  function resetClearConfirm() {
    if (clearConfirmState.timer) {
      global.clearTimeout(clearConfirmState.timer);
      clearConfirmState.timer = null;
    }
    var btn = clearConfirmState.btn;
    if (btn) {
      btn.textContent = clearConfirmState.origText || "Remove";
      if (clearConfirmState.origTitle) btn.title = clearConfirmState.origTitle;
      if (btn.setAttribute && btn.removeAttribute) {
        if (clearConfirmState.origAria !== null) {
          btn.setAttribute("aria-label", clearConfirmState.origAria);
        } else {
          btn.removeAttribute("aria-label");
        }
        btn.removeAttribute("data-confirming");
      }
      if (btn.classList) btn.classList.remove("is-confirming");
    }
    clearConfirmState.btn = null;
    clearConfirmState.armedUntil = 0;
    clearConfirmState.clipKey = "";
    clearConfirmState.origText = "";
    clearConfirmState.origTitle = "";
    clearConfirmState.origAria = null;
  }

  function resolveClearBtn(evOrBtn) {
    if (evOrBtn && evOrBtn.currentTarget) return evOrBtn.currentTarget;
    if (evOrBtn && evOrBtn.tagName) return evOrBtn;
    return el("tm-btn-remove-anim");
  }

  function clearClipKeys(evOrBtn) {
    var btn = resolveClearBtn(evOrBtn);
    var now = Date.now();
    var isArmed =
      clearConfirmState.armedUntil > now &&
      (!btn || clearConfirmState.btn === btn) &&
      (!btn || typeof btn.getAttribute !== "function" || btn.getAttribute("data-confirming") === "1");

    if (!isArmed) {
      resetClearConfirm();
      clearConfirmState.btn = btn || null;
      clearConfirmState.armedUntil = now + CLEAR_CONFIRM_MS;
      clearConfirmState.clipKey =
        TM.selection && TM.selection.getState
          ? String((TM.selection.getState() || {}).clipName || "")
          : "";
      if (btn) {
        clearConfirmState.origText = btn.textContent || "Remove";
        clearConfirmState.origTitle = btn.title || "";
        clearConfirmState.origAria =
          typeof btn.getAttribute === "function"
            ? btn.getAttribute("aria-label")
            : null;
        btn.textContent = "Confirm?";
        btn.title = "Click again within 4s to remove animation keyframes and effects";
        if (btn.setAttribute) {
          btn.setAttribute(
            "aria-label",
            "Confirm removing animation keyframes and effects",
          );
          btn.setAttribute("data-confirming", "1");
        }
        if (btn.classList) btn.classList.add("is-confirming");
      }
      clearConfirmState.timer = global.setTimeout(
        resetClearConfirm,
        CLEAR_CONFIRM_MS,
      );
      showToast(
        "Click " + (btn ? "Confirm?" : "Remove") + " again within 4s to remove animation.",
        false,
      );
      return;
    }

    resetClearConfirm();
    TM.host.callHost("tmClearAnimation", {}, function (res) {
      if (res && res.ok) {
        var fxN = (res.effectsRemoved || 0) + (res.effectsCleared || 0);
        var propN = res.propertiesCleared || 0;
        var extra = (res.animatorsRemoved || 0) + (res.masksRemoved || 0);
        var msg = "Removed animation (" + fxN + " effect(s), " + propN + " prop(s)";
        if (extra > 0) msg += ", " + extra + " animator/mask(s)";
        msg += ").";
        showToast(msg, false);
        refreshHostState();
      } else {
        showToast((res && res.message) || "Remove animation failed", true);
      }
    });
  }

  function pullTextFromClip() {
    var hostId = TM.host.getHostId();
    var selFn = hostId === "AEFT" ? "ae_readComp" : "tmGetSelection";
    TM.host.callHost(selFn, undefined, function (selRes) {
      if (selRes && selRes.offline) {
        showToast(
          "Open inside Premiere Pro or After Effects to pull clip text.",
          false,
        );
        return;
      }
      if (!selRes || !selRes.ok) {
        showToast((selRes && selRes.message) || "No text clip selected.", true);
        return;
      }
      var extracted =
        hostId === "AEFT"
          ? selRes.sourceText || ""
          : selRes.text && selRes.text.readable
            ? selRes.text.text
            : "";
      if (!extracted) {
        showToast("Selected clip has no readable Source Text.", true);
        return;
      }
      lastHostText = extracted;
      var txtInp = el("tm-preview-text");
      if (txtInp) {
        txtInp.value = extracted;
        try {
          global.localStorage.setItem("tmPreviewText", extracted);
        } catch (eS) {}
      }
      TM.preview.setText(extracted);
      if (TM.ui && TM.ui.animations && TM.ui.animations.syncCardText) {
        TM.ui.animations.syncCardText(extracted);
      }
      showToast("Loaded text from selected clip.");
    });
  }

  var lastRuntimeInfo = null;
  var lastAutoSelSig = "";
  var autoPollInFlight = false;
  var autoPollTimer = null;

  function applySelectionSnapshot(rt, selRes) {
    TM.selection.updateFromHost(rt, selRes);
    TM.diagnostics.updateStatus(lastBridgeInfo, rt, TM.selection.getState());
    var st = TM.selection.getState();
    var txtInp = el("tm-preview-text");
    var userEditing = txtInp && document.activeElement === txtInp;
    if (!userEditing && st.sourceText && st.sourceText !== lastHostText) {
      lastHostText = st.sourceText;
      if (txtInp) {
        txtInp.value = st.sourceText;
        TM.preview.setText(st.sourceText);
        if (TM.ui && TM.ui.animations && TM.ui.animations.syncCardText) {
          TM.ui.animations.syncCardText(st.sourceText);
        }
      }
    }
  }

  function refreshHostState() {
    var hostId = TM.host.getHostId();
    if (!TM.host.isCEP()) {
      TM.selection.updateFromHost(null, null);
      TM.diagnostics.updateStatus(
        lastBridgeInfo,
        null,
        TM.selection.getState(),
      );
      return;
    }
    TM.host.callHost("tmGetRuntimeInfo", undefined, function (rt) {
      if (rt && rt.ok) lastRuntimeInfo = rt;
      var selFn = hostId === "AEFT" ? "ae_readComp" : "tmGetSelection";
      TM.host.callHost(selFn, undefined, function (selRes) {
        lastAutoSelSig = "";
        applySelectionSnapshot(rt || lastRuntimeInfo, selRes);
      });
    });
  }

  function pollSelectionOnce() {
    if (!TM.host.isCEP() || document.hidden || autoPollInFlight) return;
    if (!lastRuntimeInfo) {
      autoPollInFlight = true;
      TM.host.callHost("tmGetRuntimeInfo", undefined, function (rt) {
        autoPollInFlight = false;
        if (rt && rt.ok) {
          lastRuntimeInfo = rt;
          pollSelectionOnce();
        }
      });
      return;
    }
    var hostId = TM.host.getHostId();
    var selFn = hostId === "AEFT" ? "ae_readComp" : "tmGetSelection";
    autoPollInFlight = true;
    TM.host.callHost(selFn, undefined, function (selRes) {
      autoPollInFlight = false;
      if (!selRes) return;
      var sig = JSON.stringify([
        !!selRes.ok,
        selRes.clip || selRes.layer || "",
        selRes.selectedCount || selRes.graphics || 0,
        selRes.durationSec || 0,
        hostId === "AEFT"
          ? selRes.sourceText || ""
          : selRes.text && selRes.text.readable
            ? selRes.text.text
            : "",
      ]);
      if (sig === lastAutoSelSig) return;
      lastAutoSelSig = sig;
      applySelectionSnapshot(lastRuntimeInfo, selRes);
    });
  }

  function startAutoSelectionSync() {
    if (!TM.host.isCEP() || typeof global.setInterval !== "function") return;
    if (autoPollTimer) global.clearInterval(autoPollTimer);
    autoPollTimer = global.setInterval(pollSelectionOnce, 1200);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) pollSelectionOnce();
    });
    global.addEventListener("focus", pollSelectionOnce);
  }

  function initResizer() {
    var stageEl = el("tm-stage");
    var handle = el("tm-stage-resizer");
    if (!stageEl || !handle) return;

    function setHeight(h) {
      var clamped = Math.max(72, Math.min(300, Math.round(h)));
      stageEl.style.height = clamped + "px";
      if (TM.preview && typeof TM.preview.syncLayoutBox === "function") {
        TM.preview.syncLayoutBox();
      }
      return clamped;
    }

    function resetHeight() {
      stageEl.style.height = "";
      if (TM.preview && typeof TM.preview.syncLayoutBox === "function") {
        TM.preview.syncLayoutBox();
      }
      try {
        global.localStorage.removeItem("tmStageHeight");
      } catch (e0) {}
    }

    try {
      var saved = Number(global.localStorage.getItem("tmStageHeight"));
      if (isFinite(saved) && saved >= 72 && saved <= 300) setHeight(saved);
    } catch (e) {}

    function beginDrag(startY, pointerId) {
      var startH = stageEl.getBoundingClientRect().height || 170;
      handle.classList.add("dragging");
      if (pointerId !== undefined && handle.setPointerCapture) {
        try {
          handle.setPointerCapture(pointerId);
        } catch (eCap) {}
      }
      function onMove(mv) {
        setHeight(startH + (mv.clientY - startY));
      }
      function onUp() {
        handle.classList.remove("dragging");
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        try {
          global.localStorage.setItem(
            "tmStageHeight",
            String(Math.round(stageEl.getBoundingClientRect().height)),
          );
        } catch (e2) {}
      }
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }

    handle.addEventListener("pointerdown", function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      ev.preventDefault();
      beginDrag(ev.clientY, ev.pointerId);
    });

    handle.addEventListener("dblclick", function (ev) {
      ev.preventDefault();
      resetHeight();
    });
  }

  function bindSelectionFooter() {
    TM.selection.onChange(function (sel) {
      var info = el("tm-sel-info");
      var infoDetail = el("tm-sel-info-detail");
      var badge = el("tm-compat-badge");
      var dot = el("tm-conn-dot");
      var pill = el("tm-conn-pill");
      var hdrStatus = el("tm-header-host-status");
      var applyBtn = el("tm-btn-apply");
      var removeAnimBtn = el("tm-btn-remove-anim");
      if (clearConfirmState.armedUntil > 0 && (!sel.hasSelection || (clearConfirmState.clipKey && clearConfirmState.clipKey !== (sel.clipName || "")))) {
        resetClearConfirm();
      }
      if (removeAnimBtn) {
        if (!TM.host.isCEP()) {
          removeAnimBtn.disabled = true;
        } else {
          removeAnimBtn.disabled = !sel.hasSelection;
        }
      }

      var fpsNote =
        sel.connected && sel.fps
          ? " · " + Number(sel.fps).toFixed(2).replace(/\.00$/, "") + "fps"
          : "";
      var summaryTxt = (sel.clipName || "No selection") + fpsNote;
      if (info) info.textContent = summaryTxt;
      if (infoDetail) {
        var hostCaps = TM.capabilities ? TM.capabilities.get(TM.host.getHostId()) : null;
        var hostText = (hostCaps && hostCaps.hostLabel) ? hostCaps.hostLabel : "Browser Preview";
        if (!sel.connected && !TM.host.isCEP()) {
          infoDetail.textContent = "Host: " + hostText;
        } else {
          infoDetail.textContent = "Host: " + hostText + " · " + summaryTxt;
        }
      }
      if (pill)
        pill.title =
          (sel.connected ? "Connected: " : "Preview Mode: ") +
          summaryTxt +
          " (" +
          sel.compatStatus +
          ")";
      if (hdrStatus) {
        if (!sel.connected) {
          hdrStatus.textContent = isConnectingHost
            ? "Connecting\u2026"
            : TM.host.isCEP()
              ? "Offline"
              : "Select a text clip on the timeline";
        } else if (!sel.hasSelection) {
          hdrStatus.textContent = "Select a text clip on the timeline";
        } else if (Number(sel.selectedCount || 0) > 1) {
          var hid = TM.host.getHostId();
          hdrStatus.textContent =
            Number(sel.selectedCount) + (hid === "AEFT" ? " layers" : " clips");
        } else {
          hdrStatus.textContent = sel.clipName || "Clip selected";
        }
      }
      if (badge) {
        badge.textContent = sel.compatStatus;
        badge.className =
          "tm-status-badge " +
          (sel.connected
            ? sel.compatKind === "ok"
              ? "verified"
              : sel.compatKind === "err"
                ? "unsupported"
                : "req"
            : "tm-chip-neutral");
      }
      if (dot)
        dot.className =
          "tm-dot " +
          (sel.connected
            ? sel.hasSelection
              ? "ok"
              : "warn"
            : isConnectingHost
              ? "connecting"
              : TM.host.isCEP()
                ? "err"
                : "warn");

      if (applyBtn) {
        var hostNow = TM.host.getHostId();
        var batchCnt = Number(sel.selectedCount || 0);
        if (!TM.host.isCEP()) {
          applyBtn.textContent = "Apply to clip";
          applyBtn.disabled = true;
          applyBtn.title = "Open inside Premiere Pro or After Effects to apply";
        } else {
          applyBtn.textContent =
            batchCnt > 1
              ? "Apply to " +
                batchCnt +
                (hostNow === "AEFT" ? " layers" : " clips")
              : "Apply to clip";
          applyBtn.disabled = !sel.hasSelection;
          applyBtn.title = sel.hasSelection
            ? batchCnt > 1
              ? "Batch apply animation across all " + batchCnt + " selected timeline items"
              : ""
            : "Select a text clip first";
        }
      }

      if (mountedTabs.effects && TM.ui.effects.refreshStack) {
        TM.ui.effects.refreshStack({
          onInspect: inspectActiveClip,
          onClearAnimation: clearClipKeys,
        });
      }
    });
  }

  function ensureTabMounted(tabId) {
    if (mountedTabs[tabId]) return;
    mountedTabs[tabId] = true;
    var container = el("tab-" + tabId);
    if (!container) return;
    if (tabId === "animations") {
      TM.ui.animations.mount(container, {
        onToast: showToast,
        onRefresh: refreshHostState,
      });
    } else if (tabId === "captions") {
      TM.ui.captions.mount(container, { onToast: showToast });
    } else if (tabId === "effects") {
      TM.ui.effects.mount(container, {
        onInspect: inspectActiveClip,
        onClearAnimation: clearClipKeys,
      });
    } else if (tabId === "plugins") {
      TM.ui.plugins.mount(container);
    } else if (tabId === "presets") {
      TM.ui.presets.mount(container, { onToast: showToast });
    }
  }

  function boot() {
    // 1. Detect host synchronously (0.1ms) and paint the entire UI immediately so opening never feels stuck.
    var hostId =
      typeof TM.host.detect === "function"
        ? TM.host.detect()
        : TM.host.getHostId();
    var caps = TM.capabilities.get(hostId);
    var inCep = TM.host.isCEP();
    isConnectingHost = inCep;

    var badge = el("tm-host-badge");
    if (badge) {
      badge.textContent = caps.hostLabel;
      badge.className = "tm-host-badge " + caps.badgeClass;
      badge.hidden = !inCep;
    }

    if (inCep) {
      var hdrInit = el("tm-header-host-status");
      var dotInit = el("tm-conn-dot");
      if (hdrInit) hdrInit.textContent = "Connecting\u2026";
      if (dotInit) dotInit.className = "tm-dot connecting";
    }

    var modeBar = el("tm-stack-mode");
    if (modeBar) {
      modeBar.hidden = false;
      modeBar.addEventListener("click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("button") : null;
        if (!b) return;
        var btns = modeBar.querySelectorAll("button");
        for (var i = 0; i < btns.length; i++)
          btns[i].classList.toggle("active", btns[i] === b);
        TM.ui.animations.setMode(b.getAttribute("data-mode"));
      });
    }

    var applyBtn = el("tm-btn-apply");
    if (applyBtn) applyBtn.textContent = "Apply to Clip";

    TM.preview.init();
    TM.diagnostics.init({ onToast: showToast });
    if (TM.updater && typeof TM.updater.init === "function") {
      TM.updater.init({ onToast: showToast });
    }
    bindSelectionFooter();
    initResizer();

    var txtInp = el("tm-preview-text");
    try {
      var savedTxt = global.localStorage.getItem("tmPreviewText");
      if (savedTxt && txtInp) txtInp.value = savedTxt;
    } catch (eT) {}
    if (txtInp) {
      TM.preview.setText(txtInp.value);
      txtInp.addEventListener("input", function () {
        try {
          global.localStorage.setItem("tmPreviewText", txtInp.value);
        } catch (eS) {}
        TM.preview.setText(txtInp.value);
        if (TM.ui && TM.ui.animations && TM.ui.animations.syncCardText) {
          TM.ui.animations.syncCardText(txtInp.value);
        }
      });
      txtInp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === "Escape") txtInp.blur();
      });
    }

    var bgGroup = el("tm-bg-group");
    var colInp = el("tm-preview-color");
    if (bgGroup) {
      bgGroup.addEventListener("click", function (ev) {
        var d = ev.target.closest ? ev.target.closest(".tm-bg-dot") : null;
        if (!d) return;
        var all = bgGroup.querySelectorAll(".tm-bg-dot");
        for (var i = 0; i < all.length; i++)
          all[i].classList.toggle("active", all[i] === d);
        var bg = d.getAttribute("data-bg");
        TM.preview.setBackground(bg);
        if (
          bg === "light" &&
          colInp &&
          colInp.value.toLowerCase() === "#ffffff"
        ) {
          colInp.value = "#141416";
          var hexEl = el("tm-preview-color-hex");
          if (hexEl) hexEl.value = "#141416";
          TM.preview.setTextColor("#141416");
        }
      });
    }

    if (colInp) {
      colInp.addEventListener("input", function () {
        var hexOut = el("tm-preview-color-hex");
        if (hexOut)
          hexOut.value = String(colInp.value || "#FFFFFF").toUpperCase();
        TM.preview.setTextColor(colInp.value);
      });
    }

    TM.nav.init();
    TM.nav.onActivate("tools", function () {});
    TM.nav.onActivate("captions", function () {
      ensureTabMounted("captions");
    });
    TM.nav.onActivate("effects", function () {
      ensureTabMounted("effects");
    });
    TM.nav.onActivate("plugins", function () {
      ensureTabMounted("plugins");
    });
    TM.nav.onActivate("presets", function () {
      ensureTabMounted("presets");
    });

    ensureTabMounted("animations");
    bindGlobalShortcuts();
    initOnboarding();

    if (el("tm-btn-refresh"))
      el("tm-btn-refresh").addEventListener("click", function () {
        var activeTab = TM.nav && typeof TM.nav.getActiveTab === "function" ? TM.nav.getActiveTab() : "tools";
        refreshHostState();
        if (activeTab === "plugins" && TM.ui.plugins && typeof TM.ui.plugins.refresh === "function") {
          TM.ui.plugins.refresh();
        } else if (activeTab === "presets" && TM.ui.presets && typeof TM.ui.presets.refresh === "function") {
          TM.ui.presets.refresh();
        } else if (activeTab === "effects" && TM.ui.effects && typeof TM.ui.effects.refreshStack === "function") {
          TM.ui.effects.refreshStack({
            onInspect: inspectActiveClip,
            onClearAnimation: clearClipKeys,
          });
        }
      });
    if (el("tm-btn-inspect"))
      el("tm-btn-inspect").addEventListener("click", inspectActiveClip);
    if (el("tm-btn-restore-prev"))
      el("tm-btn-restore-prev").addEventListener("click", function () {
        TM.host.callHost("tmRestorePrevious", {}, function (res) {
          if (res && res.ok) {
            showToast("Restored " + (res.restoredProps || 0) + " prop(s) on " + (res.restoredClips || 0) + " clip(s).", false);
            refreshHostState();
          } else {
            showToast((res && res.message) || "Nothing to restore yet.", true);
          }
        });
      });
    if (el("tm-btn-pull-clip"))
      el("tm-btn-pull-clip").addEventListener("click", pullTextFromClip);
    if (el("tm-btn-reset"))
      el("tm-btn-reset").addEventListener("click", function () {
        TM.ui.animations.reset();
      });
    if (el("tm-btn-save"))
      el("tm-btn-save").addEventListener("click", function () {
        TM.ui.animations.savePreset();
      });
    if (el("tm-btn-apply"))
      el("tm-btn-apply").addEventListener("click", function () {
        TM.ui.animations.applySelected();
      });
    var createBtn = el("tm-btn-create");
    var removeAnimBtn = el("tm-btn-remove-anim");
    var footerEl = el("tm-footer");
    var footerToggleBtn = el("tm-footer-toggle");
    var footerToggleLbl = el("tm-footer-toggle-label");
    var footerActions = document.getElementById
      ? document.getElementById("tm-footer-actions")
      : (document.querySelector ? document.querySelector(".tm-footer-actions") : null);
    var FOOTER_KEY = "tmFooterCollapsed";
    function setFooterCollapsed(collapsed) {
      var isCol = !!collapsed;
      if (footerEl && footerEl.classList) {
        footerEl.classList.toggle("is-collapsed", isCol);
      }
      if (footerActions) footerActions.hidden = isCol;
      if (footerToggleBtn) {
        footerToggleBtn.setAttribute("aria-expanded", isCol ? "false" : "true");
        footerToggleBtn.title = isCol ? "Show bottom action buttons" : "Hide bottom action buttons";
      }
      if (footerToggleLbl) footerToggleLbl.hidden = !isCol;
      try {
        if (global.localStorage) {
          global.localStorage.setItem(FOOTER_KEY, isCol ? "1" : "0");
        }
      } catch (eFc) {}
    }
    if (footerToggleBtn && footerActions) {
      var initCollapsed = false;
      try {
        initCollapsed = !!(global.localStorage && global.localStorage.getItem(FOOTER_KEY) === "1");
      } catch (eFi) {}
      setFooterCollapsed(initCollapsed);
      footerToggleBtn.addEventListener("click", function () {
        setFooterCollapsed(!footerActions.hidden);
      });
    }
    if (removeAnimBtn) {
      removeAnimBtn.hidden = false;
      if (hostId === "PPRO") {
        // Premiere hides Create and shows Remove + Apply to clip.
        if (createBtn) createBtn.hidden = true;
        removeAnimBtn.textContent = "Remove";
      } else if (hostId === "AEFT") {
        // After Effects shows Remove, Create, and Apply to clip.
        if (createBtn) createBtn.hidden = false;
        removeAnimBtn.textContent = "Remove";
        if (footerActions && footerActions.classList) {
          footerActions.classList.add("is-three");
        }
      } else {
        if (createBtn) createBtn.hidden = false;
        removeAnimBtn.textContent = "Remove";
      }
      removeAnimBtn.addEventListener("click", clearClipKeys);
      removeAnimBtn.addEventListener("blur", function () {
        if (clearConfirmState.btn === removeAnimBtn) resetClearConfirm();
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && clearConfirmState.armedUntil > 0) {
        resetClearConfirm();
        showToast("Remove cancelled.", false);
      }
    });
    if (createBtn) {
      if (hostId === "PPRO") {
        createBtn.disabled = true;
        createBtn.title =
          "Create text layer is After Effects only — use Apply to clip in Premiere";
        createBtn.setAttribute("aria-label", createBtn.title);
      }
      createBtn.addEventListener("click", function () {
        if (TM.host.getHostId() === "AEFT") {
          TM.ui.animations.buildAELayer();
        } else if (TM.host.getHostId() !== "PPRO") {
          showToast(
            "Create builds new animated text layers in After Effects (or open Settings > Presets for MOGRTs).",
            false,
          );
        }
      });
    }

    // 2. Connect to Premiere Pro / After Effects asynchronously in the background.
    TM.host.init(function (bridgeInfo) {
      lastBridgeInfo = bridgeInfo;
      isConnectingHost = false;
      if (TM.presets && TM.presets.syncFromHost) {
        TM.presets.syncFromHost(TM.host, function () {
          if (mountedTabs.presets && TM.ui.presets && TM.ui.presets.refresh) {
            TM.ui.presets.refresh();
          }
        });
      }
      refreshHostState();
      startAutoSelectionSync();

      // 3. Defer heavy local font & plugin scanning until idle after host connect.
      if (TM.localScanner && typeof TM.localScanner.scheduleScan === "function") {
        TM.localScanner.scheduleScan(function () {
          if (
            TM.ui &&
            TM.ui.animations &&
            typeof TM.ui.animations.refreshFonts === "function"
          ) {
            TM.ui.animations.refreshFonts();
          }
          if (
            TM.diagnostics &&
            typeof TM.diagnostics.updatePluginSettingsSummary === "function"
          ) {
            TM.diagnostics.updatePluginSettingsSummary();
          }
        });
      }
    });
  }

  function initOnboarding() {
    var ONBOARD_KEY = "textui_onboarding_seen";
    var overlay = el("tm-onboarding-overlay");
    var helpBtn = el("tm-btn-help");
    var gotItBtn = el("tm-onboarding-got-it");

    // Track keyboard vs pointer modality so mouse clicks never leave focus rings on buttons.
    document.addEventListener(
      "pointerdown",
      function () {
        if (document.body && document.body.classList) {
          document.body.classList.remove("tm-using-keyboard");
        }
      },
      true,
    );
    document.addEventListener(
      "mousedown",
      function () {
        if (document.body && document.body.classList) {
          document.body.classList.remove("tm-using-keyboard");
        }
      },
      true,
    );
    document.addEventListener(
      "keydown",
      function (ev) {
        if (
          ev.key === "Tab" ||
          ev.key === "ArrowUp" ||
          ev.key === "ArrowDown" ||
          ev.key === "ArrowLeft" ||
          ev.key === "ArrowRight" ||
          ev.key === "Home" ||
          ev.key === "End"
        ) {
          if (document.body && document.body.classList) {
            document.body.classList.add("tm-using-keyboard");
          }
        }
      },
      true,
    );

    if (!overlay) return;

    function isSeen() {
      try {
        return global.localStorage.getItem(ONBOARD_KEY) === "1";
      } catch (e) {
        return false;
      }
    }
    function markSeen() {
      try {
        global.localStorage.setItem(ONBOARD_KEY, "1");
      } catch (e) {}
    }
    function openOverlay(focusBtn) {
      overlay.hidden = false;
      if (focusBtn && gotItBtn && typeof gotItBtn.focus === "function") {
        try {
          gotItBtn.focus();
        } catch (e) {}
      }
    }
    function closeOverlay(restoreFocus) {
      markSeen();
      overlay.hidden = true;
      if (restoreFocus && helpBtn && typeof helpBtn.focus === "function") {
        try {
          helpBtn.focus();
        } catch (e) {}
      }
    }

    if (helpBtn) {
      helpBtn.addEventListener("click", function (ev) {
        openOverlay(ev && ev.detail === 0);
      });
    }
    if (gotItBtn) {
      gotItBtn.addEventListener("click", function (ev) {
        closeOverlay(ev && ev.detail === 0);
      });
    }
    overlay.addEventListener("click", function (ev) {
      if (ev.target === overlay) closeOverlay(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !overlay.hidden) {
        ev.preventDefault();
        closeOverlay(true);
      }
    });

    if (!isSeen()) {
      openOverlay(false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
