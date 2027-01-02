(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  TM.ui = TM.ui || {};

  var state = {
    rawInput: '',
    totalDuration: 4.0,
    wordsPerChunk: 1, // 1 | 2
    chunkMode: 'words', // 'cue' | 'words'
    style: 'pop', // pop | highlight | reveal
    cues: [], // [{ startTime, endTime, text }]
    cuesDirty: false,
    parsed: null
  };

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatSec(n) {
    var v = Number(n);
    if (!isFinite(v) || v < 0) v = 0;
    return Number(v.toFixed(2));
  }

  function normalizeCuesList(list) {
    var out = [];
    for (var i = 0; i < (list || []).length; i++) {
      var item = list[i];
      if (!item) continue;
      var st = formatSec(item.startTime);
      var en = formatSec(item.endTime);
      if (en <= st) en = formatSec(st + 0.05);
      out.push({
        startTime: st,
        endTime: en,
        text: String(item.text || '')
      });
    }
    return out;
  }

  function buildWordChunksFromCues(cues, wordsPerChunk) {
    var size = Number(wordsPerChunk) === 2 ? 2 : 1;
    var seg = TM.segmentation;
    var words = [];
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      var txt = String(c.text || '').trim();
      if (!txt) continue;
      var tokens = (seg && seg.segment)
        ? seg.segment(txt, 'word').units.map(function (u) { return u.text; })
        : txt.split(/\s+/).filter(Boolean);
      if (!tokens.length) continue;
      var st = Math.max(0, Number(c.startTime) || 0);
      var en = Math.max(st + 0.05, Number(c.endTime) || (st + 0.4));
      var span = en - st;
      var step = span / tokens.length;
      for (var w = 0; w < tokens.length; w++) {
        words.push({
          word: tokens[w],
          startTime: Number((st + w * step).toFixed(4)),
          endTime: Number((st + (w + 1) * step).toFixed(4)),
          captionGroup: i + 1,
          estimated: true
        });
      }
    }
    var chunks = (TM.captionTiming && TM.captionTiming.chunkWords)
      ? TM.captionTiming.chunkWords(words, size)
      : [];
    var maxEnd = chunks.length ? chunks[chunks.length - 1].endTime : 0;
    return {
      sourceFormat: 'srt',
      wordsPerChunk: size,
      totalDuration: Number(Math.max(0.2, maxEnd).toFixed(4)),
      cues: cues.slice(),
      words: words,
      chunks: chunks,
      fullText: words.map(function (w) { return w.word; }).join(' ')
    };
  }

  function parseInputIntoState(autoCueOnSrt) {
    if (!TM.captionTiming || !TM.captionTiming.buildWordChunksFromInput) return;
    var text = state.rawInput || '';
    var hasText = text.trim().length > 0;
    state.cuesDirty = false;
    if (!hasText) {
      state.cues = [];
      state.parsed = null;
      return;
    }
    var isSrt = /-->/.test(text);
    if (isSrt && TM.captionTiming.parseSRT) {
      var srt = TM.captionTiming.parseSRT(text, { allowEstimatedWords: true });
      state.cues = normalizeCuesList(srt.cues || []);
      if (autoCueOnSrt && state.cues.length) {
        state.chunkMode = 'cue';
      }
      if (state.cues.length) {
        state.totalDuration = formatSec(state.cues[state.cues.length - 1].endTime);
      }
      state.parsed = buildWordChunksFromCues(state.cues, state.wordsPerChunk);
      return;
    }
    state.parsed = TM.captionTiming.buildWordChunksFromInput(text, {
      wordsPerChunk: state.wordsPerChunk,
      totalDuration: state.totalDuration
    });
    state.cues = normalizeCuesList(state.parsed.chunks || []);
  }

  function updateStatusAndButtons(container) {
    var statusEl = container.querySelector('#tm-cap-status');
    var durInp = container.querySelector('#tm-cap-duration');
    var applyBtn = container.querySelector('#tm-cap-apply');
    var count = state.chunkMode === 'cue'
      ? state.cues.length
      : (state.parsed && state.parsed.chunks ? state.parsed.chunks.length : 0);

    var maxEnd = 0;
    var activeList = state.chunkMode === 'cue'
      ? state.cues
      : (state.parsed && state.parsed.chunks ? state.parsed.chunks : []);
    for (var i = 0; i < activeList.length; i++) {
      var e = Number(activeList[i].endTime) || 0;
      if (e > maxEnd) maxEnd = e;
    }

    if (durInp && maxEnd > 0 && state.chunkMode === 'cue') {
      durInp.value = String(formatSec(maxEnd));
    }

    if (applyBtn) applyBtn.disabled = count === 0;
    if (!statusEl) return;
    if (count === 0) {
      statusEl.textContent = 'Import an .srt file or paste text to preview and edit timed cues.';
      return;
    }
    if (state.chunkMode === 'cue') {
      statusEl.textContent =
        count +
        ' cue(s) · 0.00s → ' +
        formatSec(maxEnd).toFixed(2) +
        's' +
        (state.cuesDirty ? ' · edited' : ' · editable');
    } else {
      var modeLabel = state.parsed && state.parsed.sourceFormat === 'srt' ? 'SRT timestamps' : 'Even timing';
      statusEl.textContent =
        count +
        ' chunk(s) · ' +
        state.wordsPerChunk +
        ' word/chunk · ' +
        modeLabel +
        ' (' +
        formatSec(maxEnd || state.totalDuration).toFixed(2) +
        's)';
    }
  }

  function syncChunkSegUI(container) {
    var chunkSeg = container.querySelector('#tm-cap-chunk-seg');
    if (!chunkSeg || !chunkSeg.querySelectorAll) return;
    var activeVal = state.chunkMode === 'cue' ? 'cue' : String(state.wordsPerChunk);
    var btns = chunkSeg.querySelectorAll('button[data-chunk]');
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute('data-chunk') === activeVal;
      btns[i].classList.toggle('active', active);
      btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function renderCueEditor(container) {
    var listEl = container.querySelector('#tm-cap-preview');
    var addRow = container.querySelector('#tm-cap-add-row');
    if (!listEl) return;

    if (state.chunkMode === 'cue') {
      if (addRow) addRow.hidden = false;
      if (!state.cues.length) {
        listEl.innerHTML = '';
        updateStatusAndButtons(container);
        return;
      }
      var cueHtml = '<div class="tm-cap-cue-list" id="tm-cap-cue-list" role="list" aria-label="Caption cue list">';
      for (var ci = 0; ci < state.cues.length; ci++) {
        var cue = state.cues[ci];
        var num = ci + 1;
        cueHtml +=
          '<div class="tm-cap-cue-row" role="listitem" data-cue-idx="' + ci + '">' +
          '  <span class="tm-cap-cue-idx">' + num + '</span>' +
          '  <input type="number" class="tm-input tm-cap-cue-time tm-cap-cue-start" data-cue-idx="' + ci + '" min="0" step="0.05" value="' + formatSec(cue.startTime) + '" aria-label="Cue ' + num + ' start seconds" title="Start time (s)" />' +
          '  <input type="number" class="tm-input tm-cap-cue-time tm-cap-cue-end" data-cue-idx="' + ci + '" min="0.05" step="0.05" value="' + formatSec(cue.endTime) + '" aria-label="Cue ' + num + ' end seconds" title="End time (s)" />' +
          '  <input type="text" class="tm-input tm-cap-cue-text" data-cue-idx="' + ci + '" value="' + escapeHtml(cue.text) + '" aria-label="Cue ' + num + ' text" placeholder="Cue text..." />' +
          '  <button type="button" class="tm-btn tm-btn-sm tm-cap-cue-del" data-cue-idx="' + ci + '" title="Remove cue ' + num + '" aria-label="Remove cue ' + num + '">&times;</button>' +
          '</div>';
      }
      cueHtml += '</div>';
      listEl.innerHTML = cueHtml;
      updateStatusAndButtons(container);
      return;
    }

    if (addRow) addRow.hidden = true;
    var chunks = (state.parsed && state.parsed.chunks) ? state.parsed.chunks : [];
    if (!chunks.length) {
      listEl.innerHTML = '';
      updateStatusAndButtons(container);
      return;
    }
    var maxShow = Math.min(20, chunks.length);
    var html = '';
    for (var i = 0; i < maxShow; i++) {
      var c = chunks[i];
      html +=
        '<div class="tm-cap-chip">' +
        '<span class="tm-cap-time">' +
        c.startTime.toFixed(2) +
        's</span>' +
        '<span class="tm-cap-txt">' +
        escapeHtml(c.text) +
        '</span>' +
        '</div>';
    }
    if (chunks.length > maxShow) {
      html +=
        '<div class="tm-cap-more">+' +
        (chunks.length - maxShow) +
        ' more chunk(s)</div>';
    }
    listEl.innerHTML = html;
    updateStatusAndButtons(container);
  }

  function recomputePreview(container, opts) {
    var autoCue = !!(opts && opts.autoCueOnSrt);
    if (!(opts && opts.keepCues)) {
      parseInputIntoState(autoCue);
    } else if (state.cues.length) {
      state.parsed = buildWordChunksFromCues(state.cues, state.wordsPerChunk);
    }
    syncChunkSegUI(container);
    renderCueEditor(container);
  }

  function buildSortedApplyPayload() {
    if (state.chunkMode === 'cue') {
      var cleaned = [];
      for (var i = 0; i < state.cues.length; i++) {
        var cue = state.cues[i];
        if (!cue) continue;
        var txt = String(cue.text || '').trim();
        if (!txt) continue;
        var st = Math.max(0, Number(cue.startTime) || 0);
        var en = Math.max(st + 0.05, Number(cue.endTime) || (st + 0.4));
        cleaned.push({
          index: cleaned.length,
          text: txt,
          wordCount: txt.split(/\s+/).filter(Boolean).length,
          startTime: Number(st.toFixed(4)),
          endTime: Number(en.toFixed(4)),
          captionGroup: i + 1
        });
      }
      cleaned.sort(function (a, b) { return a.startTime - b.startTime; });
      for (var j = 0; j < cleaned.length - 1; j++) {
        if (cleaned[j].endTime > cleaned[j + 1].startTime) {
          cleaned[j].endTime = Number(Math.max(cleaned[j].startTime + 0.05, cleaned[j + 1].startTime).toFixed(4));
        }
      }
      var totalDur = cleaned.length ? cleaned[cleaned.length - 1].endTime : 0;
      return {
        mode: 'cues',
        style: state.style,
        wordsPerChunk: 0,
        totalDuration: Number(totalDur.toFixed(4)),
        sourceFormat: 'srt',
        fullText: cleaned.map(function (c) { return c.text; }).join('\n'),
        chunks: cleaned
      };
    }

    if (!state.parsed || !state.parsed.chunks.length) return null;
    return {
      mode: 'words',
      style: state.style,
      wordsPerChunk: state.wordsPerChunk,
      totalDuration: state.parsed.totalDuration,
      sourceFormat: state.parsed.sourceFormat,
      fullText: state.parsed.fullText,
      chunks: state.parsed.chunks
    };
  }

  TM.ui.captions = {
    mount: function (container, callbacks) {
      callbacks = callbacks || {};
      var onToast = typeof callbacks.onToast === 'function' ? callbacks.onToast : function () {};

      var hostId = TM.host && TM.host.getHostId ? TM.host.getHostId() : 'BROWSER';
      var hostHint =
        hostId === 'AEFT'
          ? 'Applies timed cue hold-keyframes (Cues mode) or a native AE Word Text Animator (1–2 words) to the selected text layer.'
          : hostId === 'PPRO'
            ? 'Generates sequential caption clips on a free track above your selected text clip.'
            : 'Preview mode — open inside Premiere Pro or After Effects to apply timed captions.';

      container.innerHTML =
        '<div class="tm-panel-box tm-cap-box">' +
        '  <div class="tm-section-hd">' +
        '    <span class="tm-section-title">Word-by-Word Captions</span>' +
        '    <span class="tm-status-badge tm-chip-neutral">' +
        escapeHtml(hostId === 'BROWSER' ? 'Preview' : hostId) +
        '</span>' +
        '  </div>' +
        '  <div class="tm-note-wrap">' +
        escapeHtml(hostHint) +
        '</div>' +
        '  <div class="tm-form-row tm-cap-import-row">' +
        '    <input id="tm-cap-file" type="file" accept=".srt,.txt" hidden />' +
        '    <button type="button" class="tm-btn tm-btn-sm" id="tm-cap-import-btn">Import .srt</button>' +
        '    <label class="tm-cap-dur-label" for="tm-cap-duration">Duration (s)</label>' +
        '    <input id="tm-cap-duration" class="tm-input tm-cap-dur-input" type="number" min="0.5" max="600" step="0.1" value="' +
        escapeHtml(state.totalDuration) +
        '" />' +
        '  </div>' +
        '  <div class="tm-form-row">' +
        '    <textarea id="tm-cap-input" class="tm-input tm-cap-textarea" rows="4" placeholder="Paste .srt cues or plain text here...">' +
        escapeHtml(state.rawInput) +
        '</textarea>' +
        '  </div>' +
        '  <div class="tm-form-row tm-cap-ctrl-row">' +
        '    <span class="tm-label">Mode</span>' +
        '    <div class="tm-seg tm-seg-compact" id="tm-cap-chunk-seg" role="group" aria-label="Caption chunk mode">' +
        '      <button type="button" data-chunk="cue" class="' +
        (state.chunkMode === 'cue' ? 'active' : '') +
        '" aria-pressed="' +
        (state.chunkMode === 'cue' ? 'true' : 'false') +
        '">Cues</button>' +
        '      <button type="button" data-chunk="1" class="' +
        (state.chunkMode !== 'cue' && state.wordsPerChunk === 1 ? 'active' : '') +
        '" aria-pressed="' +
        (state.chunkMode !== 'cue' && state.wordsPerChunk === 1 ? 'true' : 'false') +
        '">1 word</button>' +
        '      <button type="button" data-chunk="2" class="' +
        (state.chunkMode !== 'cue' && state.wordsPerChunk === 2 ? 'active' : '') +
        '" aria-pressed="' +
        (state.chunkMode !== 'cue' && state.wordsPerChunk === 2 ? 'true' : 'false') +
        '">2 words</button>' +
        '    </div>' +
        '  </div>' +
        '  <div class="tm-form-row tm-cap-ctrl-row">' +
        '    <span class="tm-label">Style</span>' +
        '    <div class="tm-seg tm-seg-compact" id="tm-cap-style-seg" role="group" aria-label="Caption animation style">' +
        '      <button type="button" data-style="pop" class="' +
        (state.style === 'pop' ? 'active' : '') +
        '" aria-pressed="' +
        (state.style === 'pop' ? 'true' : 'false') +
        '">Pop</button>' +
        '      <button type="button" data-style="highlight" class="' +
        (state.style === 'highlight' ? 'active' : '') +
        '" aria-pressed="' +
        (state.style === 'highlight' ? 'true' : 'false') +
        '">Highlight</button>' +
        '      <button type="button" data-style="reveal" class="' +
        (state.style === 'reveal' ? 'active' : '') +
        '" aria-pressed="' +
        (state.style === 'reveal' ? 'true' : 'false') +
        '">Reveal</button>' +
        '    </div>' +
        '  </div>' +
        '  <div class="tm-note-wrap" id="tm-cap-status"></div>' +
        '  <div class="tm-cap-preview" id="tm-cap-preview"></div>' +
        '  <div class="tm-form-row tm-cap-add-row" id="tm-cap-add-row" hidden>' +
        '    <button type="button" class="tm-btn tm-btn-sm" id="tm-cap-add-cue">+ Add cue</button>' +
        '  </div>' +
        '  <div class="tm-form-row tm-cap-actions">' +
        '    <button type="button" class="tm-btn primary tm-cap-apply-btn" id="tm-cap-apply" disabled>Apply All</button>' +
        '    <button type="button" class="tm-btn" id="tm-cap-export-btn">Export .srt</button>' +
        '    <button type="button" class="tm-btn" id="tm-cap-clear">Clear</button>' +
        '  </div>' +
        '</div>';

      var fileInp = container.querySelector('#tm-cap-file');
      var importBtn = container.querySelector('#tm-cap-import-btn');
      var textArea = container.querySelector('#tm-cap-input');
      var durInp = container.querySelector('#tm-cap-duration');
      var chunkSeg = container.querySelector('#tm-cap-chunk-seg');
      var styleSeg = container.querySelector('#tm-cap-style-seg');
      var previewEl = container.querySelector('#tm-cap-preview');
      var addCueBtn = container.querySelector('#tm-cap-add-cue');
      var applyBtn = container.querySelector('#tm-cap-apply');
      var clearBtn = container.querySelector('#tm-cap-clear');
      var exportBtn = container.querySelector('#tm-cap-export-btn');
      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          function fmtSrt(sec) {
            var s = Math.max(0, Number(sec) || 0);
            var h = Math.floor(s / 3600);
            var m = Math.floor((s % 3600) / 60);
            var ss = Math.floor(s % 60);
            var ms = Math.round((s - Math.floor(s)) * 1000);
            if (ms >= 1000) { ms = 0; ss++; }
            function p2(n) { return n < 10 ? '0' + n : String(n); }
            function p3(n) { return n < 10 ? '00' + n : (n < 100 ? '0' + n : String(n)); }
            return p2(h) + ':' + p2(m) + ':' + p2(ss) + ',' + p3(ms);
          }
          var list = (state.cues && state.cues.length) ? state.cues : (state.parsed && state.parsed.chunks ? state.parsed.chunks : []);
          if (!list.length) {
            onToast('No cues to export. Import an .srt or add cues first.', true);
            return;
          }
          var lines = [];
          for (var ei = 0; ei < list.length; ei++) {
            var c = list[ei];
            var st = (c.startTime !== undefined) ? c.startTime : (c.startSec || 0);
            var en = (c.endTime !== undefined) ? c.endTime : (c.endSec || (st + 1));
            if (en <= st) en = st + 0.05;
            lines.push((ei + 1) + '\n' + fmtSrt(st) + ' --> ' + fmtSrt(en) + '\n' + String(c.text || '').trim());
          }
          var srtText = lines.join('\n\n') + '\n';
          try {
            if (typeof Blob === 'function' && global.URL && typeof global.URL.createObjectURL === 'function' && document.createElement) {
              var blob = new Blob([srtText], { type: 'text/plain;charset=utf-8' });
              var url = global.URL.createObjectURL(blob);
              var a = document.createElement('a');
              a.href = url;
              a.download = 'tyvani-captions.srt';
              if (document.body) document.body.appendChild(a);
              a.click();
              if (document.body && a.parentNode === document.body) document.body.removeChild(a);
              if (global.setTimeout) global.setTimeout(function () { try { global.URL.revokeObjectURL(url); } catch (eR) {} }, 500);
              onToast('Exported ' + list.length + ' cue(s) to tyvani-captions.srt.', false);
            } else {
              onToast('SRT export is unavailable in this environment.', true);
            }
          } catch (eEx) {
            onToast('Could not export .srt: ' + (eEx && eEx.message ? eEx.message : String(eEx)), true);
          }
        });
      }

      if (importBtn && fileInp) {
        importBtn.addEventListener('click', function () {
          fileInp.value = '';
          fileInp.click();
        });
        fileInp.addEventListener('change', function () {
          var f = fileInp.files && fileInp.files[0];
          if (!f) return;
          var reader = new global.FileReader();
          reader.onload = function () {
            state.rawInput = String(reader.result || '');
            if (textArea) textArea.value = state.rawInput;
            recomputePreview(container, { autoCueOnSrt: true });
            onToast('Loaded ' + f.name + ' (' + state.cues.length + ' cue(s))', false);
          };
          reader.onerror = function () {
            onToast('Could not read caption file.', true);
          };
          reader.readAsText(f, 'utf-8');
        });
      }

      if (textArea) {
        textArea.addEventListener('input', function () {
          state.rawInput = textArea.value || '';
          recomputePreview(container, { autoCueOnSrt: true });
        });
      }

      if (durInp) {
        durInp.addEventListener('input', function () {
          var v = Number(durInp.value);
          if (isFinite(v) && v >= 0.5) {
            state.totalDuration = v;
            if (state.chunkMode !== 'cue' || !/-->/.test(state.rawInput || '')) {
              recomputePreview(container, { keepCues: state.cuesDirty });
            }
          }
        });
      }

      if (chunkSeg) {
        chunkSeg.addEventListener('click', function (ev) {
          var b = ev.target && ev.target.closest ? ev.target.closest('button[data-chunk]') : null;
          if (!b) return;
          var rawMode = b.getAttribute('data-chunk');
          if (rawMode === 'cue') {
            state.chunkMode = 'cue';
          } else {
            state.chunkMode = 'words';
            state.wordsPerChunk = Number(rawMode) === 2 ? 2 : 1;
          }
          recomputePreview(container, { keepCues: state.cuesDirty || state.cues.length > 0 });
        });
      }

      if (styleSeg) {
        styleSeg.addEventListener('click', function (ev) {
          var b = ev.target && ev.target.closest ? ev.target.closest('button[data-style]') : null;
          if (!b) return;
          var st = String(b.getAttribute('data-style') || 'pop');
          state.style = st === 'highlight' || st === 'reveal' ? st : 'pop';
          var btns = styleSeg.querySelectorAll('button[data-style]');
          for (var i = 0; i < btns.length; i++) {
            var active = btns[i] === b;
            btns[i].classList.toggle('active', active);
            btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
          }
        });
      }

      if (previewEl) {
        previewEl.addEventListener('input', function (ev) {
          var target = ev.target;
          if (!target || !target.getAttribute) return;
          var idxAttr = target.getAttribute('data-cue-idx');
          if (idxAttr === null) return;
          var idx = Number(idxAttr);
          var cue = state.cues[idx];
          if (!cue) return;
          if (target.classList && target.classList.contains('tm-cap-cue-text')) {
            cue.text = target.value;
            state.cuesDirty = true;
            updateStatusAndButtons(container);
          } else if (target.classList && target.classList.contains('tm-cap-cue-start')) {
            var stVal = Number(target.value);
            if (isFinite(stVal) && stVal >= 0) {
              cue.startTime = formatSec(stVal);
              if (cue.endTime <= cue.startTime) {
                cue.endTime = formatSec(cue.startTime + 0.05);
              }
              state.cuesDirty = true;
              updateStatusAndButtons(container);
            }
          } else if (target.classList && target.classList.contains('tm-cap-cue-end')) {
            var enVal = Number(target.value);
            if (isFinite(enVal) && enVal > 0) {
              cue.endTime = formatSec(Math.max(cue.startTime + 0.05, enVal));
              state.cuesDirty = true;
              updateStatusAndButtons(container);
            }
          }
        });

        previewEl.addEventListener('change', function (ev) {
          var target = ev.target;
          if (!target || !target.getAttribute) return;
          var idxAttr = target.getAttribute('data-cue-idx');
          if (idxAttr === null) return;
          var idx = Number(idxAttr);
          var cue = state.cues[idx];
          if (!cue) return;
          if (target.classList && (target.classList.contains('tm-cap-cue-start') || target.classList.contains('tm-cap-cue-end'))) {
            var row = target.parentNode;
            var enInp = row && row.querySelector ? row.querySelector('.tm-cap-cue-end') : null;
            if (cue.endTime <= cue.startTime) cue.endTime = formatSec(cue.startTime + 0.05);
            if (enInp) enInp.value = String(formatSec(cue.endTime));
            updateStatusAndButtons(container);
          }
        });

        previewEl.addEventListener('click', function (ev) {
          var del = ev.target && ev.target.closest ? ev.target.closest('.tm-cap-cue-del') : null;
          if (!del) return;
          var idx = Number(del.getAttribute('data-cue-idx'));
          if (!isFinite(idx) || idx < 0 || idx >= state.cues.length) return;
          state.cues.splice(idx, 1);
          state.cuesDirty = true;
          recomputePreview(container, { keepCues: true });
        });
      }

      if (addCueBtn) {
        addCueBtn.addEventListener('click', function () {
          var lastEnd = state.cues.length ? formatSec(state.cues[state.cues.length - 1].endTime) : 0;
          state.cues.push({
            startTime: lastEnd,
            endTime: formatSec(lastEnd + 1.5),
            text: 'New caption'
          });
          state.chunkMode = 'cue';
          state.cuesDirty = true;
          recomputePreview(container, { keepCues: true });
        });
      }

      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          state.rawInput = '';
          state.cues = [];
          state.cuesDirty = false;
          state.parsed = null;
          state.chunkMode = 'words';
          if (textArea) textArea.value = '';
          recomputePreview(container);
        });
      }

      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          var payload = buildSortedApplyPayload();
          if (!payload || !payload.chunks.length) {
            onToast('Paste text or import an .srt file with non-empty cues first.', true);
            return;
          }
          TM.host.callHost('tmApplyWordCaptions', payload, function (res) {
            if (res && res.offline) {
              onToast('Open inside Premiere Pro or After Effects to apply timed captions.', false);
              return;
            }
            if (!res || !res.ok) {
              onToast((res && res.message) || 'Apply captions failed.', true);
              return;
            }
            var count = res.chunksCreated || res.chunkCount || payload.chunks.length;
            onToast(
              'Applied ' +
                count +
                (payload.mode === 'cues' ? ' caption cue(s)' : ' caption chunk(s)') +
                ' (' +
                state.style +
                ').',
              false
            );
          });
        });
      }

      recomputePreview(container, { keepCues: state.cuesDirty });
    }
  };
})(window);
