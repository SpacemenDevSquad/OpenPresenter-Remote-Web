//! The playlist as the Slides view lists it, as OpenPresenter's Show grid
//! does: dividers, each deck's title, and its slides with their numbers
//! and labels.

use model::{ItemKind, Presentation, Slide};
use wasm_bindgen::prelude::wasm_bindgen;

/// One line of the outline: a divider, a deck's title, or a slide.
#[wasm_bindgen]
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OutlineEntry {
    kind: &'static str,
    title: String,
    color: String,
    slide: usize,
    number: usize,
    disabled: bool,
    label: String,
}

#[wasm_bindgen]
impl OutlineEntry {
    /// `divider`, `deck` or `slide`.
    #[wasm_bindgen(getter)]
    pub fn kind(&self) -> String {
        self.kind.to_string()
    }

    /// A divider's or deck's title.
    #[wasm_bindgen(getter)]
    pub fn title(&self) -> String {
        self.title.clone()
    }

    /// A divider's bar color, or a slide's label color, as `#RRGGBB`;
    /// empty for none.
    #[wasm_bindgen(getter)]
    pub fn color(&self) -> String {
        self.color.clone()
    }

    /// A slide's number in running order, from 0, as the renderer and
    /// OpenPresenter count.
    #[wasm_bindgen(getter)]
    pub fn slide(&self) -> usize {
        self.slide
    }

    /// A slide's number in its deck, from 1, as its card shows.
    #[wasm_bindgen(getter)]
    pub fn number(&self) -> usize {
        self.number
    }

    /// A slide turned off: shown dimmed, and skipped by Previous and Next.
    #[wasm_bindgen(getter)]
    pub fn disabled(&self) -> bool {
        self.disabled
    }

    /// The label's text on the first slide of a labeled section; empty on
    /// the others.
    #[wasm_bindgen(getter)]
    pub fn label(&self) -> String {
        self.label.clone()
    }
}

impl OutlineEntry {
    fn heading(kind: &'static str, title: &str, color: String) -> Self {
        Self {
            kind,
            title: title.to_string(),
            color,
            slide: 0,
            number: 0,
            disabled: false,
            label: String::new(),
        }
    }
}

/// `presentation` as the Slides view lists it.
pub fn outline(presentation: &Presentation) -> Vec<OutlineEntry> {
    let mut entries = Vec::new();
    let mut slide_index = 0;
    for item in &presentation.items {
        match item.kind {
            ItemKind::Divider { color } => {
                entries.push(OutlineEntry::heading(
                    "divider",
                    &item.title,
                    color.to_hex(),
                ));
            }
            ItemKind::Deck => {
                entries.push(OutlineEntry::heading("deck", &item.title, String::new()));
                let mut previous: Option<&Slide> = None;
                for (position, slide) in item.slides.iter().enumerate() {
                    let starts_section = slide.label.is_some()
                        && previous.is_none_or(|before| before.label != slide.label);
                    entries.push(OutlineEntry {
                        kind: "slide",
                        title: String::new(),
                        color: slide
                            .label
                            .as_ref()
                            .map(|label| label.color.to_hex())
                            .unwrap_or_default(),
                        slide: slide_index,
                        number: position + 1,
                        disabled: slide.disabled,
                        label: match &slide.label {
                            Some(label) if starts_section => label.name.clone(),
                            _ => String::new(),
                        },
                    });
                    previous = Some(slide);
                    slide_index += 1;
                }
            }
        }
    }
    entries
}

#[cfg(test)]
#[path = "../tests/unit/outline.rs"]
mod tests;
