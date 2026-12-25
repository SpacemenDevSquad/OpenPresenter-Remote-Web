// The live slide above Previous and Next, drawn on the device by
// OpenPresenter's own renderer from the playlist it offered ahead
// (ADR-0023 in OpenPresenter). Pieces already kept aren't fetched again;
// during the service only the live slide's number arrives.

import { element, showText } from "../screens/screens";
import { playlistPieceName, readLive, readOffer, type LiveSlide, type Offer } from "./messages";
import { SlideMoves } from "./moves";
import { loadRenderer, type WebRenderer } from "./renderer";
import { PieceStore, type Refusal } from "./store";

/** Pieces asked for in one message: OpenPresenter takes requests of a few
 * kilobytes. */
const NAMES_PER_FETCH = 40;
/** The widest the slide is drawn, in pixels, however large the screen. */
const LARGEST_WIDTH = 1920;

const REFUSAL_TEXT: Record<Refusal, string> = {
  too_big: "Playlist too big to show",
  no_space: "Not enough space for slides",
};

/** The live slide and Previous and Next. */
export class SlideView {
  readonly moves: SlideMoves;
  private readonly store = PieceStore.open();
  private renderer: WebRenderer | null = null;
  private offer: Offer | null = null;
  private live: LiveSlide = { playlist: null, slide: null };
  /** The renderer has the offered playlist. */
  private playlistSet = false;
  private readonly fontsAdded = new Set<string>();
  /** Pictures the renderer has now. */
  private readonly picturesAdded = new Set<string>();
  /** Pieces asked for that haven't come. */
  private readonly waiting = new Set<string>();
  /** Counts offers and draws, so a slow one that is overtaken stops. */
  private offerNumber = 0;
  private drawNumber = 0;

  constructor(private readonly send: (request: object) => void) {
    this.moves = new SlideMoves(send);
    window.addEventListener("resize", () => void this.draw());
  }

  /** A new connection: what is open and live is heard again. */
  reconnected(): void {
    this.moves.reconnected();
    this.waiting.clear();
  }

  /** Takes `message` if it is about the playlist or the live slide. */
  heard(message: Record<string, unknown>): boolean {
    const live = readLive(message);
    if (live) {
      this.live = live;
      this.moves.heardLive(live);
      void this.draw();
      return true;
    }
    const offer = readOffer(message);
    if (offer !== undefined) {
      void this.offered(offer);
      return true;
    }
    if (message.type === "missing") {
      if (typeof message.name === "string") this.waiting.delete(message.name);
      return true;
    }
    return false;
  }

  /** A piece that was asked for arrived. */
  piece(name: string, bytes: Uint8Array): void {
    const offer = this.offer;
    if (!offer) return;
    const kept = name === "playlist" ? playlistPieceName(offer.id) : name;
    this.waiting.delete(name);
    void this.store.then((store) => store.put(kept, bytes)).catch(() => undefined);
    this.use(kept, bytes);
    void this.draw();
  }

  private async offered(offer: Offer | null): Promise<void> {
    const number = ++this.offerNumber;
    this.offer = offer;
    this.playlistSet = false;
    this.waiting.clear();
    if (!offer) {
      this.say("No playlist open");
      return;
    }
    const renderer = await loadRenderer();
    if (!renderer) return this.say("Slides can't show in this browser");
    if (renderer.fingerprint !== offer.fingerprint) {
      return this.say("Update OpenPresenter or the Web Remote to see slides");
    }
    this.renderer ??= renderer.create();
    const store = await this.store;
    const refusal = await store.keep(offer.id, offer.pieces).catch(() => null);
    if (number !== this.offerNumber) return;
    if (refusal) return this.say(REFUSAL_TEXT[refusal]);
    this.say("Getting slides");
    const kept = await store.kept();
    // The playlist and its fonts first: nothing is drawn without them.
    const needed = offer.pieces.filter(
      (piece) => !piece.name.startsWith("image/") && !piece.name.startsWith("poster/"),
    );
    for (const piece of needed) {
      if (!kept.has(piece.name)) continue;
      const bytes = await store.get(piece.name);
      if (number !== this.offerNumber) return;
      if (bytes) this.use(piece.name, bytes);
    }
    const missing = offer.pieces
      .map((piece) => piece.name)
      .filter((name) => !kept.has(name))
      .map((name) => (name === playlistPieceName(offer.id) ? "playlist" : name));
    for (const name of missing) this.waiting.add(name);
    for (let start = 0; start < missing.length; start += NAMES_PER_FETCH) {
      this.send({
        type: "fetch",
        names: missing.slice(start, start + NAMES_PER_FETCH),
      });
    }
    void this.draw();
  }

  /** Gives the renderer a piece of the offered playlist. */
  private use(name: string, bytes: Uint8Array): void {
    const renderer = this.renderer;
    const offer = this.offer;
    if (!renderer || !offer) return;
    if (name === playlistPieceName(offer.id)) {
      this.playlistSet = renderer.set_playlist(bytes, offer.ccliLicense);
    } else if (name.startsWith("font/") && !this.fontsAdded.has(name)) {
      this.fontsAdded.add(name);
      renderer.add_font(bytes);
    } else if (this.currentPictures().includes(name) && renderer.add_picture(name, bytes)) {
      this.picturesAdded.add(name);
    }
  }

  /** The pictures and posters the live slide shows. */
  private currentPictures(): string[] {
    const slide = this.liveSlide();
    return slide === null || !this.renderer ? [] : this.renderer.pieces_of(slide);
  }

  /** The live slide's number, if it is in the offered playlist. */
  private liveSlide(): number | null {
    return this.offer && this.live.playlist === this.offer.id ? this.live.slide : null;
  }

  /** Draws the live slide, once the playlist and its fonts are here. */
  private async draw(): Promise<void> {
    const number = ++this.drawNumber;
    const renderer = this.renderer;
    const slide = this.liveSlide();
    if (!renderer || !this.playlistSet) return;
    const fontsWaiting = [...this.waiting].some((name) => name.startsWith("font/"));
    if (fontsWaiting) return;
    if (slide === null) {
      this.clearCanvas();
      return this.say("");
    }
    const pictures = renderer.pieces_of(slide);
    const store = await this.store;
    for (const name of pictures) {
      if (this.picturesAdded.has(name)) continue;
      const bytes = await store.get(name);
      if (number !== this.drawNumber) return;
      if (bytes && renderer.add_picture(name, bytes)) this.picturesAdded.add(name);
    }
    renderer.keep_pictures(pictures);
    for (const name of [...this.picturesAdded]) {
      if (!pictures.includes(name)) this.picturesAdded.delete(name);
    }
    this.paint(renderer, slide);
  }

  private paint(renderer: WebRenderer, slide: number): void {
    const [slideWidth, slideHeight] = renderer.slide_size(slide);
    if (!slideWidth || !slideHeight) return;
    const frame = element("slide-frame");
    frame.style.setProperty("--bs-aspect-ratio", `${(slideHeight / slideWidth) * 100}%`);
    const width = Math.min(
      LARGEST_WIDTH,
      Math.max(1, Math.round(frame.clientWidth * window.devicePixelRatio)),
    );
    const height = Math.max(1, Math.round((width * slideHeight) / slideWidth));
    const pixels = renderer.render(slide, width, height);
    if (!pixels) return;
    const canvas = element("slide-canvas") as HTMLCanvasElement;
    canvas.width = width;
    canvas.height = height;
    canvas
      .getContext("2d")
      ?.putImageData(
        new ImageData(
          new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.length),
          width,
          height,
        ),
        0,
        0,
      );
    this.say("");
  }

  private clearCanvas(): void {
    const canvas = element("slide-canvas") as HTMLCanvasElement;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  /** Shows `text` over the slide instead of it; "" shows the slide. */
  private say(text: string): void {
    if (text !== "") this.clearCanvas();
    showText("slide-message", text);
  }
}
