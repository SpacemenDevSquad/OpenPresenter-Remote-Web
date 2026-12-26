# OpenPresenter Remote (web)

The remote for [OpenPresenter](https://github.com/SpacemenDevSquad/OpenPresenter), the open-source church presentation app. OpenPresenter serves it to phones and tablets on the same network, so anyone can move through slides from their own device. It works offline: everything it needs is in the release zip.

Built with HTML, CSS ([Bootstrap](https://getbootstrap.com)) and TypeScript, compiled and minified by [esbuild](https://esbuild.github.io).

## Building it

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install        # once
npm run serve      # builds, rebuilds on every change, and serves it at http://localhost:8000
```

Open http://localhost:8000 in a browser, or http://\<this computer's address\>:8000 on a phone on the same network.

```sh
npm run build      # builds build/ once, as released
npm run check      # checks the TypeScript, and that no file is over 400 lines
npm test           # runs the unit tests
npm run clean      # deletes build/
npm run renderer   # builds the slide renderer (wasm/) into renderer/
```

The live slide is drawn by OpenPresenter's own renderer, built as WebAssembly by the crate in [`wasm/`](wasm/). `npm run renderer` needs [Rust](https://rustup.rs) with `rustup target add wasm32-unknown-unknown`, and an OpenPresenter checkout beside this one, whose `model` and `slide-render` it uses; the first time it installs the matching `wasm-bindgen` tool into `.tools/`. Without it the remote works, but shows no slides. A release always builds it from OpenPresenter's `main` branch, so every OpenPresenter release has a web remote release beside it (see [`docs/releases.md`](docs/releases.md)).

`build/` can also be opened straight from the disk (`build/index.html`). It is never committed.

## On a phone

It is a web app: in Safari, **Share → Add to Home Screen** (in Chrome, **Add to Home screen**) puts the OpenPresenter logo on the home screen, and it opens full screen.

It works in Chrome 96, Firefox 105 and Safari 16.4 or newer; an older browser is told it is too old.

Tap **Controller** to pair: check that the code matches the one under **Settings → Connections → Remote Controller** in OpenPresenter, type the password if asked, and tap Pair. The device remembers the pairing and signs in again whenever Controller is tapped; the logo goes back home and stops being a Controller. The device's name is in the navbar, with a pencil to change it.

As a Controller on a phone it has three views, Controls, Clicker and Slides, swiped between or chosen in a floating glass tab bar at the bottom like iOS 27's; it starts on Clicker. From 768px wide there is no bar: laid out as OpenPresenter's Show tab, Slides fills the left and Clicker and Controls stack on the right. Clicker shows the live slide, drawn on the device, with Previous and Next under it; Controls has the Macros, Props and Timers tabs; Slides lists every slide small, numbered and labeled as in OpenPresenter, the live one outlined red with a LIVE tag, with its dividers and decks' titles, as many to a row as fit; tapping one goes to it (only while the playlist is as OpenPresenter last offered it). The small slides are drawn after the live one and those around it, by a renderer of their own, and kept as JPEGs of a few kilobytes. The Controller fills the window and doesn't scroll; only long lists in Controls, and Slides, do. OpenPresenter offers the playlist as it was opened or last saved (its slides, pictures, videos' posters and fonts), and the remote keeps what it fetched, so a save sends only what changed and during the service only the live slide's number is sent. A playlist never saved, or a live slide added since the last save, shows "Please save the playlist on OpenPresenter to view the slides." While pieces download, or the slides around the live one are drawn, a thin bar under the slide fills (its room is always kept, so nothing jumps when it shows); hovering or tapping it says which (the playlist's name and how much has downloaded, or how many slides are drawn). A live slide not drawn yet shows crossed out with "Slide is rendering, please wait…" until it is. The connection runs in a worker of its own, where every message is opened, and playlist pieces go from it straight to the slide worker, which keeps them, so the page never handles their bytes. Slides are drawn in that worker, off the page's thread; the three after the live one and the two before are drawn ahead, so Previous and Next show at once. The arrow keys, Space, and Page Up and Page Down (which presentation clickers send) do what Previous and Next do. A tap says "Going to the next slide" until OpenPresenter confirms, even through a dropped connection, and asks again once connected. Playlists over 500 MB aren't kept, and the least recently used are dropped past 900 MB. The Controls tabs work like OpenPresenter's quick menu: tap a pinned macro to run it, a prop to put it on or take it off, and start, stop or reset a timer. OpenPresenter sends everything once, then only what changes; running timers count down on the device. The remote takes OpenPresenter's UI theme (Violet, Dark or Orange) as soon as it connects, and changes with it.

The connection is encrypted (X25519, Ed25519 and ChaCha20-Poly1305, with [noble](https://paulmillr.com/noble/)), since the page itself comes over plain HTTP.

The top-right corner says whether OpenPresenter can be reached. After OpenPresenter or the remote is updated, reload the page to get the new version.

Browsers only run service workers over HTTPS, and OpenPresenter serves plain HTTP on the local network, so nothing is stored for offline use: OpenPresenter must be running to open the remote.

## Using it with OpenPresenter

OpenPresenter serves whatever is in the `web-files` folder beside its media folder. To try a build there, copy the contents of `build/` (not the folder itself) into `web-files`, turn on **Settings → Connections → Networking**, and open the address it shows on a phone.

A release is a zip of `build/`'s contents, with `index.html` at its top:

```sh
npm run build
cd build && zip -r -X ../openpresenter-remote-web.zip .
```

## Files

| File | What it does |
|---|---|
| [`html/index.html`](html/index.html) | The remote's page, the last theme set before anything is drawn, and a check any browser can run that says when it is too old for the script. The build points it at the hashed script and stylesheet. |
| [`html/manifest.json`](html/manifest.json) | The home-screen app's name, colors and icons. |
| [`html/images/logo.svg`](html/images/logo.svg) | OpenPresenter's logo: the favicon, and the one in the page. |
| [`html/images/apple-touch-icon.png`](html/images/apple-touch-icon.png), [`icon-192.png`](html/images/icon-192.png), [`icon-512.png`](html/images/icon-512.png) | Home-screen icons, rendered once from the logo filling the whole square (`rsvg-convert`), since iPhones and Android round the corners themselves. Render them again if the logo changes. |
| [`ts/main.ts`](ts/main.ts) | The start: fills in the page and connects. |
| [`ts/remote/flow.ts`](ts/remote/flow.ts) | What the remote shows and does: Controller when OpenPresenter allows it, pairing, signing in again, going home from the logo, and the device's name. |
| [`ts/remote/link.ts`](ts/remote/link.ts) | The WebSocket to OpenPresenter, run in the connection worker: makes the encrypted channel, hands over what OpenPresenter says, and connects again when it drops. |
| [`ts/remote/worker.ts`](ts/remote/worker.ts) | The connection worker (`build/js/connection-worker.js`): runs the link off the page's thread, sends messages to the page and playlist pieces straight to the slide worker. |
| [`ts/remote/link_client.ts`](ts/remote/link_client.ts) | The page's side of the connection worker: starts it, and passes requests, the pairing, and whether the page is hidden. |
| [`ts/remote/worker_messages.ts`](ts/remote/worker_messages.ts) | What the page and the connection worker send each other, and the pieces it sends the slide worker. |
| [`ts/remote/inbox.ts`](ts/remote/inbox.ts) | The messages received, waited for one at a time, each in its own task so the page's requests go out between them. |
| [`ts/remote/messages.ts`](ts/remote/messages.ts) | Reading OpenPresenter's messages, and what to say about a refusal. |
| [`ts/remote/theme.ts`](ts/remote/theme.ts) | OpenPresenter's UI theme, as it says, remembered for next time. |
| [`ts/remote/storage.ts`](ts/remote/storage.ts) | What this device keeps: the pairing (its secret and OpenPresenter's public key) and its name. |
| [`ts/remote/device_name.ts`](ts/remote/device_name.ts) | A name for the device, guessed from the browser ("iPhone · Safari"), and names cleaned as OpenPresenter cleans them. |
| [`ts/secure/handshake.ts`](ts/secure/handshake.ts) | This device's side of making the encrypted channel, and refusing an OpenPresenter it didn't pair with. |
| [`ts/secure/keys.ts`](ts/secure/keys.ts) | The hashes, keys and pairing code, computed exactly as OpenPresenter does. |
| [`ts/secure/channel.ts`](ts/secure/channel.ts) | Sealing and opening messages, in order. |
| [`ts/secure/hex.ts`](ts/secure/hex.ts) | Bytes as hex. |
| [`ts/screens/screens.ts`](ts/screens/screens.ts) | Which screen is shown (they cross-fade), and finding the page's elements. |
| [`ts/screens/device_name_field.ts`](ts/screens/device_name_field.ts) | The device's name in the navbar, edited in place. |
| [`ts/screens/pages.ts`](ts/screens/pages.ts) | The Controller's two views, Controls and Clicker: slid between by a swipe or the floating glass bar, whose pill follows. |
| [`ts/screens/pairing.ts`](ts/screens/pairing.ts) | The pairing screen: the code and the password. |
| [`ts/controls/controls.ts`](ts/controls/controls.ts) | The Controller screen's buttons: Previous and Next (and their keys), and the Macros and Props tabs, as OpenPresenter last sent them. |
| [`ts/controls/keys.ts`](ts/controls/keys.ts) | Which keys move between slides: the arrows, Space, and Page Up and Page Down. |
| [`ts/slides/slides.ts`](ts/slides/slides.ts) | The live slide: takes the offered playlist, fetches the pieces not kept, and draws the live slide, then the three after it and the two before, keeping only their drawings and pictures. |
| [`ts/slides/grid.ts`](ts/slides/grid.ts) | The Slides view: every slide small, with dividers and decks' titles, drawn after the live slide and kept as JPEGs; tapping one goes to it. |
| [`ts/slides/nearby.ts`](ts/slides/nearby.ts) | Which slides around the live one are drawn ahead, and the drawings kept at the width they show. |
| [`ts/slides/progress.ts`](ts/slides/progress.ts) | The bar under the live slide while pieces download or nearby slides are drawn, with what it is and how far along on hover or tap. |
| [`ts/slides/moves.ts`](ts/slides/moves.ts) | Previous and Next: one move waits for OpenPresenter at a time, with a line saying where it is going, and is asked again after reconnecting. |
| [`ts/slides/renderer.ts`](ts/slides/renderer.ts) | Starts the slide worker and asks it, by the pieces' names, to keep playlists, read them and draw slides, off the page's own thread. A worker whose renderer fails is stopped, and the next start makes a new one. |
| [`ts/slides/worker.ts`](ts/slides/worker.ts) | The slide worker (`build/js/slide-worker.js`): loads OpenPresenter's slide renderer (`build/renderer/`), if the browser can run it, and draws with it: one renderer for the live slide and those around it, another for the Slides view. |
| [`ts/slides/turns.ts`](ts/slides/turns.ts) | The slide worker's requests, one at a time and in order, each answered even if it fails. |
| [`ts/slides/decoding.ts`](ts/slides/decoding.ts) | In the slide worker: photos decoded by the browser, shrunk to the size slides are drawn at. |
| [`ts/slides/arriving.ts`](ts/slides/arriving.ts) | In the slide worker: pieces arriving from the connection worker, kept on the device and read back by name. |
| [`ts/slides/worker_messages.ts`](ts/slides/worker_messages.ts) | What the page and the slide worker send each other. |
| [`ts/slides/showing.ts`](ts/slides/showing.ts) | What the slide area shows: the live slide, a blank, or a message asking for a save. |
| [`ts/slides/store.ts`](ts/slides/store.ts) | Playlists' pieces kept on the device (IndexedDB, used by the slide worker), within 500 MB a playlist and 900 MB in all. |
| [`ts/slides/messages.ts`](ts/slides/messages.ts) | Reading the playlist offer and the live slide. |
| [`ts/controls/timers.ts`](ts/controls/timers.ts) | The Timers tab, counting down on the device between OpenPresenter's messages. |
| [`ts/controls/messages.ts`](ts/controls/messages.ts) | Reading what OpenPresenter sends about macros, props, timers and pictures. |
| [`ts/controls/symbols.ts`](ts/controls/symbols.ts) | Macros' symbols, drawn as OpenPresenter draws them. |
| [`ts/controls/time_text.ts`](ts/controls/time_text.ts) | A timer's time as OpenPresenter shows it. |
| [`ts/globals.d.ts`](ts/globals.d.ts) | The version esbuild builds into the script. |
| [`ts/connection/indicator.ts`](ts/connection/indicator.ts) | The top-right dot and words, from the connection's state. |
| [`css/main.css`](css/main.css) | Brings Bootstrap, the Inter font and the themes together into one stylesheet. |
| [`css/themes.css`](css/themes.css) | OpenPresenter's three UI themes' colors (Violet, Dark, Orange). |
| [`css/theme.css`](css/theme.css) | The remote's look in the theme's colors, through Bootstrap's variables. |
| [`css/pages.css`](css/pages.css) | The Controller filling the window without scrolling: on a phone its three views side by side and the floating glass bar that switches them; wider, all at once in two columns. |
| [`css/slide_grid.css`](css/slide_grid.css) | The Slides view's small slides, dividers and decks' titles. |
| [`docs/features.md`](docs/features.md) | What is built, and what is wanted. |
| [`docs/releases.md`](docs/releases.md) | How releases go: one beside every OpenPresenter release. |
| [`wasm/`](wasm/) | The slide renderer as a Rust crate, built to WebAssembly; its README lists its files. |
| [`scripts/build-renderer.mjs`](scripts/build-renderer.mjs) | Builds `wasm/` into `renderer/`, installing the matching `wasm-bindgen` the first time. |
| [`scripts/test.mjs`](scripts/test.mjs) | `npm test`: bundles `tests/**/*.test.ts` for Node and runs them with its test runner. |
| [`scripts/check-layout.mjs`](scripts/check-layout.mjs) | Fails `npm run check` when an HTML, TypeScript, CSS or script file is over 400 lines. |
| [`build.mjs`](build.mjs) | Builds `build/` with esbuild (hashed file names, `version.json` with the oldest browsers it works in, the slide renderer if built), serves it while working, and cleans it. |
| [`.github/workflows/release.yml`](.github/workflows/release.yml) | On a version tag (`v0.2.0`): checks, builds the slide renderer from OpenPresenter's `main`, builds, zips `build/` and attaches it to a GitHub release. |
| [`.github/workflows/check.yml`](.github/workflows/check.yml) | Checks, tests and builds every pull request and every change to `main`. |
| [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) | The forms for a new issue: a bug report and a feature request; OpenPresenter's own issues are linked to its repository. |
| [`.github/pull_request_template.md`](.github/pull_request_template.md) | What every pull request says: what and why, how it was tested, size, and a checklist. |
| [`package.json`](package.json) | The remote's version (which a release tag must match), the npm scripts, and the versions of esbuild, TypeScript, Bootstrap, Inter and the noble libraries. |
| [`tsconfig.json`](tsconfig.json) | TypeScript's settings for the type check of `ts/` and `tests/` (esbuild does the compiling). |
| [`tests/`](tests/) | Unit tests, in the same folders as `ts/`: the inbox's order and pacing, reading pieces, the names pieces are kept under, the slide worker's turns, the size photos are shrunk to, the glass pill's movement, the playlist and live messages, what the slide area shows, the slides drawn ahead, the bar's details, hex, the sealed channel, timer text, the controls' messages and device names. `tests/node.d.ts` types the bit of Node's test runner they use. |
| [`CLAUDE.md`](CLAUDE.md) | The rules for working on this project. |

## License

GPL-3.0-or-later, like OpenPresenter, whose slide renderer it includes. What the build bundles keeps its own license: Bootstrap (MIT), whose notice is at the top of `build/css/remote.css`, the noble cryptography libraries (MIT, by Paul Miller), wasm-bindgen's glue in `build/renderer/` (MIT or Apache-2.0), and Inter (SIL Open Font License 1.1), whose license is copied to `build/fonts/`.
