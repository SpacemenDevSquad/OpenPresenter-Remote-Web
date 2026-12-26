// The messages a WebSocket has received, waited for one at a time, so the
// handshake can be written as plain steps. A message already waiting is
// handed over in a new task: when pieces of a playlist pile up faster than
// they open, the connection worker still sends the page's requests, such
// as a tap on Next, between them.

/** What a WebSocket message carries: text, or binary as bytes. */
export type Received = string | Uint8Array;

/** Messages in the order they arrived. */
export class Inbox {
  private readonly items: Received[] = [];
  private waiting: { resolve: (item: Received) => void; reject: (error: Error) => void } | null =
    null;
  private closed = false;

  /** Adds a message that arrived. */
  push(item: Received): void {
    if (this.waiting) {
      this.waiting.resolve(item);
      this.waiting = null;
    } else {
      this.items.push(item);
    }
  }

  /** The connection closed: whoever waits, and waits later, is let down. */
  close(): void {
    this.closed = true;
    this.waiting?.reject(new Error("The connection closed."));
    this.waiting = null;
  }

  /** The next message, once it arrives. */
  next(): Promise<Received> {
    const item = this.items.shift();
    if (item !== undefined) return nextTask().then(() => item);
    if (this.closed) return Promise.reject(new Error("The connection closed."));
    return new Promise((resolve, reject) => {
      this.waiting = { resolve, reject };
    });
  }
}

/** Resolves in a task of its own, so what else is waiting runs first. A
 * message channel, as timers wait longer in a hidden page. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}
