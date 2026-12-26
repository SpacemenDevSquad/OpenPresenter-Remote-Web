// Which of the page's screens is shown, and small helpers for filling
// them in.

/** The screens in html/index.html, by the end of their ids. */
export type Screen = "waiting" | "home" | "pairing" | "controller" | "changed";

const SCREENS: Screen[] = ["waiting", "home", "pairing", "controller", "changed"];

let current: Screen = "waiting";

/** Cross-fades to `screen` (css/theme.css), and names it on the body for
 * the styles that differ by screen (css/pages.css). The home screen's
 * cards fade in from below each time it comes back. */
export function show(screen: Screen): void {
  if (screen === current) return;
  current = screen;
  document.body.dataset.screen = screen;
  for (const name of SCREENS) {
    element(`screen-${name}`).classList.toggle("shown", name === screen);
  }
  if (screen === "home") {
    for (const card of document.querySelectorAll("#screen-home .choice")) {
      card.classList.remove("rise");
      // Read the layout so the animation starts again from the beginning.
      void (card as HTMLElement).offsetWidth;
      card.classList.add("rise");
    }
  }
}

/** The screen shown now. */
export function shownScreen(): Screen {
  return current;
}

/** The element with `id`. The page has them all (html/index.html), so a
 * missing one is a mistake in the page, said plainly. */
export function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`The page has no #${id}.`);
  return found;
}

/** The input with `id`. */
export function input(id: string): HTMLInputElement {
  const found = element(id);
  if (!(found instanceof HTMLInputElement)) throw new Error(`#${id} isn't an input.`);
  return found;
}

/** Shows `text` in the element with `id`, hiding it when empty. */
export function showText(id: string, text: string): void {
  const shown = element(id);
  shown.textContent = text;
  shown.classList.toggle("d-none", text === "");
}
