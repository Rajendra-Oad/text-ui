(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var CACHE_MAX = 24;
  var cacheOrder = [];
  var cacheMap = {};

  var hasIntlSegmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function');
  var graphemeSegmenter = hasIntlSegmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;

  function isHighSurrogate(code) { return code >= 0xD800 && code <= 0xDBFF; }
  function isLowSurrogate(code) { return code >= 0xDC00 && code <= 0xDFFF; }

  function isCombiningOrExtend(cp) {
    return (
      (cp >= 0x0300 && cp <= 0x036F) || // Combining Diacritical Marks
      (cp >= 0x1AB0 && cp <= 0x1AFF) ||
      (cp >= 0x1DC0 && cp <= 0x1DFF) ||
      (cp >= 0x20D0 && cp <= 0x20FF) ||
      (cp >= 0xFE00 && cp <= 0xFE0F) || // Variation Selectors
      (cp >= 0xFE20 && cp <= 0xFE2F) ||
      (cp >= 0x0C00 && cp <= 0x0C04) || // Telugu signs (Anusvara, Visarga, Candrabindu)
      (cp >= 0x0C3E && cp <= 0x0C56) || // Telugu vowel signs & length marks + Virama (0x0C4D)
      (cp >= 0x0C62 && cp <= 0x0C63) ||
      (cp >= 0x1F3FB && cp <= 0x1F3FF)   // Emoji Fitzpatrick skin tone modifiers
    );
  }

  function isTeluguConsonant(cp) {
    return (cp >= 0x0C15 && cp <= 0x0C39) || (cp >= 0x0C58 && cp <= 0x0C5A);
  }

  function isRegionalIndicator(cp) {
    return cp >= 0x1F1E6 && cp <= 0x1F1FF;
  }

  function firstCodePoint(str) {
    if (!str) return 0;
    var c0 = str.charCodeAt(0);
    if (isHighSurrogate(c0) && str.length > 1) {
      var c1 = str.charCodeAt(1);
      if (isLowSurrogate(c1)) return ((c0 - 0xD800) * 0x400) + (c1 - 0xDC00) + 0x10000;
    }
    return c0;
  }

  function endsWithViramaOrZwj(str) {
    if (!str) return false;
    var last = str.charCodeAt(str.length - 1);
    return last === 0x0C4D || last === 0x200D;
  }

  // Fallback UAX#29-inspired + Telugu Virama conjunct + Emoji ZWJ grapheme cluster splitter
  function splitGraphemesManual(text) {
    var out = [];
    var i = 0;
    var n = text.length;
    while (i < n) {
      var start = i;
      var c0 = text.charCodeAt(i);
      if (c0 === 13 && i + 1 < n && text.charCodeAt(i + 1) === 10) {
        out.push({ text: '\r\n', startOffset: start, endOffset: i + 2 });
        i += 2;
        continue;
      }
      var cp0 = c0;
      if (isHighSurrogate(c0) && i + 1 < n && isLowSurrogate(text.charCodeAt(i + 1))) {
        cp0 = ((c0 - 0xD800) * 0x400) + (text.charCodeAt(i + 1) - 0xDC00) + 0x10000;
        i += 2;
      } else {
        i += 1;
      }

      // Absorb regional indicator flag pair
      if (isRegionalIndicator(cp0) && i < n) {
        var nextRi = firstCodePoint(text.slice(i, i + 2));
        if (isRegionalIndicator(nextRi)) {
          i += (nextRi > 0xFFFF ? 2 : 1);
        }
      }

      // Absorb combining marks, variation selectors, ZWJ chains, and Telugu Virama conjuncts
      while (i < n) {
        var look = firstCodePoint(text.slice(i, i + 2));
        var stepLen = look > 0xFFFF ? 2 : 1;
        var curStr = text.slice(start, i);
        if (look === 0x200D) {
          i += stepLen;
          if (i < n) {
            var afterZwj = firstCodePoint(text.slice(i, i + 2));
            i += (afterZwj > 0xFFFF ? 2 : 1);
          }
          continue;
        }
        if (isCombiningOrExtend(look)) {
          i += stepLen;
          continue;
        }
        if (endsWithViramaOrZwj(curStr) && isTeluguConsonant(look)) {
          i += stepLen;
          continue;
        }
        break;
      }

      out.push({ text: text.slice(start, i), startOffset: start, endOffset: i });
    }
    return out;
  }

  function splitGraphemes(text) {
    var str = String(text === undefined || text === null ? '' : text);
    if (!str) return [];

    if (graphemeSegmenter) {
      var raw = [];
      var iter = graphemeSegmenter.segment(str);
      var seg;
      for (var it = iter[Symbol.iterator](); !(seg = it.next()).done;) {
        raw.push({
          text: seg.value.segment,
          startOffset: seg.value.index,
          endOffset: seg.value.index + seg.value.segment.length
        });
      }
      // Post-merge Telugu Virama conjuncts if an older ICU build split <Consonant + 0x0C4D> + <Consonant>
      var merged = [];
      for (var i = 0; i < raw.length; i++) {
        var cur = raw[i];
        if (merged.length > 0 && endsWithViramaOrZwj(merged[merged.length - 1].text) && isTeluguConsonant(firstCodePoint(cur.text))) {
          merged[merged.length - 1].text += cur.text;
          merged[merged.length - 1].endOffset = cur.endOffset;
        } else {
          merged.push(cur);
        }
      }
      return merged;
    }

    return splitGraphemesManual(str);
  }

  function isNewline(str) {
    return str === '\n' || str === '\r' || str === '\r\n';
  }

  function isWhitespaceOnly(str) {
    return /^[\s\u00A0]+$/.test(str);
  }

  function isPunctuationOnly(str) {
    return /^[\.,!?;:'"\(\)\[\]\{\}\-\u2014\u2013\u2026\/\\@#\$%\^&\*_+=<>~`|।]+$/.test(str);
  }

  function countExplicitLineAndWordPositions(text) {
    // Computes wordIndex & explicit lineIndex at every UTF-16 code unit offset for metadata annotation
    var tokens = splitGraphemes(text);
    var lineIdx = 0;
    var wordIdx = -1;
    var inWord = false;
    for (var i = 0; i < tokens.length; i++) {
      var g = tokens[i];
      if (isNewline(g.text)) {
        g.isNewline = true;
        g.isWhitespace = true;
        g.lineIndex = lineIdx;
        g.wordIndex = -1;
        lineIdx++;
        inWord = false;
      } else if (isWhitespaceOnly(g.text)) {
        g.isNewline = false;
        g.isWhitespace = true;
        g.lineIndex = lineIdx;
        g.wordIndex = -1;
        inWord = false;
      } else {
        g.isNewline = false;
        g.isWhitespace = false;
        if (!inWord) {
          wordIdx++;
          inWord = true;
        }
        g.lineIndex = lineIdx;
        g.wordIndex = wordIdx;
      }
      g.graphemeIndex = i;
    }
    return tokens;
  }

  function makeUnit(scope, index, text, startOffset, endOffset, extra) {
    extra = extra || {};
    var anim = !!extra.animatable;
    return {
      id: 'u-' + scope + '-' + index,
      scope: scope,
      index: index,
      originalText: text,
      text: text,
      charRange: [startOffset, endOffset],
      startOffset: startOffset,
      endOffset: endOffset,
      graphemeRange: extra.graphemeRange || null,
      wordIndex: extra.wordIndex !== undefined ? extra.wordIndex : -1,
      lineIndex: extra.lineIndex !== undefined ? extra.lineIndex : 0,
      visualLineIndex: extra.visualLineIndex !== undefined ? extra.visualLineIndex : null,
      lineBreakKind: extra.lineBreakKind || (extra.hasVisualWrapInfo ? 'wrapped' : 'explicit'),
      logicalOrder: extra.logicalOrder !== undefined ? extra.logicalOrder : -1,
      visualOrder: extra.visualOrder !== undefined ? extra.visualOrder : (extra.logicalOrder !== undefined ? extra.logicalOrder : -1),
      animatable: anim,
      isWhitespace: !!extra.isWhitespace,
      isNewline: !!extra.isNewline,
      isPunctuation: !!extra.isPunctuation,
      delay: 0,
      duration: 0,
      bounds: extra.bounds || null
    };
  }

  function assignVisualMeta(units, opts) {
    if (!opts || !opts.layoutUnits) return;
    var map = opts.layoutUnits;
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (map[u.id]) {
        if (map[u.id].bounds) u.bounds = map[u.id].bounds;
        if (map[u.id].visualLineIndex !== undefined) u.visualLineIndex = map[u.id].visualLineIndex;
        if (map[u.id].visualOrder !== undefined) u.visualOrder = map[u.id].visualOrder;
      }
    }
  }

  function applyTextCase(sourceText, textCase) {
    var str = String(sourceText === undefined || sourceText === null ? '' : sourceText);
    var tc = String(textCase || 'original').toLowerCase();
    if (!str || tc === 'original' || tc === 'as-typed' || tc === 'none') return str;
    if (tc === 'uppercase' || tc === 'upper' || tc === 'aa') return str.toUpperCase();
    if (tc === 'lowercase' || tc === 'lower') return str.toLowerCase();
    if (tc === 'title') {
      return str.replace(/(\S+)/g, function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      });
    }
    if (tc === 'sentence') {
      return str.toLowerCase().replace(/(^\s*|[.!?\r\n]\s+)([a-z\u00C0-\u024F])/g, function (_, pfx, ch) {
        return pfx + ch.toUpperCase();
      });
    }
    return str;
  }

  function wrapText(sourceText, opts) {
    var str = String(sourceText === undefined || sourceText === null ? '' : sourceText);
    if (!str) return '';
    opts = opts || {};
    var maxWords = Math.max(0, Math.floor(Number(opts.maxWordsPerLine) || 0));
    var autoWrap = !!opts.autoWrap;
    var aspect = opts.aspectRatio || '16:9';
    var limit = maxWords > 0
      ? maxWords
      : (autoWrap ? (aspect === '9:16' ? 3 : (aspect === '1:1' ? 4 : 6)) : 0);
    if (!limit) return str;

    var normalized = str.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var paragraphs = normalized.split('\n');
    var outLines = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var trimmed = paragraphs[p].replace(/^\s+|\s+$/g, '');
      if (!trimmed) {
        outLines.push('');
        continue;
      }
      var words = trimmed.split(/\s+/);
      for (var w = 0; w < words.length; w += limit) {
        outLines.push(words.slice(w, w + limit).join(' '));
      }
    }
    return outLines.join('\n');
  }

  function segmentText(sourceText, scope, opts) {
    var text = String(sourceText === undefined || sourceText === null ? '' : sourceText);
    scope = (scope === 'letter') ? 'character' : (scope || 'full');
    opts = opts || {};
    var textCaseOpt = opts.textCase ? String(opts.textCase).toLowerCase() : 'original';
    if (textCaseOpt && textCaseOpt !== 'original' && textCaseOpt !== 'none') {
      text = applyTextCase(text, textCaseOpt);
    }
    var maxWordsOpt = Math.max(0, Math.floor(Number(opts.maxWordsPerLine) || 0));
    var autoWrapOpt = !!opts.autoWrap;
    var aspectOpt = opts.aspectRatio || '16:9';
    if (maxWordsOpt > 0 || autoWrapOpt) {
      text = wrapText(text, {
        maxWordsPerLine: maxWordsOpt,
        autoWrap: autoWrapOpt,
        aspectRatio: aspectOpt
      });
    }

    // Memoize common immutable calls cleanly for i3-1115G4 preview performance
    var cacheable = !opts.layoutUnits && !opts.layoutLines;
    var cacheKey = cacheable ? (scope + '|' + (opts.rangeStart || 0) + '|' + (opts.rangeEnd || -1) + '|' + (opts.keyword || '') + '|' + (opts.caseSensitive ? '1' : '0') + '|' + (opts.excludePunctuation ? '1' : '0') + '|' + textCaseOpt + '|' + maxWordsOpt + '|' + (autoWrapOpt ? aspectOpt : '') + '|' + text) : '';
    if (cacheable && cacheMap[cacheKey]) {
      return cacheMap[cacheKey];
    }

    var graphemes = countExplicitLineAndWordPositions(text);
    var tokens = [];
    var animUnits = [];
    var logical = 0;
    var hasVisualWrapInfo = !!(opts.layoutLines && opts.layoutLines.length);

    if (scope === 'full') {
      if (text.length > 0) {
        var fullUnit = makeUnit('full', 0, text, 0, text.length, {
          graphemeRange: [0, graphemes.length],
          wordIndex: 0,
          lineIndex: 0,
          logicalOrder: 0,
          animatable: true,
          bounds: opts.bounds || null
        });
        tokens.push(fullUnit);
        animUnits.push(fullUnit);
      }
    } else if (scope === 'character') {
      for (var gi = 0; gi < graphemes.length; gi++) {
        var g = graphemes[gi];
        var punct = isPunctuationOnly(g.text);
        var isTarget = !g.isWhitespace && !(opts.excludePunctuation && punct);
        var cu = makeUnit('character', tokens.length, g.text, g.startOffset, g.endOffset, {
          graphemeRange: [gi, gi + 1],
          wordIndex: g.wordIndex,
          lineIndex: g.lineIndex,
          logicalOrder: isTarget ? logical++ : -1,
          animatable: isTarget,
          isWhitespace: g.isWhitespace,
          isNewline: g.isNewline,
          isPunctuation: punct
        });
        tokens.push(cu);
        if (isTarget) animUnits.push(cu);
      }
    } else if (scope === 'word') {
      var wRunText = '';
      var wStart = 0;
      var gStart = 0;
      var curWordIdx = 0;
      var curLineIdx = 0;
      var wState = 'init'; // 'word' | 'ws'
      function flushWordRun(endOff, endG) {
        if (!wRunText.length) return;
        var isWs = (wState === 'ws');
        var isNl = isWs && /[\r\n]/.test(wRunText);
        var wu = makeUnit('word', tokens.length, wRunText, wStart, endOff, {
          graphemeRange: [gStart, endG],
          wordIndex: isWs ? -1 : curWordIdx++,
          lineIndex: curLineIdx,
          logicalOrder: isWs ? -1 : logical++,
          animatable: !isWs,
          isWhitespace: isWs,
          isNewline: isNl
        });
        tokens.push(wu);
        if (!isWs) animUnits.push(wu);
      }
      for (var wi = 0; wi < graphemes.length; wi++) {
        var wg = graphemes[wi];
        var kind = wg.isWhitespace ? 'ws' : 'word';
        if (wState !== 'init' && kind !== wState) {
          flushWordRun(wg.startOffset, wi);
          wRunText = '';
          wStart = wg.startOffset;
          gStart = wi;
          curLineIdx = wg.lineIndex;
        } else if (wState === 'init') {
          wStart = wg.startOffset;
          gStart = wi;
          curLineIdx = wg.lineIndex;
        }
        wRunText += wg.text;
        wState = kind;
      }
      if (wRunText.length) flushWordRun(text.length, graphemes.length);
    } else if (scope === 'line') {
      if (hasVisualWrapInfo) {
        // Explicit caller-supplied visual line breakdown (e.g., from AE or measured browser DOM layout)
        for (var vl = 0; vl < opts.layoutLines.length; vl++) {
          var lInfo = opts.layoutLines[vl];
          var lTxt = String(lInfo.text || '');
          var isEmpty = isWhitespaceOnly(lTxt) || lTxt.length === 0;
          var luWrap = makeUnit('line', tokens.length, lTxt, lInfo.startOffset || 0, lInfo.endOffset || lTxt.length, {
            wordIndex: -1,
            lineIndex: lInfo.explicitLineIndex !== undefined ? lInfo.explicitLineIndex : vl,
            visualLineIndex: vl,
            lineBreakKind: lInfo.lineBreakKind || 'wrapped',
            hasVisualWrapInfo: true,
            logicalOrder: isEmpty ? -1 : logical++,
            animatable: !isEmpty,
            isWhitespace: isEmpty,
            bounds: lInfo.bounds || null
          });
          tokens.push(luWrap);
          if (!isEmpty) animUnits.push(luWrap);
        }
      } else {
        // Explicit line breaks only — never claim visual word-wrap lines without layout metrics
        var lineStart = 0;
        var lineGStart = 0;
        var lineCounter = 0;
        for (var li = 0; li <= graphemes.length; li++) {
          var atEnd = (li === graphemes.length);
          var lg = !atEnd ? graphemes[li] : null;
          if (atEnd || lg.isNewline) {
            var segText = text.slice(lineStart, atEnd ? text.length : lg.startOffset);
            if (segText.length > 0) {
              var nonEmpty = !isWhitespaceOnly(segText);
              var lu = makeUnit('line', tokens.length, segText, lineStart, atEnd ? text.length : lg.startOffset, {
                graphemeRange: [lineGStart, li],
                lineIndex: lineCounter,
                visualLineIndex: null,
                lineBreakKind: 'explicit',
                logicalOrder: nonEmpty ? logical++ : -1,
                animatable: nonEmpty,
                isWhitespace: !nonEmpty
              });
              tokens.push(lu);
              if (nonEmpty) animUnits.push(lu);
            }
            if (!atEnd && lg.isNewline) {
              tokens.push(makeUnit('line', tokens.length, lg.text, lg.startOffset, lg.endOffset, {
                graphemeRange: [li, li + 1],
                lineIndex: lineCounter,
                visualLineIndex: null,
                lineBreakKind: 'explicit',
                logicalOrder: -1,
                animatable: false,
                isWhitespace: true,
                isNewline: true
              }));
              lineStart = lg.endOffset;
              lineGStart = li + 1;
              lineCounter++;
            }
          }
        }
      }
    } else if (scope === 'sentence' || scope === 'paragraph') {
      var regex = (scope === 'paragraph')
        ? /([^\r\n]+|\r?\n[\s\r\n]*)/g
        : /([^.!?\n\r।]+[.!?।]+[\s"'\)\]]*|[^\n\r]+|\r?\n)/g;
      var m;
      var lineN = 0;
      while ((m = regex.exec(text)) !== null) {
        var piece = m[0];
        if (!piece) { regex.lastIndex++; continue; }
        var wsOnly = isWhitespaceOnly(piece);
        var su = makeUnit(scope, tokens.length, piece, m.index, m.index + piece.length, {
          lineIndex: lineN,
          logicalOrder: wsOnly ? -1 : logical++,
          animatable: !wsOnly,
          isWhitespace: wsOnly,
          isNewline: /[\r\n]/.test(piece)
        });
        tokens.push(su);
        if (!wsOnly) animUnits.push(su);
        var nlMatches = piece.match(/\n/g);
        if (nlMatches) lineN += nlMatches.length;
      }
    } else if (scope === 'range') {
      var rStart = Math.max(0, Number(opts.rangeStart) || 0);
      var rEnd = (opts.rangeEnd !== undefined && isFinite(Number(opts.rangeEnd))) ? Math.max(rStart, Number(opts.rangeEnd)) : graphemes.length;
      for (var ri = 0; ri < graphemes.length; ri++) {
        var rg = graphemes[ri];
        var inside = (ri >= rStart && ri < rEnd) && !rg.isWhitespace;
        var ru = makeUnit('range', tokens.length, rg.text, rg.startOffset, rg.endOffset, {
          graphemeRange: [ri, ri + 1],
          wordIndex: rg.wordIndex,
          lineIndex: rg.lineIndex,
          logicalOrder: inside ? logical++ : -1,
          animatable: inside,
          isWhitespace: rg.isWhitespace,
          isNewline: rg.isNewline
        });
        tokens.push(ru);
        if (inside) animUnits.push(ru);
      }
    } else if (scope === 'keyword') {
      var kw = String(opts.keyword || '');
      if (!kw) {
        // Fallback: no keyword entered -> keep entire text static
        if (text.length) {
          tokens.push(makeUnit('keyword', 0, text, 0, text.length, { logicalOrder: -1, animatable: false }));
        }
      } else {
        var haystack = opts.caseSensitive ? text : text.toLowerCase();
        var needle = opts.caseSensitive ? kw : kw.toLowerCase();
        var cursor = 0;
        while (cursor < text.length) {
          var hit = haystack.indexOf(needle, cursor);
          if (hit === -1) {
            tokens.push(makeUnit('keyword', tokens.length, text.slice(cursor), cursor, text.length, {
              logicalOrder: -1, animatable: false, isWhitespace: isWhitespaceOnly(text.slice(cursor))
            }));
            break;
          }
          if (hit > cursor) {
            var before = text.slice(cursor, hit);
            tokens.push(makeUnit('keyword', tokens.length, before, cursor, hit, {
              logicalOrder: -1, animatable: false, isWhitespace: isWhitespaceOnly(before)
            }));
          }
          var matchTxt = text.slice(hit, hit + kw.length);
          var ku = makeUnit('keyword', tokens.length, matchTxt, hit, hit + kw.length, {
            logicalOrder: logical++, animatable: true
          });
          tokens.push(ku);
          animUnits.push(ku);
          cursor = hit + kw.length;
        }
      }
    }

    assignVisualMeta(tokens, opts);

    var explicitLineCount = 1;
    for (var lc = 0; lc < graphemes.length; lc++) {
      if (graphemes[lc].isNewline) explicitLineCount++;
    }

    var res = {
      sourceText: text,
      scope: scope,
      tokens: tokens,
      units: animUnits,
      unitCount: animUnits.length,
      tokenCount: tokens.length,
      graphemeCount: graphemes.length,
      explicitLineCount: explicitLineCount,
      hasVisualWrapInfo: hasVisualWrapInfo,
      hasNonAscii: /[^\x00-\x7F]/.test(text),
      hasTelugu: /[\u0C00-\u0C7F]/.test(text),
      hasEmoji: /[\uD83C-\uDBFF\u2600-\u27BF]/.test(text)
    };

    if (cacheable) {
      if (cacheOrder.length >= CACHE_MAX) {
        var evict = cacheOrder.shift();
        delete cacheMap[evict];
      }
      cacheOrder.push(cacheKey);
      cacheMap[cacheKey] = res;
    }

    return res;
  }

  function clearCache() {
    cacheOrder = [];
    cacheMap = {};
  }

  var api = {
    splitGraphemes: splitGraphemes,
    applyTextCase: applyTextCase,
    wrapText: wrapText,
    wrapTextByMaxWords: wrapText,
    segment: segmentText,
    clearCache: clearCache,
    isTeluguConsonant: isTeluguConsonant,
    isCombiningOrExtend: isCombiningOrExtend
  };

  TM.segmentation = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
