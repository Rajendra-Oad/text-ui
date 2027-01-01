(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function el(tag, cls, text) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text !== undefined) d.textContent = text;
    return d;
  }

  TM.stack = {
    render: function (container, options) {
      if (!container) return;
      container.innerHTML = '';

      var opts = options || {};
      var hostId = TM.host.getHostId();
      var caps = TM.capabilities.get(hostId);
      var sel = TM.selection.getState();

      var hd = el('div', 'tm-section-hd');
      hd.appendChild(el('span', 'tm-section-title', 'Applied Effects Stack'));
      var inspectBtn = el('button', 'tm-btn tm-btn-sm', hostId === 'AEFT' ? 'Read Comp' : 'Inspect Clip');
      inspectBtn.type = 'button';
      if (opts.onInspect) inspectBtn.addEventListener('click', opts.onInspect);
      hd.appendChild(inspectBtn);
      container.appendChild(hd);

      var inspected = sel.inspectedClip;
      if (!inspected || !inspected.components || !inspected.components.length) {
        var empty = el('div', 'tm-empty');
        empty.style.padding = '8px 4px';
        empty.textContent = sel.hasSelection
          ? 'Click "' + (hostId === 'AEFT' ? 'Read Comp' : 'Inspect Clip') + '" to read active components from the host.'
          : 'Select a clip/layer in ' + caps.hostLabel + ' to inspect applied components.';
        container.appendChild(empty);
      } else {
        for (var i = 0; i < inspected.components.length; i++) {
          (function (comp) {
            var row = el('div', 'tm-stack-row');
            var status = el('span', 'tm-dot ok');
            status.title = 'Present on selected clip';
            var title = el('span', 'tm-row-name', comp.displayName || comp.matchName || 'Component');
            var propCount = el('span', 'tm-row-meta', (comp.properties ? comp.properties.length : 0) + ' props');

            var verified = /^(Motion|Vector Motion|Opacity|ADBE)/i.test(comp.displayName || comp.matchName || '');
            var badge = el('span', 'tm-status-badge ' + (verified ? 'verified' : 'req'), verified ? 'Editable (KF)' : 'Read-Only');

            row.appendChild(status);
            row.appendChild(title);
            row.appendChild(propCount);
            row.appendChild(badge);
            container.appendChild(row);
          }(inspected.components[i]));
        }
      }

      // Host-gated stack architecture toolbar
      var bar = el('div', 'tm-chip-row');
      bar.style.marginTop = '5px';
      bar.style.marginBottom = '0';

      var gatedActions = [
        { label: 'Reorder', title: hostId === 'PPRO' ? 'Premiere ExtendScript cannot reorder QE-less components reliably (Phase 3 verification).' : 'Planned for Phase 3.', enabled: caps.supportsStackReorder },
        { label: 'Duplicate', title: 'Planned for Phase 3.', enabled: caps.supportsStackDuplicate },
        { label: 'Remove', title: 'Component removal awaits Phase 3 verification.', enabled: caps.supportsStackRemove },
        { label: 'Copy Config', title: 'Snapshot copying awaits Phase 3 verification.', enabled: false }
      ];

      for (var a = 0; a < gatedActions.length; a++) {
        var b = el('button', 'tm-btn tm-btn-sm', gatedActions[a].label);
        b.type = 'button';
        b.disabled = !gatedActions[a].enabled;
        b.title = gatedActions[a].title;
        bar.appendChild(b);
      }

      if (opts.onClearAnimation && (hostId === 'PPRO' || hostId === 'AEFT')) {
        var clr = el('button', 'tm-btn tm-btn-sm danger', 'Remove animation');
        clr.type = 'button';
        clr.disabled = !sel.hasSelection;
        clr.title = 'Remove Tyvani effects and animation keyframes while keeping text styling unchanged.';
        clr.addEventListener('click', function () {
          opts.onClearAnimation(clr);
        });
        clr.addEventListener('blur', function () {
          if (clr.getAttribute && clr.getAttribute('data-confirming') === '1') {
            clr.textContent = 'Remove animation';
            clr.title = 'Remove Tyvani effects and animation keyframes while keeping text styling unchanged.';
            clr.removeAttribute('aria-label');
            clr.removeAttribute('data-confirming');
            clr.classList.remove('is-confirming');
          }
        });
        bar.appendChild(clr);
      }

      container.appendChild(bar);
    }
  };
}(window));
