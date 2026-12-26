// The bar under the live slide while the playlist's pieces download, or
// while the slides around the live one are drawn, as OpenPresenter shows
// its own work going on: how far along it is, and on hover what it is. A
// download shows first.

import { element } from "../screens/screens";

const MEGABYTE = 1_000_000;

/** Bytes as megabytes, to a tenth. */
function megabytes(bytes: number): string {
  return (bytes / MEGABYTE).toFixed(1);
}

/** The bar's details: what is downloading and how much has arrived. */
export function progressDetails(name: string, received: number, total: number): string {
  return `Downloading ${name}\nDownloaded: ${megabytes(received)} of ${megabytes(total)} MB`;
}

/** The bar's details while slides are drawn. */
export function renderingDetails(drawn: number, total: number): string {
  return `Rendering the slides\nDrawn: ${drawn} of ${total}`;
}

/** How far along `received` of `total` bytes is, from 0 to 1. */
export function progressFraction(received: number, total: number): number {
  return total > 0 ? Math.min(1, received / total) : 1;
}

/** The download of one offer's missing pieces, and the drawing of the
 * slides around the live one. */
export class SlideProgress {
  /** Slides drawn of those to draw, while some aren't. */
  private drawing: { drawn: number; total: number } | null = null;
  private name = "";
  private received = 0;
  private total = 0;
  /** The sizes of the pieces still to come, by name. */
  private readonly sizes = new Map<string, number>();

  /** Pieces `pieces` of playlist `name` are on their way; none hides the
   * bar. */
  start(name: string, pieces: { name: string; size: number }[]): void {
    this.name = name;
    this.received = 0;
    this.sizes.clear();
    for (const piece of pieces) this.sizes.set(piece.name, piece.size);
    this.total = pieces.reduce((sum, piece) => sum + piece.size, 0);
    this.show();
  }

  /** Piece `name` arrived, or won't. */
  done(name: string): void {
    const size = this.sizes.get(name);
    if (size === undefined) return;
    this.sizes.delete(name);
    this.received += size;
    this.show();
  }

  /** Nothing more is coming. */
  stop(): void {
    this.sizes.clear();
    this.show();
  }

  /** `drawn` of the `total` slides around the live one are drawn; all of
   * them hides the bar. */
  rendering(drawn: number, total: number): void {
    this.drawing = drawn < total ? { drawn, total } : null;
    this.show();
  }

  private show(): void {
    const bar = element("slide-progress");
    const downloading = this.sizes.size > 0;
    // Hidden, not removed: its room stays, so nothing jumps when it shows.
    bar.classList.toggle("invisible", !downloading && this.drawing === null);
    let fraction: number;
    let details: string;
    if (downloading) {
      fraction = progressFraction(this.received, this.total);
      details = progressDetails(this.name, this.received, this.total);
    } else if (this.drawing) {
      fraction = progressFraction(this.drawing.drawn, this.drawing.total);
      details = renderingDetails(this.drawing.drawn, this.drawing.total);
    } else {
      return;
    }
    const percent = Math.round(fraction * 100);
    (element("slide-progress-bar") as HTMLProgressElement).value = percent;
    element("slide-progress-details").textContent = details;
  }
}
