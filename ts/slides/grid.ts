// The Slides view: every slide of the playlist small, with its dividers
// and decks' titles, as OpenPresenter's Show grid lists them; tapping one
// goes to it. Each is drawn once, small, after the live slide and those
// around it, and kept as a JPEG of a few kilobytes, so a whole playlist's
// fit on a phone. A slide drawn before one of its pictures arrived is
// drawn again when it has.

import { element, showText } from "../screens/screens";
import type { SlideRenderer } from "./renderer";
import type { OutlineLine } from "./worker_messages";

/** How wide the small slides are drawn, in pixels: sharp at twice their
 * width on screen, however many columns there are. */
export const THUMBNAIL_WIDTH = 320;

/** The order to draw `count` slides in: from the live one on, then those
 * before it, so what is about to show is ready first. */
export function drawOrder(count: number, live: number | null): number[] {
  const start = live !== null && live < count ? live : 0;
  const order: number[] = [];
  for (let step = 0; step < count; step++) order.push((start + step) % count);
  return order;
}

/** Black or white, whichever reads better on `hex` (`#RRGGBB`). */
export function textOn(hex: string): "#000" | "#fff" {
  const value = Number.parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(value)) return "#fff";
  const [red, green, blue] = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  // Perceived brightness, as WCAG weighs the colors.
  return 0.299 * red + 0.587 * green + 0.114 * blue > 150 ? "#000" : "#fff";
}

/** A slide in the view. */
interface Card {
  button: HTMLButtonElement;
  image: HTMLImageElement;
  /** Its drawing's address, once drawn. */
  url: string | null;
  /** To draw; drawn; or drawn without a picture that hadn't arrived. */
  state: "new" | "drawn" | "incomplete";
}

/** The Slides view. */
export class SlideGrid {
  private readonly grid = element("slide-grid");
  private readonly page = element("page-slides");
  private readonly cards = new Map<number, Card>();
  private playlist: string | null = null;
  private live: number | null = null;
  /** The slide tapped, until it is live. */
  private going: number | null = null;
  /** Counts changes, so a drawing started before one isn't kept. */
  private changes = 0;

  constructor(private readonly send: (request: object) => void) {
    this.grid.addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-slide]");
      if (button) this.goTo(Number(button.dataset.slide));
    });
  }

  /** Shows `text` instead of slides, such as why there are none. */
  say(text: string): void {
    this.clear();
    showText("slide-grid-message", text);
  }

  /** Lists the playlist `playlist` as `outline` says. */
  show(playlist: string, outline: OutlineLine[]): void {
    this.clear();
    this.playlist = playlist;
    showText("slide-grid-message", outline.length === 0 ? "No slides" : "");
    for (const line of outline) this.grid.append(this.lineFor(line));
    this.markLive();
  }

  /** Slide `slide` of `playlist` is live (`null`: none of this playlist). */
  setLive(playlist: string | null, slide: number | null): void {
    const live = playlist === this.playlist ? slide : null;
    if (live === this.live && this.going === null) return;
    this.live = live;
    this.going = null;
    this.markLive();
    this.scrollToLive();
  }

  /** Everything must be drawn again: the playlist's fonts changed. Each
   * shows its old drawing until then. */
  forget(): void {
    this.changes++;
    for (const card of this.cards.values()) card.state = "new";
  }

  /** A piece arrived: slides drawn without one of theirs are drawn again. */
  pieceArrived(): void {
    for (const card of this.cards.values()) {
      if (card.state === "incomplete") card.state = "new";
    }
  }

  /** Draws the slides not yet drawn, one at a time, until `stop` says
   * something more urgent is waiting. */
  async fill(renderer: SlideRenderer, stop: () => boolean): Promise<void> {
    for (const slide of drawOrder(this.cards.size, this.live)) {
      if (stop()) return;
      const card = this.cards.get(slide);
      if (card?.state !== "new") continue;
      const changes = this.changes;
      const drawn = await renderer.thumbnail(slide, THUMBNAIL_WIDTH);
      // Another playlist since: its own drawing starts again.
      if (this.cards.get(slide) !== card) return;
      // A change since: drawn again.
      if (changes !== this.changes) continue;
      // One that can't be drawn isn't tried again till a change.
      card.state = !drawn || drawn.complete ? "drawn" : "incomplete";
      if (!drawn) continue;
      if (card.url) URL.revokeObjectURL(card.url);
      card.url = URL.createObjectURL(drawn.image);
      card.image.src = card.url;
      const shape = `${drawn.width} / ${drawn.height}`;
      card.image.parentElement?.style.setProperty("aspect-ratio", shape);
    }
  }

  /** Slide `slide` was tapped: OpenPresenter is asked to show it. */
  private goTo(slide: number): void {
    if (this.playlist === null || !this.cards.has(slide)) return;
    this.going = slide;
    this.markLive();
    this.send({ type: "go_to", playlist: this.playlist, slide });
  }

  /** An item of the list: a divider's or deck's heading, or a slide. */
  private lineFor(line: OutlineLine): HTMLLIElement {
    const item = document.createElement("li");
    if (line.kind !== "slide") {
      const heading = document.createElement("h3");
      heading.textContent = line.title;
      if (line.kind === "divider") {
        item.className = "slide-grid-divider";
        item.style.background = line.color;
        item.style.color = textOn(line.color);
      } else {
        item.className = "slide-grid-deck text-body-secondary small";
      }
      item.append(heading);
      return item;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slide-card";
    button.dataset.slide = String(line.slide);
    button.classList.toggle("disabled-slide", line.disabled);
    button.setAttribute("aria-label", `Slide ${line.number}${line.label ? `, ${line.label}` : ""}`);
    const picture = document.createElement("span");
    picture.className = "slide-card-picture";
    if (line.color) picture.style.setProperty("--slide-label-color", line.color);
    const image = document.createElement("img");
    image.alt = "";
    image.decoding = "async";
    const tag = document.createElement("span");
    tag.className = "slide-live-tag";
    tag.textContent = "LIVE";
    tag.setAttribute("aria-hidden", "true");
    picture.append(image, tag);
    const caption = document.createElement("span");
    caption.className = "slide-card-caption";
    const number = document.createElement("span");
    number.textContent = String(line.number);
    const label = document.createElement("span");
    label.className = "text-truncate";
    label.textContent = line.label;
    caption.append(number, label);
    button.append(picture, caption);
    this.cards.set(line.slide, { button, image, url: null, state: "new" });
    item.append(button);
    return item;
  }

  private markLive(): void {
    for (const [slide, card] of this.cards) {
      card.button.classList.toggle("live", slide === this.live);
      card.button.classList.toggle("going", slide === this.going && slide !== this.live);
      card.button.setAttribute("aria-current", String(slide === this.live));
    }
  }

  /** Brings the live slide into view, if it is out of it. The page is
   * scrolled itself, never with scrollIntoView, which would also slide the
   * views sideways. */
  private scrollToLive(): void {
    const card = this.live === null ? undefined : this.cards.get(this.live);
    if (!card) return;
    const top = card.button.offsetTop;
    const bottom = top + card.button.offsetHeight;
    const page = this.page;
    const room = page.clientHeight - Number.parseFloat(getComputedStyle(page).paddingBottom || "0");
    if (top < page.scrollTop || bottom > page.scrollTop + room) {
      page.scrollTop = Math.max(0, top - room / 3);
    }
  }

  private clear(): void {
    for (const card of this.cards.values()) if (card.url) URL.revokeObjectURL(card.url);
    this.cards.clear();
    this.changes++;
    this.grid.replaceChildren();
    this.playlist = null;
    this.live = null;
    this.going = null;
  }
}
