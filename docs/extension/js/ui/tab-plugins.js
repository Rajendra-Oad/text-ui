(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var state = {
    query: '',
    statusFilter: 'all',
    expanded: {},
    limits: {},
    selectedPlugin: null
  };

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function statusCls(st) {
    if (st === 'Host Verified' || st === 'Verified Plugin' || st === 'Runtime Detected') return 'verified';
    if (st === 'Detected on Disk') return 'disk';
    if (st === 'Unsupported' || st === 'Not Installed') return 'unsupported';
    return 'req';
  }

  function renderPluginGroups() {
    var box = document.getElementById('tm-plugins-groups');
    if (!box) return;
    var inv = global.TM_INVENTORY || {};
    var groups = inv.thirdParty || [];
    var q = state.query.toLowerCase();
    box.innerHTML = '';

    var shown = 0;
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (state.statusFilter !== 'all' && g.status !== state.statusFilter) continue;

      var matchedItems = g.items || [];
      if (q) {
        var groupMatches = (g.name.toLowerCase().indexOf(q) !== -1 || g.vendor.toLowerCase().indexOf(q) !== -1);
        if (!groupMatches) {
          matchedItems = matchedItems.filter(function (nm) { return nm.toLowerCase().indexOf(q) !== -1; });
          if (matchedItems.length === 0) continue;
        }
      }
      shown++;

      var isOpen = !!state.expanded[g.id] || (!!q && matchedItems.length > 0 && matchedItems.length <= 30);
      var card = document.createElement('div');
      card.className = 'tm-tree-group' + (isOpen ? ' open' : '');

      var hd = document.createElement('button');
      hd.type = 'button';
      hd.className = 'tm-tree-folder';
      var verMeta = g.version ? (' <span class="tm-row-meta">v' + escapeHtml(g.version) + '</span>') : '';
      hd.innerHTML =
        '<svg class="tm-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 3l3 3-3 3"/></svg>' +
        '<span class="tm-tree-title">' + escapeHtml(g.name) + verMeta + '</span>' +
        '<span class="tm-count-badge">' + (g.binaryCount || 0) + ' bin</span>' +
        '<span class="tm-status-badge ' + statusCls(g.status) + '">' + escapeHtml(g.status) + '</span>';

      (function (grp, btn) {
        btn.addEventListener('click', function () {
          state.expanded[grp.id] = !state.expanded[grp.id];
          state.selectedPlugin = {
            name: grp.name,
            vendor: grp.vendor,
            category: 'Third-Party Plugin Suite (' + grp.binaryCount + ' binaries)',
            status: grp.status,
            hosts: grp.hosts,
            gpu: grp.gpu,
            mechanism: grp.location
          };
          renderPluginGroups();
          TM.inspector.renderItemInspection(document.getElementById('tm-plugin-inspector'), state.selectedPlugin);
        });
      }(g, hd));
      card.appendChild(hd);

      if (isOpen) {
        var children = document.createElement('div');
        children.className = 'tm-tree-children';

        var metaBar = document.createElement('div');
        metaBar.className = 'tm-note-wrap';
        metaBar.style.padding = '4px 8px';
        metaBar.style.borderBottom = '1px solid rgba(255,255,255,0.05)';
        metaBar.textContent = g.vendor + ' · Hosts: ' + g.hosts + ' · ' + g.gpu;
        children.appendChild(metaBar);

        var limit = state.limits[g.id] || 40;
        var max = Math.min(limit, matchedItems.length);
        for (var j = 0; j < max; j++) {
          (function (itemName, grp) {
            var r = document.createElement('div');
            r.className = 'tm-tree-row';
            r.innerHTML = '<span class="tm-row-name">' + escapeHtml(itemName) + '</span>' +
              '<span class="tm-status-badge ' + statusCls(grp.status) + '">' + escapeHtml(grp.status) + '</span>';
            r.addEventListener('click', function () {
              state.selectedPlugin = {
                name: itemName,
                vendor: grp.vendor,
                category: grp.name,
                status: grp.status,
                hosts: grp.hosts,
                gpu: grp.gpu,
                mechanism: grp.status === 'Unsupported'
                  ? 'Runtime DLL only — no effect binaries installed'
                  : 'Discovered in ' + grp.location
              };
              TM.inspector.renderItemInspection(document.getElementById('tm-plugin-inspector'), state.selectedPlugin);
            });
            children.appendChild(r);
          }(matchedItems[j], g));
        }
        if (matchedItems.length > max) {
          var more = document.createElement('button');
          more.type = 'button';
          more.className = 'tm-btn tm-btn-sm';
          more.style.width = '100%';
          more.textContent = 'Show more (' + max + ' / ' + matchedItems.length + ')';
          more.addEventListener('click', function () {
            state.limits[g.id] = max + 50;
            renderPluginGroups();
          });
          children.appendChild(more);
        }
        card.appendChild(children);
      }

      box.appendChild(card);
    }

    if (shown === 0) {
      box.innerHTML = '<div class="tm-empty">No discovered plugins match your filter.</div>';
    }
  }

  function renderExtensionsList() {
    var box = document.getElementById('tm-ext-tools-list');
    if (!box) return;
    var inv = global.TM_INVENTORY || {};
    var exts = inv.extensions || [];
    var q = state.query.toLowerCase();
    var filtered = exts.filter(function (ex) {
      return !q || ex.name.toLowerCase().indexOf(q) !== -1 || ex.kind.toLowerCase().indexOf(q) !== -1;
    });

    box.innerHTML = '';
    if (!filtered.length) {
      box.innerHTML = '<div class="tm-empty">No matching CEP extensions or scripts.</div>';
      return;
    }

    for (var i = 0; i < filtered.length; i++) {
      var ex = filtered[i];
      var row = document.createElement('div');
      row.className = 'tm-tree-row';
      row.style.paddingLeft = '8px';
      row.title = 'External extension/script — open via Window > Extensions or File > Scripts in Adobe host. No programmatic Apply.';
      row.innerHTML =
        '<span class="tm-row-name">' + escapeHtml(ex.name) + (ex.version ? ' <span class="tm-row-meta">v' + escapeHtml(ex.version) + '</span>' : '') + '</span>' +
        '<span class="tm-row-meta">' + escapeHtml(ex.hosts) + '</span>' +
        '<span class="tm-status-badge disk">' + escapeHtml(ex.kind) + '</span>';
      box.appendChild(row);
    }
  }

  var searchTimer = null;

  TM.ui = TM.ui || {};
  TM.ui.plugins = {
    mount: function (container) {
      var inv = global.TM_INVENTORY || {};
      var grpCount = (inv.thirdParty && inv.thirdParty.length) || 0;
      var extCount = (inv.extensions && inv.extensions.length) || 0;

      container.innerHTML =
        '<div class="tm-toolbar">' +
        '  <input id="tm-plugins-search" class="tm-input" type="search" placeholder="Search third-party plugins, effects, extensions..." />' +
        '  <button type="button" class="tm-btn tm-btn-sm" id="tm-tab-refresh-plugins">Refresh</button>' +
        '</div>' +
        '<div class="tm-filter-pills" id="tm-plug-filters">' +
        '  <button type="button" class="tm-toggle-pill active" data-st="all">All (' + grpCount + ')</button>' +
        '  <button type="button" class="tm-toggle-pill" data-st="Detected on Disk">Detected on Disk</button>' +
        '  <button type="button" class="tm-toggle-pill" data-st="Verification Required">Verify Req</button>' +
        '  <button type="button" class="tm-toggle-pill" data-st="Manual Application Required">Manual</button>' +
        '  <button type="button" class="tm-toggle-pill" data-st="Unsupported">Unsupported</button>' +
        '</div>' +
        '<div class="tm-note-wrap" id="tm-plugins-rt-note">Binary counts reflect .aex/.prm/.ofx/.blaceplugin files on disk (NOT runtime verification). Universe lacks effect binaries (runtime DLL only). Click Refresh inside host to verify runtime loading.</div>' +
        '<div id="tm-plugins-groups"></div>' +
        '<div class="tm-panel-box" id="tm-plugin-inspector"></div>' +
        '<div class="tm-tree-group open">' +
        '  <div class="tm-tree-folder" style="cursor:default"><span class="tm-tree-title">Installed Extensions &amp; Scripts</span><span class="tm-count-badge">' + extCount + '</span><span class="tm-row-meta">No fake Apply</span></div>' +
        '  <div class="tm-tree-children" id="tm-ext-tools-list" style="max-height:280px;overflow-y:auto"></div>' +
        '</div>';

      var searchEl = document.getElementById('tm-plugins-search');
      searchEl.addEventListener('input', function () {
        state.query = searchEl.value || '';
        if (searchTimer) global.clearTimeout(searchTimer);
        searchTimer = global.setTimeout(function () {
          renderPluginGroups();
          renderExtensionsList();
        }, 150);
      });

      var fltBar = document.getElementById('tm-plug-filters');
      fltBar.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('.tm-toggle-pill') : null;
        if (!b) return;
        state.statusFilter = b.getAttribute('data-st');
        var allB = fltBar.querySelectorAll('.tm-toggle-pill');
        for (var i = 0; i < allB.length; i++) allB[i].classList.toggle('active', allB[i] === b);
        renderPluginGroups();
      });

      var rtBtn = document.getElementById('tm-tab-refresh-plugins');
      if (rtBtn && TM.pluginDiscovery) {
        rtBtn.addEventListener('click', function () {
          TM.pluginDiscovery.refresh(TM.host, { reloadDisk: true }, function (res) {
            var note = document.getElementById('tm-plugins-rt-note');
            if (note && res && res.summary) {
              note.textContent = (res.ok
                ? ('Runtime checked: ' + res.summary.counts.runtimeDetected + ' runtime effect(s), ' + res.summary.counts.verified + ' verified.')
                : (res.reason || 'Disk scan loaded; open Adobe host to run live runtime verification.'));
            }
            if (TM.diagnostics && TM.diagnostics.updatePluginSettingsSummary) {
              TM.diagnostics.updatePluginSettingsSummary();
            }
            renderPluginGroups();
          });
        });
      }

      renderPluginGroups();
      renderExtensionsList();
      TM.inspector.renderItemInspection(document.getElementById('tm-plugin-inspector'), state.selectedPlugin);
    }
  };
}(window));
