// The slide worker: OpenPresenter's slide renderer (wasm/,
// built as WebAssembly into build/renderer/ by npm run renderer) runs here,
// off the page's thread, so drawing a slide never holds up a tap. The
// playlist's pieces come here straight from the connection worker and are
// kept here (arriving.ts); the page only names them.
//
// A classic worker loading the renderer with importScripts: module workers
// need Firefox 114.

import { ArrivingPieces } from "./arriving";
import { decodeInBrowser } from "./decoding";
import { Turns } from "./turns";
import type { Answer, Broken, DrawnSlide, Posted, Stored, WorkerAnswers } from "./worker_messages";

/** What wasm/'s `WebRenderer` offers. */
interface WebRenderer {
  add_font(bytes: Uint8Array): void;
  add_picture(name: string, bytes: Uint8Array): boolean;
  give_picture(name: string, width: number, height: number, rgba: Uint8Array): boolean;
  set_playlist(bytes: Uint8Array, ccliLicense: number | undefined): boolean;
  slide_count(): number;
  slide_size(index: number): Uint32Array;
  pieces_of(index: number): string[];
  keep_pictures(names: string[]): void;
  render(index: number, width: number, height: number): Uint8Array<ArrayBuffer> | undefined;
}

/** A picture as a file for the browser to decode; freed once read. */
interface PictureFile {
  readonly mime: string;
  readonly bytes: Uint8Array;
  free(): void;
}

/** The renderer as wasm-bindgen's no-modules output defines it. */
interface Bindgen {
  (options: { module_or_path: ArrayBuffer }): Promise<unknown>;
  data_fingerprint(): string;
  picture_file(bytes: Uint8Array): PictureFile | undefined;
  WebRenderer: new () => WebRenderer;
}

declare const wasm_bindgen: Bindgen;
declare function importScripts(...urls: string[]): void;
declare function postMessage(message: Answer | Stored | Broken, transfer?: Transferable[]): void;

let renderer: WebRenderer | null = null;
const pieces = new ArrivingPieces();

async function start(port: MessagePort): Promise<string | null> {
  pieces.listen(port, (sent) => postMessage({ stored: sent }));
  try {
    const response = await fetch("../renderer/web_renderer_bg.wasm");
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    // Older browsers lack WebAssembly features the renderer uses.
    if (typeof WebAssembly !== "object" || !WebAssembly.validate(bytes)) return null;
    importScripts("../renderer/web_renderer.js");
    await wasm_bindgen({ module_or_path: bytes });
    renderer = new wasm_bindgen.WebRenderer();
    return wasm_bindgen.data_fingerprint();
  } catch {
    return null;
  }
}

/** Adds picture `name`, decoded by the browser to fit within `largest`
 * pixels; the renderer decodes what the browser can't, such as drawings. */
async function addPicture(name: string, largest: number): Promise<boolean> {
  const bytes = await pieces.get(name);
  if (!bytes || !renderer) return false;
  const file = wasm_bindgen.picture_file(bytes);
  if (file) {
    const { mime, bytes: fileBytes } = file;
    file.free();
    const decoded = await decodeInBrowser(mime, fileBytes, largest);
    if (decoded && renderer?.give_picture(name, decoded.width, decoded.height, decoded.rgba)) {
      return true;
    }
  }
  return renderer?.add_picture(name, bytes) ?? false;
}

function render(slide: number, width: number): DrawnSlide | null {
  if (!renderer) return null;
  const [slideWidth, slideHeight] = renderer.slide_size(slide);
  if (!slideWidth || !slideHeight) return null;
  const height = Math.max(1, Math.round((width * slideHeight) / slideWidth));
  const pixels = renderer.render(slide, width, height);
  if (!pixels) return null;
  return {
    width,
    height,
    pixels: new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.length),
  };
}

async function answer(request: Posted): Promise<WorkerAnswers[keyof WorkerAnswers]> {
  switch (request.call) {
    case "start":
      return start(request.pieces);
    case "keep":
      return pieces.keep(request.id, request.pieces);
    case "kept":
      return pieces.kept();
    case "setPlaylist": {
      const bytes = await pieces.get(request.name);
      return bytes && renderer?.set_playlist(bytes, request.ccliLicense)
        ? renderer.slide_count()
        : null;
    }
    case "addFont": {
      const bytes = await pieces.get(request.name);
      if (!bytes || !renderer) return false;
      renderer.add_font(bytes);
      return true;
    }
    case "addPicture":
      return addPicture(request.name, request.largest);
    case "piecesOf":
      return renderer?.pieces_of(request.slide) ?? [];
    case "keepPictures":
      renderer?.keep_pictures(request.names);
      return null;
    case "render":
      return render(request.slide, request.width);
  }
}

// One request at a time, in order: the renderer isn't re-entrant. A
// request that fails, such as the renderer running out of memory, still
// gets an answer; the renderer can't be trusted after that, so the page is
// told, and starts a new worker.
const turns = new Turns();
let broken = false;
addEventListener("message", (event: MessageEvent<Posted>) => {
  const request = event.data;
  turns.take(
    async () => (broken ? null : answer(request)),
    (outcome) => {
      if ("error" in outcome && !broken) {
        console.error("The slide renderer failed:", outcome.error);
        broken = true;
        renderer = null;
        postMessage({ broken: true });
      }
      const value = "value" in outcome ? outcome.value : null;
      const pixels = value && typeof value === "object" && "pixels" in value ? value.pixels : null;
      postMessage({ number: request.number, value }, pixels ? [pixels.buffer] : []);
    },
  );
});
