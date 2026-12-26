// What the page and the slide worker say to each other. Each request has a
// number; the worker answers every one, in order. Pieces are named, not
// sent: the slide worker keeps them (store.ts) as they come from the
// connection worker, and says when each is kept.

import type { PieceInfo, Refusal } from "./store";

/** A request to the slide worker. */
export type WorkerRequest =
  | { call: "start"; pieces: MessagePort }
  /** Makes room for playlist `id`, whose `pieces` arrive from now on. */
  | { call: "keep"; id: string; pieces: PieceInfo[] }
  /** The names of the pieces kept. */
  | { call: "kept" }
  | { call: "setPlaylist"; name: string; ccliLicense: number | undefined }
  | { call: "addFont"; name: string }
  /** Adds picture `name`, shrunk to fit within `largest` pixels. */
  | { call: "addPicture"; name: string; largest: number }
  | { call: "piecesOf"; slide: number }
  | { call: "keepPictures"; names: string[] }
  | { call: "render"; slide: number; width: number }
  | { call: "outline" }
  /** Slide `slide` drawn small, `width` pixels wide, for the Slides view. */
  | { call: "thumbnail"; slide: number; width: number };

/** A slide drawn by the worker: its pixels (RGBA) at `width` × `height`,
 * in the slide's own shape. */
export interface DrawnSlide {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** One line of the Slides view: wasm/'s `OutlineEntry`. */
export interface OutlineLine {
  kind: "divider" | "deck" | "slide";
  /** A divider's or deck's title. */
  title: string;
  /** A divider's color, or a slide's label color, as `#RRGGBB`; "" for none. */
  color: string;
  /** A slide's number in running order, from 0. */
  slide: number;
  /** A slide's number in its deck, from 1. */
  number: number;
  disabled: boolean;
  /** The label, on the first slide of its section; "" otherwise. */
  label: string;
}

/** A slide drawn small, as a JPEG; `complete` unless a picture it shows
 * hasn't arrived, when it is drawn again once it has. */
export interface Thumbnail {
  width: number;
  height: number;
  image: Blob;
  complete: boolean;
}

/** What each request is answered with. */
export interface WorkerAnswers {
  /** The renderer's data fingerprint, or `null` if it can't load. */
  start: string | null;
  /** Why the playlist can't be kept, or `null` if it can. */
  keep: Refusal | null;
  kept: string[];
  /** How many slides the playlist has, or `null` if it can't be read. */
  setPlaylist: number | null;
  /** Whether the font was kept to add. */
  addFont: boolean;
  addPicture: boolean;
  piecesOf: string[];
  keepPictures: null;
  render: DrawnSlide | null;
  outline: OutlineLine[];
  thumbnail: Thumbnail | null;
}

/** A numbered request, as posted. */
export type Posted = WorkerRequest & { number: number };

/** A numbered answer, as posted back. */
export interface Answer {
  number: number;
  value: WorkerAnswers[keyof WorkerAnswers];
}

/** Told without being asked: the renderer failed, and answers nothing
 * more. */
export interface Broken {
  broken: true;
}

/** Told without being asked: piece `stored`, named as it was sent
 * (`playlist` for the playlist's own data), is kept now. */
export interface Stored {
  stored: string;
}
