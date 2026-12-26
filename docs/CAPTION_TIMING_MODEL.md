# Caption Timing Model Reference (`v0.6.0-p3`)

Module: `extension/js/core/caption-timing.js` (`TM.captionTiming`)

---

## 1. Normalized Word Timing Entry
Every word timing item produced or consumed by `TM.evaluator` / `Hormozi Pop` / `Karaoke Glow` conforms to:
```json
{
  "word": "Nuvvu",
  "startTime": 0.2,
  "endTime": 0.55,
  "charRange": [0, 5],
  "captionGroup": "c1",
  "speaker": "Host",
  "confidence": 0.96,
  "estimated": false
}
```
- English, Unicode Telugu, and Romanized Telugu words (e.g. `"Nuvvu chala baga"`) are preserved verbatim without translation or external ASR/AI dependencies.

---

## 2. Import Modes & Honesty Rules

1. **`parseWordTranscriptJSON(jsonInput, sourceText, options)`**:
   - Accepts arrays (`[{ word, start, end, ... }]`), `{ words: [...] }`, or `{ segments: [{ id, speaker, words: [...] }] }`.
   - Sets `timingMode: 'word-timestamps'` and `estimated: false`.
   - Maps `charRange` against `TM.segmentation.segment(sourceText, 'word')` so animated highlight windows stay locked to exact rendered word spans.

2. **`parseSRT(srtText, options)`**:
   - Parses `HH:MM:SS,mmm --> HH:MM:SS,mmm` blocks into `cues`.
   - **Default (`allowEstimatedWords: false`)**: Returns `hasWordTimings: false`, `words: []`, `timingMode: 'cue-only'`, and explicit warning: *SRT files contain cue-level timings only; word-level timestamps are NOT invented*.
   - **Explicit Opt-In (`allowEstimatedWords: true`)**: Proportionally subdivides each cue duration by word grapheme length and marks EVERY word **`estimated: true`** (`timingMode: 'cue-estimated'`).

3. **`fromManualWordTimings(wordList, sourceText)`**:
   - Normalizes manually authored timing arrays directly into the model.

4. **Fallback when `Hormozi Pop` / `Karaoke Glow` Lack Word Timestamps**:
   - `Karaoke Glow` explicitly warns (`warnings[]`) that uniform sequential word stagger fallback is active rather than falsely claiming speech synchronization.
