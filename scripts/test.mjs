// Runs the unit tests: bundles each `tests/**/*.test.ts` with esbuild for
// Node into a folder of its own, then runs them with Node's test runner.
// They test the remote alone; working with OpenPresenter is tried by hand.

import { mkdtemp, readdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import * as esbuild from "esbuild";

const entries = (await readdir("tests", { withFileTypes: true, recursive: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".test.ts"))
  .map((entry) => path.join(entry.parentPath, entry.name));

const outdir = await mkdtemp(path.join(tmpdir(), "remote-tests-"));
try {
  await esbuild.build({
    entryPoints: entries,
    outdir,
    outbase: "tests",
    outExtension: { ".js": ".mjs" },
    bundle: true,
    platform: "node",
    format: "esm",
    logLevel: "warning",
  });
  const tests = entries.map((entry) =>
    path.join(outdir, path.relative("tests", entry).replace(/\.ts$/, ".mjs")),
  );
  const run = spawnSync(process.execPath, ["--test", ...tests], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally {
  await rm(outdir, { recursive: true, force: true });
}
