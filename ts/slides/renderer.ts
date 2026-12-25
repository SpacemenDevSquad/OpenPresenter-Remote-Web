// The slide renderer, running in the slide worker (worker.ts). Started
// once, the first time a playlist is offered; a browser too old for it, or
// a build without it, just shows no slides.

import type { Answer, DrawnSlide, WorkerAnswers, WorkerRequest } from "./worker_messages";

/** The slide worker, asked one thing at a time. */
export class SlideRenderer {
  /** The data fingerprint the renderer was built with. */
  fingerprint = "";
  private next = 0;
  private readonly waiting = new Map<number, (value: unknown) => void>();

  private constructor(private readonly worker: Worker) {
    worker.addEventListener("message", (event: MessageEvent<Answer>) => {
      this.waiting.get(event.data.number)?.(event.data.value);
      this.waiting.delete(event.data.number);
    });
  }

  private static starting: Promise<SlideRenderer | null> | null = null;

  /** The renderer, started the first time; `null` if it can't be. */
  static start(): Promise<SlideRenderer | null> {
    SlideRenderer.starting ??= SlideRenderer.open();
    return SlideRenderer.starting;
  }

  private static async open(): Promise<SlideRenderer | null> {
    if (typeof Worker !== "function") return null;
    // Named by version, so a reload after an update never gets the old one.
    const url = new URL(`js/slide-worker.js?v=${REMOTE_VERSION}`, document.baseURI);
    const renderer = new SlideRenderer(new Worker(url));
    const fingerprint = await renderer.ask({ call: "start" }).catch(() => null);
    if (fingerprint === null) {
      renderer.worker.terminate();
      return null;
    }
    renderer.fingerprint = fingerprint;
    return renderer;
  }

  private ask<Call extends WorkerRequest["call"]>(
    request: Extract<WorkerRequest, { call: Call }>,
  ): Promise<WorkerAnswers[Call]> {
    const number = this.next++;
    return new Promise((resolve, reject) => {
      this.waiting.set(number, (value) => resolve(value as WorkerAnswers[Call]));
      try {
        this.worker.postMessage({ ...request, number });
      } catch (error) {
        this.waiting.delete(number);
        reject(error);
      }
    });
  }

  /** Reads a playlist: how many slides it has, or `null` if it can't. */
  setPlaylist(bytes: Uint8Array, ccliLicense: number | undefined): Promise<number | null> {
    return this.ask({ call: "setPlaylist", bytes, ccliLicense });
  }

  addFont(bytes: Uint8Array): Promise<null> {
    return this.ask({ call: "addFont", bytes });
  }

  addPicture(name: string, bytes: Uint8Array): Promise<boolean> {
    return this.ask({ call: "addPicture", name, bytes });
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
