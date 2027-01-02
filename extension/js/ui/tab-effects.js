(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var state = {
    query: '',
    filterText: false,
    filterVerified: false,
    filterInstalled: true,
    expanded: { 'favorites': false, 'Blur & Sharpen': true },
    limits: {},
    selectedItem: null,
    favMap: {}
  };

  try {
    state.favMap = JSON.parse(global.localStorage.getItem('tmPhase2EffectFavs') || '{}') || {};
  } catch (e) { state.favMap = {}; }

  function saveFavs() {
    try { global.localStorage.setItem('tmPhase2EffectFavs', JSON.stringify(state.favMap)); } catch (e) {}
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildFolderModel() {
    var hostId = TM.host.getHostId();
    var targetHost = (hostId === 'AEFT') ? 'AEFT' : 'PPRO';
    var inv = global.TM_INVENTORY || {};
    var nativeList = (inv.native && inv.native[targetHost]) || [];
    var thirdParty = inv.thirdParty || [];
    var presets = inv.presets || {};

    var categories = (targetHost === 'AEFT')
      ? [
          'Favorites', 'Recently Used', 'Animation Presets', 'Text Animators',
          'Blur & Sharpen', 'Distort', 'Generate', 'Expression Controls',
          'Stylize', 'Perspective', 'Transition', 'Color Correction', 'Text', 'Third-Party Effects'
        ]
      : [
          'Favorites', 'Recently Used', 'Presets', 'Blur & Sharpen',
          'Color Correction', 'Distort', 'Generate', 'Perspective',
          'Stylize', 'Transform', 'Video Transitions', 'Other Native', 'Third-Party Effects'
        ];

    var buckets = {};
    var i;
    for (i = 0; i < categories.length; i++) buckets[categories[i]] = [];

    // Populate Native effects
    for (i = 0; i < nativeList.length; i++) {
      var ef = nativeList[i];
      var cat = ef.category;
      if (targetHost === 'AEFT' && cat === 'Video Transitions') cat = 'Transition';
      if (!buckets[cat]) cat = (targetHost === 'AEFT') ? 'Text' : 'Other Native';
      var item = {
        id: 'nat-' + targetHost + '-' + ef.name,
        name: ef.name,
        vendor: 'Adobe Native',
        category: cat,
        status: ef.status || 'Detected on Disk',
        textCompat: !!ef.textCompat,
        hosts: targetHost,
        gpu: 'Host Managed',
        mechanism: ef.status === 'Host Verified'
          ? 'Verified ExtendScript Keyframes (Motion / Opacity)'
          : 'Awaiting Phase 3 effect insertion verification',
        installed: true
      };
      if (state.favMap[item.id]) buckets['Favorites'].push(item);
      if (buckets[cat]) buckets[cat].push(item);
    }

    // AE Text Animators folder
    if (targetHost === 'AEFT' && buckets['Text Animators']) {
      var aeAnims = ['Letter Fade Up', 'Word Fade Up', 'Typewriter', 'Letter Scale Pop', 'Box Highlight Pop', 'Karaoke Word Box', 'Odds Split', 'Decoder Reveal'];
      for (i = 0; i < aeAnims.length; i++) {
        buckets['Text Animators'].push({
          id: 'ae-anim-' + i,
          name: aeAnims[i],
          vendor: 'Tyvani AE Builder',
          category: 'Text Animators',
          status: 'Host Verified',
          textCompat: true,
          hosts: 'AEFT',
          gpu: 'CPU / Vector Text',
          mechanism: 'Native AE Text Animator & Expression Controls',
          installed: true
        });
      }
    }

    // Presets folder inside Effects tree
    if (targetHost === 'PPRO' && presets.pproFiles) {
      for (i = 0; i < presets.pproFiles.length; i++) {
        buckets['Presets'].push({
          id: 'ppro-prfpset-' + i,
          name: presets.pproFiles[i].name,
          vendor: 'Adobe Premiere Preset',
          category: 'Presets',
          status: 'Manual Application Required',
          textCompat: true,
          hosts: 'PPRO',
          gpu: 'Preset Archive (.prfpset)',
          mechanism: 'Native .prfpset file (apply via Premiere Effects panel)',
          installed: true
        });
      }
    } else if (targetHost === 'AEFT' && presets.aeGroups) {
      for (i = 0; i < presets.aeGroups.length; i++) {
        var g = presets.aeGroups[i];
        buckets['Animation Presets'].push({
          id: 'ae-ffx-grp-' + g.folder,
          name: g.folder + ' (' + g.count + ' .ffx presets)',
          vendor: 'Adobe After Effects',
          category: 'Animation Presets',
          status: 'Manual Application Required',
          textCompat: /text|behavior/i.test(g.folder),
          hosts: 'AEFT',
          gpu: 'Preset Archive (.ffx)',
          mechanism: 'See Presets tab for lazy-loaded .ffx listing',
          installed: true
        });
      }
    }

    // Third-Party Effects summary items (excluding Unsupported runtime-only unless filter Installed off)
    for (i = 0; i < thirdParty.length; i++) {
      var tp = thirdParty[i];
      if (tp.hosts !== 'Runtime Only' && tp.hosts.indexOf(targetHost) === -1) continue;
      for (var j = 0; j < (tp.items ? Math.min(tp.items.length, 40) : 0); j++) {
        var tpItem = {
          id: 'tp-' + tp.id + '-' + j,
          name: tp.items[j],
          vendor: tp.vendor,
          category: tp.name,
          status: tp.status,
          textCompat: /glow|shadow|blur|displace|glitch|scale|motion|bevel|fill|ramp/i.test(tp.items[j]),
          hosts: tp.hosts,
          gpu: tp.gpu,
          mechanism: 'Third-party plugin binary in MediaCore / Plug-ins',
          installed: tp.status !== 'Unsupported'
        };
        if (state.favMap[tpItem.id]) buckets['Favorites'].push(tpItem);
        buckets['Third-Party Effects'].push(tpItem);
      }
    }

    // Filter out empty buckets except Favorites/Recently Used when unfiltered
    var folders = [];
    var q = state.query.toLowerCase();
    for (i = 0; i < categories.length; i++) {
      var catName = categories[i];
      var src = buckets[catName] || [];
      var filtered = [];
      for (var k = 0; k < src.length; k++) {
        var it = src[k];
        if (state.filterText && !it.textCompat) continue;
        if (state.filterVerified && it.status !== 'Host Verified') continue;
        if (state.filterInstalled && !it.installed) continue;
        if (q && it.name.toLowerCase().indexOf(q) === -1 &&
          it.vendor.toLowerCase().indexOf(q) === -1 &&
          String(it.category || '').toLowerCase().indexOf(q) === -1) continue;
        filtered.push(it);
      }
      if (filtered.length === 0) continue;
      folders.push({ name: catName, items: filtered });
    }
    return folders;
  }

  function statusClass(st) {
    if (st === 'Host Verified') return 'verified';
    if (st === 'Detected on Disk') return 'disk';
    if (st === 'Unsupported') return 'unsupported';
    return 'req';
  }

  function renderTree() {
    var treeEl = document.getElementById('tm-effects-tree');
    if (!treeEl) return;
    var folders = buildFolderModel();
    treeEl.innerHTML = '';

    var inspEl = document.getElementById('tm-effects-inspector');
    if (inspEl) inspEl.hidden = !state.selectedItem && folders.length === 0;
    var q = state.query.trim();
    if (folders.length === 0) {
      var emptyWrap = document.createElement('div');
      emptyWrap.className = 'tm-empty';
      emptyWrap.id = 'tm-effects-empty';
      var emptyMsg = document.createElement('div');
      emptyMsg.style.marginBottom = '8px';
      emptyMsg.textContent = q
        ? ('No effects match "' + q + '".')
        : 'No effects found yet. Scanning installed effects requires Premiere Pro or After Effects.';
      emptyWrap.appendChild(emptyMsg);
      if (q) {
        var clrBtn = document.createElement('button');
        clrBtn.type = 'button';
        clrBtn.className = 'tm-btn tm-btn-sm';
        clrBtn.textContent = 'Clear search';
        clrBtn.addEventListener('click', function () {
          state.query = '';
          var si = document.getElementById('tm-effects-search');
          if (si) si.value = '';
          renderTree();
        });
        emptyWrap.appendChild(clrBtn);
      } else {
        var refBtn = document.createElement('button');
        refBtn.type = 'button';
        refBtn.className = 'tm-btn tm-btn-sm';
        refBtn.id = 'tm-effects-refresh-btn';
        refBtn.textContent = 'Refresh';
        refBtn.addEventListener('click', function () {
          var hdrRef = document.getElementById('tm-btn-refresh');
          if (hdrRef && typeof hdrRef.click === 'function') {
            hdrRef.click();
          } else if (TM.pluginDiscovery && typeof TM.pluginDiscovery.refresh === 'function') {
            TM.pluginDiscovery.refresh(TM.host, { reloadDisk: true }, function () { renderTree(); });
          } else {
            renderTree();
          }
        });
        emptyWrap.appendChild(refBtn);
      }
      treeEl.appendChild(emptyWrap);
      return;
    }
    for (var i = 0; i < folders.length; i++) {
      (function (folder) {
        var isOpen = !!q || !!state.expanded[folder.name];
        var grp = document.createElement('div');
        grp.className = 'tm-tree-group' + (isOpen ? ' open' : '');

        var hd = document.createElement('button');
        hd.type = 'button';
        hd.className = 'tm-tree-folder';
        hd.setAttribute('data-folder', folder.name);
        hd.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        hd.innerHTML =
          '<svg class="tm-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 3l3 3-3 3"/></svg>' +
          '<span class="tm-tree-title">' + escapeHtml(folder.name) + '</span>' +
          '<span class="tm-count-badge">' + folder.items.length + '</span>';

        hd.addEventListener('click', function () {
          state.expanded[folder.name] = !state.expanded[folder.name];
          renderTree();
        });
        grp.appendChild(hd);

        // Lazy DOM rendering: only mount child rows when expanded!
        if (isOpen) {
          var body = document.createElement('div');
          body.className = 'tm-tree-children';
          if (folder.items.length === 0) {
            body.innerHTML = '<div class="tm-empty" style="padding:6px">Empty folder</div>';
          } else {
            var limit = state.limits[folder.name] || 50;
            var max = Math.min(limit, folder.items.length);
            for (var r = 0; r < max; r++) {
              (function (item) {
                var row = document.createElement('div');
                row.className = 'tm-tree-row' + (state.selectedItem && state.selectedItem.id === item.id ? ' active' : '');
                row.tabIndex = 0;
                row.setAttribute('data-id', item.id);

                var fav = document.createElement('button');
                fav.type = 'button';
                fav.className = 'tm-stage-btn';
                fav.style.height = '16px';
                fav.style.padding = '0 4px';
                var isFavEf = !!state.favMap[item.id];
                fav.textContent = isFavEf ? '★' : '☆';
                fav.title = isFavEf ? 'Remove favorite effect' : 'Add favorite effect';
                fav.setAttribute('aria-label', (isFavEf ? 'Remove favorite effect ' : 'Add favorite effect ') + item.name);
                fav.setAttribute('aria-pressed', isFavEf ? 'true' : 'false');
                fav.addEventListener('click', function (ev) {
                  ev.stopPropagation();
                  if (state.favMap[item.id]) delete state.favMap[item.id];
                  else state.favMap[item.id] = true;
                  saveFavs();
                  renderTree();
                });

                var nm = document.createElement('span');
                nm.className = 'tm-row-name';
                nm.textContent = item.name;

                var meta = document.createElement('span');
                meta.className = 'tm-row-meta';
                meta.textContent = item.vendor === 'Adobe Native' ? '' : item.vendor;

                var badge = document.createElement('span');
                badge.className = 'tm-status-badge ' + statusClass(item.status);
                badge.textContent = item.status === 'Detected on Disk' ? 'On Disk' :
                  (item.status === 'Manual Application Required' ? 'Manual' :
                  (item.status === 'Verification Required' ? 'Needs check' : item.status));

                row.appendChild(fav);
                row.appendChild(nm);
                if (meta.textContent) row.appendChild(meta);
                row.appendChild(badge);

                row.addEventListener('click', function () {
                  selectEffect(item);
                });
                body.appendChild(row);
              }(folder.items[r]));
            }
            if (folder.items.length > max) {
              var moreBtn = document.createElement('button');
              moreBtn.type = 'button';
              moreBtn.className = 'tm-btn tm-btn-sm';
              moreBtn.style.width = '100%';
              moreBtn.textContent = 'Show more (' + max + ' / ' + folder.items.length + ')';
              moreBtn.addEventListener('click', function () {
                state.limits[folder.name] = max + 60;
                renderTree();
              });
              body.appendChild(moreBtn);
            }
          }
          grp.appendChild(body);
        }
        treeEl.appendChild(grp);
      }(folders[i]));
    }
  }

  function selectEffect(item) {
    state.selectedItem = item;
    TM.preview.setAccuracyMode(item.status === 'Host Verified' ? 'live' : 'approx');
    renderTree();
    TM.inspector.renderItemInspection(document.getElementById('tm-effects-inspector'), item);
  }

  function handleTreeKeyboard(ev) {
    var focusables = Array.prototype.slice.call(document.querySelectorAll('#tm-effects-tree .tm-tree-folder, #tm-effects-tree .tm-tree-row'));
    var idx = focusables.indexOf(document.activeElement);
    if (idx === -1) return;
    if (ev.key === 'ArrowDown' && idx < focusables.length - 1) {
      ev.preventDefault();
      focusables[idx + 1].focus();
    } else if (ev.key === 'ArrowUp' && idx > 0) {
      ev.preventDefault();
      focusables[idx - 1].focus();
    } else if (ev.key === 'ArrowRight') {
      var fn = document.activeElement.getAttribute('data-folder');
      if (fn && !state.expanded[fn]) {
        ev.preventDefault();
        state.expanded[fn] = true;
        renderTree();
      }
    } else if (ev.key === 'ArrowLeft') {
      var fnL = document.activeElement.getAttribute('data-folder');
      if (fnL && state.expanded[fnL]) {
        ev.preventDefault();
        state.expanded[fnL] = false;
        renderTree();
      }
    } else if (ev.key === 'Enter' && document.activeElement.classList.contains('tm-tree-row')) {
      ev.preventDefault();
      document.activeElement.click();
    }
  }

  var searchDebounce = null;

  TM.ui = TM.ui || {};
  TM.ui.effects = {
    mount: function (container, opts) {
      var callbacks = opts || {};
      var hostId = TM.host.getHostId();
      container.innerHTML =
        '<div class="tm-toolbar">' +
        '  <input id="tm-effects-search" class="tm-input" type="search" placeholder="Search effects or manufacturer (' + escapeHtml(hostId) + ')..." />' +
        '</div>' +
        '<div class="tm-filter-pills">' +
        '  <button type="button" class="tm-toggle-pill" id="tm-ef-flt-text">Text-Compatible</button>' +
        '  <button type="button" class="tm-toggle-pill" id="tm-ef-flt-ver">Host Verified</button>' +
        '  <button type="button" class="tm-toggle-pill active" id="tm-ef-flt-inst">Installed Only</button>' +
        '</div>' +
        '<div id="tm-effects-tree" role="tree"></div>' +
        '<div class="tm-panel-box" id="tm-effects-inspector"></div>' +
        '<div class="tm-panel-box" id="tm-effects-stack"></div>';

      var sInput = document.getElementById('tm-effects-search');
      sInput.addEventListener('input', function () {
        state.query = sInput.value || '';
        if (searchDebounce) global.clearTimeout(searchDebounce);
        searchDebounce = global.setTimeout(renderTree, 150);
      });

      document.getElementById('tm-ef-flt-text').addEventListener('click', function () {
        state.filterText = !state.filterText;
        this.classList.toggle('active', state.filterText);
        renderTree();
      });
      document.getElementById('tm-ef-flt-ver').addEventListener('click', function () {
        state.filterVerified = !state.filterVerified;
        this.classList.toggle('active', state.filterVerified);
        renderTree();
      });
      document.getElementById('tm-ef-flt-inst').addEventListener('click', function () {
        state.filterInstalled = !state.filterInstalled;
        this.classList.toggle('active', state.filterInstalled);
        renderTree();
      });

      document.getElementById('tm-effects-tree').addEventListener('keydown', handleTreeKeyboard);

      renderTree();
      TM.inspector.renderItemInspection(document.getElementById('tm-effects-inspector'), state.selectedItem);
      TM.stack.render(document.getElementById('tm-effects-stack'), {
        onInspect: callbacks.onInspect,
        onClearAnimation: callbacks.onClearAnimation
      });
    },
    refreshStack: function (opts) {
      TM.stack.render(document.getElementById('tm-effects-stack'), opts || {});
    },
    getSelected: function () { return state.selectedItem; }
  };
}(window));
