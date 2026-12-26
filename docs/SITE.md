# Text UI website

Open index.html directly, or run `npm ci` and `npm run dev` for a local server on port 4173. Run `npm run build` after changing the font or Motion dependencies. The built files in media are included for static hosting.

The site belongs in the repository's docs directory. Merge the site files into docs, keeping the existing documentation and extension files. The site uses relative paths for GitHub Pages and reads the animation modules directly from docs/extension/js/core. Keep docs/extension synchronized with the Adobe panel when updating it.

The interactive panel and settings screenshots come from [Text UI at 43f8020](https://github.com/Rajendra-Oad/text-ui/tree/43f8020/docs). The web preview uses the extension's character schedules and keyframes for five selected presets. Its timing, text size and photo are specific to the site. Applying a preset to a clip requires Adobe.

The live editor uses the existing panel in a 380 px column. The monitor mirrors the panel's text and styles. On phones, it replaces the smaller duplicate preview while the dialog is open. The caption switch places the same animated text lower in the frame. Imported media stays in the browser. Videos loop muted at their own speed while the preset plays, and the scrubber seeks both by percentage. Use Reset to unload the file.

Run `npm run build` after changes to extension/index.html. This regenerates media/local-panel.js for direct file access. The local copy skips the updater because it runs in an inline frame without the demo query parameter. HTTP hosting uses the regular demo URL.

Windows downloads use the latest release. The v1.0.4 ZIP lacks Install-Text-UI.command, so macOS downloads use the main branch ZIP. Check the release contents before changing these links.

The preview uses a local WebP of [the mountain photograph from Unsplash](https://images.unsplash.com/photo-1506905925346-21bda4d32df4) under the [Unsplash License](https://unsplash.com/license). Font and Motion licenses are in media.
