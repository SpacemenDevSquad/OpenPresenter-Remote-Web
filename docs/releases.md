# Releases

Every OpenPresenter release has a web remote release beside it, made the same day.

The remote draws slides with OpenPresenter's own renderer (`wasm/`), which the release builds against OpenPresenter's `main` branch. The remote only draws slides when its renderer reads the same data as the OpenPresenter it talks to (their data fingerprints match), so a remote built from an older or newer `main` shows the buttons but no slides.

1. Release OpenPresenter.
2. Raise `version` in `package.json`, merge, and push the tag `v<version>`. `release.yml` builds the renderer from `main`, then the zip.
3. OpenPresenter fetches the new remote under **Settings → Connections → Networking → Web Remote**.
