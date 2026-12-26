// What OpenPresenter sends a Controller about the open playlist and the
// live slide, as defined in its crates/network src/remote/messages.rs.

import type { PieceInfo } from "./store";

/** The open playlist, as offered. */
export interface Offer {
  id: string;
  /** Its file's name, shown while its pieces download. */
  name: string;
  /** The data fingerprint it was encoded with: slides are drawn only by a
   * renderer with the same. */
  fingerprint: string;
  ccliLicense: number | undefined;
  /** Every piece, the playlist's own data first (named `playlist/<id>`
   * here, `playlist` when asked for). */
  pieces: PieceInfo[];
}

/** What OpenPresenter offers: a playlist, nothing open, or a playlist
 * never saved (its slides come once it is). */
export type Offered = Offer | "nothing" | "unsaved";

/** Which slide is live, in which playlist. Either may be `null`. */
export interface LiveSlide {
  playlist: string | null;
  slide: number | null;
}

/** What the playlist's own data is kept as. */
export function playlistPieceName(id: string): string {
  return `playlist/${id}`;
}

function size(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/** What a `playlist` message offers; `undefined` if it isn't one or is
 * malformed. */
export function readOffer(message: Record<string, unknown>): Offered | undefined {
  if (message.type !== "playlist") return undefined;
  if (message.playlist === null) return message.unsaved === true ? "unsaved" : "nothing";
  const fields = message.playlist as Record<string, unknown> | undefined;
  const ownSize = size(fields?.size);
  if (
    typeof fields?.id !== "string" ||
    typeof fields.name !== "string" ||
    typeof fields.fingerprint !== "string" ||
    ownSize === null ||
    !Array.isArray(fields.items)
  ) {
    return undefined;
  }
  const pieces: PieceInfo[] = [{ name: playlistPieceName(fields.id), size: ownSize }];
  for (const item of fields.items as Record<string, unknown>[]) {
    const itemSize = size(item?.size);
    if (typeof item?.name === "string" && itemSize !== null) {
      pieces.push({ name: item.name, size: itemSize });
    }
  }
  return {
    id: fields.id,
    name: fields.name,
    fingerprint: fields.fingerprint,
    ccliLicense: size(fields.ccli_license) ?? undefined,
    pieces,
  };
}

/** The live slide in a `live` message, if it is one. */
export function readLive(message: Record<string, unknown>): LiveSlide | null {
  if (message.type !== "live") return null;
  return {
    playlist: typeof message.playlist === "string" ? message.playlist : null,
    slide: size(message.slide),
  };
}

/** Whether two live slides are the same. */
export function sameLive(first: LiveSlide, second: LiveSlide): boolean {
  return first.playlist === second.playlist && first.slide === second.slide;
}
