// Checks the layout rule in CLAUDE.md: no HTML, TypeScript, CSS, script or
// Rust file is longer than 400 lines, counting comments and blank lines. Run by
// `npm run check`, so pull requests are checked too.

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const LONGEST = 400;
const FOLDERS = ["html", "ts", "tests", "css", "scripts", "wasm/src", "wasm/tests"];
const TOP_FILES = ["build.mjs"];
const CHECKED = /\.(html|ts|css|mjs|js|rs)$/;

/** Every checked file under `folder`. */
async function filesIn(folder) {
  const entries = await readdir(folder, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && CHECKED.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

const files = [...TOP_FILES, ...(await Promise.all(FOLDERS.map(filesIn))).flat()];
let tooLong = 0;
for (const file of files) {
  const text = await readFile(file, "utf8");
  const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  if (lines > LONGEST) {
    console.error(`${file} has ${lines} lines; split it by what it does (at most ${LONGEST}).`);
    tooLong += 1;
  }
}
if (tooLong > 0) process.exit(1);
console.log(`Layout OK: ${files.length} files, none over ${LONGEST} lines.`);
