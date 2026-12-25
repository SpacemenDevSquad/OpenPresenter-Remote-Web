// What the page and the slide worker say to each other. Each request has a
// number; the worker answers every one, in order.

/** A request to the slide worker. */
export type WorkerRequest =
  | { call: "start" }
  | { call: "setPlaylist"; bytes: Uint8Array; ccliLicense: number | undefined }
  | { call: "addFont"; bytes: Uint8Array }
  | { call: "addPicture"; name: string; bytes: Uint8Array }
  | { call: "piecesOf"; slide: number }
  | { call: "keepPictures"; names: string[] }
  | { call: "render"; slide: number; width: number };

/** A slide drawn by the worker: its pixels (RGBA) at `width` × `height`,
 * in the slide's own shape. */
export interface DrawnSlide {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** What each request is answered with. */
export interface WorkerAnswers {
  /** The renderer's data fingerprint, or `null` if it can't load. */
  start: string | null;
  /** How many slides the playlist has, or `null` if it can't be read. */
  setPlaylist: number | null;
  addFont: null;
  addPicture: boolean;
  piecesOf: string[];
  keepPictures: null;
  render: DrawnSlide | null;
}

/** A numbered request, as posted. */
export type Posted = WorkerRequest & { number: number };

/** A numbered answer, as posted back. */
export interface Answer {
  number: number;
  value: WorkerAnswers[keyof WorkerAnswers];
}
