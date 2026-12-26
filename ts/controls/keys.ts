// Keys that move between slides, as in OpenPresenter's Show tab: the
// arrows, Space, and Page Up and Page Down, which presentation clickers
// send.

import type { Direction } from "../slides/moves";

/** The way `key` (a KeyboardEvent's `key`) moves; `null` for another key. */
export function keyDirection(key: string): Direction | null {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
    case "PageDown":
    case " ":
      return "next";
    case "ArrowLeft":
    case "ArrowUp":
    case "PageUp":
      return "previous";
    default:
      return null;
  }
}

/** Whether a key pressed on `target` is the target's own: typing in a
 * field, or Space and Enter pressing a focused button. */
export function keyBelongsTo(target: EventTarget | null, key: string): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
    return true;
  }
  return target.tagName === "BUTTON" && (key === " " || key === "Enter");
}
