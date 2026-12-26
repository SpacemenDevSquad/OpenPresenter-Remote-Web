import { test } from "node:test";
import assert from "node:assert/strict";
import type { Offer } from "../../ts/slides/messages";
import { SAVE_TEXT, shownFor } from "../../ts/slides/showing";

const offer: Offer = {
  id: "abc",
  name: "Sunday.opp",
  fingerprint: "f",
  ccliLicense: undefined,
  pieces: [],
};

test("nothing open, or never saved, is said in words", () => {
  const live = { playlist: null, slide: null };
  assert.deepEqual(shownFor("nothing", live, null), {
    kind: "message",
    text: "No playlist open",
    cross: false,
  });
  assert.deepEqual(shownFor("unsaved", live, 4), { kind: "message", text: SAVE_TEXT, cross: false });
});

test("what shows stays while the playlist is read", () => {
  assert.deepEqual(shownFor(offer, { playlist: "abc", slide: 0 }, null), { kind: "waiting" });
});

test("the live slide shows at its number", () => {
  assert.deepEqual(shownFor(offer, { playlist: "abc", slide: 15 }, 16), {
    kind: "slide",
    slide: 15,
  });
});

test("a slide added since the last save is crossed out and asks for a save", () => {
  assert.deepEqual(shownFor(offer, { playlist: "abc", slide: 16 }, 16), {
    kind: "message",
    text: SAVE_TEXT,
    cross: true,
  });
});

test("no live slide, or one from another playlist, is blank", () => {
  assert.deepEqual(shownFor(offer, { playlist: "abc", slide: null }, 16), { kind: "blank" });
  assert.deepEqual(shownFor(offer, { playlist: "old", slide: 2 }, 16), { kind: "blank" });
});
