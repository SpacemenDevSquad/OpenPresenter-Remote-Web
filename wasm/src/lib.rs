//! # OpenPresenter web renderer
//!
//! OpenPresenter's own slide renderer (`slide-render`) built as
//! WebAssembly, so the web remote draws slides exactly as the displays do
//! (OpenPresenter's ADR-0023).
//!
//! ## Limits
//!
//! - It reads what OpenPresenter sends: a `postcard` playlist, pictures,
//!   videos' posters and fonts. It reads no files and makes no requests.
//! - Data is read only by a renderer with the same [`data_fingerprint`];
//!   with another, the remote doesn't draw slides.
//! - Timers and clocks show their stand-ins; videos show their posters.

use wasm_bindgen::prelude::wasm_bindgen;

mod outline;
mod playlist;

pub use outline::{OutlineEntry, outline};
pub use playlist::{PlaylistView, browser_file};

/// The data fingerprint this renderer was built with
/// ([`model::DATA_FINGERPRINT`]): it reads only playlists sent with the
/// same one.
#[wasm_bindgen]
pub fn data_fingerprint() -> String {
    model::DATA_FINGERPRINT.to_string()
}

/// A picture as a file for the browser to decode, much faster than this
/// renderer can (see [`browser_file`]).
#[wasm_bindgen]
pub struct PictureFile {
    mime: String,
    bytes: Vec<u8>,
}

#[wasm_bindgen]
impl PictureFile {
    /// Its type, such as `image/webp`.
    #[wasm_bindgen(getter)]
    pub fn mime(&self) -> String {
        self.mime.clone()
    }

    /// The file's bytes.
    #[wasm_bindgen(getter)]
    pub fn bytes(&self) -> Vec<u8> {
        self.bytes.clone()
    }
}

/// The picture or poster in `bytes` as a file the browser decodes itself;
/// `undefined` for a drawing, which this renderer draws.
#[wasm_bindgen]
pub fn picture_file(bytes: &[u8]) -> Option<PictureFile> {
    browser_file(bytes).map(|(mime, bytes)| PictureFile {
        mime: mime.to_string(),
        bytes,
    })
}

/// A playlist's slides, drawn for JavaScript (see [`PlaylistView`]).
#[wasm_bindgen]
#[derive(Default)]
pub struct WebRenderer(PlaylistView);

#[wasm_bindgen]
impl WebRenderer {
    /// An empty playlist, with no fonts or pictures yet.
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self(PlaylistView::new())
    }

    /// Adds a font file's bytes.
    pub fn add_font(&mut self, bytes: Vec<u8>) {
        self.0.add_font(bytes);
    }

    /// Adds the picture or poster named `name`. False if it can't be read.
    pub fn add_picture(&mut self, name: &str, bytes: &[u8]) -> bool {
        self.0.add_picture(name, bytes)
    }

    /// Adds the picture or poster named `name` decoded by the browser, as
    /// RGBA. False if it can't be used.
    pub fn give_picture(&mut self, name: &str, width: u32, height: u32, rgba: Vec<u8>) -> bool {
        self.0.give_picture(name, width, height, rgba)
    }

    /// The names of the pictures and posters slide `index` shows.
    pub fn pieces_of(&self, index: usize) -> Vec<String> {
        self.0.pieces_of(index)
    }

    /// Lets go of every picture and poster but those named `names`.
    pub fn keep_pictures(&mut self, names: Vec<String>) {
        self.0.keep_pictures(&names);
    }

    /// Shows the playlist in `bytes`. False, keeping the last one, if it
    /// can't be read.
    pub fn set_playlist(&mut self, bytes: &[u8], ccli_license: Option<u32>) -> bool {
        self.0.set_playlist(bytes, ccli_license)
    }

    /// How many slides it has, in running order.
    pub fn slide_count(&self) -> usize {
        self.0.slide_count()
    }

    /// The playlist as the Slides view lists it: dividers, decks' titles
    /// and slides, in order.
    pub fn outline(&self) -> Vec<OutlineEntry> {
        outline(self.0.presentation())
    }

    /// The width and height slide `index` is designed at; empty if there
    /// is no such slide.
    pub fn slide_size(&self, index: usize) -> Vec<u32> {
        self.0
            .slide_size(index)
            .map(|size| vec![size.width, size.height])
            .unwrap_or_default()
    }

    /// Slide `index` drawn into a `width` × `height` image, as RGBA for
    /// `ImageData`; `undefined` if there is no such slide.
    pub fn render(&mut self, index: usize, width: u32, height: u32) -> Option<Vec<u8>> {
        self.0.render(index, width, height)
    }
}
