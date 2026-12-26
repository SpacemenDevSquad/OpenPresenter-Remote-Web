// The arithmetic both ends of the connection do alike: hashes of what was
// exchanged, and the keys and pairing code drawn from the secret they
// agreed on. OpenPresenter does the same in crates/network's
// src/remote/secure/keys.rs; the two must never differ.

import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";

/** Named in everything hashed or signed, as OpenPresenter names it. */
const PROTOCOL = new TextEncoder().encode("OpenPresenter remote 1");

/** One connection's keys, and the code both screens show while pairing. */
export interface SessionKeys {
  /** Seals what this device sends. */
  toServer: Uint8Array;
  /** Opens what OpenPresenter sends. */
  toClient: Uint8Array;
  /** Six digits. */
  code: string;
}

function joined(...parts: Uint8Array[]): Uint8Array {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    all.set(part, offset);
    offset += part.length;
  }
  return all;
}

/** What this device sends first: a hash of its public key, shown only
 * after OpenPresenter answers, so no one in the middle can try key after
 * key until the two codes match. */
export function commitment(clientPublic: Uint8Array): Uint8Array {
  return sha256(clientPublic);
}

/** What OpenPresenter signs. */
export function signedPart(commitmentHash: Uint8Array, serverPublic: Uint8Array): Uint8Array {
  return joined(PROTOCOL, commitmentHash, serverPublic);
}

/** A hash of everything that decided the keys. */
export function transcript(
  clientPublic: Uint8Array,
  serverPublic: Uint8Array,
  identity: Uint8Array,
): Uint8Array {
  return sha256(joined(PROTOCOL, clientPublic, serverPublic, identity));
}

/** The keys and code drawn from the secret both ends agreed on. */
export function derive(sharedSecret: Uint8Array, transcriptHash: Uint8Array): SessionKeys {
  const expand = (info: string, length: number): Uint8Array =>
    hkdf(sha256, sharedSecret, transcriptHash, new TextEncoder().encode(info), length);
  const codeBytes = expand("pairing code", 4);
  const code = new DataView(codeBytes.buffer, codeBytes.byteOffset, 4).getUint32(0) % 1_000_000;
  return {
    toServer: expand("client to server", 32),
    toClient: expand("server to client", 32),
    code: code.toString().padStart(6, "0"),
  };
}
