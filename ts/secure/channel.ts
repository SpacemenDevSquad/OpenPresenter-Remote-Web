// Sealing and opening messages once the keys are agreed, as OpenPresenter
// does in crates/network's src/remote/secure/channel.rs.

import { chacha20poly1305 } from "@noble/ciphers/chacha.js";

/** The next message's nonce: four zero bytes, then the count. Each
 * direction has its own key, so both count from zero. */
function nonce(count: number): Uint8Array {
  const bytes = new Uint8Array(12);
  // Two halves: Safari 14 has no setBigUint64.
  const view = new DataView(bytes.buffer);
  view.setUint32(4, Math.floor(count / 2 ** 32));
  view.setUint32(8, count % 2 ** 32);
  return bytes;
}

/** Both directions of the connection. Messages open only in the order
 * they were sealed, so one replayed, dropped or reordered fails. */
export class Channel {
  private sent = 0;
  private received = 0;

  constructor(
    private readonly sealing: Uint8Array,
    private readonly opening: Uint8Array,
  ) {}

  /** `message` as JSON, sealed. */
  seal(message: object): Uint8Array<ArrayBuffer> {
    const plain = new TextEncoder().encode(JSON.stringify(message));
    const sealed = chacha20poly1305(this.sealing, nonce(this.sent)).encrypt(plain);
    this.sent += 1;
    // A copy on an ArrayBuffer of its own, which WebSocket.send takes.
    return new Uint8Array(sealed);
  }

  /** What `sealed` says, or `null` if it was changed, replayed or not
   * JSON. */
  open(sealed: Uint8Array): unknown {
    try {
      const plain = chacha20poly1305(this.opening, nonce(this.received)).decrypt(sealed);
      this.received += 1;
      return JSON.parse(new TextDecoder().decode(plain));
    } catch {
      return null;
    }
  }
}
