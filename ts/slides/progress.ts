// The bar under the live slide while the playlist's pieces download, as
// OpenPresenter shows its own work going on: how much has arrived, and on
// hover what it is.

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

/** How far along `received` of `total` bytes is, from 0 to 1. */
export function progressFraction(received: number, total: number): number {
  return total > 0 ? Math.min(1, received / total) : 1;
}

/** The download of one offer's missing pieces. */
export class DownloadProgress {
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

  private show(): void {
    const bar = element("slide-progress");
    bar.classList.toggle("d-none", this.sizes.size === 0);
    if (this.sizes.size === 0) return;
    const percent = Math.round(progressFraction(this.received, this.total) * 100);
    element("slide-progress-fill").style.width = `${percent}%`;
    bar.setAttribute("aria-valuenow", String(percent));
    element("slide-progress-details").textContent = progressDetails(
      this.name,
      this.received,
      this.total,
    );
  }
}
