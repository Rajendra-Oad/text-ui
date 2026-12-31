(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function el(tag, cls, text) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text !== undefined) d.textContent = text;
    return d;
  }

  function computeBarFillStyle(min, max, val) {
    var span = max - min || 1;
    var pct = Math.max(0, Math.min(100, ((val - min) / span) * 100));
    var isBipolar = min < 0 && max > 0;
    var leftPct = 0;
    var widthPct = pct;
    if (isBipolar) {
      var zeroPct = Math.max(0, Math.min(100, ((0 - min) / span) * 100));
      if (val === 0) {
        leftPct = zeroPct;
        widthPct = 0;
      } else if (val > 0) {
        leftPct = zeroPct;
        widthPct = Math.max(0, pct - zeroPct);
      } else {
        leftPct = pct;
        widthPct = Math.max(0, zeroPct - pct);
      }
    }
    return {
      isBipolar: isBipolar,
      pct: pct,
      leftStr: leftPct.toFixed(2) + '%',
      widthStr: widthPct.toFixed(2) + '%',
      thumbLeft: 'calc(' + pct.toFixed(2) + '% - ' + (pct * 0.03).toFixed(2) + 'px)'
    };
  }

  function paintRange(input, displayVal) {
    if (!input) return;
    var min = Number(input.min) || 0;
    var max = Number(input.max) || 100;
    var val = Number(input.value) || 0;
    var geom = computeBarFillStyle(min, max, val);
    var id = input.id;
    var fillEl = id ? document.getElementById(id + '-fill') : null;
    var thumbEl = id ? document.getElementById(id + '-thumb') : null;
    if (fillEl || thumbEl) {
      if (fillEl && fillEl.style) {
        fillEl.style.left = geom.leftStr;
        fillEl.style.width = geom.widthStr;
      }
      if (fillEl && fillEl.parentNode && fillEl.parentNode.classList) {
        fillEl.parentNode.classList.toggle('is-bipolar', geom.isBipolar);
      }
      if (thumbEl && thumbEl.style) {
        thumbEl.style.left = geom.thumbLeft;
      }
      if (displayVal !== undefined && id) {
        var rdEl = document.getElementById(id + '-readout');
        if (rdEl) rdEl.value = displayVal;
      }
      return;
    }
    if (input.style) {
      input.style.background = 'linear-gradient(to right, #f2b33d 0%, #f2b33d ' + geom.pct + '%, #262629 ' + geom.pct + '%, #262629 100%)';
    }
  }

  function defaultFormat(val, unit, decimals) {
    var num = Number(val);
    if (!isFinite(num)) num = 0;
    var fixed = (decimals !== undefined)
      ? Number(num.toFixed(decimals))
      : Number(num.toFixed(3));
    var str = String(fixed);
    if (!unit) return str;
    if (unit === '%' || unit === 'x' || unit === '°') return str + unit;
    return str + ' ' + unit;
  }

  function buildBarSliderHTML(opts) {
    var id = opts.id;
    var rowId = opts.rowId || (id + '-row');
    var label = String(opts.label || '');
    var min = opts.min !== undefined ? Number(opts.min) : 0;
    var max = opts.max !== undefined ? Number(opts.max) : 100;
    var step = opts.step !== undefined ? Number(opts.step) : 1;
    var val = opts.value !== undefined ? Number(opts.value) : min;
    var geom = computeBarFillStyle(min, max, val);
    var formatted = typeof opts.format === 'function' ? opts.format(val) : defaultFormat(val, opts.unit, opts.decimals);
    var safeEsc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

    return '' +
      '<div class="tm-bar-row" id="' + safeEsc(rowId) + '">' +
      '  <span class="tm-bar-label" title="' + safeEsc(label) + '">' + safeEsc(label) + '</span>' +
      '  <div class="tm-bar-track-wrap' + (geom.isBipolar ? ' is-bipolar' : '') + '">' +
      '    <div class="tm-bar-fill" id="' + safeEsc(id) + '-fill" style="left:' + geom.leftStr + ';width:' + geom.widthStr + '"></div>' +
      '    <div class="tm-bar-thumb" id="' + safeEsc(id) + '-thumb" style="left:' + geom.thumbLeft + '"></div>' +
      '    <input id="' + safeEsc(id) + '" class="tm-bar-range tm-range" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="' + safeEsc(label) + '"/>' +
      '  </div>' +
      '  <input id="' + safeEsc(id) + '-readout" class="tm-bar-readout" type="text" value="' + safeEsc(formatted) + '" aria-label="' + safeEsc(label) + ' value"/>' +
      '</div>';
  }

  function bindBarSlider(opts) {
    var id = opts.id;
    var r = document.getElementById(id);
    var rd = document.getElementById(id + '-readout');
    if (!r) return null;

    var formatVal = function (v) {
      return typeof opts.format === 'function' ? opts.format(v) : defaultFormat(v, opts.unit, opts.decimals);
    };
    var syncVisual = function (v) {
      var min = Number(r.min);
      var max = Number(r.max);
      var clamped = Math.max(min, Math.min(max, Number(v)));
      if (Object.is ? Object.is(clamped, -0) : (clamped === 0)) clamped = 0;
      r.value = String(clamped);
      paintRange(r, formatVal(clamped));
      if (rd) rd.textContent = formatVal(clamped);
      return clamped;
    };

    syncVisual(Number(r.value));

    r.addEventListener('input', function () {
      var v = Number(r.value);
      if (v === 0) v = 0;
      paintRange(r, formatVal(v));
      if (rd) rd.textContent = formatVal(v);
      if (typeof opts.onChange === 'function') opts.onChange(v, r);
    });

    if (rd) {
      var commitReadout = function () {
        var rawStr = String(rd.value !== undefined ? rd.value : (rd.textContent || '')).trim();
        var cleaned = rawStr.replace(/,/g, '.').replace(/[^0-9.\-]/g, '');
        var parsed = parseFloat(cleaned);
        if (!isFinite(parsed)) {
          syncVisual(Number(r.value));
          return;
        }
        var clamped = syncVisual(parsed);
        if (typeof opts.onChange === 'function') opts.onChange(clamped, r);
      };
      rd.addEventListener('focus', function () {
        if (typeof rd.select === 'function') rd.select();
      });
      rd.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commitReadout();
          if (typeof rd.blur === 'function') rd.blur();
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          syncVisual(Number(r.value));
          if (typeof rd.blur === 'function') rd.blur();
        }
      });
      rd.addEventListener('blur', function () {
        commitReadout();
      });
    }

    return {
      sync: syncVisual
    };
  }

  function setBarSliderDisabled(id, isDisabled) {
    var r = document.getElementById(id);
    var rd = document.getElementById(id + '-readout');
    var row = document.getElementById(id + '-row') || (r && r.parentNode && r.parentNode.parentNode);
    if (r) r.disabled = !!isDisabled;
    if (rd) rd.disabled = !!isDisabled;
    if (row && row.classList) row.classList.toggle('is-disabled', !!isDisabled);
  }

  function createBarSlider(opts) {
    var wrap = el('div');
    wrap.innerHTML = buildBarSliderHTML(opts);
    return wrap.firstChild || wrap;
  }

  function renderSliderParam(p, onChange) {
    var row = el('div', 'tm-form-row');
    var lbl = el('span', 'tm-label', p.label || p.name);
    lbl.title = p.label || p.name;
    var range = el('input', 'tm-range');
    range.type = 'range';
    range.min = p.min !== undefined ? String(p.min) : '0';
    range.max = p.max !== undefined ? String(p.max) : '100';
    range.step = p.step !== undefined ? String(p.step) : '1';
    range.value = p.value !== undefined ? String(p.value) : '0';
    range.disabled = !!p.readOnly;
    paintRange(range);

    var num = el('input', 'tm-num');
    num.type = 'number';
    num.min = range.min;
    num.max = range.max;
    num.step = range.step;
    num.value = range.value;
    num.disabled = !!p.readOnly;

    if (!p.readOnly && typeof onChange === 'function') {
      range.addEventListener('input', function () {
        num.value = range.value;
        paintRange(range);
        onChange(p.name, Number(range.value));
      });
      num.addEventListener('input', function () {
        var v = Number(num.value);
        if (isFinite(v)) {
          range.value = String(Math.max(Number(range.min), Math.min(Number(range.max), v)));
          paintRange(range);
          onChange(p.name, v);
        }
      });
    }

    row.appendChild(lbl);
    row.appendChild(range);
    row.appendChild(num);
    return row;
  }

  function renderSingleControl(p, onChange) {
    if (p.type === 'slider' || p.type === 'angle') {
      return renderSliderParam({
        name: p.name,
        label: p.label || (p.type === 'angle' ? p.name + ' (°)' : p.name),
        min: p.min !== undefined ? p.min : (p.type === 'angle' ? -360 : 0),
        max: p.max !== undefined ? p.max : (p.type === 'angle' ? 360 : 100),
        step: p.step || 1,
        value: p.value,
        readOnly: p.readOnly
      }, onChange);
    }

    var row = el('div', 'tm-form-row');
    row.appendChild(el('span', 'tm-label', p.label || p.name));

    if (p.type === 'number') {
      var n = el('input', 'tm-num');
      n.type = 'number';
      n.style.flex = '1 1 auto';
      n.value = p.value !== undefined ? String(p.value) : '0';
      n.disabled = !!p.readOnly;
      if (!p.readOnly && onChange) n.addEventListener('input', function () { onChange(p.name, Number(n.value)); });
      row.appendChild(n);
      return row;
    }

    if (p.type === 'position') {
      var wrap = el('div', 'tm-chip-row');
      wrap.style.marginBottom = '0';
      wrap.style.flex = '1 1 auto';
      var valArr = (p.value && p.value.length >= 2) ? p.value : [0, 0];
      var ix = el('input', 'tm-num'); ix.type = 'number'; ix.value = String(valArr[0]); ix.disabled = !!p.readOnly;
      var iy = el('input', 'tm-num'); iy.type = 'number'; iy.value = String(valArr[1]); iy.disabled = !!p.readOnly;
      wrap.appendChild(ix);
      wrap.appendChild(iy);
      if (!p.readOnly && onChange) {
        var upd = function () { onChange(p.name, [Number(ix.value), Number(iy.value)]); };
        ix.addEventListener('input', upd);
        iy.addEventListener('input', upd);
      }
      row.appendChild(wrap);
      return row;
    }

    if (p.type === 'color') {
      var c = el('input', 'tm-color-swatch');
      c.type = 'color';
      c.value = p.value || '#ffffff';
      c.disabled = !!p.readOnly;
      if (!p.readOnly && onChange) c.addEventListener('input', function () { onChange(p.name, c.value); });
      row.appendChild(c);
      row.appendChild(el('span', 'tm-row-meta', c.value));
      return row;
    }

    if (p.type === 'checkbox') {
      var chk = el('input');
      chk.type = 'checkbox';
      chk.checked = !!p.value;
      chk.disabled = !!p.readOnly;
      if (!p.readOnly && onChange) chk.addEventListener('change', function () { onChange(p.name, chk.checked); });
      row.appendChild(chk);
      return row;
    }

    if (p.type === 'dropdown') {
      var sel = el('select', 'tm-select');
      sel.style.flex = '1 1 auto';
      var opts = p.options || [];
      for (var i = 0; i < opts.length; i++) {
        var o = el('option', '', String(opts[i]));
        o.value = String(opts[i]);
        if (String(opts[i]) === String(p.value)) o.selected = true;
        sel.appendChild(o);
      }
      sel.disabled = !!p.readOnly;
      if (!p.readOnly && onChange) sel.addEventListener('change', function () { onChange(p.name, sel.value); });
      row.appendChild(sel);
      return row;
    }

    var txt = el('input', 'tm-input');
    txt.type = 'text';
    txt.value = p.value !== undefined ? String(p.value) : '';
    txt.disabled = !!p.readOnly;
    if (!p.readOnly && onChange) txt.addEventListener('input', function () { onChange(p.name, txt.value); });
    row.appendChild(txt);
    return row;
  }

  TM.inspector = {
    paintRange: paintRange,
    buildBarSliderHTML: buildBarSliderHTML,
    createBarSlider: createBarSlider,
    bindBarSlider: bindBarSlider,
    setBarSliderDisabled: setBarSliderDisabled,
    defaultFormat: defaultFormat,
    syncBarSlider: function (id, val, fmtFn) {
      var r = document.getElementById(id);
      if (!r) return;
      var min = Number(r.min);
      var max = Number(r.max);
      var num = Number(val);
      if (!isFinite(num)) num = min;
      var clamped = isFinite(min) && isFinite(max) ? Math.max(min, Math.min(max, num)) : num;
      r.value = String(clamped);
      var formatted = typeof fmtFn === 'function' ? fmtFn(clamped) : String(clamped);
      paintRange(r, formatted);
      var rd = document.getElementById(id + '-readout');
      if (rd) rd.textContent = formatted;
    },
    renderParams: function (container, params, onChange) {
      if (!container) return;
      container.innerHTML = '';
      if (!params || !params.length) {
        container.appendChild(el('div', 'tm-empty', 'No editable parameters exposed.'));
        return;
      }
      for (var i = 0; i < params.length; i++) {
        var row = renderSingleControl(params[i], onChange);
        if (params[i].keyframeCapable) {
          var badge = el('span', 'tm-status-badge verified', 'KF');
          badge.title = 'Keyframe capable';
          row.appendChild(badge);
        }
        container.appendChild(row);
      }
    },
    renderItemInspection: function (container, item) {
      if (!container) return;
      container.innerHTML = '';
      if (!item) {
        container.appendChild(el('div', 'tm-empty', 'Select an effect or plugin to inspect status and metadata.'));
        return;
      }

      var header = el('div', 'tm-section-hd');
      header.appendChild(el('span', 'tm-section-title', item.name));
      var badgeCls = 'tm-status-badge ';
      if (item.status === 'Host Verified') badgeCls += 'verified';
      else if (item.status === 'Detected on Disk') badgeCls += 'disk';
      else if (item.status === 'Unsupported') badgeCls += 'unsupported';
      else badgeCls += 'req';
      header.appendChild(el('span', badgeCls, item.status || 'Verification Required'));
      container.appendChild(header);

      var metaLines = [
        ['Vendor', item.vendor || 'Adobe Native'],
        ['Category', item.category || '-'],
        ['Hosts', item.hosts || TM.host.getHostId()],
        ['Compute', item.gpu || 'Unknown'],
        ['Mechanism', item.mechanism || 'Awaiting Phase 3 host probe']
      ];
      for (var i = 0; i < metaLines.length; i++) {
        var mr = el('div', 'tm-form-row');
        mr.appendChild(el('span', 'tm-label', metaLines[i][0]));
        var mv = el('span', 'tm-row-meta', metaLines[i][1]);
        mv.style.color = '#d5d9e2';
        mv.style.flex = '1 1 auto';
        mv.style.textAlign = 'right';
        mv.style.overflow = 'hidden';
        mv.style.textOverflow = 'ellipsis';
        mr.appendChild(mv);
        container.appendChild(mr);
      }

      if (item.status !== 'Host Verified') {
        var note = el('div', 'tm-empty');
        note.style.padding = '6px 4px 2px';
        note.style.textAlign = 'left';
        note.style.color = '#d29922';
        note.textContent = item.status === 'Unsupported'
          ? 'Not installed as usable host effects (runtime DLL only). No parameters available.'
          : 'Verification Required: Programmatic insertion and parameter schema mapping arrive in Phase 3. Apply natively in Effect Controls for now.';
        container.appendChild(note);
      } else if (item.verifiedParams && item.verifiedParams.length) {
        var box = el('div');
        box.style.marginTop = '6px';
        TM.inspector.renderParams(box, item.verifiedParams, null);
        container.appendChild(box);
      }
    }
  };
}(window));
