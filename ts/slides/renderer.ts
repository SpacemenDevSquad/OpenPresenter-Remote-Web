// The slide renderer, running in the slide worker (worker.ts). Started
// once, the first time a playlist is offered; a browser too old for it, or
// a build without it, just shows no slides. It also keeps the playlist's
// pieces, which reach it straight from the connection worker.

import type { PieceInfo, Refusal } from "./store";
import type { Answer, DrawnSlide, Stored, WorkerAnswers, WorkerRequest } from "./worker_messages";

/** The slide worker, asked one thing at a time. */
export class SlideRenderer {
  /** The data fingerprint the renderer was built with. */
  fingerprint = "";
  private next = 0;
  private readonly waiting = new Map<number, (value: unknown) => void>();

  private constructor(
    private readonly worker: Worker,
    stored: (sent: string) => void,
  ) {
    worker.addEventListener("message", (event: MessageEvent<Answer | Stored>) => {
      const heard = event.data;
      if ("stored" in heard) {
        stored(heard.stored);
        return;
      }
      this.waiting.get(heard.number)?.(heard.value);
      this.waiting.delete(heard.number);
    });
  }

  private static starting: Promise<SlideRenderer | null> | null = null;

  /** The renderer, started the first time with pieces arriving on
   * `pieces` and `stored(name)` told as each is kept; `null` if it can't
   * be. */
  static start(
    pieces: () => MessagePort,
    stored: (sent: string) => void,
  ): Promise<SlideRenderer | null> {
    SlideRenderer.starting ??= SlideRenderer.open(pieces, stored);
    return SlideRenderer.starting;
  }

  private static async open(
    pieces: () => MessagePort,
    stored: (sent: string) => void,
  ): Promise<SlideRenderer | null> {
    if (typeof Worker !== "function") return null;
    // Named by version, so a reload after an update never gets the old one.
    const url = new URL(`js/slide-worker.js?v=${REMOTE_VERSION}`, document.baseURI);
    const renderer = new SlideRenderer(new Worker(url), stored);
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
    const number = this.next++;
    return new Promise((resolve, reject) => {
      this.waiting.set(number, (value) => resolve(value as WorkerAnswers[Call]));
      try {
        this.worker.postMessage({ ...request, number }, transfer);
      } catch (error) {
        this.waiting.delete(number);
        reject(error);
      }
    });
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

  /** Adds the picture kept as `name`; false if it isn't kept or can't be
   * read. */
  addPicture(name: string): Promise<boolean> {
    return this.ask({ call: "addPicture", name });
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
}
