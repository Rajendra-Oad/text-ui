(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var segmentation = TM.segmentation || safeReq('./text-segmentation.js');

  function parseSrtTimestamp(ts) {
    // Format: HH:MM:SS,mmm or HH:MM:SS.mmm
    var m = String(ts || '').trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,\.](\d{1,3})$/);
    if (!m) return null;
    var hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3]), ms = Number((m[4] + '00').slice(0, 3));
    return hh * 3600 + mm * 60 + ss + ms / 1000;
  }

  function parseSRT(srtText, options) {
    options = options || {};
    var allowEstimated = !!options.allowEstimatedWords;
    var raw = String(srtText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var blocks = raw.split(/\n\s*\n/);
    var cues = [];
    var words = [];

    for (var i = 0; i < blocks.length; i++) {
      var lines = blocks[i].trim().split('\n');
      if (lines.length < 2) continue;
      var timeLineIdx = 0;
      var groupNum = i + 1;
      if (/^\d+$/.test(lines[0].trim())) {
        groupNum = Number(lines[0].trim());
        timeLineIdx = 1;
      }
      var timeLine = lines[timeLineIdx] || '';
      var tm = timeLine.match(/^(\S+)\s*-->\s*(\S+)/);
      if (!tm) continue;
      var start = parseSrtTimestamp(tm[1]);
      var end = parseSrtTimestamp(tm[2]);
      if (start === null || end === null || end <= start) continue;

      var text = lines.slice(timeLineIdx + 1).join('\n').replace(/<[^>]+>/g, '');
      cues.push({
        captionGroup: groupNum,
        startTime: Number(start.toFixed(4)),
        endTime: Number(end.toFixed(4)),
        text: text
      });

      if (allowEstimated && text.trim()) {
        var seg = segmentation ? segmentation.segment(text, 'word') : null;
        var units = seg ? seg.units : [];
        if (units.length > 0) {
          var weights = [], totalW = 0, u;
          for (u = 0; u < units.length; u++) {
            var gLen = segmentation.splitGraphemes(units[u].text).length || 1;
            weights.push(gLen);
            totalW += gLen;
          }
          var cursor = start;
          var span = end - start;
          for (u = 0; u < units.length; u++) {
            var wDur = (weights[u] / totalW) * span;
            words.push({
              word: units[u].text,
              startTime: Number(cursor.toFixed(4)),
              endTime: Number((cursor + wDur).toFixed(4)),
              charRange: units[u].charRange.slice(),
              captionGroup: groupNum,
              speaker: null,
              confidence: null,
              estimated: true
            });
            cursor += wDur;
          }
        }
      }
    }

    return {
      format: 'srt',
      cues: cues,
      hasWordTimings: allowEstimated && words.length > 0,
      timingMode: allowEstimated ? 'cue-estimated' : 'cue-only',
      estimated: allowEstimated,
      words: words,
      warning: allowEstimated
        ? 'Word timings derived by proportional estimation inside SRT cue ranges (estimated=true).'
        : 'SRT contains cue-level timings only; word-level timestamps are unavailable unless explicit estimation or word JSON is used.'
    };
  }

  function normalizeWordList(rawList, sourceText, options) {
    options = options || {};
    var timeUnit = options.timeUnit === 'ms' ? 0.001 : 1;
    var seg = (sourceText !== undefined && sourceText !== null && segmentation)
      ? segmentation.segment(String(sourceText), 'word')
      : null;
    var segUnits = seg ? seg.units : [];

    var out = [];
    var searchOffset = 0;
    var src = String(sourceText || '');

    for (var i = 0; i < rawList.length; i++) {
      var item = rawList[i];
      if (!item || typeof item !== 'object') continue;
      var wordStr = String(item.word !== undefined ? item.word : (item.text || '')).replace(/^\s+|\s+$/g, '');
      if (!wordStr) continue;

      var sRaw = item.startTime !== undefined ? item.startTime : (item.start !== undefined ? item.start : item.begin);
      var eRaw = item.endTime !== undefined ? item.endTime : (item.end !== undefined ? item.end : (sRaw !== undefined ? Number(sRaw) + 0.25 : 0));
      var st = Math.max(0, Number(sRaw) * timeUnit);
      var et = Math.max(st + 0.02, Number(eRaw) * timeUnit);

      var charRange = null;
      if (Array.isArray(item.charRange) && item.charRange.length >= 2) {
        charRange = [Number(item.charRange[0]), Number(item.charRange[1])];
      } else if (segUnits[i]) {
        charRange = segUnits[i].charRange.slice();
      } else if (src) {
        var idx = src.indexOf(wordStr, searchOffset);
        if (idx !== -1) {
          charRange = [idx, idx + wordStr.length];
          searchOffset = idx + wordStr.length;
        }
      }

      out.push({
        word: wordStr,
        startTime: Number(st.toFixed(4)),
        endTime: Number(et.toFixed(4)),
        charRange: charRange,
        captionGroup: item.captionGroup !== undefined ? item.captionGroup : (item.group !== undefined ? item.group : null),
        speaker: item.speaker !== undefined ? String(item.speaker) : null,
        confidence: (item.confidence !== undefined && isFinite(Number(item.confidence))) ? Number(item.confidence) : null,
        estimated: !!item.estimated
      });
    }

    return {
      format: options.format || 'word-timings',
      hasWordTimings: out.length > 0,
      timingMode: options.timingMode || 'word-timestamps',
      estimated: out.some(function (w) { return w.estimated; }),
      words: out,
      warning: null
    };
  }

  function parseWordTranscriptJSON(jsonInput, sourceText, options) {
    var data = (typeof jsonInput === 'string') ? JSON.parse(jsonInput) : jsonInput;
    var rawWords = [];
    if (Array.isArray(data)) {
      rawWords = data;
    } else if (data && Array.isArray(data.words)) {
      rawWords = data.words;
    } else if (data && Array.isArray(data.segments)) {
      for (var s = 0; s < data.segments.length; s++) {
        var seg = data.segments[s];
        if (seg && Array.isArray(seg.words)) {
          for (var w = 0; w < seg.words.length; w++) {
            var copy = {};
            for (var k in seg.words[w]) {
              if (Object.prototype.hasOwnProperty.call(seg.words[w], k)) copy[k] = seg.words[w][k];
            }
            if (copy.captionGroup === undefined && seg.id !== undefined) copy.captionGroup = seg.id;
            if (copy.speaker === undefined && seg.speaker !== undefined) copy.speaker = seg.speaker;
            rawWords.push(copy);
          }
        }
      }
    }
    var derivedText = sourceText !== undefined && sourceText !== null
      ? sourceText
      : rawWords.map(function (w) { return String(w.word || w.text || '').trim(); }).filter(Boolean).join(' ');
    return normalizeWordList(rawWords, derivedText, {
      format: 'json-transcript',
      timingMode: 'word-timestamps',
      timeUnit: options && options.timeUnit
    });
  }

  function snapToFrame(sec, fps) {
    var clamped = Math.max(0, Number(sec) || 0);
    var rate = Number(fps);
    if (!isFinite(rate) || rate <= 0) return Number(clamped.toFixed(4));
    return Number((Math.max(0, Math.round(clamped * rate) / rate)).toFixed(4));
  }

  function fromMarkers(markers, clipStartSec, sourceText, options) {
    options = options || {};
    var fps = (isFinite(Number(options.fps)) && Number(options.fps) > 0) ? Number(options.fps) : 30;
    var unitDur = (isFinite(Number(options.unitDuration)) && Number(options.unitDuration) > 0.05)
      ? Number(options.unitDuration)
      : 0.45;
    var startOffset = isFinite(Number(clipStartSec)) ? Number(clipStartSec) : 0;
    var halfFrame = 0.5 / fps;

    var relTimes = [];
    var rawList = Array.isArray(markers) ? markers : [];
    for (var mi = 0; mi < rawList.length; mi++) {
      var mk = rawList[mi];
      if (!mk) continue;
      var absSec = (typeof mk === 'number') ? mk : Number(mk.timeSec !== undefined ? mk.timeSec : mk.time);
      if (!isFinite(absSec)) continue;
      var rel = absSec - startOffset;
      if (rel < -halfFrame) continue;
      relTimes.push(snapToFrame(Math.max(0, rel), fps));
    }
    relTimes.sort(function (a, b) { return a - b; });

    var seg = (sourceText !== undefined && sourceText !== null && segmentation)
      ? segmentation.segment(String(sourceText), 'word')
      : null;
    var segUnits = seg ? seg.units : [];
    if (!relTimes.length || !segUnits.length) {
      return {
        format: 'markers',
        hasWordTimings: false,
        timingMode: 'markers',
        estimated: false,
        fps: fps,
        markerCount: relTimes.length,
        matchedCount: 0,
        wordCount: segUnits.length,
        words: [],
        warning: !relTimes.length
          ? 'No sequence or comp markers found at or after clip start.'
          : 'No words available to sync to markers.'
      };
    }

    // Estimate fallback spacing only when there are more words than markers
    var fallbackStep = unitDur;
    if (relTimes.length >= 2) {
      var gaps = [];
      for (var gi = 1; gi < relTimes.length; gi++) {
        var g = relTimes[gi] - relTimes[gi - 1];
        if (g > 0.02) gaps.push(g);
      }
      if (gaps.length) {
        gaps.sort(function (a, b) { return a - b; });
        fallbackStep = gaps[Math.floor(gaps.length / 2)];
      }
    }

    var out = [];
    var matchedCount = 0;
    var lastStart = relTimes[0];
    for (var i = 0; i < segUnits.length; i++) {
      var isMarkerBacked = i < relTimes.length;
      var st = isMarkerBacked
        ? relTimes[i]
        : snapToFrame(lastStart + fallbackStep, fps);
      var nextStart = (isMarkerBacked && i + 1 < relTimes.length) ? relTimes[i + 1] : null;
      var et = nextStart !== null
        ? Math.max(st + 0.05, Math.min(st + unitDur, nextStart))
        : st + unitDur;
      if (isMarkerBacked) matchedCount++;
      lastStart = st;
      out.push({
        word: segUnits[i].text,
        startTime: Number(st.toFixed(4)),
        endTime: Number(et.toFixed(4)),
        charRange: segUnits[i].charRange ? segUnits[i].charRange.slice() : null,
        captionGroup: 1,
        speaker: null,
        confidence: isMarkerBacked ? 1 : null,
        estimated: !isMarkerBacked
      });
    }

    return {
      format: 'markers',
      hasWordTimings: out.length > 0,
      timingMode: 'markers',
      estimated: matchedCount < segUnits.length,
      fps: fps,
      markerCount: relTimes.length,
      matchedCount: matchedCount,
      wordCount: segUnits.length,
      words: out,
      warning: matchedCount < segUnits.length
        ? ('Synced ' + matchedCount + ' of ' + segUnits.length + ' words to markers; remaining words are evenly spaced.')
        : null
    };
  }

  function fromManualWordTimings(wordList, sourceText) {
    return normalizeWordList(wordList || [], sourceText, {
      format: 'manual',
      timingMode: 'word-timestamps'
    });
  }

  function chunkWords(wordList, wordsPerChunk) {
    var size = Number(wordsPerChunk) === 2 ? 2 : 1;
    var src = Array.isArray(wordList) ? wordList : [];
    var chunks = [];
    for (var i = 0; i < src.length; i += size) {
      var group = src.slice(i, i + size);
      if (!group.length) continue;
      var texts = [];
      for (var j = 0; j < group.length; j++) {
        var wt = String(group[j].word !== undefined ? group[j].word : (group[j].text || '')).trim();
        if (wt) texts.push(wt);
      }
      if (!texts.length) continue;
      var s = Number(group[0].startTime) || 0;
      var e = Number(group[group.length - 1].endTime);
      if (!isFinite(e) || e <= s) e = s + 0.25;
      chunks.push({
        index: chunks.length,
        text: texts.join(' '),
        wordCount: texts.length,
        startTime: Number(s.toFixed(4)),
        endTime: Number(e.toFixed(4)),
        captionGroup: group[0].captionGroup !== undefined ? group[0].captionGroup : null
      });
    }
    return chunks;
  }

  function buildWordChunksFromInput(inputText, options) {
    options = options || {};
    var size = Number(options.wordsPerChunk) === 2 ? 2 : 1;
    var raw = String(inputText || '');
    var isSrt = /-->/.test(raw);
    var words = [];
    var cues = [];
    var totalDuration = isFinite(Number(options.totalDuration)) && Number(options.totalDuration) > 0
      ? Number(options.totalDuration)
      : 4.0;

    if (isSrt) {
      var parsed = parseSRT(raw, { allowEstimatedWords: true });
      cues = parsed.cues || [];
      words = parsed.words || [];
      if (words.length > 0) {
        totalDuration = Math.max(0.2, Number(words[words.length - 1].endTime) || totalDuration);
      }
    } else {
      var tokens = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().split(/\s+/).filter(Boolean);
      if (tokens.length > 0) {
        var perWord = totalDuration / tokens.length;
        for (var i = 0; i < tokens.length; i++) {
          var st = i * perWord;
          var et = (i + 1) * perWord;
          words.push({
            word: tokens[i],
            startTime: Number(st.toFixed(4)),
            endTime: Number(et.toFixed(4)),
            captionGroup: 1,
            estimated: true
          });
        }
      }
    }

    var chunks = chunkWords(words, size);
    var fullText = words.map(function (w) { return w.word; }).join(' ');
    return {
      sourceFormat: isSrt ? 'srt' : 'text',
      wordsPerChunk: size,
      totalDuration: Number(totalDuration.toFixed(4)),
      cues: cues,
      words: words,
      chunks: chunks,
      fullText: fullText
    };
  }

  var api = {
    parseSrtTimestamp: parseSrtTimestamp,
    parseSRT: parseSRT,
    parseWordTranscriptJSON: parseWordTranscriptJSON,
    fromManualWordTimings: fromManualWordTimings,
    fromMarkers: fromMarkers,
    snapToFrame: snapToFrame,
    chunkWords: chunkWords,
    buildWordChunksFromInput: buildWordChunksFromInput
  };

  TM.captionTiming = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
