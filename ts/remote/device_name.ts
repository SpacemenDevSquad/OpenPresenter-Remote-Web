// A name for this device, guessed from what the browser says it is:
// browsers don't share the name the owner gave it.

/** As long as OpenPresenter keeps names. */
export const LONGEST_NAME = 20;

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
