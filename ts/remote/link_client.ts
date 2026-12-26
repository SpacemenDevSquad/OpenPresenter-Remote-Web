// The page's side of the connection worker (worker.ts): starts it, and
// passes requests to it and what it hears back.

import type { LinkHandlers } from "./link";
import type { LinkEvent, LinkRequest } from "./worker_messages";

/** What the page hears from the connection: all but pieces, which go to
 * the slide worker. */
export type PageLinkHandlers = Omit<LinkHandlers, "piece">;

/** The connection to OpenPresenter, run in the connection worker. */
export class LinkClient {
  private readonly worker: Worker;
  private secured: string | null = null;

  constructor(handlers: PageLinkHandlers) {
    // Named by version, so a reload after an update never gets the old one.
    const url = new URL(`js/connection-worker.js?v=${REMOTE_VERSION}`, document.baseURI);
    this.worker = new Worker(url);
    this.worker.addEventListener("message", (event: MessageEvent<LinkEvent>) => {
      const heard = event.data;
      switch (heard.event) {
        case "state":
          if (heard.state !== "connected") this.secured = null;
          handlers.state(heard.state);
          break;
        case "secured":
          this.secured = heard.identity;
          handlers.secured(heard.code);
          break;
        case "message":
          handlers.message(heard.message);
          break;
        case "identityChanged":
          handlers.identityChanged();
          break;
      }
    });
    document.addEventListener("visibilitychange", () =>
      this.ask({ call: "hidden", hidden: document.hidden }),
    );
  }

  /** OpenPresenter's public key on this connection, once it is made. */
  get identity(): string | null {
    return this.secured;
  }

  /** Connects, and keeps connecting, checking OpenPresenter's key against
   * `remembered`. */
  start(remembered: string | null): void {
    this.remember(remembered);
    this.ask({ call: "hidden", hidden: document.hidden });
    this.ask({ call: "start" });
  }

  /** Closes the connection, if any, and makes a new one now. */
  restart(): void {
    this.secured = null;
    this.ask({ call: "restart" });
  }

  /** Seals and sends `request`, if the channel is made. */
  send(request: object): void {
    this.ask({ call: "send", request });
  }

  /** OpenPresenter's key from pairing, or `null` once forgotten. */
  remember(identity: string | null): void {
    this.ask({ call: "remember", identity });
  }

  /** Sends playlist pieces to `port`, the slide worker's end. */
  sendPiecesTo(port: MessagePort): void {
    this.ask({ call: "pieces", port }, [port]);
  }

  private ask(request: LinkRequest, transfer: Transferable[] = []): void {
    this.worker.postMessage(request, transfer);
  }
}
