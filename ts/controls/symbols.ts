// Macros' symbols, drawn as OpenPresenter draws them (its
// apps/operator/ui/macros/symbols.slint): line drawings in a 24-unit
// square, by the names OpenPresenter sends.

const PATHS: Record<string, string> = {
  play: "M 7 4 L 19 12 L 7 20 Z",
  pause: "M 6 4 L 10 4 L 10 20 L 6 20 Z M 14 4 L 18 4 L 18 20 L 14 20 Z",
  stop: "M 5 5 L 19 5 L 19 19 L 5 19 Z",
  next: "M 4 5 L 14 12 L 4 19 Z M 18 5 L 18 19",
  back: "M 20 5 L 10 12 L 20 19 Z M 6 5 L 6 19",
  music:
    "M 9 18 A 3 3 0 1 1 3 18 A 3 3 0 1 1 9 18 Z M 21 16 A 3 3 0 1 1 15 16 A 3 3 0 1 1 21 16 Z M 9 18 L 9 5 L 21 3 L 21 16",
  microphone:
    "M 9 5 A 3 3 0 0 1 15 5 L 15 11 A 3 3 0 0 1 9 11 Z M 5 11 A 7 7 0 0 0 19 11 M 12 18 L 12 22 M 8 22 L 16 22",
  speaker:
    "M 3 9 L 7 9 L 12 5 L 12 19 L 7 15 L 3 15 Z M 16 9 A 4 4 0 0 1 16 15 M 18.5 6.5 A 7.5 7.5 0 0 1 18.5 17.5",
  mute: "M 3 9 L 7 9 L 12 5 L 12 19 L 7 15 L 3 15 Z M 16 9 L 22 15 M 22 9 L 16 15",
  light:
    "M 9 18 L 15 18 M 10 21 L 14 21 M 9 15.5 C 9 13 6 12 6 8.5 A 6 6 0 0 1 18 8.5 C 18 12 15 13 15 15.5 Z",
  star: "M 12 2.5 L 14.9 8.6 L 21.5 9.3 L 16.5 13.8 L 17.9 20.4 L 12 17 L 6.1 20.4 L 7.5 13.8 L 2.5 9.3 L 9.1 8.6 Z",
  heart:
    "M 12 20.5 C 4 15 2.5 11.5 2.5 8.5 C 2.5 5.5 4.8 3.5 7.3 3.5 C 9.3 3.5 11 4.6 12 6.3 C 13 4.6 14.7 3.5 16.7 3.5 C 19.2 3.5 21.5 5.5 21.5 8.5 C 21.5 11.5 20 15 12 20.5 Z",
  cross: "M 12 2 L 12 22 M 6 8 L 18 8",
  book: "M 4 4 L 10 4 A 2 2 0 0 1 12 6 L 12 20 A 2 2 0 0 0 10 18 L 4 18 Z M 12 6 A 2 2 0 0 1 14 4 L 20 4 L 20 18 L 14 18 A 2 2 0 0 0 12 20",
  clock: "M 3 12 A 9 9 0 1 1 21 12 A 9 9 0 1 1 3 12 Z M 12 7 L 12 12 L 16 14",
  bell: "M 6 16 L 6 11 A 6 6 0 0 1 18 11 L 18 16 L 20 18 L 4 18 L 6 16 Z M 10 21 L 14 21",
  megaphone: "M 3 10 L 3 14 L 7 14 L 17 19 L 17 5 L 7 10 Z M 7 14 L 9 20 M 20 9 L 20 15",
  camera:
    "M 3 7 L 7 7 L 9 4 L 15 4 L 17 7 L 21 7 L 21 19 L 3 19 Z M 8 13 A 4 4 0 1 1 16 13 A 4 4 0 1 1 8 13 Z",
  video: "M 3 6 L 15 6 L 15 18 L 3 18 Z M 15 10 L 21 7 L 21 17 L 15 14",
  picture:
    "M 3 4 L 21 4 L 21 20 L 3 20 Z M 3 16 L 9 10 L 14 15 L 17 12 L 21 16 M 15 7.5 A 1.5 1.5 0 1 1 18 7.5 A 1.5 1.5 0 1 1 15 7.5 Z",
  sun: "M 7.5 12 A 4.5 4.5 0 1 1 16.5 12 A 4.5 4.5 0 1 1 7.5 12 Z M 12 1.5 L 12 4 M 12 20 L 12 22.5 M 1.5 12 L 4 12 M 20 12 L 22.5 12 M 4.6 4.6 L 6.3 6.3 M 17.7 17.7 L 19.4 19.4 M 4.6 19.4 L 6.3 17.7 M 17.7 6.3 L 19.4 4.6",
  moon: "M 20 14.5 A 8.5 8.5 0 1 1 9.5 4 A 6.5 6.5 0 0 0 20 14.5 Z",
  flag: "M 5 21 L 5 3 M 5 4 L 19 4 L 16 8.5 L 19 13 L 5 13",
  lightning: "M 13 2 L 4 14 L 11 14 L 10 22 L 20 9 L 13 9 Z",
};

const SVG = "http://www.w3.org/2000/svg";

/** A line drawing of `path` in a 24-unit square, `size` pixels wide. */
export function drawing(path: string, size: number): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("aria-hidden", "true");
  const line = document.createElementNS(SVG, "path");
  line.setAttribute("d", path);
  svg.append(line);
  return svg;
}

/** Macro symbol `name`; a star for one this remote doesn't know. */
export function symbol(name: string): SVGSVGElement {
  return drawing(PATHS[name] ?? PATHS.star, 36);
}
