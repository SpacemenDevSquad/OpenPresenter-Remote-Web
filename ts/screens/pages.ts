// The Controller's two views, Slides and Controls: swiped between with the
// browser's own scrolling, or chosen in the glass bar, whose pill follows
// the swipe and stretches on the way, like iOS's liquid glass. The
// Controller starts on Slides.

import { element } from "./screens";

/** How much wider the pill grows halfway between the tabs. */
const STRETCH = 0.25;
/** How much flatter it gets then. */
const SQUASH = 0.08;

/** The pill's transform at `progress`, from 0 (Slides) to 1 (Controls):
 * moved across, and stretched most halfway unless motion is reduced. */
export function pillTransform(progress: number, still: boolean): string {
  const at = Math.min(1, Math.max(0, progress));
  const between = still ? 0 : Math.sin(Math.PI * at);
  const width = 1 + STRETCH * between;
  const height = 1 - SQUASH * between;
  return `translateX(${(at * 100).toFixed(2)}%) scale(${width.toFixed(3)}, ${height.toFixed(3)})`;
}

/** The two views, wired once. */
export class ControllerPages {
  private readonly pages = element("controller-pages");
  private readonly pill = element("glass-pill");
  private readonly tabs = [element("show-slides-page"), element("show-controls-page")];
  private readonly still = window.matchMedia("(prefers-reduced-motion: reduce)");
  private current = 0;
  private frame = 0;

  constructor() {
    this.pages.addEventListener("scroll", () => this.soon(), { passive: true });
    this.tabs.forEach((tab, index) => tab.addEventListener("click", () => this.go(index)));
    // A turned phone stays on the same view.
    window.addEventListener("resize", () => {
      this.pages.scrollLeft = this.current * this.pages.clientWidth;
      this.soon();
    });
    this.follow();
  }

  /** Back on Slides at once, as the Controller starts. */
  showSlides(): void {
    this.pages.scrollLeft = 0;
    this.follow();
  }

  private go(index: number): void {
    this.pages.scrollTo({
      left: index * this.pages.clientWidth,
      behavior: this.still.matches ? "auto" : "smooth",
    });
  }

  private soon(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.follow();
    });
  }

  /** Moves the pill with the views, and marks the tab in view. */
  private follow(): void {
    const progress = this.pages.scrollLeft / Math.max(1, this.pages.clientWidth);
    this.pill.style.transform = pillTransform(progress, this.still.matches);
    const current = Math.round(Math.min(1, Math.max(0, progress)));
    if (current === this.current) return;
    this.current = current;
    this.tabs.forEach((tab, index) => tab.setAttribute("aria-selected", String(index === current)));
    // The other view starts at its top, not wherever this one was scrolled.
    const top = this.pages.getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top, behavior: this.still.matches ? "auto" : "smooth" });
  }
}
