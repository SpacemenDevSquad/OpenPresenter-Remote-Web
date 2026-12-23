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
npm run check      # checks the TypeScript
npm run clean      # deletes build/
```

`build/` can also be opened straight from the disk (`build/index.html`). It is never committed.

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
| [`html/index.html`](html/index.html) | The remote's page. |
| [`ts/main.ts`](ts/main.ts) | The start: fills in the page once it has loaded. |
| [`ts/served_from.ts`](ts/served_from.ts) | Which computer the remote came from. |
| [`css/main.css`](css/main.css) | Brings Bootstrap, the Inter font and the theme together into one stylesheet. |
| [`css/theme.css`](css/theme.css) | OpenPresenter's violet theme, through Bootstrap's variables. |
| [`docs/features.md`](docs/features.md) | What is built, and what is wanted. |
| [`build.mjs`](build.mjs) | Builds `build/` with esbuild, serves it while working, and cleans it. |
| [`package.json`](package.json) | The npm scripts, and the versions of esbuild, TypeScript, Bootstrap and Inter. |
| [`tsconfig.json`](tsconfig.json) | TypeScript's settings for the type check (esbuild does the compiling). |
| [`CLAUDE.md`](CLAUDE.md) | The rules for working on this project. |

## License

GPL-3.0-or-later, like OpenPresenter. What the build bundles keeps its own license: Bootstrap (MIT), whose notice is at the top of `build/css/remote.css`, and Inter (SIL Open Font License 1.1), whose license is copied to `build/fonts/`.
