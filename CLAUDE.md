# OpenPresenter Remote (web)

The remote that [OpenPresenter](https://github.com/SpacemenDevSquad/OpenPresenter) serves to phones and tablets on the local network: HTML, CSS and TypeScript, built with esbuild into a folder that OpenPresenter downloads as a zip and serves from its web-files folder. GPL-3.0-or-later. These rules are for every contributor, human or AI. If a request conflicts with them, say so before acting.

What is built and what is wanted is in `docs/features.md`. How OpenPresenter's side works (the server, pairing, the messages) is ADR-0023 in the OpenPresenter repository, and its `crates/network`.

## Commands

```sh
npm install          # once, and after package.json changes
npm run serve        # build, rebuild on changes, serve build/ at http://localhost:8000
npm run build        # build/ once, as released
npm run check        # TypeScript's type check, and no file over 400 lines
npm test             # the unit tests
npm run renderer     # the slide renderer (wasm/), from the OpenPresenter checkout beside this one
cargo test --manifest-path wasm/Cargo.toml   # its tests
```

Before calling a change done: `npm run check`, `npm test` and `npm run build`, with no errors or warnings. After changing `wasm/`, also its tests and `cargo clippy --manifest-path wasm/Cargo.toml --all-targets -- -D warnings`.

## One step at a time

- Each branch is one feature or one bug fix. Nothing for other features: no placeholders, unused code or abstractions "for later". New ideas go in `docs/features.md` as ⬜.
- One logical change per commit, finished and documented.

**Stop and ask the owner** before:

- starting a feature they haven't asked for
- adding a dependency (npm package, font, picture)
- changing the messages exchanged with OpenPresenter (they are defined there)
- anything that makes the zip noticeably bigger or the page slower to open

## Layout

| Folder | What goes in it |
|---|---|
| `html/` | The pages, `manifest.json` and `images/`, copied to the top of `build/`. `index.html` is the remote; the build points it at the hashed script and stylesheet. |
| `ts/` | TypeScript. `ts/main.ts` is the start; esbuild bundles it and what it imports into `build/js/remote.js`. |
| `tests/` | Unit tests (`node:test`), in the same folders as `ts/`, run by `npm test`. They test the remote alone; working with OpenPresenter is tried by hand. |
| `wasm/` | The slide renderer: a Rust crate using OpenPresenter's `model` and `slide-render` from the checkout beside this one, built to WebAssembly into `renderer/` (never committed). |
| `css/` | Styles. `css/main.css` imports Bootstrap, Inter and `theme.css`; esbuild bundles them into `build/css/remote.css`. |
| `docs/` | `features.md`, and notes on decisions. |
| `build/` | Made by the build, never committed. Its contents are the release zip. |
| `scripts/` | Checks run by `npm run check`, the test runner, and `build-renderer.mjs`, which builds `wasm/` into `renderer/`. |
| `.github/workflows/` | `check.yml` on every pull request; `release.yml` builds the zip for a `v*` tag. |

- New behavior gets a test in `tests/`; a bug gets one that fails before the fix. Test behavior, not fixed text.
- No HTML, TypeScript, CSS, script or Rust file is longer than 400 lines, counting comments and blank lines. `npm run check` fails on one that is (`scripts/check-layout.mjs`). Files are split by what they do, into folders by job, never into `part2.ts`.
- `README.md` lists the files. Adding, moving, renaming or deleting one updates it in the same commit.

## On its own

This repository stands alone. Its checks, tests and CI test only the remote: none runs OpenPresenter or checks the two together. Working with OpenPresenter is tried by hand by the owner. The one tie is the build: `wasm/` uses OpenPresenter's `model` and `slide-render`, and a release builds it from OpenPresenter's `main`.

What only the remote uses belongs here, not in OpenPresenter.

## Offline and small

- **Everything works offline.** OpenPresenter serves the remote with no internet: no CDNs, web fonts, analytics or calls to any server but the OpenPresenter that served the page. Bootstrap and Inter are npm packages bundled at build time.
- **Bootstrap first.** Use its classes and components; write CSS only where Bootstrap has nothing. `css/theme.css` sets Bootstrap's own `--bs-*` variables to OpenPresenter's violet theme. Bootstrap's JavaScript only for a component that needs it, imported one at a time.
- **No frameworks** (React, Vue, jQuery). Plain TypeScript and the DOM.
- **Small and quick:** esbuild minifies everything.
- **Oldest browsers:** Chrome 96, Firefox 105 and Safari 16.4: the slide renderer's WebAssembly needs Chrome 96, and decoding pictures in the slide worker (OffscreenCanvas) needs Firefox 105 and Safari 16.4 (every iPhone from 2017 on runs iOS 16.4). Older phones are left to a native app. They are kept in one place, `BROWSERS` in `build.mjs`, which sets esbuild's `target` and is written into `build/version.json` as `"browsers": {"chrome": "96", "firefox": "105", "safari": "16.4"}`. OpenPresenter reads that from the downloaded remote and lists it under Settings → Connections → Networking → Web Remote, so raise `BROWSERS` whenever a dependency needs a newer browser, and never list a browser older than the code really works in.
- The page opens over plain HTTP from a computer on the local network (browsers block HTTPS pages from reaching it). APIs that need HTTPS, such as service workers and Cache Storage, aren't available, so the remote can't open offline. An update is picked up when the page is reloaded; nothing checks for one. The script and stylesheet have hashed names so a reload never gets old ones.

## Releases

The version is in `package.json`. A release is a `v<version>` tag pushed by the owner; `release.yml` refuses a tag that doesn't match. Every OpenPresenter release has a web remote release beside it, whose renderer is built from OpenPresenter's `main` (`docs/releases.md`).

## Code

- Rust in `wasm/` follows OpenPresenter's rules: rustdoc on every public item, no `unwrap()` outside tests, tests in `wasm/tests/unit/` with only a `#[path]` hook in the source.
- Semantic HTML, in the page and in elements made by code: `header`, `main`, `section`, `article`, `figure`, lists as `ul`/`ol` and `li`, headings in order, `button` for what is pressed, `progress` for progress. ARIA roles only where HTML has no element (tabs, timers).
- TypeScript in strict mode. No `any`, and no `!` unless a comment says why it can't fail.
- Full, clear names: `slideIndex`, not `si`. American spelling.
- Comments say *why*, not *what*. Every exported function has a doc comment.
- On-screen text is short: a few words, no explanations under controls.

## Docs

Part of the change, short and in plain words: `docs/features.md` for a finished feature, and `README.md` for files.

## Git

- Branches come from `main`; `main` changes only by pull request.
- **AI assistants commit to the branch that is checked out, and nothing else:** never push, open pull requests, or create, switch or delete branches. The owner does.
- Conventional Commits: `feat(remote): pair with a password`.
- Never commit `build/`, `node_modules/`, zips or secrets.
