(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var activeTab = 'tools';
  var activeTopTab = 'animations';
  var handlers = {};
  var tabButtons = [];
  var topTabButtons = [];
  var tabPanels = {};
  var topPanels = {};

  function syncTopUI(tabId) {
    var shell = document.getElementById('tm-shell');
    var drawer = document.getElementById('tm-diag-drawer');
    var gearBtn = document.getElementById('tm-btn-settings');
    if (drawer) drawer.hidden = true;
    if (shell && shell.classList) {
      shell.classList.remove('is-settings-open');
      shell.classList.toggle('is-top-captions', tabId === 'captions');
      shell.classList.toggle('is-top-presets', tabId === 'presets');
    }
    if (gearBtn && gearBtn.classList) gearBtn.classList.remove('active');
    for (var i = 0; i < topTabButtons.length; i++) {
      var id = topTabButtons[i].getAttribute('data-tab');
      topTabButtons[i].classList.toggle('active', id === tabId);
      topTabButtons[i].setAttribute('aria-selected', id === tabId ? 'true' : 'false');
    }
    for (var k in topPanels) {
      if (Object.prototype.hasOwnProperty.call(topPanels, k) && topPanels[k]) {
        topPanels[k].hidden = (k !== tabId);
      }
    }
  }

  function activate(tabId) {
    if (tabId === 'animations' || tabId === 'captions' || tabId === 'presets') {
      activeTopTab = tabId;
      syncTopUI(tabId);
      var wsTop = document.getElementById('tm-workspace');
      if (wsTop) wsTop.scrollTop = 0;
      if (handlers[tabId]) {
        try { handlers[tabId](tabId); } catch (eTop) {}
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
      if (Object.prototype.hasOwnProperty.call(tabPanels, key) && tabPanels[key]) {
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
      topTabButtons = Array.prototype.slice.call(document.querySelectorAll('.tm-top-nav .tm-tab-btn'));
      tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tm-settings-nav .tm-tab-btn'));
      var topIds = ['animations', 'captions', 'presets'];
      for (var t = 0; t < topIds.length; t++) {
        topPanels[topIds[t]] = document.getElementById('tab-' + topIds[t]);
      }
      var ids = ['tools', 'effects', 'plugins'];
      for (var i = 0; i < ids.length; i++) {
        tabPanels[ids[i]] = document.getElementById('tab-' + ids[i]);
      }
      for (var tb = 0; tb < topTabButtons.length; tb++) {
        topTabButtons[tb].addEventListener('click', (function (btn) {
          return function () {
            activate(btn.getAttribute('data-tab'));
          };
        }(topTabButtons[tb])));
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
    getActiveTab: function () { return activeTab; },
    getActiveTopTab: function () { return activeTopTab; }
  };
}(window));
