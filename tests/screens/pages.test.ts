import { test } from "node:test";
import assert from "node:assert/strict";
import { pillTransform } from "../../ts/screens/pages";

test("the pill rests under each tab at its own size", () => {
  assert.equal(pillTransform(0, false), "translateX(0.00%) scale(1.000, 1.000)");
  assert.equal(pillTransform(1, false), "translateX(100.00%) scale(1.000, 1.000)");
});

test("halfway, the pill stretches like liquid, unless motion is reduced", () => {
  assert.equal(pillTransform(0.5, false), "translateX(50.00%) scale(1.250, 0.920)");
  assert.equal(pillTransform(0.5, true), "translateX(50.00%) scale(1.000, 1.000)");
});

test("an overscroll past either end keeps the pill under a tab", () => {
  assert.equal(pillTransform(-0.2, false), pillTransform(0, false));
  assert.equal(pillTransform(1.3, false), pillTransform(1, false));
});
