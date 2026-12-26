import { test } from "node:test";
import assert from "node:assert/strict";
import { keptName } from "../../ts/slides/arriving";

test("the playlist's own data is kept under the offered playlist's id", () => {
  assert.equal(keptName("playlist", "abc"), "playlist/abc");
  assert.equal(keptName("playlist", null), null, "nothing offered");
});

test("pictures and fonts are kept under the names they came with", () => {
  assert.equal(keptName("image/1", "abc"), "image/1");
  assert.equal(keptName("font/2", null), "font/2");
});
