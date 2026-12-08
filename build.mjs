import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: ["game.mjs"],
  bundle: true,
  write: false,
  format: "esm",
  target: ["chrome109", "safari16", "firefox115"],
  loader: { ".glb": "base64" },
  minify: true,
  legalComments: "inline",
});
const css = await readFile(new URL("styles.css", import.meta.url), "utf8");
const index = await readFile(new URL("index.html", import.meta.url), "utf8");
const html = index
  .replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="game.mjs"></script>', () => `<script type="module">\n${outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}\n</script>`);
await mkdir(new URL("dist/", import.meta.url), { recursive: true });
await writeFile(new URL("dist/Waddle-Up-3D-Game.html", import.meta.url), html);
