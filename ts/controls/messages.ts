// What OpenPresenter sends a Controller about what it controls, as defined
// in its crates/network src/remote/messages.rs. Anything malformed is
// left out rather than trusted.

/** A pinned macro. */
export interface MacroButton {
  id: number;
  name: string;
  symbol: string;
  /** A run from a button is going: it can't start again till then. */
  running: boolean;
}

/** A prop. */
export interface PropButton {
  id: number;
  name: string;
  /** On screen. */
  on: boolean;
}

/** A timer, as it was when the message came. */
export interface TimerRow {
  id: number;
  name: string;
  /** Counting down from `left`. */
  running: boolean;
  /** Milliseconds left (negative: overtime); null while it shows `until`. */
  left: number | null;
  /** The time of day it counts to ("10:30 AM"), before it starts. */
  until: string | null;
  /** It goes on below zero instead of stopping there. */
  keepsCounting: boolean;
}

type Fields = Record<string, unknown>;

function items<T>(value: unknown, read: (fields: Fields) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  const kept: T[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const found = read(item as Fields);
    if (found) kept.push(found);
  }
  return kept;
}

function id(fields: Fields): number | null {
  return typeof fields.id === "number" && Number.isSafeInteger(fields.id) ? fields.id : null;
}

function name(fields: Fields): string {
  return typeof fields.name === "string" ? fields.name : "";
}

/** The macros in a `macros` message. */
export function readMacros(message: Fields): MacroButton[] {
  return items(message.macros, (fields) => {
    const found = id(fields);
    if (found === null) return null;
    return {
      id: found,
      name: name(fields),
      symbol: typeof fields.symbol === "string" ? fields.symbol : "",
      running: fields.running === true,
    };
  });
}

/** The props in a `props` message. */
export function readProps(message: Fields): PropButton[] {
  return items(message.props, (fields) => {
    const found = id(fields);
    return found === null ? null : { id: found, name: name(fields), on: fields.on === true };
  });
}

/** The timers in a `timers` message. */
export function readTimers(message: Fields): TimerRow[] {
  return items(message.timers, (fields) => {
    const found = id(fields);
    if (found === null) return null;
    return {
      id: found,
      name: name(fields),
      running: fields.running === true,
      left: typeof fields.left === "number" ? fields.left : null,
      until: typeof fields.until === "string" ? fields.until : null,
      keepsCounting: fields.keeps_counting === true,
    };
  });
}

/** A JPEG in base64 as a picture's address, if it is only base64. */
export function pictureAddress(jpeg: unknown): string | null {
  return typeof jpeg === "string" && /^[A-Za-z0-9+/]*={0,2}$/.test(jpeg)
    ? `data:image/jpeg;base64,${jpeg}`
    : null;
}
