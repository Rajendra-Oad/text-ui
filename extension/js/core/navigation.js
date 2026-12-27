(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var activeTab = 'tools';
  var handlers = {};
  var tabButtons = [];
  var tabPanels = {};

  function activate(tabId) {
    if (tabId === 'animations') {
      if (TM.diagnostics && typeof TM.diagnostics.setOpen === 'function') {
        TM.diagnostics.setOpen(false);
      } else {
        var drawer = document.getElementById('tm-diag-drawer');
        var animTab = document.getElementById('tab-animations');
        var shell = document.getElementById('tm-shell');
        if (drawer) drawer.hidden = true;
        if (animTab) animTab.hidden = false;
        if (shell && shell.classList) shell.classList.remove('is-settings-open');
      }
      return;
    }
    if (!tabPanels[tabId]) return;
    activeTab = tabId;
    for (var i = 0; i < tabButtons.length; i++) {
      var id = tabButtons[i].getAttribute('data-tab');
      tabButtons[i].classList.toggle('active', id === tabId);
      tabButtons[i].setAttribute('aria-selected', id === tabId ? 'true' : 'false');
    }
    for (var key in tabPanels) {
      if (Object.prototype.hasOwnProperty.call(tabPanels, key)) {
        tabPanels[key].hidden = (key !== tabId);
      }
    }
    var ws = document.getElementById('tm-workspace');
    if (ws) ws.scrollTop = 0;
    if (handlers[tabId]) {
      try { handlers[tabId](tabId); } catch (e) {}
    }
  }

  TM.nav = {
    init: function () {
      tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tm-settings-nav .tm-tab-btn'));
      var ids = ['tools', 'captions', 'effects', 'plugins', 'presets'];
      for (var i = 0; i < ids.length; i++) {
        tabPanels[ids[i]] = document.getElementById('tab-' + ids[i]);
      }
      for (var b = 0; b < tabButtons.length; b++) {
        tabButtons[b].addEventListener('click', (function (btn) {
          return function () {
            activate(btn.getAttribute('data-tab'));
          };
        }(tabButtons[b])));
      }
    },
    onActivate: function (tabId, fn) {
      handlers[tabId] = fn;
    },
    go: activate,
    getActiveTab: function () { return activeTab; }
  };
}(window));
