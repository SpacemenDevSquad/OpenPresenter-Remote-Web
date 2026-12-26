// The connection worker (build/js/connection-worker.js): the WebSocket to
// OpenPresenter, its handshake and the opening of every message, off the
// page's thread. Messages go to the page; playlist pieces go straight to
// the slide worker, so the page never holds their bytes.

import { Link } from "./link";
import type { LinkEvent, LinkRequest, PieceMessage } from "./worker_messages";

declare function postMessage(message: LinkEvent): void;

let pieces: MessagePort | null = null;

const link = new Link(
  {
    state: (state) => postMessage({ event: "state", state }),
    secured: (code) =>
      postMessage({ event: "secured", code, identity: link.identity ?? "" }),
    message: (message) => postMessage({ event: "message", message }),
    piece: (name, plain, offset) => {
      const piece: PieceMessage = { name, plain, offset };
      pieces?.postMessage(piece, [plain.buffer]);
    },
    identityChanged: () => postMessage({ event: "identityChanged" }),
  },
  self.location,
);

addEventListener("message", (event: MessageEvent<LinkRequest>) => {
  const request = event.data;
  switch (request.call) {
    case "start":
      link.start();
      break;
    case "restart":
      link.restart();
      break;
    case "send":
      link.send(request.request);
      break;
    case "remember":
      link.setRemembered(request.identity);
      break;
    case "hidden":
      link.setHidden(request.hidden);
      break;
    case "pieces":
      pieces = request.port;
      break;
  }
});
