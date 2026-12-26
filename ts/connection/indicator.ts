// The top-right corner's dot and words, as in OpenPresenter's top bar:
// how the connection to OpenPresenter is doing (remote/link.ts).

import type { LinkState } from "../remote/link";

const LOOKS: Record<LinkState, { dot: string; text: string }> = {
  connecting: { dot: "bg-warning", text: "Connecting…" },
  connected: { dot: "bg-success", text: "Connected" },
  unreachable: { dot: "bg-danger", text: "Can't reach OpenPresenter" },
};

/** Shows `connection` in the corner. */
export function showConnection(connection: LinkState): void {
  const dot = document.getElementById("connection-dot");
  const text = document.getElementById("connection-text");
  if (!dot || !text) return;
  const look = LOOKS[connection];
  dot.classList.remove("bg-warning", "bg-success", "bg-danger");
  dot.classList.add(look.dot);
  text.textContent = look.text;
}
