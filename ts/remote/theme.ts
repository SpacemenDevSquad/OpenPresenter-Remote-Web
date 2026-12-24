// OpenPresenter's UI theme, as it tells every device once connected and
// whenever it changes (css/themes.css). The device remembers it, so the
// page opens in it next time (the script at the top of html/index.html).

/** The themes, with the window color the phone's status bar takes. */
const WINDOW_COLORS: Record<string, string> = {
  violet: "#0a0a1e",
  dark: "#131315",
  orange: "#0d0704",
};
const THEME_KEY = "openpresenter-remote-theme";

/** Shows theme `name`; an unknown one changes nothing. */
export function applyTheme(name: unknown): void {
  if (typeof name !== "string" || !Object.prototype.hasOwnProperty.call(WINDOW_COLORS, name)) {
    return;
  }
  const root = document.documentElement;
  if (name === "violet") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", name);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", WINDOW_COLORS[name]);
  try {
    window.localStorage.setItem(THEME_KEY, name);
  } catch {
    // Without storage it opens in Violet, then changes.
  }
}
