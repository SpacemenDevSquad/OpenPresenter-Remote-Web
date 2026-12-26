use super::outline;
use model::{Color, Item, Presentation, Slide, SlideLabel, SlideSize};

const SIZE: SlideSize = SlideSize::WIDESCREEN;

#[test]
fn it_lists_dividers_decks_and_slides_as_the_show_grid_does() {
    let verse = SlideLabel {
        name: "Verse 1".into(),
        color: Color::WHITE,
    };
    let mut slides = vec![Slide::blank(SIZE); 3];
    slides[0].label = Some(verse.clone());
    slides[1].label = Some(verse);
    slides[2].disabled = true;
    let presentation = Presentation {
        items: vec![
            Item::deck("Welcome", SIZE, vec![Slide::blank(SIZE)]),
            Item::divider("Worship", Color::WHITE),
            Item::deck("Amazing Grace", SIZE, slides),
        ],
    };
    let entries = outline(&presentation);
    let kinds: Vec<String> = entries.iter().map(|entry| entry.kind()).collect();
    assert_eq!(
        kinds,
        [
            "deck", "slide", "divider", "deck", "slide", "slide", "slide"
        ]
    );
    assert_eq!(entries[2].title(), "Worship");
    assert_eq!(entries[2].color(), "#FFFFFF");
    // Numbered in running order for going to, and in the deck for showing.
    let song: Vec<(usize, usize)> = entries[4..]
        .iter()
        .map(|entry| (entry.slide(), entry.number()))
        .collect();
    assert_eq!(song, [(1, 1), (2, 2), (3, 3)]);
    // The label shows only where its section starts; its color on each.
    assert_eq!(entries[4].label(), "Verse 1");
    assert_eq!(entries[5].label(), "");
    assert_eq!(entries[5].color(), "#FFFFFF");
    assert_eq!(entries[6].color(), "");
    assert!(entries[6].disabled());
}
