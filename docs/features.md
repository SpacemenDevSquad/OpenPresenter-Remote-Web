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
| ✅ | A newer version on OpenPresenter is noticed and loaded by reloading the page |
| ⬜ | Open offline, with the files kept on the device (needs HTTPS from OpenPresenter for a service worker) |

## Remote control

| Status | Feature |
|---|---|
| ⬜ | Pair with OpenPresenter's password and a device name, and keep the key it gives |
| ⬜ | Sign in again with the key, and pair again when it is refused |
| ⬜ | Next, previous, black and clear |
| ⬜ | Connect again on its own when the remote's connection drops |
