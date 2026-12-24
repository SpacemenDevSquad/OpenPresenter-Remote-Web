// What this device remembers once paired, in the browser's storage for the
// address it opened (plain HTTP may store things; only service workers
// and Cache Storage need HTTPS).

/** Where the pairing is kept. */
const PAIRING_KEY = "openpresenter-remote-pairing";
/** Where the name this device goes by is kept. */
const NAME_KEY = "openpresenter-remote-name";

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

/** The name this device was given, if any. */
export function rememberedName(): string | null {
  try {
    return window.localStorage.getItem(NAME_KEY);
  } catch {
    return null;
  }
}

/** Keeps the name this device goes by. */
export function rememberName(name: string): void {
  try {
    window.localStorage.setItem(NAME_KEY, name);
  } catch {
    // Without storage it lasts until the page closes.
  }
}
