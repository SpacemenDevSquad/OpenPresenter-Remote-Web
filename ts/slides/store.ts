// Playlists' pieces kept on the device (IndexedDB, which works over plain
// HTTP), so a reloaded page or the next service doesn't fetch them again.
// A playlist over PLAYLIST_LIMIT is refused, and the least recently used
// ones are dropped to stay under KEPT_LIMIT, so OpenPresenter can't fill a
// phone. Where IndexedDB isn't available (private browsing), pieces are
// kept in memory for this page only.

/** Browsers allow far more (Safari asked past 1 GB before version 17);
 * this keeps room for videos later without risking the device. */
export const PLAYLIST_LIMIT = 500 * 1024 * 1024;
export const KEPT_LIMIT = 900 * 1024 * 1024;

const DATABASE = "openpresenter-remote";
const PIECES = "pieces";
const PLAYLISTS = "playlists";

/** One of a playlist's pieces, as offered. */
export interface PieceInfo {
  name: string;
  size: number;
}

/** A playlist kept, by its id. */
interface KeptPlaylist {
  id: string;
  pieces: PieceInfo[];
  /** When it was last offered, for dropping the oldest first. */
  used: number;
}

/** Why a playlist can't be kept. */
export type Refusal = "too_big" | "no_space";

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB failed."));
  });
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB !== "object") return Promise.resolve(null);
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(PIECES);
    request.result.createObjectStore(PLAYLISTS);
  };
  return done(request).catch(() => null);
}

/** The total size of the different pieces of `playlists`. */
function totalSize(playlists: KeptPlaylist[]): number {
  const sizes = new Map<string, number>();
  for (const playlist of playlists) {
    for (const piece of playlist.pieces) sizes.set(piece.name, piece.size);
  }
  let total = 0;
  for (const size of sizes.values()) total += size;
  return total;
}

/** The kept pieces. */
export class PieceStore {
  private readonly memory = new Map<string, Uint8Array>();

  private constructor(private readonly database: IDBDatabase | null) {}

  /** The store, on IndexedDB if the browser allows it. */
  static async open(): Promise<PieceStore> {
    return new PieceStore(await openDatabase());
  }

  private store(name: string, mode: IDBTransactionMode): IDBObjectStore | null {
    return this.database?.transaction(name, mode).objectStore(name) ?? null;
  }

  /** Which of the pieces are kept. */
  async kept(): Promise<Set<string>> {
    const store = this.store(PIECES, "readonly");
    if (!store) return new Set(this.memory.keys());
    const names = await done(store.getAllKeys());
    return new Set(names.map(String));
  }

  /** The piece named `name`, if kept. */
  async get(name: string): Promise<Uint8Array | null> {
    const store = this.store(PIECES, "readonly");
    if (!store) return this.memory.get(name) ?? null;
    const bytes: unknown = await done(store.get(name));
    return bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : null;
  }

  /** Keeps a piece that arrived. */
  async put(name: string, bytes: Uint8Array): Promise<void> {
    const store = this.store(PIECES, "readwrite");
    if (!store) {
      this.memory.set(name, bytes);
      return;
    }
    // An ArrayBuffer of its own: Safari 14 stores those, and the piece
    // may be part of a larger message.
    await done(store.put(bytes.slice().buffer, name));
  }

  /** Makes room for playlist `id` with `pieces`, dropping the least
   * recently used others; refuses one that is too big, or doesn't fit in
   * what the browser allows. */
  async keep(id: string, pieces: PieceInfo[]): Promise<Refusal | null> {
    const playlist: KeptPlaylist = { id, pieces, used: Date.now() };
    if (totalSize([playlist]) > PLAYLIST_LIMIT) return "too_big";
    const store = this.store(PLAYLISTS, "readonly");
    if (!store) return null;
    const others = ((await done(store.getAll())) as KeptPlaylist[])
      .filter((kept) => kept.id !== id)
      .sort((first, second) => first.used - second.used);
    while (others.length > 0 && totalSize([playlist, ...others]) > KEPT_LIMIT) others.shift();
    const keptPlaylists = [playlist, ...others];
    await this.forgetAllBut(keptPlaylists);
    const kept = await this.kept();
    const missing = totalSize([
      { ...playlist, pieces: pieces.filter((piece) => !kept.has(piece.name)) },
    ]);
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    if (estimate?.quota !== undefined && estimate.quota - (estimate.usage ?? 0) < missing) {
      return "no_space";
    }
    return null;
  }

  /** Keeps only `playlists` and their pieces. */
  private async forgetAllBut(playlists: KeptPlaylist[]): Promise<void> {
    if (!this.database) return;
    const transaction = this.database.transaction([PIECES, PLAYLISTS], "readwrite");
    const wanted = new Set(
      playlists.flatMap((playlist) => playlist.pieces.map((piece) => piece.name)),
    );
    const piecesStore = transaction.objectStore(PIECES);
    for (const name of await done(piecesStore.getAllKeys())) {
      if (!wanted.has(String(name))) piecesStore.delete(name);
    }
    const playlistStore = transaction.objectStore(PLAYLISTS);
    playlistStore.clear();
    for (const playlist of playlists) playlistStore.put(playlist, playlist.id);
  }
}
