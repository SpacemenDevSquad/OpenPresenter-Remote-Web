// In the slide worker: playlist pieces arriving from the connection worker,
// kept on the device (store.ts) under the names the offer gave them, and
// read back by name when the renderer needs them.

import type { PieceMessage } from "../remote/worker_messages";
import { playlistPieceName } from "./messages";
import { PieceStore, type PieceInfo, type Refusal } from "./store";

/** The name a piece sent as `sent` is kept under, while playlist
 * `playlistId` is offered: the playlist's own data is sent as `playlist`.
 * `null` for the playlist's data when none is offered. */
export function keptName(sent: string, playlistId: string | null): string | null {
  if (sent !== "playlist") return sent;
  return playlistId === null ? null : playlistPieceName(playlistId);
}

/** The pieces kept, and those arriving. */
export class ArrivingPieces {
  private readonly store = PieceStore.open();
  /** The playlist offered now. */
  private playlistId: string | null = null;

  /** Takes pieces from `port`, saying `stored(name)` once each is kept. */
  listen(port: MessagePort, stored: (sent: string) => void): void {
    port.addEventListener("message", (event: MessageEvent<PieceMessage>) => {
      const { name, plain, offset } = event.data;
      const kept = keptName(name, this.playlistId);
      if (kept === null) return;
      void this.store
        .then((store) => store.put(kept, plain.subarray(offset)))
        .then(() => stored(name))
        .catch(() => undefined);
    });
    port.start();
  }

  /** Makes room for playlist `id` with `pieces`, which arrive from now on. */
  async keep(id: string, pieces: PieceInfo[]): Promise<Refusal | null> {
    this.playlistId = id;
    const store = await this.store;
    return store.keep(id, pieces).catch(() => null);
  }

  async kept(): Promise<string[]> {
    const store = await this.store;
    return [...(await store.kept().catch(() => new Set<string>()))];
  }

  /** The piece kept as `name`, if it is. */
  async get(name: string): Promise<Uint8Array | null> {
    const store = await this.store;
    return store.get(name).catch(() => null);
  }
}
