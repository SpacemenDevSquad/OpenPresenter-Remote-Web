// OpenPresenter's own slide renderer, built from its crates/web-renderer as
// WebAssembly into build/renderer/ (npm run renderer). Loaded once, the
// first time a playlist is offered; a browser too old for it, or a build
// without it, just shows no slides.

/** What crates/web-renderer's `WebRenderer` offers. */
export interface WebRenderer {
  add_font(bytes: Uint8Array): void;
  add_picture(name: string, bytes: Uint8Array): boolean;
  set_playlist(bytes: Uint8Array, ccliLicense: number | undefined): boolean;
  slide_count(): number;
  slide_size(index: number): Uint32Array;
  pieces_of(index: number): string[];
  keep_pictures(names: string[]): void;
  /** A copy on an ArrayBuffer of its own, as wasm-bindgen returns a Vec. */
  render(index: number, width: number, height: number): Uint8Array<ArrayBuffer> | undefined;
}

/** The renderer's module, as wasm-bindgen writes it. */
interface RendererModule {
  default(options: { module_or_path: ArrayBuffer }): Promise<unknown>;
  data_fingerprint(): string;
  WebRenderer: new () => WebRenderer;
}

/** The loaded renderer and the data fingerprint it was built with. */
export interface Renderer {
  fingerprint: string;
  create(): WebRenderer;
}

let loading: Promise<Renderer | null> | null = null;

/** The renderer, loaded the first time; `null` if it can't be. */
export function loadRenderer(): Promise<Renderer | null> {
  loading ??= load();
  return loading;
}

async function load(): Promise<Renderer | null> {
  const folder = new URL("renderer/", document.baseURI);
  try {
    const response = await fetch(new URL("web_renderer_bg.wasm", folder));
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    // Older browsers lack WebAssembly features the renderer uses.
    if (typeof WebAssembly !== "object" || !WebAssembly.validate(bytes)) return null;
    const module = (await import(new URL("web_renderer.js", folder).href)) as RendererModule;
    await module.default({ module_or_path: bytes });
    return {
      fingerprint: module.data_fingerprint(),
      create: () => new module.WebRenderer(),
    };
  } catch {
    return null;
  }
}
