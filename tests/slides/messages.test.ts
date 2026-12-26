import { test } from "node:test";
import assert from "node:assert/strict";
import { readLive, readOffer, sameLive } from "../../ts/slides/messages";

const saved = {
  type: "playlist",
  playlist: {
    id: "abc",
    name: "Sunday.opp",
    fingerprint: "f1",
    size: 120,
    ccli_license: 42,
    items: [
      { name: "picture/1", size: 10 },
      { name: "font/2", size: -1 },
      { size: 5 },
    ],
  },
};

test("a saved playlist is offered with its own data first and bad pieces left out", () => {
  assert.deepEqual(readOffer(saved), {
    id: "abc",
    name: "Sunday.opp",
    fingerprint: "f1",
    ccliLicense: 42,
    pieces: [
      { name: "playlist/abc", size: 120 },
      { name: "picture/1", size: 10 },
    ],
  });
});

test("no playlist is unsaved only when OpenPresenter says so", () => {
  assert.equal(readOffer({ type: "playlist", playlist: null, unsaved: true }), "unsaved");
  assert.equal(readOffer({ type: "playlist", playlist: null }), "nothing");
  assert.equal(readOffer({ type: "playlist", playlist: null, unsaved: "yes" }), "nothing");
});

test("a malformed offer or another message is not an offer", () => {
  assert.equal(readOffer({ type: "live" }), undefined);
  assert.equal(readOffer({ type: "playlist", playlist: { id: "abc" } }), undefined);
  assert.equal(readOffer({ type: "playlist", playlist: { ...saved.playlist, size: 1.5 } }), undefined);
});

test("the live slide keeps only what it can use", () => {
  assert.deepEqual(readLive({ type: "live", playlist: "abc", slide: 3 }), {
    playlist: "abc",
    slide: 3,
  });
  assert.deepEqual(readLive({ type: "live", playlist: 7, slide: -1 }), {
    playlist: null,
    slide: null,
  });
  assert.equal(readLive({ type: "playlist" }), null);
});

test("live slides are the same only when playlist and slide match", () => {
  assert.ok(sameLive({ playlist: "a", slide: 1 }, { playlist: "a", slide: 1 }));
  assert.ok(!sameLive({ playlist: "a", slide: 1 }, { playlist: "a", slide: 2 }));
  assert.ok(!sameLive({ playlist: "a", slide: 1 }, { playlist: "b", slide: 1 }));
});
