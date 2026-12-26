// In the slide worker: photos decoded by the browser, far faster than the
// renderer can in WebAssembly (a 4K photo is about 130 ms natively, several
// times that in WebAssembly on a phone), and shrunk to the size slides are
// drawn at, so a phone keeps a few megabytes a picture, not 48.

/** A picture's pixels: RGBA, not premultiplied. */
export interface DecodedPicture {
  width: number;
  height: number;
  rgba: Uint8Array;
}

/** `width` × `height` shrunk to fit within `largest` each way, keeping its
 * shape; never enlarged. */
export function fittedSize(
  width: number,
  height: number,
  largest: number,
): { width: number; height: number } {
  const scale = Math.min(1, largest / width, largest / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** The file `bytes` of type `mime` decoded by the browser, fitting within
 * `largest` pixels each way; `null` if the browser can't. */
export async function decodeInBrowser(
  mime: string,
  bytes: Uint8Array,
  largest: number,
): Promise<DecodedPicture | null> {
  if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas !== "function") {
    return null;
  }
  try {
    const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: mime }));
    const { width, height } = fittedSize(bitmap.width, bitmap.height, largest);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return null;
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const pixels = context.getImageData(0, 0, width, height).data;
    return { width, height, rgba: new Uint8Array(pixels.buffer) };
  } catch {
    return null;
  }
}
