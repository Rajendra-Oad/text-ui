# Complete Animation Catalog (`v0.8.0-p5` — 92 Unique Presets)

Generated directly from [animation-catalog.json](../artifacts/phase5/animation-catalog.json). Every preset has a unique ID, unique display name, normalized keyframe/procedural tracks, declared native fallback, and explicit host scope rules.

## 1. Original 60-Animation Specification Mapping (Section 5.1 — 60 / 60 Covered)

| # | Category | Specification Name | Canonical ID | Present |
|---:|---|---|---|:---:|
| 1 | A - Viral & Social Media | Pop & Drop | `pop-and-drop` | Yes |
| 2 | A - Viral & Social Media | Hormozi Pop | `hormozi-pop` | Yes |
| 3 | A - Viral & Social Media | Snap Zoom | `snap-zoom` | Yes |
| 4 | A - Viral & Social Media | Slam & Shake | `slam-and-shake` | Yes |
| 5 | A - Viral & Social Media | Rubber Band | `rubber-band` | Yes |
| 6 | A - Viral & Social Media | Jump Cut Pop | `jump-cut-pop` | Yes |
| 7 | A - Viral & Social Media | Bounce Stack | `bounce-stack` | Yes |
| 8 | A - Viral & Social Media | Sticker Peel | `sticker-peel` | Yes |
| 9 | A - Viral & Social Media | Flash Cut | `flash-cut` | Yes |
| 10 | A - Viral & Social Media | Whip Swipe | `whip-swipe` | Yes |
| 11 | B - Cinematic & Premium | Slow Rise | `slow-rise` | Yes |
| 12 | B - Cinematic & Premium | Tracking Fade | `tracking-fade` | Yes |
| 13 | B - Cinematic & Premium | Blur Reveal | `blur-reveal` | Yes |
| 14 | B - Cinematic & Premium | Letterbox Wipe | `letterbox-wipe` | Yes |
| 15 | B - Cinematic & Premium | Film Title Drift | `film-title-drift` | Yes |
| 16 | B - Cinematic & Premium | Depth Push | `depth-push` | Yes |
| 17 | B - Cinematic & Premium | Curtain Reveal | `curtain-reveal` | Yes |
| 18 | B - Cinematic & Premium | Light Sweep | `light-sweep` | Yes |
| 19 | C - Impact & Glitch | Glitch Hit | `glitch-hit` | Yes |
| 20 | C - Impact & Glitch | Impact Slam | `impact-slam` | Yes |
| 21 | C - Impact & Glitch | Speed Slide | `speed-slide` | Yes |
| 22 | C - Impact & Glitch | Flicker On/Off | `flicker-on-off` | Yes |
| 23 | C - Impact & Glitch | Power Up | `power-up` | Yes |
| 24 | C - Impact & Glitch | Strobe Pop | `strobe-pop` | Yes |
| 25 | C - Impact & Glitch | Zoom Burst | `zoom-burst` | Yes |
| 26 | C - Impact & Glitch | Stomp | `stomp` | Yes |
| 27 | D - Clean & Editorial | Soft Float | `soft-float` | Yes |
| 28 | D - Clean & Editorial | Karaoke Glow | `karaoke-glow` | Yes |
| 29 | D - Clean & Editorial | Typewriter Erase | `typewriter-erase` | Yes |
| 30 | D - Clean & Editorial | Mask Slide Up | `mask-slide-up` | Yes |
| 31 | D - Clean & Editorial | Line Lift | `line-lift` | Yes |
| 32 | D - Clean & Editorial | Fade Through Blur | `fade-through-blur` | Yes |
| 33 | D - Clean & Editorial | Neon Flicker | `neon-flicker` | Yes |
| 34 | D - Clean & Editorial | Ticker Tape | `ticker-tape` | Yes |
| 35 | D - Clean & Editorial | Paper Trail | `paper-trail` | Yes |
| 36 | D - Clean & Editorial | Editorial Reveal | `editorial-reveal` | Yes |
| 37 | E - Titles & Commercial | Lower Third Slide | `lower-third-slide` | Yes |
| 38 | E - Titles & Commercial | Box Pop | `box-pop` | Yes |
| 39 | E - Titles & Commercial | Underline Draw | `underline-draw` | Yes |
| 40 | E - Titles & Commercial | Clean Fade-Scale | `clean-fade-scale` | Yes |
| 41 | E - Titles & Commercial | Callout Pop | `callout-pop` | Yes |
| 42 | E - Titles & Commercial | Subscribe Bounce | `subscribe-bounce` | Yes |
| 43 | E - Titles & Commercial | Chapter Title Wipe | `chapter-title-wipe` | Yes |
| 44 | F - 3D & Perspective | Flip Up | `flip-up` | Yes |
| 45 | F - 3D & Perspective | Flashcard Flip | `flashcard-flip` | Yes |
| 46 | F - 3D & Perspective | Cube Turn | `cube-turn` | Yes |
| 47 | F - 3D & Perspective | Spin Pop | `spin-pop` | Yes |
| 48 | F - 3D & Perspective | Tilt Swing | `tilt-swing` | Yes |
| 49 | G - Kinetic Typography | Word Cascade | `word-cascade` | Yes |
| 50 | G - Kinetic Typography | Letter Wave | `letter-wave` | Yes |
| 51 | G - Kinetic Typography | Scramble Decode | `scramble-decode` | Yes |
| 52 | G - Kinetic Typography | Random Pop | `random-pop` | Yes |
| 53 | G - Kinetic Typography | Reverse Typewriter | `reverse-typewriter` | Yes |
| 54 | H - Continuous & Looping | Breathing Pulse | `breathing-pulse` | Yes |
| 55 | H - Continuous & Looping | Floating Bob | `floating-bob` | Yes |
| 56 | H - Continuous & Looping | Wiggle Jelly | `wiggle-jelly` | Yes |
| 57 | H - Continuous & Looping | Neon Pulse | `neon-pulse` | Yes |
| 58 | H - Continuous & Looping | Shake Alert | `shake-alert` | Yes |
| 59 | H - Continuous & Looping | Wave Flow | `wave-flow` | Yes |
| 60 | H - Continuous & Looping | Spin Idle | `spin-idle` | Yes |

## 2. Section 5.2 Signature Variants (10) & Signature Blueprint (`Blue-to-White Blur Reveal`)

| ID | Name | Status in v0.8.0-p5 | Duration | Easing | Primary Channels / Effects |
|---|---|---|---:|---|---|
| `blue-to-white-blur-reveal` | Blue-to-White Blur Reveal | Preserved (Phase 2/3/4) | 0.60s | `cubicOut` | Y + Blur + Opacity + Blue->White Color |
| `apple-blur` | Apple Blur | Upgraded Legacy in Place | 0.65s | `expoOut` | Y (+30px->0) + Gaussian Blur (20->0) + Opacity |
| `bullet-train` | Bullet Train | Upgraded Legacy in Place | 0.32s | `expoOut` | X + Directional Blur + Non-uniform Scale |
| `spring-up` | Spring Up | New Section 5.2 Preset | 0.58s | `springOut` | Y (+60px->0) + Spring Scale + Opacity |
| `rgb-glitch` | RGB Glitch | New Section 5.2 Preset | 0.45s | `linear` | BCC Video Glitch (or Displacement+Flicker fallback) |
| `feather-wipe` | Feather Wipe | Upgraded Legacy in Place | 0.70s | `sineInOut` | Feathered Linear Wipe + X |
| `podcast-split` | Podcast Split | New Section 5.2 Preset | 0.22s | `cubicOut` | Word/Character active timing + Scale/Y |
| `squash-pop` | Squash Pop | Upgraded Legacy in Place | 0.65s | `elasticOut` | Non-uniform Scale X/Y + Y bounce |
| `ink-bleed` | Ink Bleed | New Section 5.2 Preset | 0.75s | `cubicOut` | Gaussian Blur + Turbulent Displace + Scale |
| `chatgpt-color-flow` | ChatGPT Color Flow | New Section 5.2 Preset | 0.68s | `cubicOut` | 5-stop Color + Y + Blur + Opacity (AE Text Animator; PPRO Whole/Partial) |
| `liquid-text-reveal` | Liquid Text Reveal | New Section 5.2 Preset | 0.72s | `sineOut` | Turbulent Displace + Y + Opacity |

## 3. All 92 Unique Presets (Canonical Registry Inventory)

| # | ID | Name | Category | Scopes | Phases | Dur (s) | Easing | Cost |
|---:|---|---|---|---|---|---:|---|---|
| 1 | `pop-and-drop` | Pop & Drop | `reels` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.45 | `cubicOut` | lightweight |
| 2 | `snap-zoom` | Snap Zoom | `reels` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.38 | `expoOut` | lightweight |
| 3 | `slow-rise` | Slow Rise | `cinematic` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.90 | `cubicOut` | lightweight |
| 4 | `clean-fade-scale` | Clean Fade-Scale | `corporate` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.55 | `quintOut` | lightweight |
| 5 | `breathing-pulse` | Breathing Pulse | `loop` | full | loop | 1.60 | `sineInOut` | lightweight |
| 6 | `floating-bob` | Floating Bob | `loop` | full | loop | 1.80 | `sineInOut` | lightweight |
| 7 | `soft-float` | Soft Float | `aesthetic` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.85 | `sineOut` | lightweight |
| 8 | `blur-reveal` | Blur Reveal | `blur` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.50 | `cubicOut` | moderate |
| 9 | `fade-through-blur` | Fade Through Blur | `cinematic` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.65 | `sineInOut` | moderate |
| 10 | `whip-swipe` | Whip Swipe | `reels` | full | in, out, in-out | 0.25 | `expoOut` | moderate |
| 11 | `mask-slide-up` | Mask Slide Up | `aesthetic` | full, word, line, character | in, out, in-out | 0.45 | `cubicOut` | lightweight |
| 12 | `letterbox-wipe` | Letterbox Wipe | `cinematic` | full | in, out, in-out | 0.50 | `cubicOut` | lightweight |
| 13 | `curtain-reveal` | Curtain Reveal | `cinematic` | full | in, out, in-out | 0.50 | `cubicOut` | lightweight |
| 14 | `blue-to-white-blur-reveal` | Blue-to-White Blur Reveal | `cinematic` | full, character, word, line, sentence, paragraph, range, keyword | in, out, in-out | 0.60 | `cubicOut` | moderate |
| 15 | `word-cascade` | Word Cascade | `typography` | word, line, sentence, paragraph, full | in, out, in-out | 0.35 | `cubicOut` | lightweight |
| 16 | `letter-wave` | Letter Wave | `typography` | character, word, full | in, out, in-out | 0.45 | `cubicOut` | lightweight |
| 17 | `hormozi-pop` | Hormozi Pop | `captions` | word, character, keyword | in, in-out | 0.18 | `cubicOut` | lightweight |
| 18 | `karaoke-glow` | Karaoke Glow | `captions` | word | in | 0.28 | `sineInOut` | moderate |
| 19 | `random-pop` | Random Pop | `kinetic` | character, word, line | in, out, in-out | 0.36 | `backOut` | lightweight |
| 20 | `typewriter-erase` | Typewriter Erase | `typography` | character, word | in, out, in-out | 0.65 | `linear` | lightweight |
| 21 | `reverse-typewriter` | Reverse Typewriter | `exit` | character, word | out, in, in-out | 0.60 | `linear` | lightweight |
| 22 | `scramble-decode` | Scramble Decode | `glitch` | character | in | 0.35 | `linear` | moderate |
| 23 | `wave-flow` | Wave Flow | `loop` | character, word | loop | 2.00 | `linear` | moderate |
| 24 | `slam-and-shake` | Slam & Shake | `reels` | full, word, line | in | 0.55 | `expoOut` | moderate |
| 25 | `glitch-hit` | Glitch Hit | `glitch` | full | in, out, in-out | 0.42 | `linear` | heavy |
| 26 | `neon-flicker` | Neon Flicker | `typography` | full, word | in, out, in-out | 0.60 | `linear` | moderate |
| 27 | `neon-pulse` | Neon Pulse | `loop` | full | loop | 1.40 | `sineInOut` | moderate |
| 28 | `power-up` | Power Up | `reels` | full, word | in, out, in-out | 0.55 | `backOut` | heavy |
| 29 | `zoom-burst` | Zoom Burst | `reels` | full | in, out, in-out | 0.42 | `expoOut` | heavy |
| 30 | `light-sweep` | Light Sweep | `cinematic` | full | in, loop | 0.85 | `sineInOut` | moderate |
| 31 | `depth-push` | Depth Push | `cinematic` | full, word, line | in, out, in-out | 0.85 | `cubicOut` | moderate |
| 32 | `rubber-band` | Rubber Band | `reels` | full, character, word, line | in, out, in-out | 0.58 | `cubicOut` | lightweight |
| 33 | `jump-cut-pop` | Jump Cut Pop | `reels` | full, word | in, out, in-out | 0.24 | `linear` | lightweight |
| 34 | `bounce-stack` | Bounce Stack | `reels` | line, word, full | in, out, in-out | 0.46 | `backOut` | lightweight |
| 35 | `sticker-peel` | Sticker Peel | `reels` | full, word | in, out, in-out | 0.48 | `backOut` | lightweight |
| 36 | `flash-cut` | Flash Cut | `reels` | full | in | 0.22 | `cubicOut` | lightweight |
| 37 | `tracking-fade` | Tracking Fade | `cinematic` | full, character, word, line | in, out, in-out | 0.75 | `cubicOut` | lightweight |
| 38 | `film-title-drift` | Film Title Drift | `cinematic` | full, word, line | in, out, in-out | 1.40 | `sineInOut` | lightweight |
| 39 | `impact-slam` | Impact Slam | `glitch` | full | in | 0.52 | `expoOut` | moderate |
| 40 | `speed-slide` | Speed Slide | `glitch` | full, word | in, out, in-out | 0.34 | `expoOut` | lightweight |
| 41 | `flicker-on-off` | Flicker On/Off | `glitch` | full, word | in, out, in-out | 0.50 | `linear` | lightweight |
| 42 | `strobe-pop` | Strobe Pop | `glitch` | full | in | 0.36 | `cubicOut` | lightweight |
| 43 | `stomp` | Stomp | `glitch` | full, word | in, out, in-out | 0.35 | `expoOut` | lightweight |
| 44 | `line-lift` | Line Lift | `aesthetic` | line, word, character, full | in, out, in-out | 0.48 | `cubicOut` | lightweight |
| 45 | `ticker-tape` | Ticker Tape | `aesthetic` | full | loop | 2.80 | `linear` | lightweight |
| 46 | `paper-trail` | Paper Trail | `aesthetic` | full, word | in, out, in-out | 0.62 | `cubicOut` | lightweight |
| 47 | `editorial-reveal` | Editorial Reveal | `aesthetic` | full | in, out, in-out | 0.65 | `cubicOut` | lightweight |
| 48 | `lower-third-slide` | Lower Third Slide | `corporate` | full | in, out, in-out | 0.58 | `quartOut` | lightweight |
| 49 | `box-pop` | Box Pop | `corporate` | full, word | in, out, in-out | 0.44 | `backOut` | lightweight |
| 50 | `underline-draw` | Underline Draw | `corporate` | full | in, out, in-out | 0.55 | `cubicOut` | lightweight |
| 51 | `callout-pop` | Callout Pop | `corporate` | full, word | in, out, in-out | 0.48 | `backOut` | lightweight |
| 52 | `subscribe-bounce` | Subscribe Bounce | `corporate` | full, word | in, out, in-out | 0.62 | `springOut` | lightweight |
| 53 | `chapter-title-wipe` | Chapter Title Wipe | `corporate` | full | in, out, in-out | 0.56 | `cubicInOut` | lightweight |
| 54 | `flip-up` | Flip Up | `kinetic` | full | in, out, in-out | 0.52 | `backOut` | moderate |
| 55 | `flashcard-flip` | Flashcard Flip | `kinetic` | full | in, out, in-out | 0.50 | `backOut` | moderate |
| 56 | `cube-turn` | Cube Turn | `kinetic` | full | in, out, in-out | 0.56 | `cubicOut` | moderate |
| 57 | `spin-pop` | Spin Pop | `kinetic` | full, word | in, out, in-out | 0.50 | `backOut` | lightweight |
| 58 | `tilt-swing` | Tilt Swing | `kinetic` | full, word | in, out, in-out | 0.78 | `sineInOut` | lightweight |
| 59 | `wiggle-jelly` | Wiggle Jelly | `loop` | full | loop | 1.20 | `sineInOut` | lightweight |
| 60 | `shake-alert` | Shake Alert | `loop` | full | loop | 1.00 | `linear` | moderate |
| 61 | `spin-idle` | Spin Idle | `loop` | full | loop | 4.00 | `linear` | lightweight |
| 62 | `spring-up` | Spring Up | `bounce` | full, character, word, line | in, out, in-out | 0.58 | `springOut` | lightweight |
| 63 | `rgb-glitch` | RGB Glitch | `glitch` | full | in, out, in-out | 0.45 | `linear` | heavy |
| 64 | `podcast-split` | Podcast Split | `captions` | word, character | in, in-out | 0.22 | `cubicOut` | lightweight |
| 65 | `ink-bleed` | Ink Bleed | `cinematic` | full | in, out, in-out | 0.75 | `cubicOut` | heavy |
| 66 | `chatgpt-color-flow` | ChatGPT Color Flow | `typography` | full, character, word, line | in, out, in-out | 0.68 | `cubicOut` | moderate |
| 67 | `liquid-text-reveal` | Liquid Text Reveal | `cinematic` | full | in, out, in-out | 0.72 | `sineOut` | moderate |
| 68 | `slide-up` | Slide Up | `slide` | full | in, out, in-out | 0.60 | `easeOut` | lightweight |
| 69 | `slide-down` | Slide Down | `slide` | full | in, out, in-out | 0.60 | `easeOut` | lightweight |
| 70 | `slide-left` | Slide In Left | `slide` | full | in, out, in-out | 0.60 | `easeOut` | lightweight |
| 71 | `slide-right` | Slide In Right | `slide` | full | in, out, in-out | 0.60 | `easeOut` | lightweight |
| 72 | `glide` | Glide | `slide` | full | in, out, in-out | 0.75 | `easeInOut` | lightweight |
| 73 | `rise` | Rise | `slide` | full | in, out, in-out | 0.70 | `easeOut` | lightweight |
| 74 | `apple-blur` | Apple Blur | `cinematic` | full, character, word, line | in, out, in-out | 0.65 | `expoOut` | moderate |
| 75 | `bullet-train` | Bullet Train | `kinetic` | full | in, out, in-out | 0.32 | `expoOut` | moderate |
| 76 | `feather-wipe` | Feather Wipe | `cinematic` | full | in, out, in-out | 0.70 | `sineInOut` | lightweight |
| 77 | `pop-in` | Pop In | `bounce` | full | in, out, in-out | 0.50 | `easeOut` | lightweight |
| 78 | `slam-bounce` | Slam Bounce | `bounce` | full | in, out, in-out | 0.55 | `easeOut` | lightweight |
| 79 | `stomp-slam` | Stomp Slam | `bounce` | full | in, out, in-out | 0.38 | `overshoot` | lightweight |
| 80 | `squash-pop` | Squash Pop | `bounce` | full, character, word | in, out, in-out | 0.65 | `elasticOut` | lightweight |
| 81 | `hop-in` | Hop In | `bounce` | full | in, out, in-out | 0.60 | `easeOut` | lightweight |
| 82 | `punch` | Punch | `viral` | full | in, out, in-out | 0.40 | `easeOut` | lightweight |
| 83 | `podcast-pop` | Podcast Pop | `viral` | full | in, out, in-out | 0.28 | `easeOutQuint` | lightweight |
| 84 | `flicker-flash` | Flicker Flash | `viral` | full | in, out, in-out | 0.45 | `linear` | lightweight |
| 85 | `3d-tilt` | 3D Tilt | `viral` | full | in, out, in-out | 0.75 | `spring` | lightweight |
| 86 | `tilt-pop` | Tilt Pop | `viral` | full | in, out, in-out | 0.50 | `easeOut` | lightweight |
| 87 | `tilt-pop-right` | Tilt Pop Right | `viral` | full | in, out, in-out | 0.50 | `easeOut` | lightweight |
| 88 | `fade-out` | Fade Out | `exit` | full | out | 0.50 | `linear` | lightweight |
| 89 | `slide-down-out` | Slide Down Out | `exit` | full | out | 0.55 | `easeIn` | lightweight |
| 90 | `scale-out` | Scale Out | `exit` | full | out | 0.50 | `easeIn` | lightweight |
| 91 | `heartbeat` | Heartbeat | `loop` | full | loop | 0.85 | `easeInOut` | lightweight |
| 92 | `float-loop` | Yo-Yo Float | `loop` | full | loop | 1.50 | `easeInOut` | lightweight |

> Note: After Effects Shape/Text builders (`AE_BUILDERS_META` in [preset-manager.js](../extension/js/services/preset-manager.js), including `ae-box-highlight`) remain separate AE-only creation helpers outside the `92` shared animation preset definitions.
