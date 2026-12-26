// The live slide above Previous and Next, drawn by OpenPresenter's own
// renderer in the slide worker, from the playlist as OpenPresenter last
// opened or saved it (ADR-0023 in OpenPresenter). Pieces already kept
// aren't fetched again; during the service only the live slide's number
// arrives. The slides around the live one are drawn ahead (nearby.ts).
// Pieces go from the connection worker to the slide worker, which keeps
// them: this page only names them.

import { element, showText } from "../screens/screens";
import { SlideGrid } from "./grid";
import { playlistPieceName, readLive, readOffer, type LiveSlide, type Offered } from "./messages";
import { SlideMoves } from "./moves";
import { DrawnSlides, nearbySlides } from "./nearby";
import { SlideProgress } from "./progress";
import { SlideRenderer } from "./renderer";
import { SAVE_TEXT, shownFor } from "./showing";
import type { Refusal } from "./store";
import type { DrawnSlide } from "./worker_messages";

/** Pieces asked for in one message: OpenPresenter takes requests of a few
 * kilobytes. */
const NAMES_PER_FETCH = 40;
/** A renderer that breaks more often than this in a minute isn't started
 * again: something keeps breaking it. */
const RESTARTS_PER_MINUTE = 3;
/** The widest the slide is drawn, in pixels, however large the screen. */
const LARGEST_WIDTH = 1920;

/** Over the live slide, crossed out, until it is drawn. */
const RENDERING_TEXT = "Slide is rendering, please wait…";

const REFUSAL_TEXT: Record<Refusal, string> = {
  too_big: "Playlist too big to show",
  no_space: "Not enough space for slides",
};

function isPicture(name: string): boolean {
  return name.startsWith("image/") || name.startsWith("poster/");
}

/** The live slide and Previous and Next, and the Slides view. */
export class SlideView {
  readonly moves: SlideMoves;
  private readonly grid: SlideGrid;
  private readonly progress = new SlideProgress();
  /** The slide on the canvas, and its width, or `null`. */
  private painted: { slide: number; width: number } | null = null;
  private renderer: SlideRenderer | null = null;
  private offered: Offered = "nothing";
  private live: LiveSlide = { playlist: null, slide: null };
  /** Slides in the renderer's playlist; `null` until it has the offered one. */
  private slideCount: number | null = null;
  private readonly fontsAdded = new Set<string>();
  /** The live slide and those around it, drawn. */
  private readonly drawn = new DrawnSlides<DrawnSlide>();
  /** Counts changes to the playlist or its fonts, so a drawing started
   * before one isn't kept. */
  private drawnChanges = 0;
  /** The width pictures were added for: another adds them again. */
  private picturesWidth = 0;
  /** Pictures the renderer has now. */
  private readonly picturesAdded = new Set<string>();
  /** Pieces asked for that haven't come. */
  private readonly waiting = new Set<string>();
  /** Counts offers, so a slow one that is overtaken stops. */
  private offerNumber = 0;
  /** When the renderer broke and was started again, in the last minute. */
  private restarts: number[] = [];
  private drawing = false;
  private drawAgain = false;

  /** `pieces` gives the slide worker's end of the connection worker's
   * pieces, once, when it starts. */
  constructor(
    private readonly send: (request: object) => void,
    private readonly pieces: () => MessagePort,
  ) {
    this.moves = new SlideMoves(send);
    this.grid = new SlideGrid(send);
    window.addEventListener("resize", () => this.requestDraw());
  }

  /** A new connection: what is open and live is heard again. */
  reconnected(): void {
    this.moves.reconnected();
    this.waiting.clear();
    this.progress.stop();
  }

  /** Takes `message` if it is about the playlist or the live slide. */
  heard(message: Record<string, unknown>): boolean {
    const live = readLive(message);
    if (live) {
      this.live = live;
      this.moves.heardLive(live);
      this.grid.setLive(live.playlist, live.slide);
      this.requestDraw();
      return true;
    }
    const offered = readOffer(message);
    if (offered !== undefined) {
      this.offerSoon(offered);
      return true;
    }
    if (message.type === "missing") {
      if (typeof message.name === "string") {
        this.waiting.delete(message.name);
        this.progress.done(message.name);
      }
      return true;
    }
    return false;
  }

  /** A piece that was asked for is kept now, named as it was sent. */
  private stored(sent: string): void {
    const offered = this.offered;
    if (typeof offered === "string") return;
    this.waiting.delete(sent);
    this.progress.done(sent);
    const kept = sent === "playlist" ? playlistPieceName(offered.id) : sent;
    if (isPicture(sent)) this.grid.pieceArrived();
    this.use(kept)
      .then(() => this.requestDraw())
      .catch(() => undefined);
  }

  /** Takes `offered`; a renderer breaking meanwhile starts it again. */
  private offerSoon(offered: Offered): void {
    this.offer(offered).catch(() => undefined);
  }

  /** The renderer failed (most likely out of memory): a new one reads the
   * playlist again from what is kept, and the slide shows after a moment. */
  private rendererBroke(): void {
    this.renderer = null;
    this.fontsAdded.clear();
    this.picturesAdded.clear();
    this.forgetDrawings();
    const now = Date.now();
    this.restarts = this.restarts.filter((time) => now - time < 60_000);
    this.restarts.push(now);
    if (this.restarts.length > RESTARTS_PER_MINUTE) {
      this.offerNumber++;
      return this.sayEverywhere("Slides stopped. Reload to see them.");
    }
    this.offerSoon(this.offered);
  }

  private async offer(offered: Offered): Promise<void> {
    const number = ++this.offerNumber;
    this.offered = offered;
    this.slideCount = null;
    this.forgetDrawings();
    this.waiting.clear();
    this.progress.stop();
    if (typeof offered === "string") {
      this.grid.say(offered === "nothing" ? "No playlist open" : SAVE_TEXT);
      return this.requestDraw();
    }
    const renderer = await SlideRenderer.start(
      this.pieces,
      (sent) => this.stored(sent),
      () => this.rendererBroke(),
    );
    if (!renderer) return this.sayEverywhere("Slides can't show in this browser");
    if (renderer.fingerprint !== offered.fingerprint) {
      return this.sayEverywhere("Update OpenPresenter or the Web Remote to see slides");
    }
    this.renderer = renderer;
    const refusal = await renderer.keep(offered.id, offered.pieces);
    if (number !== this.offerNumber) return;
    if (refusal) return this.sayEverywhere(REFUSAL_TEXT[refusal]);
    this.sayEverywhere("Getting slides");
    const kept = await renderer.kept();
    // The playlist and its fonts first: nothing is drawn without them.
    for (const piece of offered.pieces) {
      if (isPicture(piece.name) || !kept.has(piece.name)) continue;
      if (number !== this.offerNumber) return;
      await this.use(piece.name);
    }
    // Only what isn't kept is fetched: a saved edit sends only what changed.
    const missingPieces = offered.pieces
      .filter((piece) => !kept.has(piece.name))
      .map((piece) => ({
        ...piece,
        name: piece.name === playlistPieceName(offered.id) ? "playlist" : piece.name,
      }));
    const missing = missingPieces.map((piece) => piece.name);
    for (const name of missing) this.waiting.add(name);
    this.progress.start(offered.name, missingPieces);
    for (let start = 0; start < missing.length; start += NAMES_PER_FETCH) {
      this.send({ type: "fetch", names: missing.slice(start, start + NAMES_PER_FETCH) });
    }
    this.requestDraw();
  }

  /** Gives the renderer the playlist or a font kept as `name`. */
  private async use(name: string): Promise<void> {
    const renderer = this.renderer;
    const offered = this.offered;
    if (!renderer || typeof offered === "string") return;
    if (name === playlistPieceName(offered.id)) {
      const count = await renderer.setPlaylist(name, offered.ccliLicense);
      this.forgetDrawings();
      if (this.offered !== offered) return;
      this.slideCount = count;
      if (count === null) return;
      this.grid.show(offered.id, await renderer.outline());
      this.grid.setLive(this.live.playlist, this.live.slide);
    } else if (name.startsWith("font/") && !this.fontsAdded.has(name)) {
      this.fontsAdded.add(name);
      if (await renderer.addFont(name)) this.forgetDrawings();
      else this.fontsAdded.delete(name);
    }
  }

  private forgetDrawings(): void {
    this.drawnChanges++;
    this.drawn.clear();
    this.grid.forget();
  }

  /** Draws soon, once at a time: a burst of resizes draws twice, not once
   * per event. */
  private requestDraw(): void {
    if (this.drawing) {
      this.drawAgain = true;
      return;
    }
    this.drawing = true;
    void this.draw()
      .catch(() => undefined)
      .finally(() => {
        this.drawing = false;
        if (this.drawAgain) {
          this.drawAgain = false;
          this.requestDraw();
        }
      });
  }

  private async draw(): Promise<void> {
    const shown = shownFor(this.offered, this.live, this.slideCount);
    if (shown.kind !== "slide") this.progress.rendering(0, 0);
    if (shown.kind === "message") {
      this.say(shown.text, shown.cross);
      return this.fillGrid();
    }
    if (shown.kind === "waiting") return;
    if (shown.kind === "blank") {
      this.clearCanvas();
      this.say("");
      return this.fillGrid();
    }
    const renderer = this.renderer;
    if (!renderer || [...this.waiting].some((name) => name.startsWith("font/"))) return;
    const width = this.drawingWidth();
    if (width !== this.picturesWidth) {
      this.picturesWidth = width;
      this.picturesAdded.clear();
    }
    const ready = this.drawn.get(shown.slide, width);
    if (ready) this.paint(ready, shown.slide);
    // Not drawn ahead: it shows as soon as it is, crossed out until then.
    else if (this.painted?.slide !== shown.slide) this.say(RENDERING_TEXT, true);
    const nearby = nearbySlides(shown.slide, this.slideCount ?? 0);
    const picturesOf = new Map<number, string[]>();
    for (const slide of nearby) picturesOf.set(slide, await renderer.piecesOf(slide));
    // Everything else is let go before drawing, even if a tap cuts this
    // short: the renderer holds only the pictures of the slides around the
    // live one, however fast Next is tapped.
    const pictures = new Set([...picturesOf.values()].flat());
    this.drawn.keepOnly(nearby);
    void renderer.keepPictures([...pictures]).catch(() => undefined);
    for (const name of [...this.picturesAdded]) {
      if (!pictures.has(name)) this.picturesAdded.delete(name);
    }
    const changes = this.drawnChanges;
    const showDrawn = () =>
      this.progress.rendering(
        nearby.filter((slide) => this.drawn.get(slide, width)).length,
        nearby.length,
      );
    showDrawn();
    for (const slide of nearby) {
      // A tap or a resize since: what shows now is drawn first.
      if (this.drawAgain) return;
      if (this.drawn.get(slide, width)) continue;
      const complete = await this.addPictures(renderer, picturesOf.get(slide) ?? [], width);
      const drawing = await renderer.render(slide, width);
      if (!drawing) continue;
      // A slide still missing a picture is drawn again once it comes.
      if (complete && changes === this.drawnChanges) this.drawn.put(slide, width, drawing);
      if (slide === shown.slide && this.isShown(slide)) this.paint(drawing, slide);
      showDrawn();
    }
    // Done for now; a slide still missing a picture is drawn when it comes.
    this.progress.rendering(0, 0);
    await this.fillGrid();
  }

  /** Draws the Slides view's slides not yet drawn, until a tap, a resize
   * or a change needs the renderer. */
  private async fillGrid(): Promise<void> {
    const renderer = this.renderer;
    if (!renderer || this.slideCount === null) return;
    if ([...this.waiting].some((name) => name.startsWith("font/"))) return;
    const changes = this.drawnChanges;
    await this.grid.fill(renderer, () => this.drawAgain || changes !== this.drawnChanges);
  }

  /** Gives the renderer the pictures `names` it lacks, shrunk for slides
   * `width` pixels wide. Returns whether it has all those that are
   * coming. */
  private async addPictures(
    renderer: SlideRenderer,
    names: string[],
    width: number,
  ): Promise<boolean> {
    let complete = true;
    for (const name of names) {
      if (this.picturesAdded.has(name)) continue;
      if (await renderer.addPicture(name, width)) this.picturesAdded.add(name);
      else if (this.waiting.has(name)) complete = false;
    }
    return complete;
  }

  /** The width slides are drawn, in pixels: the frame's, on this screen. */
  private drawingWidth(): number {
    const frame = element("slide-frame");
    return Math.min(
      LARGEST_WIDTH,
      Math.max(1, Math.round(frame.clientWidth * window.devicePixelRatio)),
    );
  }

  /** Whether slide `slide` is still the one to show. */
  private isShown(slide: number): boolean {
    const now = shownFor(this.offered, this.live, this.slideCount);
    return now.kind === "slide" && now.slide === slide;
  }

  private paint(drawn: DrawnSlide, slide: number): void {
    this.painted = { slide, width: drawn.width };
    element("slide-frame").style.setProperty(
      "--bs-aspect-ratio",
      `${(drawn.height / drawn.width) * 100}%`,
    );
    const canvas = element("slide-canvas") as HTMLCanvasElement;
    canvas.width = drawn.width;
    canvas.height = drawn.height;
    canvas.getContext("2d")?.putImageData(new ImageData(drawn.pixels, drawn.width), 0, 0);
    this.say("");
  }

  private clearCanvas(): void {
    const canvas = element("slide-canvas") as HTMLCanvasElement;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    this.painted = null;
  }

  /** Shows `text` instead of the slide and of the Slides view. */
  private sayEverywhere(text: string): void {
    this.grid.say(text);
    this.say(text);
  }

  /** Shows `text` over the slide instead of it, crossed out if `cross`;
   * "" shows the slide. */
  private say(text: string, cross = false): void {
    if (text !== "") this.clearCanvas();
    element("slide-cross").classList.toggle("d-none", !cross);
    showText("slide-message", text);
  }
}
