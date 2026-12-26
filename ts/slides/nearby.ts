// The slides around the live one, drawn ahead so Previous and Next show at
// once: the next few and the last couple, at the width they show. Only
// these are kept, so a long playlist never fills the device's memory.

/** Slides drawn after the live one. */
const AHEAD = 3;
/** Slides kept before the live one. */
const BEHIND = 2;

/** The slides to have drawn around `live` in a playlist of `count`, in the
 * order to draw them: the live one, the next ones, then the ones before. */
export function nearbySlides(live: number, count: number): number[] {
  const slides = [live];
  for (let step = 1; step <= AHEAD && live + step < count; step++) slides.push(live + step);
  for (let step = 1; step <= BEHIND && live - step >= 0; step++) slides.push(live - step);
  return slides;
}

/** Slides drawn, all at one width: another width starts again. */
export class DrawnSlides<Drawing> {
  private width = 0;
  private readonly drawings = new Map<number, Drawing>();

  /** Slide `slide` drawn `width` wide, if it is. */
  get(slide: number, width: number): Drawing | undefined {
    return width === this.width ? this.drawings.get(slide) : undefined;
  }

  put(slide: number, width: number, drawing: Drawing): void {
    if (width !== this.width) {
      this.drawings.clear();
      this.width = width;
    }
    this.drawings.set(slide, drawing);
  }

  /** Lets go of every drawing but those of `slides`. */
  keepOnly(slides: number[]): void {
    for (const slide of [...this.drawings.keys()]) {
      if (!slides.includes(slide)) this.drawings.delete(slide);
    }
  }

  /** Lets go of every drawing: the playlist changed. */
  clear(): void {
    this.drawings.clear();
  }
}
