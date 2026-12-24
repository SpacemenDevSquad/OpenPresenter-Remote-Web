// The remote's start, run once the page has loaded.

import { keepChecking } from "./connection/checking";
import { Flow } from "./remote/flow";
import { servedFrom } from "./served_from";

const line = document.getElementById("served-from");
if (line) {
  line.textContent = servedFrom(window.location);
}
keepChecking();
new Flow().start();
// Tells the page's own check (html/index.html) that this browser runs the
// remote.
document.documentElement.dataset.started = "yes";
