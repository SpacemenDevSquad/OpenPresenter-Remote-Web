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
