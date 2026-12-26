# Slide renderer (WebAssembly)

OpenPresenter's slide renderer built as WebAssembly, so the remote draws the live slide exactly as the displays do. It reads only what OpenPresenter sends: a playlist, its pictures, videos' posters and fonts. The drawing itself is OpenPresenter's `slide-render`; this crate is what the slide worker (`ts/slides/worker.ts`) calls.

| File | What it does |
|---|---|
| [`Cargo.toml`](Cargo.toml) | The crate, its own project: `model` and `slide-render` come from the OpenPresenter checkout beside this repository. Built for speed. |
| [`.cargo/config.toml`](.cargo/config.toml) | Builds for WebAssembly with SIMD, which tiny-skia draws faster with. |
| [`Cargo.lock`](Cargo.lock) | The versions it is built with. |
| [`src/lib.rs`](src/lib.rs) | What JavaScript can call. |
| [`src/outline.rs`](src/outline.rs) | The playlist as the Slides view lists it: dividers, decks' titles, and slides with their numbers and labels. |
| [`src/playlist.rs`](src/playlist.rs) | Holds a playlist and its pictures and fonts, and draws its slides. |
| [`tests/unit/`](tests/unit/) | The tests, in the same folders as `src/`. |

`npm run renderer` builds it into `renderer/`; `cargo test --manifest-path wasm/Cargo.toml` runs its tests. It draws slides only when its data fingerprint matches OpenPresenter's (`model::DATA_FINGERPRINT`), which is why a release builds it from OpenPresenter's `main` (`docs/releases.md`).
