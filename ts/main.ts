// The remote's start, run once the page has loaded.

import { servedFrom } from "./served_from";

const line = document.getElementById("served-from");
if (line) {
  line.textContent = servedFrom(window.location);
}
