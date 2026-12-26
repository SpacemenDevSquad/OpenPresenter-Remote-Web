// The Controller screen's buttons: Previous and Next (the live slide above
// them is ../slides), then Macros, Props and Timers tabs, a copy of
// OpenPresenter's quick menu. Everything shown is what
// OpenPresenter last sent; tapping asks it, and what it sends back shows
// the change.

import { element, shownScreen } from "../screens/screens";
import type { Direction } from "../slides/moves";
import {
  pictureAddress,
  readMacros,
  readProps,
  readTimers,
  type MacroButton,
  type PropButton,
} from "./messages";
import { keyBelongsTo, keyDirection } from "./keys";
import { symbol } from "./symbols";
import { showTimers } from "./timers";

/** Sends a request to OpenPresenter. */
type Send = (request: object) => void;

const TABS = ["macros", "props", "timers"] as const;

/** Props' pictures as addresses, by prop id. */
const pictures = new Map<number, string>();
/** The props' pictures shown, by prop id. */
const shownPictures = new Map<number, HTMLImageElement>();
let send: Send = () => undefined;

const SLIDE_BUTTONS: Record<Direction, string> = {
  previous: "previous-slide",
  next: "next-slide",
};

/** Wires the buttons, tabs and keys, once. Previous and Next go to
 * `move`. */
export function wireControls(sender: Send, move: (direction: Direction) => void): void {
  send = sender;
  for (const direction of ["previous", "next"] as const) {
    const button = element(SLIDE_BUTTONS[direction]);
    button.addEventListener("click", () => {
      flash(button);
      move(direction);
    });
  }
  // A key does what its button does, and nothing while the button can't.
  document.addEventListener("keydown", (event) => {
    if (shownScreen() !== "controller" || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = keyDirection(event.key);
    if (!direction || keyBelongsTo(event.target, event.key)) return;
    event.preventDefault();
    const button = element(SLIDE_BUTTONS[direction]) as HTMLButtonElement;
    if (button.disabled) return;
    flash(button);
    move(direction);
  });
  for (const tab of TABS) {
    element(`show-${tab}`).addEventListener("click", () => showTab(tab));
  }
}

/** Forgets what the last connection showed: a new one sends it all. */
export function clearControls(): void {
  pictures.clear();
  showMacros([]);
  showProps([]);
  showTimerRows([]);
  setSlides(false, false);
}

/** Shows what `message` says, if it is about the controls. */
export function heardControls(message: Record<string, unknown>): boolean {
  switch (message.type) {
    case "slides":
      setSlides(message.previous === true, message.next === true);
      return true;
    case "macros":
      showMacros(readMacros(message));
      return true;
    case "props":
      showProps(readProps(message));
      return true;
    case "picture": {
      const address = pictureAddress(message.jpeg);
      if (typeof message.prop === "number" && address) {
        pictures.set(message.prop, address);
        const shown = shownPictures.get(message.prop);
        if (shown) shown.src = address;
      }
      return true;
    }
    case "timers":
      showTimerRows(readTimers(message));
      return true;
    default:
      return false;
  }
}

/** Lights `button` up at once, then lets it fade back (css/theme.css). */
function flash(button: HTMLElement): void {
  button.classList.add("flash");
  // Drawn lit for a frame before the fade starts.
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => button.classList.remove("flash")),
  );
}

function setSlides(previous: boolean, next: boolean): void {
  (element("previous-slide") as HTMLButtonElement).disabled = !previous;
  (element("next-slide") as HTMLButtonElement).disabled = !next;
}

function showTab(chosen: (typeof TABS)[number]): void {
  for (const tab of TABS) {
    const button = element(`show-${tab}`);
    button.classList.toggle("active", tab === chosen);
    button.setAttribute("aria-selected", String(tab === chosen));
    element(`tab-${tab}`).classList.toggle("d-none", tab !== chosen);
  }
}

/** Empties tab `tab`'s grid, saying so when there is nothing to show. */
function emptied(tab: string, count: number): HTMLElement {
  const grid = element(`${tab}-grid`);
  grid.replaceChildren();
  element(`${tab}-none`).classList.toggle("d-none", count > 0);
  return grid;
}

/** A tile in the grid, square if `square`, lit while `lit`. */
function tile(
  grid: HTMLElement,
  label: string,
  square: boolean,
  lit: boolean,
  clicked: () => void,
): HTMLButtonElement {
  const column = document.createElement("li");
  column.className = "col";
  // Bootstrap's ratio keeps the tile square.
  const holder = square ? document.createElement("div") : column;
  if (square) {
    holder.className = "ratio ratio-1x1";
    column.append(holder);
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card choice tile w-100 h-100 d-flex flex-column align-items-center justify-content-center gap-2 p-2";
  button.classList.toggle("lit", lit);
  button.setAttribute("aria-label", label);
  button.addEventListener("click", clicked);
  holder.append(button);
  grid.append(column);
  return button;
}

function label(text: string): HTMLSpanElement {
  const made = document.createElement("span");
  made.className = "small fw-semibold text-truncate mw-100";
  made.textContent = text;
  return made;
}

function showMacros(macros: MacroButton[]): void {
  const grid = emptied("macros", macros.length);
  for (const macro of macros) {
    const button = tile(grid, macro.name, true, macro.running, () =>
      send({ type: "run_macro", id: macro.id }),
    );
    // Not again until the run is done, as in OpenPresenter.
    button.disabled = macro.running;
    button.append(symbol(macro.symbol), label(macro.name));
  }
}

function showProps(props: PropButton[]): void {
  const grid = emptied("props", props.length);
  shownPictures.clear();
  for (const id of [...pictures.keys()]) {
    if (!props.some((prop) => prop.id === id)) pictures.delete(id);
  }
  for (const prop of props) {
    const button = tile(grid, prop.name, false, prop.on, () =>
      send({ type: "prop", id: prop.id, on: !prop.on }),
    );
    button.setAttribute("aria-pressed", String(prop.on));
    const frame = document.createElement("div");
    frame.className = "ratio ratio-16x9 prop-picture rounded";
    const picture = document.createElement("img");
    picture.alt = "";
    const address = pictures.get(prop.id);
    if (address) picture.src = address;
    shownPictures.set(prop.id, picture);
    frame.append(picture);
    button.append(frame, label(prop.name));
  }
}

function showTimerRows(rows: ReturnType<typeof readTimers>): void {
  const grid = emptied("timers", rows.length);
  showTimers(grid, rows, {
    setRunning: (id, running) => send({ type: "timer", id, running }),
    reset: (id) => send({ type: "reset_timer", id }),
  });
}
