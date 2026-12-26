# Text Segmentation Engine Reference (`v0.6.0-p3`)

Module: `extension/js/core/text-segmentation.js` (`TM.segmentation`)

---

## 1. Supported Scopes (`segment(sourceText, scope, options)`)
1. `full`: Single unit enclosing full source text.
2. `character` (`letter`): Visible grapheme clusters (`animatable: true`), preserving whitespace/newline tokens in `tokens` (`animatable: false`). Optional `excludePunctuation`.
3. `word`: Non-whitespace word runs alternating with exact whitespace runs (preserves multiple spaces, tabs, `\n`, and `\r\n` verbatim).
4. `line`: Explicit newline blocks (`\r\n`, `\n`, `\r`), or caller-supplied visual wrap segments (`options.layoutLines`).
5. `sentence`: Delimited on `.`, `!`, `?`, `।` (Indic danda), or line breaks with whitespace preserved.
6. `paragraph`: Line/paragraph blocks separated by line breaks.
7. `range`: Inclusive/exclusive grapheme range `[rangeStart, rangeEnd)`. Non-selected characters stay visible and static (`animatable: false`).
8. `keyword`: Substring matches (`keyword`, optional `caseSensitive`). Non-matching surrounding text stays visible and static.

---

## 2. Grapheme & Script Safety (`splitGraphemes`)
- **Primary Engine:** Uses `Intl.Segmenter(locale, { granularity: 'grapheme' })` when present (Chrome 87+ / CEP 11 / Node 16+), PLUS a post-merge pass binding Telugu Virama (`\u0C4D`) + Telugu Consonant (`\u0C15-\u0C39`, `\u0C58-\u0C5A`) conjuncts so older ICU tables never split `"క్ర"`, `"త్ర"`, `"స్త"` awkwardly.
- **Deterministic Fallback:** Full manual cluster scanner handling UTF-16 surrogate pairs, Regional Indicator flag pairs, Emoji ZWJ (`\u200D`) + skin-tone modifiers (`\uD83C[\uDFFB-\uDFFF]`), variation selectors (`\uFE00-\uFE0F`), Unicode Combining Marks, and Telugu vowel signs (`\u0C00-\u0C04`, `\u0C3E-\u0C56`, `\u0C62-\u0C63`).
- **Text Fidelity Guarantee:** Joining `result.tokens.map(t => t.text).join('')` equals `sourceText` byte-for-byte for English, `"తెలుగు క్రమ"`, Romanized Telugu (`"Nuvvu chala baga"`), and mixed Unicode/Emoji inputs.

---

## 3. Unit Metadata & Visual Line Honesty
Every unit includes: `id`, `originalText`, `text`, `charRange: [startOffset, endOffset]`, `graphemeRange`, `wordIndex`, `lineIndex`, `visualLineIndex`, `lineBreakKind` (`'explicit'` vs `'wrapped'`), `logicalOrder`, `visualOrder`, `delay`, `duration`, `bounds`, and `animatable`.

- **No Fabricated Visual Wrap Claims:** When external layout wrap measurements (`options.layoutLines`) are not supplied, `hasVisualWrapInfo === false`, `visualLineIndex === null`, and `lineBreakKind === 'explicit'`.
- **Caching (`CACHE_MAX = 24`):** Memoizes immutable segmentation calls across preview frames to eliminate per-frame allocations on 2-core Intel Core i3 hardware.
