// What this device remembers once paired, in the browser's storage for the
// address it opened (plain HTTP may store things; only service workers
// and Cache Storage need HTTPS).

/** Where the pairing is kept. */
const PAIRING_KEY = "openpresenter-remote-pairing";

/** A pairing with OpenPresenter. */
export interface Pairing {
  /** What this device signs in with. */
  secret: string;
  /** OpenPresenter's public key, as hex: any other is refused. */
  identity: string;
}

/** The pairing kept, if any. */
export function rememberedPairing(): Pairing | null {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(PAIRING_KEY) ?? "null");
    if (typeof saved !== "object" || saved === null) return null;
    const { secret, identity } = saved as Record<string, unknown>;
    return typeof secret === "string" && typeof identity === "string"
      ? { secret, identity }
      : null;
  } catch {
    return null;
  }
}

/** Keeps `pairing`. Without storage (some private windows) it is lost
 * when the page closes, and the device pairs again next time. */
export function rememberPairing(pairing: Pairing): void {
  try {
    window.localStorage.setItem(PAIRING_KEY, JSON.stringify(pairing));
  } catch {
    // Nothing to do: see above.
  }
}

/** Forgets the pairing. */
export function forgetPairing(): void {
  try {
    window.localStorage.removeItem(PAIRING_KEY);
  } catch {
    // Nothing was kept.
  }
}
