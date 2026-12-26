import { test } from "node:test";
import assert from "node:assert/strict";
import { DrawnSlides, nearbySlides } from "../../ts/slides/nearby";

test("the live slide comes first, then the next three, then the two before", () => {
  assert.deepEqual(nearbySlides(5, 20), [5, 6, 7, 8, 4, 3]);
});

test("nearby slides stop at the playlist's ends", () => {
  assert.deepEqual(nearbySlides(0, 20), [0, 1, 2, 3]);
  assert.deepEqual(nearbySlides(19, 20), [19, 18, 17]);
  assert.deepEqual(nearbySlides(0, 1), [0]);
});

test("drawings are found only at the width they were drawn", () => {
  const drawn = new DrawnSlides<string>();
  drawn.put(3, 800, "three");
  assert.equal(drawn.get(3, 800), "three");
  assert.equal(drawn.get(3, 1200), undefined);
  drawn.put(4, 1200, "four");
  assert.equal(drawn.get(3, 800), undefined, "another width starts again");
  assert.equal(drawn.get(4, 1200), "four");
});

test("only the slides asked for are kept", () => {
  const drawn = new DrawnSlides<string>();
  for (const slide of [1, 2, 3]) drawn.put(slide, 800, `slide ${slide}`);
  drawn.keepOnly([2, 3, 4]);
  assert.equal(drawn.get(1, 800), undefined);
  assert.equal(drawn.get(2, 800), "slide 2");
  drawn.clear();
  assert.equal(drawn.get(2, 800), undefined);
});
