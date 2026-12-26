// The slide renderer, running in the slide worker (worker.ts). Started
// once, the first time a playlist is offered; a browser too old for it, or
// a build without it, just shows no slides. It also keeps the playlist's
// pieces, which reach it straight from the connection worker.

import type { PieceInfo, Refusal } from "./store";
import type {
  Answer,
  Broken,
  DrawnSlide,
  OutlineLine,
  Stored,
  Thumbnail,
  WorkerAnswers,
  WorkerRequest,
} from "./worker_messages";

/** The slide worker, asked one thing at a time. */
export class SlideRenderer {
  /** The data fingerprint the renderer was built with. */
  fingerprint = "";
  private next = 0;
  private readonly waiting = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();
  private broken = false;

  private constructor(
    private readonly worker: Worker,
    stored: (sent: string) => void,
    private readonly onBroken: () => void,
  ) {
    worker.addEventListener("message", (event: MessageEvent<Answer | Stored | Broken>) => {
      const heard = event.data;
      if ("stored" in heard) {
        stored(heard.stored);
      } else if ("broken" in heard) {
        this.break();
      } else {
        this.waiting.get(heard.number)?.resolve(heard.value);
        this.waiting.delete(heard.number);
      }
    });
    // The worker's script failed, or the browser stopped it.
    worker.addEventListener("error", () => this.break());
  }

  private static starting: Promise<SlideRenderer | null> | null = null;

  /** The renderer, started the first time with pieces arriving on
   * `pieces` and `stored(name)` told as each is kept; `null` if it can't
   * be. If it breaks, `broken` is told, every request waiting fails, and
   * the next start makes a new one. */
  static start(
    pieces: () => MessagePort,
    stored: (sent: string) => void,
    broken: () => void,
  ): Promise<SlideRenderer | null> {
    SlideRenderer.starting ??= SlideRenderer.open(pieces, stored, broken);
    return SlideRenderer.starting;
  }

  private static async open(
    pieces: () => MessagePort,
    stored: (sent: string) => void,
    broken: () => void,
  ): Promise<SlideRenderer | null> {
    if (typeof Worker !== "function") return null;
    // Named by version, so a reload after an update never gets the old one.
    const url = new URL(`js/slide-worker.js?v=${REMOTE_VERSION}`, document.baseURI);
    const renderer = new SlideRenderer(new Worker(url), stored, broken);
    const port = pieces();
    const fingerprint = await renderer.ask({ call: "start", pieces: port }, [port]).catch(() => null);
    if (fingerprint === null) {
      renderer.worker.terminate();
      return null;
    }
    renderer.fingerprint = fingerprint;
    return renderer;
  }

  private ask<Call extends WorkerRequest["call"]>(
    request: Extract<WorkerRequest, { call: Call }>,
    transfer: Transferable[] = [],
  ): Promise<WorkerAnswers[Call]> {
    if (this.broken) return Promise.reject(new Error("The slide renderer failed."));
    const number = this.next++;
    return new Promise((resolve, reject) => {
      this.waiting.set(number, {
        resolve: (value) => resolve(value as WorkerAnswers[Call]),
        reject,
      });
      try {
        this.worker.postMessage({ ...request, number }, transfer);
      } catch (error) {
        this.waiting.delete(number);
        reject(error);
      }
    });
  }

  /** Stops the broken worker: what waits fails, and the next start makes
   * a new one. */
  private break(): void {
    if (this.broken) return;
    this.broken = true;
    this.worker.terminate();
    SlideRenderer.starting = null;
    for (const { reject } of this.waiting.values()) {
      reject(new Error("The slide renderer failed."));
    }
    this.waiting.clear();
    this.onBroken();
  }

  /** Makes room on the device for playlist `id` with `pieces`; why it
   * can't, or `null`. */
  keep(id: string, pieces: PieceInfo[]): Promise<Refusal | null> {
    return this.ask({ call: "keep", id, pieces });
  }

  /** The names of the pieces kept on the device. */
  async kept(): Promise<Set<string>> {
    return new Set(await this.ask({ call: "kept" }));
  }

  /** Reads the playlist kept as `name`: how many slides it has, or `null`
   * if it can't. */
  setPlaylist(name: string, ccliLicense: number | undefined): Promise<number | null> {
    return this.ask({ call: "setPlaylist", name, ccliLicense });
  }

  /** Adds the font kept as `name`; false if it isn't kept. */
  addFont(name: string): Promise<boolean> {
    return this.ask({ call: "addFont", name });
  }

  /** Adds the picture kept as `name`, shrunk to fit within `largest`
   * pixels; false if it isn't kept or can't be read. */
  addPicture(name: string, largest: number): Promise<boolean> {
    return this.ask({ call: "addPicture", name, largest });
  }

  /** The pictures and posters slide `slide` shows. */
  piecesOf(slide: number): Promise<string[]> {
    return this.ask({ call: "piecesOf", slide });
  }

  /** Lets go of every picture but `names`. */
  keepPictures(names: string[]): Promise<null> {
    return this.ask({ call: "keepPictures", names });
  }

  /** Slide `slide`, `width` pixels wide. */
  render(slide: number, width: number): Promise<DrawnSlide | null> {
    return this.ask({ call: "render", slide, width });
  }

  /** The playlist as the Slides view lists it. */
  outline(): Promise<OutlineLine[]> {
    return this.ask({ call: "outline" });
  }

  /** Slide `slide` drawn small, `width` pixels wide, for the Slides view. */
  thumbnail(slide: number, width: number): Promise<Thumbnail | null> {
    return this.ask({ call: "thumbnail", slide, width });
  }
}
