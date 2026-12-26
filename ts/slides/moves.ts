// Previous and Next. The remote asks to move from the slide it saw live and
// shows the new one only once OpenPresenter says it is live. Until then a
// line under the slide says where it is going, through a dropped connection
// too: signed in again, it asks again if that slide is still live. One move
// waits at a time; the other button replaces it.

import { showText } from "../screens/screens";
import { sameLive, type LiveSlide } from "./messages";

export type Direction = "next" | "previous";

/** How long a move may take before the line shows, so a quick one
 * doesn't flicker. */
const SHOW_AFTER_MILLISECONDS = 200;

const WAITING_TEXT: Record<Direction, string> = {
  next: "Going to the next slide",
  previous: "Going back a slide",
};

/** The move waiting for OpenPresenter. */
interface Pending {
  direction: Direction;
  from: LiveSlide;
  /** Asked on this connection. */
  asked: boolean;
}

/** Previous and Next, and the move waiting. */
export class SlideMoves {
  private live: LiveSlide = { playlist: null, slide: null };
  /** The live slide was heard on this connection. */
  private liveKnown = false;
  private pending: Pending | null = null;
  private textTimer: number | undefined;

  constructor(private readonly send: (request: object) => void) {}

  /** Previous or Next was tapped. */
  press(direction: Direction): void {
    if (this.pending?.direction === direction) return;
    const from = this.pending?.from ?? this.live;
    this.pending = { direction, from, asked: false };
    this.ask();
    window.clearTimeout(this.textTimer);
    this.textTimer = window.setTimeout(() => this.showWaiting(), SHOW_AFTER_MILLISECONDS);
  }

  /** A new connection: what is live is heard again. The move waits. */
  reconnected(): void {
    this.liveKnown = false;
    if (this.pending) this.pending.asked = false;
  }

  /** OpenPresenter says `live` is live. */
  heardLive(live: LiveSlide): void {
    this.live = live;
    this.liveKnown = true;
    if (!this.pending) return;
    if (sameLive(live, this.pending.from)) {
      this.ask();
    } else {
      // It moved: this move, or someone else's.
      this.pending = null;
      window.clearTimeout(this.textTimer);
      this.showWaiting();
    }
  }

  private ask(): void {
    if (!this.pending || this.pending.asked || !this.liveKnown) return;
    this.pending.asked = true;
    const { playlist, slide } = this.pending.from;
    this.send({ type: this.pending.direction, playlist, slide });
  }

  private showWaiting(): void {
    showText("slide-waiting", this.pending ? WAITING_TEXT[this.pending.direction] : "");
  }
}
