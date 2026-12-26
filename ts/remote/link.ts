// The WebSocket to the OpenPresenter that served the page: making its
// encrypted channel, handing over what OpenPresenter says, and connecting
// again when it drops. It runs in the connection worker (worker.ts), so
// opening pieces never holds up the page; the page tells it when it is
// hidden and which OpenPresenter it paired with.

import { handshake, IdentityChanged, type Secured } from "../secure/handshake";
import { Inbox } from "./inbox";

/** How the connection is doing, for the corner. */
export type LinkState = "connecting" | "connected" | "unreachable";

/** What the link tells the rest of the remote. */
export interface LinkHandlers {
  /** The connection changed. */
  state(state: LinkState): void;
  /** A new channel is made: `code` is the pairing code for it. */
  secured(code: string): void;
  /** OpenPresenter said something (a sealed JSON object). */
  message(message: Record<string, unknown>): void;
  /** OpenPresenter sent a piece of the open playlist that was asked for:
   * `plain` is the whole opened message, the piece's bytes from `offset`. */
  piece(name: string, plain: Uint8Array, offset: number): void;
  /** OpenPresenter isn't the one this device paired with. The link
   * stops until {@link Link.restart}. */
  identityChanged(): void;
}

/** How long to wait before connecting again. */
const RETRY_AFTER_MILLISECONDS = 2000;
/** Where OpenPresenter takes remotes' connections. */
const SOCKET_PATH = "/socket/remote";

/** The connection to OpenPresenter. */
export class Link {
  private socket: WebSocket | null = null;
  private secured: Secured | null = null;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private stopped = false;
  /** When it last connected again at once, so a server that keeps
   * closing can't make it loop. */
  private lastQuickRetry = 0;
  /** The page is hidden: a phone asleep or in another app. */
  private hidden = false;
  /** OpenPresenter's key from pairing, if paired. */
  private remembered: string | null = null;

  constructor(
    private readonly handlers: LinkHandlers,
    /** Where OpenPresenter is: the page's, or the worker's, location. */
    private readonly location: { host: string; protocol: string },
  ) {}

  /** The page was hidden or shown again. A phone back from sleep connects
   * at once rather than at the next try. */
  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    if (!hidden && this.socket === null && !this.stopped) this.connect();
  }

  /** OpenPresenter's key from pairing, checked on every new channel;
   * `null` when not paired. */
  setRemembered(identity: string | null): void {
    this.remembered = identity;
  }

  /** OpenPresenter's public key on this connection, once it is made. */
  get identity(): string | null {
    return this.secured?.identity ?? null;
  }

  /** Connects, and keeps connecting. */
  start(): void {
    this.connect();
  }

  /** Closes the connection, if any, and makes a new one now. */
  restart(): void {
    this.stopped = false;
    const socket = this.socket;
    this.socket = null;
    this.secured = null;
    socket?.close();
    this.connect();
  }

  /** Seals and sends `request`, if the channel is made. */
  send(request: object): void {
    if (this.socket && this.secured) {
      this.socket.send(this.secured.channel.seal(request));
    }
  }

  private connect(): void {
    clearTimeout(this.retry);
    if (this.location.host === "") {
      this.handlers.state("unreachable");
      return;
    }
    const scheme = this.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${scheme}://${this.location.host}${SOCKET_PATH}`);
    socket.binaryType = "arraybuffer";
    const inbox = new Inbox();
    this.socket = socket;
    this.handlers.state("connecting");
    socket.addEventListener("message", (event: MessageEvent<string | ArrayBuffer>) => {
      inbox.push(typeof event.data === "string" ? event.data : new Uint8Array(event.data));
    });
    socket.addEventListener("open", () => void this.talk(socket, inbox));
    socket.addEventListener("close", () => {
      inbox.close();
      if (this.socket !== socket) return;
      const wasSecured = this.secured !== null;
      this.socket = null;
      this.secured = null;
      if (this.stopped) return;
      // OpenPresenter closed a working connection on purpose (a refusal,
      // or a removed device): it is there, so connect again now.
      const now = Date.now();
      if (wasSecured && now - this.lastQuickRetry > RETRY_AFTER_MILLISECONDS) {
        this.lastQuickRetry = now;
        this.connect();
        return;
      }
      this.handlers.state("unreachable");
      if (!this.hidden) {
        this.retry = setTimeout(() => this.connect(), RETRY_AFTER_MILLISECONDS);
      }
    });
  }

  /** Makes the channel, then hands over every message until it closes. */
  private async talk(socket: WebSocket, inbox: Inbox): Promise<void> {
    try {
      const secured = await handshake(
        (text) => socket.send(text),
        () => inbox.next(),
        this.remembered,
      );
      if (this.socket !== socket) return;
      this.secured = secured;
      this.handlers.state("connected");
      this.handlers.secured(secured.code);
      for (;;) {
        const received = await inbox.next();
        if (typeof received === "string") continue;
        const plain = secured.channel.open(received);
        const piece = plain ? readPiece(plain) : null;
        if (plain && piece) {
          this.handlers.piece(piece.name, plain, piece.offset);
          continue;
        }
        const message = plain ? readJson(plain) : null;
        if (message === null) {
          socket.close();
          return;
        }
        this.handlers.message(message);
      }
    } catch (error) {
      if (error instanceof IdentityChanged && this.socket === socket) {
        this.stopped = true;
        this.handlers.identityChanged();
      }
      socket.close();
    }
  }
}

/** A playlist piece: a zero byte, the name's length in two bytes, the
 * name, then the bytes from `offset` (crates/network's
 * src/remote/playlist.rs). */
export function readPiece(plain: Uint8Array): { name: string; offset: number } | null {
  if (plain.length < 3 || plain[0] !== 0) return null;
  const length = (plain[1] << 8) | plain[2];
  if (3 + length > plain.length) return null;
  const name = new TextDecoder().decode(plain.subarray(3, 3 + length));
  return { name, offset: 3 + length };
}

/** `plain` as a JSON object, or `null`. */
function readJson(plain: Uint8Array): Record<string, unknown> | null {
  try {
    const message: unknown = JSON.parse(new TextDecoder().decode(plain));
    return typeof message === "object" && message !== null
      ? (message as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
