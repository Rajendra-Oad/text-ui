(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var PRESET_GROUPS = [
    { id: 'my', label: 'My Presets' },
    { id: 'animation', label: 'Animation Presets' },
    { id: 'text', label: 'Text Presets' },
    { id: 'effect', label: 'Effect Presets' },
    { id: 'combined', label: 'Combined Presets' },
    { id: 'adobe', label: 'Adobe Presets' },
    { id: 'mogrt', label: 'MOGRT Templates' },
    { id: 'favorites', label: 'Favorites' }
  ];

  var state = {
    activeGroup: 'my',
    query: '',
    limit: 50,
    sharedMogrts: null,
    sharedMogrtPath: '',
    selectedMogrtParams: []
  };

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function loadSharedMogrts(cb) {
    TM.host.callHost('tmGetLibraryPath', undefined, function (libRes) {
      if (!libRes || !libRes.ok || !libRes.path) {
        state.sharedMogrts = [];
        if (cb) cb();
        return;
      }
      state.sharedMogrtPath = libRes.path;
      var tpls = [];
      try {
        if (global.cep && global.cep.fs && typeof global.cep.fs.readFile === 'function') {
          var rd = global.cep.fs.readFile(libRes.path + '/index.json');
          if (rd && rd.err === 0 && rd.data) {
            var parsed = JSON.parse(rd.data);
            if (parsed && parsed.templates) tpls = parsed.templates;
          }
        }
      } catch (eFs) {}
      state.sharedMogrts = tpls;
      if (cb) cb();
    });
  }

  function buildPresetItems() {
    var invPresets = TM.presets.getInventoryPresets();
    var grp = state.activeGroup;
    var items = [];
    var i, j, g;

    if (grp === 'my' || grp === 'combined') {
      var saved = TM.presets.getExtensionSaved();
      for (i = 0; i < saved.length; i++) {
        items.push({
          id: saved[i].id,
          name: saved[i].name,
          kind: 'Extension-Managed Preset',
          source: 'Tyvani User Saved',
          badgeClass: 'verified',
          action: 'applyExtension',
          payload: saved[i]
        });
      }
    }

    if (grp === 'animation') {
      var built = TM.presets.getBuiltInAnimations(TM.host.getHostId());
      for (i = 0; i < built.length; i++) {
        items.push({
          id: built[i].id,
          name: built[i].name,
          kind: built[i].isAEBuilder ? 'AE Text Animator' : 'Keyframe Preset',
          source: built[i].category || 'animation',
          badgeClass: 'verified',
          action: 'applyBuiltin',
          payload: built[i]
        });
      }
    }

    if (grp === 'text' || grp === 'adobe' || grp === 'favorites') {
      var aeGroups = invPresets.aeGroups || [];
      for (i = 0; i < aeGroups.length; i++) {
        g = aeGroups[i];
        if (grp === 'text' && g.folder !== 'Text') continue;
        for (j = 0; j < g.items.length; j++) {
          var idFfx = 'ffx-' + g.folder + '-' + g.items[j].name;
          if (grp === 'favorites' && !TM.presets.isFavorite(idFfx)) continue;
          items.push({
            id: idFfx,
            name: g.items[j].name,
            kind: 'AE .ffx (' + g.folder + ')',
            source: 'Adobe AE Effects & Presets',
            badgeClass: 'req',
            action: 'manualNote',
            payload: g.items[j]
          });
        }
      }
    }

    if (grp === 'effect' || grp === 'adobe' || grp === 'favorites') {
      var prFiles = invPresets.pproFiles || [];
      for (i = 0; i < prFiles.length; i++) {
        var idPr = 'prfpset-' + i;
        if (grp === 'favorites' && !TM.presets.isFavorite(idPr)) continue;
        items.push({
          id: idPr,
          name: prFiles[i].name,
          kind: 'Premiere .prfpset',
          source: 'Adobe Premiere Presets',
          badgeClass: 'req',
          action: 'manualNote',
          payload: prFiles[i]
        });
      }
    }

    if (grp === 'mogrt') {
      if (state.sharedMogrts && state.sharedMogrts.length) {
        for (i = 0; i < state.sharedMogrts.length; i++) {
          items.push({
            id: 'shared-mogrt-' + state.sharedMogrts[i].id,
            name: state.sharedMogrts[i].name,
            kind: 'Shared Library MOGRT',
            source: state.sharedMogrts[i].category || 'Tyvani Library',
            badgeClass: 'verified',
            action: 'importMogrt',
            payload: state.sharedMogrts[i]
          });
        }
      }
      var mGroups = invPresets.mogrtGroups || [];
      for (i = 0; i < mGroups.length; i++) {
        g = mGroups[i];
        for (j = 0; j < g.items.length; j++) {
          items.push({
            id: 'comm-mogrt-' + g.folder + '-' + j,
            name: g.items[j].name,
            kind: 'Common MOGRT (' + g.folder + ')',
            source: 'Adobe Common Templates',
            badgeClass: 'disk',
            action: 'importCommonMogrt',
            payload: g.items[j]
          });
        }
      }
    }

    if (grp === 'favorites') {
      var favBuilt = TM.presets.getBuiltInAnimations(TM.host.getHostId());
      for (i = 0; i < favBuilt.length; i++) {
        if (!TM.presets.isFavorite(favBuilt[i].id)) continue;
        items.unshift({
          id: favBuilt[i].id,
          name: favBuilt[i].name,
          kind: 'Favorite Animation',
          source: 'Tyvani',
          badgeClass: 'verified',
          action: 'applyBuiltin',
          payload: favBuilt[i]
        });
      }
    }

    var q = state.query.toLowerCase();
    if (q) {
      items = items.filter(function (it) {
        return it.name.toLowerCase().indexOf(q) !== -1 || it.kind.toLowerCase().indexOf(q) !== -1;
      });
    }
    return items;
  }

  function renderMogrtInspector() {
    var box = document.getElementById('tm-mogrt-params-box');
    if (!box) return;
    if (!state.selectedMogrtParams.length) {
      box.innerHTML = '<div class="tm-empty">Import a MOGRT or click Read Selected MOGRT in Premiere to inspect/edit controls.</div>';
      return;
    }
    var mapped = state.selectedMogrtParams.map(function (p) {
      var val = p.value;
      if (typeof val === 'string' && val.charAt(0) === '{') {
        try { var o = JSON.parse(val); if (o && typeof o.textEditValue === 'string') val = o.textEditValue; } catch (e0) {}
      }
      return {
        name: p.name,
        type: (typeof p.value === 'number') ? 'number' : 'text',
        value: (val === null || val === undefined) ? '' : val
      };
    });
    TM.inspector.renderParams(box, mapped, function (paramName, newVal) {
      var values = {};
      values[paramName] = newVal;
      TM.host.callHost('tmSetTemplateParams', { values: values }, function () {});
    });
  }

  function getSearchPlaceholder(inv) {
    var ae = (inv && inv.aeTotal) || 0;
    var pr = (inv && inv.pproTotal) || 0;
    var mg = (inv && inv.mogrtTotal) || 0;
    var parts = [];
    if (ae > 0) parts.push(ae + ' AE .ffx');
    if (pr > 0) parts.push(pr + ' PPRO .prfpset');
    if (mg > 0) parts.push(mg + ' MOGRTs');
    return parts.length ? ('Search ' + parts.join(', ') + '...') : 'Search presets and MOGRTs...';
  }

  function getEmptyStateMessage() {
    if (state.query) {
      return 'No presets matching "' + escapeHtml(state.query) + '".';
    }
    if (state.activeGroup === 'my') {
      return 'No saved presets yet. Save a preset from the Customize panel or import a JSON file.';
    }
    if (state.activeGroup === 'favorites') {
      return 'No favorite presets yet. Click the star on any preset to keep it here.';
    }
    if (state.activeGroup === 'mogrt') {
      return 'No MOGRT templates found yet. Open inside Premiere Pro to scan local templates.';
    }
    if (state.activeGroup === 'text' || state.activeGroup === 'effect' || state.activeGroup === 'adobe') {
      return 'No Adobe presets found yet. Refresh inside Premiere Pro or After Effects to scan installed presets.';
    }
    var label = state.activeGroup;
    for (var i = 0; i < PRESET_GROUPS.length; i++) {
      if (PRESET_GROUPS[i].id === state.activeGroup) { label = PRESET_GROUPS[i].label; break; }
    }
    return 'No presets found in ' + escapeHtml(label) + ' yet.';
  }

  function renderList(onToast) {
    var listEl = document.getElementById('tm-presets-list');
    var countEl = document.getElementById('tm-presets-summary');
    var searchEl = document.getElementById('tm-presets-search');
    if (!listEl) return;

    var inv = TM.presets.getInventoryPresets();
    if (searchEl) {
      searchEl.placeholder = getSearchPlaceholder(inv);
    }
    if (countEl) {
      countEl.textContent =
        'Discovered: ' + (inv.aeTotal || 0) + ' AE .ffx (' +
        ((inv.aeGroups || []).filter(function (g) { return g.folder === 'Text'; })[0] || { count: 0 }).count + ' Text) · ' +
        (inv.pproTotal || 0) + ' PPRO .prfpset · ' + (inv.mogrtTotal || 0) + ' Common MOGRTs';
    }

    var allItems = buildPresetItems();
    listEl.innerHTML = '';

    if (!allItems.length) {
      listEl.innerHTML = '<div class="tm-empty">' + getEmptyStateMessage() + '</div>';
      return;
    }

    var max = Math.min(state.limit, allItems.length);
    for (var i = 0; i < max; i++) {
      (function (it) {
        var row = document.createElement('div');
        row.className = 'tm-tree-row';
        row.style.paddingLeft = '8px';

        var favBtn = document.createElement('button');
        favBtn.type = 'button';
        favBtn.className = 'tm-stage-btn';
        favBtn.style.height = '16px';
        favBtn.style.padding = '0 4px';
        var isFavPreset = !!TM.presets.isFavorite(it.id);
        favBtn.textContent = isFavPreset ? '★' : '☆';
        favBtn.title = isFavPreset ? 'Remove from favorites' : 'Add to favorites';
        favBtn.setAttribute('aria-label', (isFavPreset ? 'Remove favorite ' : 'Add favorite ') + it.name);
        favBtn.setAttribute('aria-pressed', isFavPreset ? 'true' : 'false');
        favBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          TM.presets.toggleFavorite(it.id);
          renderList(onToast);
        });

        var nm = document.createElement('span');
        nm.className = 'tm-row-name';
        nm.textContent = it.name;

        var meta = document.createElement('span');
        meta.className = 'tm-row-meta';
        meta.textContent = it.kind;

        var badge = document.createElement('span');
        badge.className = 'tm-status-badge ' + it.badgeClass;
        badge.textContent = (it.action === 'importMogrt' || it.action === 'importCommonMogrt') ? 'Import' :
          (it.action === 'manualNote' ? 'Native Ref' : 'Ready');

        row.appendChild(favBtn);
        row.appendChild(nm);
        row.appendChild(meta);
        row.appendChild(badge);

        row.addEventListener('click', function () {
          if (it.action === 'applyBuiltin' || it.action === 'applyExtension') {
            TM.ui.animations.selectById(it.id);
            TM.nav.go('animations');
            if (onToast) onToast('Loaded preset "' + it.name + '" into preview.');
          } else if (it.action === 'importMogrt' || it.action === 'importCommonMogrt') {
            var filePath = it.payload.file;
            TM.host.callHost('tmImportTemplate', { file: filePath, atPlayhead: true, track: 0 }, function (res) {
              if (!res.ok) { if (onToast) onToast(res.message || 'Import requires active Premiere sequence.', true); return; }
              state.selectedMogrtParams = res.params || [];
              renderMogrtInspector();
              if (onToast) onToast('Imported "' + it.name + '" onto timeline.');
            });
          } else {
            if (onToast) onToast('Native Adobe preset (.ffx/.prfpset): drag from Adobe Effects & Presets panel.');
          }
        });

        listEl.appendChild(row);
      }(allItems[i]));
    }

    if (allItems.length > max) {
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'tm-btn tm-btn-sm';
      more.style.width = '100%';
      more.style.marginTop = '4px';
      more.textContent = 'Load more (' + max + ' / ' + allItems.length + ')';
      more.addEventListener('click', function () {
        state.limit += 60;
        renderList(onToast);
      });
      listEl.appendChild(more);
    }
  }

  var searchTimer = null;
  var lastCallbacks = {};

  TM.ui = TM.ui || {};
  TM.ui.presets = {
    refresh: function () {
      if (state.activeGroup === 'mogrt') {
        loadSharedMogrts(function () { renderList(lastCallbacks.onToast); });
      } else {
        renderList(lastCallbacks.onToast);
      }
    },
    mount: function (container, opts) {
      var callbacks = opts || {};
      lastCallbacks = callbacks;
      var invNow = TM.presets.getInventoryPresets();
      var chipsHtml = '';
      for (var i = 0; i < PRESET_GROUPS.length; i++) {
        var g = PRESET_GROUPS[i];
        chipsHtml += '<button type="button" class="tm-cat-pill' + (g.id === state.activeGroup ? ' active' : '') + '" data-pg="' + g.id + '">' + escapeHtml(g.label) + '</button>';
      }

      container.innerHTML =
        '<div class="tm-toolbar">' +
        '  <input id="tm-presets-search" class="tm-input" type="search" placeholder="' + escapeHtml(getSearchPlaceholder(invNow)) + '" />' +
        '</div>' +
        '<div class="tm-presets-io-row">' +
        '  <input id="tm-presets-import-file" type="file" accept=".json,application/json" hidden />' +
        '  <button type="button" class="tm-btn tm-btn-sm" id="tm-presets-import-btn" title="Import backup JSON (presets, favorites &amp; settings)">Import JSON</button>' +
        '  <button type="button" class="tm-btn tm-btn-sm" id="tm-presets-export-btn" title="Export backup JSON (presets, favorites &amp; settings)">Export JSON</button>' +
        '</div>' +
        '<div class="tm-cat-scroll" id="tm-presets-cats">' + chipsHtml + '</div>' +
        '<div class="tm-note-wrap" id="tm-presets-summary"></div>' +
        '<div class="tm-tree-group open">' +
        '  <div class="tm-tree-children" id="tm-presets-list"></div>' +
        '</div>' +
        '<div class="tm-panel-box">' +
        '  <div class="tm-section-hd"><span class="tm-section-title">Selected MOGRT Controls</span><button id="tm-read-mogrt-btn" type="button" class="tm-btn tm-btn-sm">Read Selected MOGRT</button></div>' +
        '  <div id="tm-mogrt-params-box"></div>' +
        '</div>';

      var impBtn = document.getElementById('tm-presets-import-btn');
      var impFile = document.getElementById('tm-presets-import-file');
      var expBtn = document.getElementById('tm-presets-export-btn');
      if (impBtn && impFile) {
        impBtn.addEventListener('click', function () {
          impFile.click();
        });
        impFile.addEventListener('change', function () {
          if (TM.presets && typeof TM.presets.triggerImportFile === 'function') {
            TM.presets.triggerImportFile(impFile, function (res) {
              renderList(callbacks.onToast);
              if (TM.ui && TM.ui.animations && typeof TM.ui.animations.refreshGallery === 'function') {
                TM.ui.animations.refreshGallery();
              }
              if (callbacks.onToast) {
                callbacks.onToast(
                  res && res.ok
                    ? 'Imported ' + res.imported + ' preset(s), ' + (res.favoritesImported || 0) + ' favorite(s), ' + (res.settingsImported || 0) + ' setting(s).'
                    : (res && res.message) || 'Import failed',
                  !(res && res.ok)
                );
              }
            });
          }
        });
      }
      if (expBtn) {
        expBtn.addEventListener('click', function () {
          TM.presets.exportPresetsToFile(function (out) {
            if (callbacks.onToast) {
              callbacks.onToast('Exported backup: ' + out.count + ' preset(s), ' + (out.favoritesCount || 0) + ' favorite(s), ' + (out.settingsCount || 0) + ' setting(s).');
            }
          });
        });
      }

      var searchEl = document.getElementById('tm-presets-search');
      searchEl.addEventListener('input', function () {
        state.query = searchEl.value || '';
        state.limit = 50;
        if (searchTimer) global.clearTimeout(searchTimer);
        searchTimer = global.setTimeout(function () { renderList(callbacks.onToast); }, 150);
      });

      var catsEl = document.getElementById('tm-presets-cats');
      catsEl.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('.tm-cat-pill') : null;
        if (!btn) return;
        state.activeGroup = btn.getAttribute('data-pg');
        state.limit = 50;
        var allB = catsEl.querySelectorAll('.tm-cat-pill');
        for (var j = 0; j < allB.length; j++) allB[j].classList.toggle('active', allB[j] === btn);
        if (state.activeGroup === 'mogrt' && state.sharedMogrts === null) {
          loadSharedMogrts(function () { renderList(callbacks.onToast); });
        } else {
          renderList(callbacks.onToast);
        }
      });

      document.getElementById('tm-read-mogrt-btn').addEventListener('click', function () {
        TM.host.callHost('tmReadTemplateParams', undefined, function (res) {
          if (!res.ok) {
            if (callbacks.onToast) callbacks.onToast(res.message || 'Select an imported MOGRT clip first.', true);
            return;
          }
          state.selectedMogrtParams = res.params || [];
          renderMogrtInspector();
        });
      });

      renderList(callbacks.onToast);
      renderMogrtInspector();
    }
  };
}(window));
