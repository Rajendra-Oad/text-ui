# Animation Design Guidelines (`v0.8.0-p5`)

## Motion Design Principles Applied Across the 92-Preset Library

1. **Anticipation, Overshoot & Follow-Through**:
   - Energetic pop/bounce presets (`Pop & Drop`, `Rubber Band`, `Squash Pop`, `Subscribe Bounce`, `Spring Up`, `Stomp`, `Box Pop`) overshoot target scale (`108%`–`120%`) or compress before settling cleanly back to resting (`100%` scale, `0` offset, `0°` rotation).
2. **Squash & Stretch Aspect Integrity**:
   - Asymmetric `scaleX` / `scaleY` presets (`Rubber Band`, `Squash Pop`, `Bullet Train`, `Stomp`, `Impact Slam`) counter-stretch horizontally and vertically during motion impulse and always restore `100% / 100%` aspect ratio at rest.
3. **Coordinated Independent Channels**:
   - Complex reveals (`Blue-to-White Blur Reveal`, `Apple Blur`, `ChatGPT Color Flow`, `Ink Bleed`, `Depth Push`) decouple `position`, `opacity`, `blur`, and `color` progress curves so opacity reaches readability early (`60–75%`) while color/blur finish settling smoothly (`90–100%`).
4. **Resting State & Typography Preservation**:
   - All 92 non-exit entrance animations settle on exact neutral transform offsets (`posX=0`, `posY=0`, `rotation=0`, `blur=0`, `distortionAmount=0`) unless intentionally animated (`film-title-drift`, continuous `loop` presets), preserving user font, size, color, and position.
5. **Safe Luminance & Readability Defaults**:
   - `Flash Cut` and `Strobe Pop` are strictly text-local (opacity + subtle scale pulse) and never flash the underlying video track; `Flicker On/Off` and `Neon Flicker` settle cleanly at `100%` legibility.
6. **UI Dark-Mode Presentation**:
   - Permanent dark studio surface (`#141519` / `#1c1e24`), compact `'Aa'` card glyph, clean `.tm-card-thumb` divider without overlapping card focus/active borders, default `'Hello World'` preview stage sample, and only relevant contextual controls shown per preset.
