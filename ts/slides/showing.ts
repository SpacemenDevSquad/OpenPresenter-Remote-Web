// What the slide area shows, from what OpenPresenter offered and which
// slide is live.

import type { LiveSlide, Offered } from "./messages";

/** Asked for when the remote has no slides it can show for the live one. */
export const SAVE_TEXT = "Please save the playlist on OpenPresenter to view the slides.";

/** What the slide area shows. */
export type Shown =
  | { kind: "slide"; slide: number }
  | { kind: "message"; text: string; cross: boolean }
  /** Black: no slide is live. */
  | { kind: "blank" }
  /** The playlist is still being read: what shows stays. */
  | { kind: "waiting" };

/** What to show for `live`, given the offer and how many slides the
 * renderer read from it (`null` until it has). */
export function shownFor(offered: Offered, live: LiveSlide, slideCount: number | null): Shown {
  if (offered === "nothing") return { kind: "message", text: "No playlist open", cross: false };
  if (offered === "unsaved") return { kind: "message", text: SAVE_TEXT, cross: false };
  if (slideCount === null) return { kind: "waiting" };
  if (live.playlist !== offered.id || live.slide === null) return { kind: "blank" };
  // Added in OpenPresenter since the playlist was last saved.
  if (live.slide >= slideCount) return { kind: "message", text: SAVE_TEXT, cross: true };
  return { kind: "slide", slide: live.slide };
}
