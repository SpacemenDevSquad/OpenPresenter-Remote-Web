# Features

✅ done · 🚧 in progress · ⬜ wanted

## Groundwork

| Status | Feature |
|---|---|
| ✅ | Built with esbuild into one minified script and one stylesheet, with Bootstrap and Inter bundled so it works offline |
| ✅ | OpenPresenter's violet theme, through Bootstrap's variables |
| ✅ | `npm run serve` to work on it without OpenPresenter |
| ✅ | A release zip built by GitHub Actions when a version tag is pushed, and every pull request checked |

## Web app

| Status | Feature |
|---|---|
| ✅ | Add to the home screen with OpenPresenter's logo; opens full screen |
| ✅ | The top-right corner says whether OpenPresenter can be reached, like its display status |
| ✅ | A browser too old for the remote is told so, instead of waiting forever |
| ✅ | `version.json` says the oldest browsers it works in, which OpenPresenter lists |
| ⬜ | Open offline, with the files kept on the device (needs HTTPS from OpenPresenter for a service worker) |

## Remote control

| Status | Feature |
|---|---|
| ✅ | An encrypted connection over plain HTTP, and refusing an OpenPresenter other than the one paired with |
| ✅ | Controller shown only while OpenPresenter allows it |
| ✅ | Pair as a Controller: a code (XXX-XXX) to compare with OpenPresenter's, and the password when required |
| ✅ | Sign in again with the secret it keeps, and pair again when it is refused |
| ✅ | The device's name in the navbar: guessed from the device, edited in place (20 characters), shown in OpenPresenter as it changes |
| ✅ | The logo goes home and stops being a Controller; tapping Controller signs in again |
| ✅ | Home is square cards that rise into view; screens cross-fade (350 ms, as OpenPresenter's buttons) |
| ✅ | On narrow screens the navbar shows only the logo, the name and the status dot |
| ✅ | Connect again on its own when the connection drops |
| ✅ | Previous and Next: arrows of the same size, flashing the theme's highlight when pressed, grayed out when there is nowhere to go (Next with nothing live shows the first slide) |
| ✅ | The arrow keys, Space, and Page Up and Page Down (a presentation clicker's keys) press Previous and Next, as in OpenPresenter's Show tab |
| ✅ | OpenPresenter's UI theme (Violet, Dark, Orange), as it says, changing with it; opens in the last one |
| ✅ | Quick taps never zoom on a phone; pinching still does |
| ✅ | On a phone, three views: Controls (Macros, Props and Timers), Clicker (the live slide, Previous and Next) and Slides, swiped between or chosen in a floating glass tab bar like iOS 27's, whose pill follows the swipe; it starts on Clicker. From 768px wide, as OpenPresenter's Show tab: Slides on the left and Clicker over Controls on the right, with no bar |
| ✅ | Slides view: every slide small, numbered and labeled as in OpenPresenter, the live one outlined red with a LIVE tag, with dividers and decks' titles, as many to a row as fit; tap one to go to it. Drawn after the live slide by a renderer of its own, kept as small JPEGs |
| ✅ | The Controller fills the window and doesn't scroll; only long Macros, Props and Timers lists, and the Slides view, do. The navbar stays at the top |
| ✅ | Macros, Props and Timers tabs as grids, as OpenPresenter's quick menu: run pinned macros, put props on and off (with their pictures), start, stop and reset timers |
| ✅ | Kept up to date with little traffic: only what changed is sent, each prop picture once, and running timers count down on the device |
| ✅ | The live slide above Previous and Next, drawn on the device by OpenPresenter's own renderer (WebAssembly): videos as their posters, cameras and displays as gray boxes |
| ✅ | The playlist fetched ahead and kept on the device (IndexedDB), so the service sends only the live slide's number; 500 MB a playlist, 900 MB kept |
| ✅ | A bar under the live slide while the playlist downloads or nearby slides are drawn, as OpenPresenter's own: what it is and how far along on hover or tap. Its room is kept, so nothing jumps when it shows |
| ✅ | A live slide not drawn yet shows at once, crossed out, saying "Slide is rendering, please wait…" |
| ✅ | "Going to the next slide" / "Going back a slide" until OpenPresenter confirms, kept through a dropped connection and asked again |
| ✅ | Slides drawn on a worker thread, so a large slide never holds up a tap |
| ✅ | Photos decoded by the browser, much faster than in WebAssembly, and shrunk to the size slides are drawn at |
| ✅ | The connection in a worker of its own, opening every message there, with playlist pieces going straight to the slide worker, so a download never holds up the page |
| ✅ | The three slides after the live one and the two before drawn ahead, at the size they show, so Previous and Next show at once |
| ✅ | Edits reach the remote when the playlist is saved, fetching only what changed; a playlist never saved, or a live slide added since the save, asks for it to be saved |
