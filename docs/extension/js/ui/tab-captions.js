(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  TM.ui = TM.ui || {};

  var state = {
    rawInput: '',
    totalDuration: 4.0,
    wordsPerChunk: 1,
    style: 'pop', // pop | highlight | reveal
    parsed: null
  };

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function recomputePreview(container) {
    if (!TM.captionTiming || !TM.captionTiming.buildWordChunksFromInput) return;
    var text = state.rawInput || '';
    var hasText = text.trim().length > 0;
    state.parsed = hasText
      ? TM.captionTiming.buildWordChunksFromInput(text, {
          wordsPerChunk: state.wordsPerChunk,
          totalDuration: state.totalDuration
        })
      : null;

    var statusEl = container.querySelector('#tm-cap-status');
    var listEl = container.querySelector('#tm-cap-preview');
    var durInp = container.querySelector('#tm-cap-duration');
    var applyBtn = container.querySelector('#tm-cap-apply');

    if (durInp && state.parsed && state.parsed.sourceFormat === 'srt') {
      durInp.value = String(Number(state.parsed.totalDuration.toFixed(2)));
    }

    if (!state.parsed || !state.parsed.chunks.length) {
      if (statusEl) statusEl.textContent = 'Import an .srt file or paste text to preview timed chunks.';
      if (listEl) listEl.innerHTML = '';
      if (applyBtn) applyBtn.disabled = true;
      return;
    }

    if (applyBtn) applyBtn.disabled = false;
    var modeLabel = state.parsed.sourceFormat === 'srt' ? 'SRT timestamps' : 'Even timing';
    if (statusEl) {
      statusEl.textContent =
        state.parsed.chunks.length +
        ' chunk(s) · ' +
        state.parsed.wordsPerChunk +
        ' word/chunk · ' +
        modeLabel +
        ' (' +
        state.parsed.totalDuration.toFixed(2) +
        's)';
    }

    if (listEl) {
      var maxShow = Math.min(8, state.parsed.chunks.length);
      var html = '';
      for (var i = 0; i < maxShow; i++) {
        var c = state.parsed.chunks[i];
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
      if (state.parsed.chunks.length > maxShow) {
        html +=
          '<div class="tm-cap-more">+' +
          (state.parsed.chunks.length - maxShow) +
          ' more chunk(s)</div>';
      }
      listEl.innerHTML = html;
    }
  }

  TM.ui.captions = {
    mount: function (container, callbacks) {
      callbacks = callbacks || {};
      var onToast = typeof callbacks.onToast === 'function' ? callbacks.onToast : function () {};

      var hostId = TM.host && TM.host.getHostId ? TM.host.getHostId() : 'BROWSER';
      var hostHint =
        hostId === 'AEFT'
          ? 'Applies a native AE Text Animator (Range Selector Based On: Words) to the selected text layer.'
          : hostId === 'PPRO'
            ? 'Generates sequential 1–2 word caption clips on a free track above your selected text clip.'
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
        '    <span class="tm-label">Words / chunk</span>' +
        '    <div class="tm-seg tm-seg-compact" id="tm-cap-chunk-seg" role="group" aria-label="Words per chunk">' +
        '      <button type="button" data-chunk="1" class="' +
        (state.wordsPerChunk === 1 ? 'active' : '') +
        '" aria-pressed="' +
        (state.wordsPerChunk === 1 ? 'true' : 'false') +
        '">1</button>' +
        '      <button type="button" data-chunk="2" class="' +
        (state.wordsPerChunk === 2 ? 'active' : '') +
        '" aria-pressed="' +
        (state.wordsPerChunk === 2 ? 'true' : 'false') +
        '">2</button>' +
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
        '  <div class="tm-form-row tm-cap-actions">' +
        '    <button type="button" class="tm-btn primary tm-cap-apply-btn" id="tm-cap-apply" disabled>Apply</button>' +
        '    <button type="button" class="tm-btn" id="tm-cap-clear">Clear</button>' +
        '  </div>' +
        '</div>';

      var fileInp = container.querySelector('#tm-cap-file');
      var importBtn = container.querySelector('#tm-cap-import-btn');
      var textArea = container.querySelector('#tm-cap-input');
      var durInp = container.querySelector('#tm-cap-duration');
      var chunkSeg = container.querySelector('#tm-cap-chunk-seg');
      var styleSeg = container.querySelector('#tm-cap-style-seg');
      var applyBtn = container.querySelector('#tm-cap-apply');
      var clearBtn = container.querySelector('#tm-cap-clear');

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
            recomputePreview(container);
            onToast('Loaded ' + f.name, false);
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
          recomputePreview(container);
        });
      }

      if (durInp) {
        durInp.addEventListener('input', function () {
          var v = Number(durInp.value);
          if (isFinite(v) && v >= 0.5) {
            state.totalDuration = v;
            recomputePreview(container);
          }
        });
      }

      if (chunkSeg) {
        chunkSeg.addEventListener('click', function (ev) {
          var b = ev.target && ev.target.closest ? ev.target.closest('button[data-chunk]') : null;
          if (!b) return;
          state.wordsPerChunk = Number(b.getAttribute('data-chunk')) === 2 ? 2 : 1;
          var btns = chunkSeg.querySelectorAll('button[data-chunk]');
          for (var i = 0; i < btns.length; i++) {
            var active = btns[i] === b;
            btns[i].classList.toggle('active', active);
            btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
          }
          recomputePreview(container);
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

      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          state.rawInput = '';
          state.parsed = null;
          if (textArea) textArea.value = '';
          recomputePreview(container);
        });
      }

      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          if (!state.parsed || !state.parsed.chunks.length) {
            onToast('Paste text or import an .srt file first.', true);
            return;
          }
          var payload = {
            style: state.style,
            wordsPerChunk: state.wordsPerChunk,
            totalDuration: state.parsed.totalDuration,
            sourceFormat: state.parsed.sourceFormat,
            fullText: state.parsed.fullText,
            chunks: state.parsed.chunks
          };
          TM.host.callHost('tmApplyWordCaptions', payload, function (res) {
            if (res && res.offline) {
              onToast('Open inside Premiere Pro or After Effects to apply word captions.', false);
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
                ' caption chunk(s) (' +
                state.style +
                ').',
              false
            );
          });
        });
      }

      recomputePreview(container);
    }
  };
})(window);
