// This device's side of making the encrypted channel, as OpenPresenter's
// crates/network src/remote/secure/handshake.rs expects it:
//
// 1. This device: {"type":"hello","commitment":…}, a hash of its public key.
// 2. OpenPresenter: {"type":"hello","key":…,"identity":…,"signature":…}.
// 3. This device: {"type":"key","key":…}, the key it committed to.
//
// Then both agree on a secret (X25519), and everything after is sealed.

import { ed25519, x25519 } from "@noble/curves/ed25519.js";
import { Channel } from "./channel";
import { fromHex, toHex } from "./hex";
import { commitment, derive, signedPart, transcript } from "./keys";

/** OpenPresenter signed with another key than the one this device paired
 * with: another computer, or someone in the middle. */
export class IdentityChanged extends Error {}

/** A connection with its channel made. */
export interface Secured {
  channel: Channel;
  /** What both screens show while this device pairs. */
  code: string;
  /** OpenPresenter's public key, as hex, to remember once paired. */
  identity: string;
}

function hexField(message: unknown, name: string): Uint8Array {
  if (typeof message === "object" && message !== null && name in message) {
    const value: unknown = (message as Record<string, unknown>)[name];
    const bytes = typeof value === "string" ? fromHex(value) : null;
    if (bytes) return bytes;
  }
  throw new Error(`The handshake has no ${name}.`);
}

/** Makes the channel, sending with `send` and waiting for answers with
 * `receive`. `remembered` is OpenPresenter's key from pairing, if paired:
 * a different one fails with {@link IdentityChanged} before anything is
 * sent that depends on it. */
export async function handshake(
  send: (text: string) => void,
  receive: () => Promise<string | Uint8Array>,
  remembered: string | null,
): Promise<Secured> {
  const secretKey = x25519.utils.randomSecretKey();
  const clientPublic = x25519.getPublicKey(secretKey);
  const hash = commitment(clientPublic);
  send(JSON.stringify({ type: "hello", commitment: toHex(hash) }));
  const answer = await receive();
  if (typeof answer !== "string") throw new Error("The handshake was sealed too early.");
  const hello: unknown = JSON.parse(answer);
  const serverPublic = hexField(hello, "key");
  const identity = hexField(hello, "identity");
  const signature = hexField(hello, "signature");
  if (!ed25519.verify(signature, signedPart(hash, serverPublic), identity, { zip215: false })) {
    throw new Error("OpenPresenter's signature doesn't match.");
  }
  const identityHex = toHex(identity);
  if (remembered !== null && remembered !== identityHex) throw new IdentityChanged();
  send(JSON.stringify({ type: "key", key: toHex(clientPublic) }));
  const shared = x25519.getSharedSecret(secretKey, serverPublic);
  const keys = derive(shared, transcript(clientPublic, serverPublic, identity));
  return {
    channel: new Channel(keys.toServer, keys.toClient),
    code: keys.code,
    identity: identityHex,
  };
}
