# User Guide — Text Motion Native (`v1.0.0-rc.1`)

## Workflow at a Glance
1. **Select Text in Adobe**: Select an editable graphic/text clip in Premiere Pro 2023 or a Text Layer in After Effects 2023.
2. **Preview & Edit Sample Text**: The sticky top dark stage displays your active layer's readable text (or **`Hello World`** by default). Click directly on the preview text or hover near the bottom of the stage to customize preview text, text color, background, or Pause/Restart playback.
3. **Find an Animation (`92` Presets)**:
   - Type in **Search animations...** or pick a category filter on the right side of the search bar.
   - Switch between **`All`**, **`Favorites`** (`★`), **`Recent`**, and **`Saved`** tabs.
   - Hover over any **`Aa`** card to preview its motion cleanly without distracting background loops.
4. **Choose Timing & Scope**:
   - **Phase**: `In`, `Out`, `Loop`, or `In+Out` (supports combining independent Exit presets and Hold Loop presets).
   - **Scope**: `All`, `Letter`, `Word`, or `Line` (After Effects animates natively via Text Animators; Premiere Pro uses Whole Graphic, MOGRT, or Multi-Clip Split).
5. **Customize Parameters**: Adjust only relevant sliders for the selected preset (e.g., for **`Apple Blur`**: `Duration`, `Stagger`, `Blur`, `Easing`), or click any readout (`650 ms`, `35 ms`, `20`) to type exact numbers. Expand **More Tuning, Engine & Scope** for Delay, Speed, Distance, Order/Seed, Effect Engine (`Auto`/`Native`/`Sapphire`/`Continuum`), Captions (JSON/SRT), Fonts, and Alignment.
6. **Save or Apply**:
   - **Save Preset**: Stores customized settings cleanly to `Documents/TextMotion/user-presets.json`.
   - **Apply Animation**: Generates exact frame-rate timing, applies keyframes/effects/animators, verifies readback, and rolls back cleanly on error.

## Settings (`⚙`) & Tools
Click `⚙` in the top-right header to access:
- **Status & Mode**: Selection details, Apply Mode (`Replace` | `Add` | `Props`), Parameter Reset, Inspect Clip, Verify Install, Run Diagnostics, and Export Report.
- **Effects**: Inspect live components/properties on the selected clip/layer or clear keyframes cleanly.
- **Plugins**: Inspect Sapphire 2023.52 / Continuum 2023.5 disk vs runtime status and native fallbacks.
- **Presets**: Import/Export saved JSON presets and browse AE-exported MOGRT templates.
