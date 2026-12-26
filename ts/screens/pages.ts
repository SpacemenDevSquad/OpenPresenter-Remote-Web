// The Controller's three views on a phone: Controls, Clicker and Slides,
// left to right. A sideways swipe slides between them, or a tap in the
// glass bar, whose pill follows and stretches on the way, like iOS's
// liquid glass. The views are moved, never scrolled, so the Controller
// itself can't scroll; it starts on Clicker. On a wider screen all three
// show at once (css/pages.css), and there is nothing to slide.

import { element } from "./screens";

/** The views, left to right. */
const CONTROLS = 0;
const CLICKER = 1;
const LAST = 2;
/** As wide as css/pages.css shows every view at once. */
const WIDE = "(min-width: 768px)";
/** How much wider the pill grows halfway between the tabs. */
const STRETCH = 0.25;
/** How much flatter it gets then. */
const SQUASH = 0.08;
/** How far a finger moves before the swipe is taken as sideways or not. */
const DECIDE_PIXELS = 10;
/** A swipe faster than this, in pixels a millisecond, turns the view
 * however short it was. */
const FLICK_SPEED = 0.35;
/** How long the views take to settle, in milliseconds. */
const SETTLE_MS = 380;

const clamp = (value: number): number => Math.min(LAST, Math.max(CONTROLS, value));

/** The pill's transform at `progress`, from 0 (Controls) through 1
 * (Clicker) to 2 (Slides): moved across, and stretched most halfway
 * between two tabs unless motion is reduced. */
export function pillTransform(progress: number, still: boolean): string {
  const at = clamp(progress);
  const between = still ? 0 : Math.sin(Math.PI * (at - Math.floor(at)));
  const width = 1 + STRETCH * between;
  const height = 1 - SQUASH * between;
  return `translateX(${(at * 100).toFixed(2)}%) scale(${width.toFixed(3)}, ${height.toFixed(3)})`;
}

/** Where the views sit while a finger drags them to `progress`: past
 * either end they give only a third as much, as iOS's edges do. */
export function dragged(progress: number): number {
  if (progress < CONTROLS) return progress / 3;
  if (progress > LAST) return LAST + (progress - LAST) / 3;
  return progress;
}

/** The view a swipe lands on: from view `from`, moved `moved` views (toward
 * the right-hand one is positive) at `speed` pixels a millisecond. A
 * flick turns the view; a slow drag lands on the nearer one. */
export function settle(from: number, moved: number, speed: number): number {
  if (Math.abs(speed) >= FLICK_SPEED && Math.sign(speed) === Math.sign(moved)) {
    return clamp(from + Math.sign(speed));
  }
  return clamp(Math.round(from + moved));
}

/** A finger on the views, from where it went down. */
interface Touch {
  id: number;
  x: number;
  y: number;
  sideways: boolean;
  /** Where it was last, and how fast it was going, for a flick. */
  lastX: number;
  lastTime: number;
  speed: number;
}

/** The two views, wired once. */
export class ControllerPages {
  private readonly pages = element("controller-pages");
  private readonly track = element("controller-track");
  private readonly pill = element("glass-pill");
  private readonly views = [
    element("page-controls"),
    element("page-clicker"),
    element("page-slides"),
  ];
  private readonly tabs = [
    element("show-controls-page"),
    element("show-clicker-page"),
    element("show-slides-page"),
  ];
  private readonly still = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly wide = window.matchMedia(WIDE);
  private current = CLICKER;
  private progress = CLICKER;
  private touch: Touch | null = null;
  private animation = 0;
  /** A swipe just ended: the tap the browser sends after it isn't one. */
  private swiped = false;

  constructor() {
    this.pages.addEventListener("pointerdown", (event) => this.down(event));
    this.pages.addEventListener("pointermove", (event) => this.move(event));
    this.pages.addEventListener("pointerup", (event) => this.up(event));
    this.pages.addEventListener("pointercancel", (event) => this.up(event));
    this.pages.addEventListener("click", (event) => this.swallowClick(event), true);
    this.tabs.forEach((tab, index) => tab.addEventListener("click", () => this.go(index)));
    // Turned or resized past the width that shows every view.
    this.wide.addEventListener("change", () => {
      this.stop();
      this.touch = null;
      this.place(this.current);
      this.choose(this.current);
    });
    this.showClicker();
  }

  /** Back on Clicker at once, as the Controller starts. */
  showClicker(): void {
    this.stop();
    this.place(CLICKER);
    this.choose(CLICKER);
  }

  private down(event: PointerEvent): void {
    if (this.wide.matches || this.touch) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    this.touch = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      sideways: false,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
    };
  }

  private move(event: PointerEvent): void {
    const touch = this.touch;
    if (!touch || event.pointerId !== touch.id) return;
    const across = event.clientX - touch.x;
    if (!touch.sideways) {
      const down = event.clientY - touch.y;
      if (Math.abs(down) > DECIDE_PIXELS && Math.abs(down) > Math.abs(across)) {
        // Scrolling a list, not swiping: the browser has it.
        this.touch = null;
        return;
      }
      if (Math.abs(across) <= DECIDE_PIXELS) return;
      touch.sideways = true;
      this.stop();
      this.pages.setPointerCapture(event.pointerId);
    }
    const elapsed = event.timeStamp - touch.lastTime;
    if (elapsed > 0) touch.speed = (touch.lastX - event.clientX) / elapsed;
    touch.lastX = event.clientX;
    touch.lastTime = event.timeStamp;
    this.place(dragged(this.current - across / this.width()));
  }

  private up(event: PointerEvent): void {
    const touch = this.touch;
    if (!touch || event.pointerId !== touch.id) return;
    this.touch = null;
    if (!touch.sideways) return;
    this.swiped = true;
    setTimeout(() => (this.swiped = false), 0);
    const moved = (touch.x - event.clientX) / this.width();
    // A finger that stopped before lifting isn't flicking.
    const speed = event.timeStamp - touch.lastTime > 100 ? 0 : touch.speed;
    this.go(settle(this.current, moved, speed));
  }

  private swallowClick(event: MouseEvent): void {
    if (!this.swiped) return;
    event.preventDefault();
    event.stopPropagation();
  }

  /** Slides to view `index`, the pill with it. */
  private go(index: number): void {
    this.choose(index);
    this.stop();
    const from = this.progress;
    if (this.still.matches || from === index) {
      this.place(index);
      return;
    }
    const start = performance.now();
    const step = (now: number): void => {
      const done = Math.min(1, (now - start) / SETTLE_MS);
      // Fast at first, easing in to rest.
      const eased = 1 - (1 - done) ** 3;
      this.place(from + (index - from) * eased);
      this.animation = done < 1 ? requestAnimationFrame(step) : 0;
    };
    this.animation = requestAnimationFrame(step);
  }

  private stop(): void {
    if (this.animation) cancelAnimationFrame(this.animation);
    this.animation = 0;
  }

  /** Puts the views and the pill at `progress`. */
  private place(progress: number): void {
    this.progress = progress;
    this.track.style.transform = `translateX(${(-progress * 100).toFixed(3)}%)`;
    this.pill.style.transform = pillTransform(progress, this.still.matches);
  }

  /** Marks view `index` chosen; the others can't be focused or tapped,
   * unless every view shows. */
  private choose(index: number): void {
    this.current = index;
    this.tabs.forEach((tab, at) => tab.setAttribute("aria-selected", String(at === index)));
    this.views.forEach((view, at) => {
      view.inert = !this.wide.matches && at !== index;
    });
  }

  private width(): number {
    return Math.max(1, this.pages.clientWidth);
  }
}
