// A name for this device, guessed from what the browser says it is
// (browsers don't share the name the owner gave it), and names cleaned as
// OpenPresenter cleans them (crates/network src/remote/pairing.rs).

/** As long as OpenPresenter keeps names, in characters. */
export const LONGEST_NAME = 20;

/** Control characters, and ones that show nothing or turn text around
 * them backward, so a name could pass for another. The joiners emoji and
 * some languages need (U+200C, U+200D) are kept. */
const HIDDEN =
  /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B\u200E\u200F\u2028-\u202E\u2060-\u206F\u3164\uFEFF\uFFA0\uFFF9-\uFFFB]|\uDB40[\uDC00-\uDC7F]/g;

/** At most `count` characters of `text`, counting an emoji or other
 * character beyond the first 65,536 as one, as OpenPresenter does. */
export function firstCharacters(text: string, count: number): string {
  return Array.from(text).slice(0, count).join("");
}

/** `name` as OpenPresenter will keep it: no hidden characters, single
 * spaces, at most 20 characters. "" when nothing is left. It is only ever
 * shown as text, never read as markup. */
export function cleanName(name: string): string {
  const words = name.replace(HIDDEN, "").split(/\s+/).filter((word) => word !== "");
  return firstCharacters(words.join(" "), LONGEST_NAME).trimEnd();
}

/** "iPhone · Safari", "Windows · Firefox" and the like. */
export function guessDeviceName(userAgent: string, touchPoints: number): string {
  const device = /iPhone/.test(userAgent)
    ? "iPhone"
    : /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
      ? "iPad"
      : /Android/.test(userAgent)
        ? "Android"
        : /CrOS/.test(userAgent)
          ? "Chromebook"
          : /Macintosh/.test(userAgent)
            ? "Mac"
            : /Windows/.test(userAgent)
              ? "Windows"
              : /Linux/.test(userAgent)
                ? "Linux"
                : "";
  // Edge and Chrome on iPhones say Safari too, so they are checked first.
  const browser = /Edg/.test(userAgent)
    ? "Edge"
    : /Firefox|FxiOS/.test(userAgent)
      ? "Firefox"
      : /Chrome|CriOS/.test(userAgent)
        ? "Chrome"
        : /Safari/.test(userAgent)
          ? "Safari"
          : "";
  const name = [device, browser].filter((part) => part !== "").join(" · ");
  return (name || "Remote").slice(0, LONGEST_NAME);
}
