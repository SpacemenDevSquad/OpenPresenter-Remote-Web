import { test } from "node:test";
import assert from "node:assert/strict";
import { drawOrder, textOn } from "../../ts/slides/grid";

test("small slides are drawn from the live one on, then those before", () => {
  assert.deepEqual(drawOrder(5, 2), [2, 3, 4, 0, 1]);
  assert.deepEqual(drawOrder(3, null), [0, 1, 2]);
  // A live slide the playlist doesn't have (added since it was saved).
  assert.deepEqual(drawOrder(2, 7), [0, 1]);
  assert.deepEqual(drawOrder(0, 0), []);
});

test("a divider's text is whichever of black and white reads on its color", () => {
  assert.equal(textOn("#FFFFFF"), "#000");
  assert.equal(textOn("#F5D90A"), "#000");
  assert.equal(textOn("#1E2A78"), "#fff");
  assert.equal(textOn("#8B5CF6"), "#fff");
});
