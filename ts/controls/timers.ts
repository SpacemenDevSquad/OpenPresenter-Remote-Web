// The Timers tab: each timer's name and time, with Start / Stop and Reset.
// OpenPresenter sends a timer only when it starts, stops or changes; this
// counts down by itself in between, a few times a second while one runs.

import { timeText } from "./time_text";
import { drawing } from "./symbols";
import type { TimerRow } from "./messages";

/** What the Timers tab asks OpenPresenter to do. */
export interface TimerActions {
  setRunning(id: number, running: boolean): void;
  reset(id: number): void;
}

/** A timer shown, and when its message came. */
interface Shown {
  row: TimerRow;
  receivedAt: number;
  time: HTMLElement;
}

/** How often the shown times are looked at while one runs. */
const TICK_MILLISECONDS = 250;
const PLAY = "M 7 4 L 19 12 L 7 20 Z";
const PAUSE = "M 6 4 L 10 4 L 10 20 L 6 20 Z M 14 4 L 18 4 L 18 20 L 14 20 Z";
const RESET = "M 4 12 A 8 8 0 1 0 6.3 6.3 M 4 4 L 4 9 L 9 9";

let shown: Shown[] = [];
let ticker: number | undefined;

/** Shows `rows` in `grid`. */
export function showTimers(grid: HTMLElement, rows: TimerRow[], actions: TimerActions): void {
  const now = performance.now();
  shown = rows.map((row) => {
    const time = document.createElement("p");
    time.className = "timer-time fs-3 fw-semibold mb-0";
    time.setAttribute("role", "timer");
    const column = document.createElement("li");
    column.className = "col";
    const card = document.createElement("article");
    card.className = "card h-100 p-2 text-center gap-1";
    const title = document.createElement("h3");
    title.className = "small fw-normal text-truncate mb-0";
    title.textContent = row.name;
    const buttons = document.createElement("div");
    buttons.className = "d-flex justify-content-center gap-2";
    buttons.append(
      button(row.running ? PAUSE : PLAY, row.running ? "Stop" : "Start", row.running, () =>
        actions.setRunning(row.id, !row.running),
      ),
      button(RESET, "Reset", false, () => actions.reset(row.id)),
    );
    card.append(title, time, buttons);
    column.append(card);
    grid.append(column);
    return { row, receivedAt: now, time };
  });
  paint();
  window.clearInterval(ticker);
  ticker = undefined;
  if (shown.some((timer) => timer.row.running)) {
    ticker = window.setInterval(paint, TICK_MILLISECONDS);
  }
}

function button(path: string, label: string, lit: boolean, clicked: () => void): HTMLButtonElement {
  const made = document.createElement("button");
  made.type = "button";
  made.className = `btn btn-sm ${lit ? "btn-primary" : "btn-outline-secondary"}`;
  made.setAttribute("aria-label", label);
  made.append(drawing(path, 18));
  made.addEventListener("click", clicked);
  return made;
}

/** The time left now, counted from when the message came. */
function leftNow(timer: Shown, now: number): number | null {
  const { left, running, keepsCounting } = timer.row;
  if (left === null || !running) return left;
  const counted = left - (now - timer.receivedAt);
  return keepsCounting ? counted : Math.max(counted, 0);
}

function paint(): void {
  const now = performance.now();
  for (const timer of shown) {
    const left = leftNow(timer, now);
    const text = left === null ? (timer.row.until ?? "") : timeText(left);
    if (timer.time.textContent !== text) timer.time.textContent = text;
    timer.time.classList.toggle("text-danger", left !== null && left < 0);
  }
}
