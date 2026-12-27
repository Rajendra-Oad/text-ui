import { copyFile, readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";

// Keep the published page usable directly from disk and in a GitHub Pages subfolder.
// file: frames get separate origins. Use the same panel HTML as srcdoc for local previews.
const panel = (await readFile("extension/index.html", "utf8"))
  // srcdoc has no ?demo=1 flag. Keep the installer updater & local CEP scanner out of the offline demo.
  .replace('<script src="js/services/updater.js"></script>', '')
  .replace('<script src="js/services/local-scanner.js"></script>', '')
  .replaceAll('src="', 'src="./extension/')
  .replace('href="css/', 'href="./extension/css/');
await writeFile("media/local-panel.js",
  'document.querySelector("#studio iframe").srcdoc = ' + JSON.stringify(panel) + ";\n");

await build({
  stdin: { contents: 'export { animate } from "motion/mini"', resolveDir: process.cwd() },
  bundle: true,
  format: "iife",
  globalName: "Motion",
  minify: true,
  outfile: "media/motion.js",
});

for (const [entry, outfile] of [
  ["styles.css", "styles.min.css"],
  ["studio.css", "studio.min.css"],
  ["site.js", "site.min.js"],
  ["studio.js", "studio.min.js"],
]) {
  await build({
    entryPoints: [entry],
    bundle: false,
    minify: true,
    outfile,
  });
}

// Inline styles.min.css into index.html so zero render-blocking stylesheets remain.
const minStyles = (await readFile("styles.min.css", "utf8")).trim();
const indexHtml = await readFile("index.html", "utf8");
const inlineBlock = '<style id="inline-styles">' + minStyles + '#studio:not(:modal) .editor{display:none}</style>';
const nextHtml = indexHtml.replace(/<style id="inline-styles">[\s\S]*?<\/style>/, () => inlineBlock);
if (nextHtml === indexHtml && !indexHtml.includes(inlineBlock)) {
  throw new Error('Could not find <style id="inline-styles"> in docs/index.html');
}
await writeFile("index.html", nextHtml);

for (const [source, destination] of [
  ["@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "inter.woff2"],
  ["@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", "serif.woff2"],
  ["@fontsource-variable/inter/LICENSE", "Inter-LICENSE.txt"],
  ["@fontsource/instrument-serif/LICENSE", "Instrument-Serif-LICENSE.txt"],
  ["motion/LICENSE.md", "Motion-LICENSE.txt"],
]) {
  await copyFile("node_modules/" + source, "media/" + destination);
}
