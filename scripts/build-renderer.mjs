// Builds OpenPresenter's slide renderer (crates/web-renderer) as
// WebAssembly into renderer/, which the build copies into build/renderer/.
//
// `node scripts/build-renderer.mjs [path]` builds from the OpenPresenter
// checkout at `path` (default ../OpenPresenter). It needs Rust with the
// wasm32-unknown-unknown target; the wasm-bindgen tool of the version
// OpenPresenter's Cargo.lock names is installed into .tools/ the first time.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";

const openPresenter = path.resolve(process.argv[2] ?? "../OpenPresenter");
const tools = path.resolve(".tools");
const wasmBindgen = path.join(tools, "bin", "wasm-bindgen");
const out = path.resolve("renderer");

/** Runs `command`, showing its output; stops the script if it fails. */
function run(command, args, cwd = process.cwd()) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

const lock = await readFile(path.join(openPresenter, "Cargo.lock"), "utf8");
const version = lock.match(/name = "wasm-bindgen"\nversion = "([^"]+)"/)?.[1];
if (!version) {
  console.error(`No wasm-bindgen in ${openPresenter}/Cargo.lock.`);
  process.exit(1);
}

const installed = existsSync(wasmBindgen)
  ? execFileSync(wasmBindgen, ["--version"], { encoding: "utf8" }).trim()
  : "";
if (installed !== `wasm-bindgen ${version}`) {
  run("cargo", ["install", "wasm-bindgen-cli", "--version", version, "--root", tools, "--locked"]);
}

run(
  "cargo",
  ["build", "-p", "web-renderer", "--target", "wasm32-unknown-unknown", "--profile", "web"],
  openPresenter,
);
await rm(out, { recursive: true, force: true });
// no-modules: the slide worker loads it with importScripts, since module
// workers need Firefox 114.
run(wasmBindgen, [
  "--target",
  "no-modules",
  "--no-typescript",
  "--remove-name-section",
  "--remove-producers-section",
  "--out-dir",
  out,
  path.join(openPresenter, "target", "wasm32-unknown-unknown", "web", "web_renderer.wasm"),
]);
