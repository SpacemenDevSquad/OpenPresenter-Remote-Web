// Builds the remote into build/, the folder OpenPresenter serves (its
// web-files folder) and the release zip holds:
//
//   build/index.html            from html/, pointing at the files below
//   build/manifest.json         from html/: the home-screen app's details
//   build/images/…              from html/: the logo and icons
//   build/js/main-<hash>.js     ts/main.ts and what it imports, minified
//   build/js/slide-worker.js    the slide worker (ts/slides/worker.ts),
//                               loaded with the version in its address
//   build/js/connection-worker.js  the connection worker
//                               (ts/remote/worker.ts), the same way
//   build/css/main-<hash>.css   Bootstrap, Inter and css/, minified
//   build/fonts/…               Inter's font files, and its license
//   build/renderer/…            OpenPresenter's slide renderer, if built
//                               (npm run renderer)
//   build/version.json          package.json's version, and the oldest
//                               browsers it works in (BROWSERS)
//
// The script and stylesheet carry a hash of their contents in their names,
// so a page reloaded after an update never gets the old ones from the
// browser's cache.
//
// `node build.mjs`          builds once.
// `node build.mjs --serve`  builds, then rebuilds on every change and
//                           serves build/ at http://localhost:8000.
// `node build.mjs --clean`  deletes build/.

import * as esbuild from "esbuild";
import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync, watch } from "node:fs";
import path from "node:path";

const OUT = "build";
/** The oldest browser of each kind the remote works in: the build's
 * target, and what OpenPresenter shows under Web Remote (from
 * version.json). The slide renderer's WebAssembly needs Chrome 96, and
 * decoding pictures in the slide worker (OffscreenCanvas) needs Firefox
 * 105 and Safari 16.4 (iOS 16.4, from March 2023, on every iPhone from
 * 2017 on). Raise these
 * when a dependency needs newer browsers. */
const BROWSERS = { chrome: "96", firefox: "105", safari: "16.4" };
const PORT = 8000;
const { version } = JSON.parse(await readFile("package.json", "utf8"));

/** The built script's and stylesheet's names, from the last build. */
let built = new Map();

/** Copies html/ into build/, pointing the pages at the built files. */
async function copyPages() {
  await cp("html", OUT, { recursive: true });
  for (const name of await readdir("html")) {
    if (!name.endsWith(".html")) continue;
    let page = await readFile(path.join("html", name), "utf8");
    for (const [plain, hashed] of built) {
      page = page.replaceAll(`"${plain}"`, `"${hashed}"`);
    }
    await writeFile(path.join(OUT, name), page);
  }
}

/** After every build: the pages, the version and Inter's license. */
const finishing = {
  name: "finishing",
  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length > 0 || !result.metafile) return;
      built = new Map();
      for (const [output, details] of Object.entries(result.metafile.outputs)) {
        if (!details.entryPoint) continue;
        const hashed = path.relative(OUT, output);
        built.set(hashed.replace(/-[A-Z0-9]+\.(js|css)$/, ".$1"), hashed);
      }
      await copyPages();
      await writeFile(
        path.join(OUT, "version.json"),
        JSON.stringify({ version, browsers: BROWSERS }),
      );
      // The slide renderer, built from OpenPresenter (npm run renderer).
      // Without it the remote works but shows no slides; a release needs
      // it.
      if (existsSync("renderer")) {
        await cp("renderer", path.join(OUT, "renderer"), { recursive: true });
      } else if (process.env.REQUIRE_RENDERER) {
        throw new Error("No renderer/: run npm run renderer first.");
      }
      // Inter's license must travel with its font files.
      await cp(
        "node_modules/@fontsource-variable/inter/LICENSE",
        path.join(OUT, "fonts", "LICENSE-Inter.txt"),
      );
    });
  },
};

const target = ["es2020", ...Object.entries(BROWSERS).map(([name, oldest]) => name + oldest)];

/** The slide and connection workers: plain scripts of their own, named
 * without a hash so the page can find them (it adds the version instead). */
/** @type {esbuild.BuildOptions} */
const workerOptions = {
  entryPoints: {
    "slide-worker": "ts/slides/worker.ts",
    "connection-worker": "ts/remote/worker.ts",
  },
  outdir: path.join(OUT, "js"),
  bundle: true,
  minify: true,
  format: "iife",
  target,
  logLevel: "info",
};

/** @type {esbuild.BuildOptions} */
const options = {
  entryPoints: ["ts/main.ts", "css/main.css"],
  outdir: OUT,
  entryNames: "[ext]/[name]-[hash]",
  assetNames: "fonts/[name]-[hash]",
  bundle: true,
  minify: true,
  metafile: true,
  // A plain script, so build/index.html also opens straight from the disk.
  format: "iife",
  target,
  loader: { ".woff2": "file" },
  define: { REMOTE_VERSION: JSON.stringify(version) },
  plugins: [finishing],
  logLevel: "info",
};

const argument = process.argv[2];
if (argument === "--clean") {
  await rm(OUT, { recursive: true, force: true });
} else if (argument === "--serve") {
  await rm(OUT, { recursive: true, force: true });
  const context = await esbuild.context(options);
  await context.watch();
  await (await esbuild.context(workerOptions)).watch();
  watch("html", { recursive: true }, () => {
    copyPages().catch((error) => console.error(error));
  });
  await context.serve({ servedir: OUT, port: PORT });
  console.log(`Serving the remote at http://localhost:${PORT}`);
} else if (argument === undefined) {
  await rm(OUT, { recursive: true, force: true });
  await esbuild.build(options);
  await esbuild.build(workerOptions);
} else {
  console.error(`Unknown option ${argument}. Use --serve, --clean or nothing.`);
  process.exit(1);
}
