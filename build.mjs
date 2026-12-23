// Builds the remote into build/, the folder OpenPresenter serves (its
// web-files folder) and the release zip holds:
//
//   build/index.html          from html/
//   build/js/remote.js        ts/main.ts and what it imports, minified
//   build/css/remote.css      Bootstrap, Inter and css/, minified
//   build/fonts/…             Inter's font files, and its license
//
// `node build.mjs`          builds once.
// `node build.mjs --serve`  builds, then rebuilds on every change and
//                           serves build/ at http://localhost:8000.
// `node build.mjs --clean`  deletes build/.

import * as esbuild from "esbuild";
import { cp, rm } from "node:fs/promises";
import { watch } from "node:fs";

const OUT = "build";
const PORT = 8000;

/** @type {esbuild.BuildOptions} */
const options = {
  entryPoints: {
    "js/remote": "ts/main.ts",
    "css/remote": "css/main.css",
  },
  outdir: OUT,
  bundle: true,
  minify: true,
  // A plain script, so build/index.html also opens straight from the disk.
  format: "iife",
  // Phones and tablets from about 2020 on, which churches still use.
  target: ["es2020", "safari14", "chrome90", "firefox90"],
  loader: { ".woff2": "file" },
  assetNames: "fonts/[name]-[hash]",
  logLevel: "info",
};

/** Copies the pages from html/ into build/. */
async function copyPages() {
  await cp("html", OUT, { recursive: true });
}

/** Inter's license must travel with its font files. */
async function copyFontLicense() {
  await cp("node_modules/@fontsource-variable/inter/LICENSE", `${OUT}/fonts/LICENSE-Inter.txt`);
}

const argument = process.argv[2];
if (argument === "--clean") {
  await rm(OUT, { recursive: true, force: true });
} else if (argument === "--serve") {
  await rm(OUT, { recursive: true, force: true });
  await copyPages();
  watch("html", { recursive: true }, () => {
    copyPages().catch((error) => console.error(error));
  });
  const context = await esbuild.context(options);
  await context.watch();
  await copyFontLicense();
  await context.serve({ servedir: OUT, port: PORT });
  console.log(`Serving the remote at http://localhost:${PORT}`);
} else if (argument === undefined) {
  await rm(OUT, { recursive: true, force: true });
  await copyPages();
  await esbuild.build(options);
  await copyFontLicense();
} else {
  console.error(`Unknown option ${argument}. Use --serve, --clean or nothing.`);
  process.exit(1);
}
