// What the page and the connection worker (worker.ts) say to each other,
// and how pieces go from the connection worker to the slide worker.

import type { LinkState } from "./link";

/** From the page to the connection worker. */
export type LinkRequest =
  /** Connect, and keep connecting. */
  | { call: "start" }
  /** Close the connection and make a new one now. */
  | { call: "restart" }
  /** Seal and send `request` to OpenPresenter. */
  | { call: "send"; request: object }
  /** OpenPresenter's key from pairing, or `null` once forgotten. */
  | { call: "remember"; identity: string | null }
  /** The page was hidden or shown again. */
  | { call: "hidden"; hidden: boolean }
  /** Where to send playlist pieces: the slide worker's end. */
  | { call: "pieces"; port: MessagePort };

/** From the connection worker to the page. */
export type LinkEvent =
  | { event: "state"; state: LinkState }
  /** A new channel: its pairing code, and OpenPresenter's key on it. */
  | { event: "secured"; code: string; identity: string }
  | { event: "message"; message: Record<string, unknown> }
  /** OpenPresenter isn't the one this device paired with. */
  | { event: "identityChanged" };

/** A playlist piece, from the connection worker to the slide worker: the
 * opened message, moved rather than copied, its bytes from `offset`. */
export interface PieceMessage {
  name: string;
  plain: Uint8Array;
  offset: number;
}
