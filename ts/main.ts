// The remote's start, run once the page has loaded.

import { Flow } from "./remote/flow";
new Flow().start();
// Tells the page's own check (html/index.html) that this browser runs the
// remote.
document.documentElement.dataset.started = "yes";
