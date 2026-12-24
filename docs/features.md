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
| ✅ | An encrypted connection over plain HTTP, and refusing an OpenPresenter other than the one paired with |
| ✅ | Controller shown only while OpenPresenter allows it |
| ✅ | Pair as a Controller: a code to compare with OpenPresenter's, a name guessed from the device (editable, 20 characters), and the password when required |
| ✅ | Sign in again with the secret it keeps, and pair again when it is refused |
| ✅ | Forget the pairing, on the device and in OpenPresenter |
| ✅ | Connect again on its own when the connection drops |
| ⬜ | Next, previous, black and clear |
