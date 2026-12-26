import { test } from "node:test";
import assert from "node:assert/strict";
import { dragged, pillTransform, settle } from "../../ts/screens/pages";

test("the pill rests under each tab at its own size", () => {
  assert.equal(pillTransform(0, false), "translateX(0.00%) scale(1.000, 1.000)");
  assert.equal(pillTransform(1, false), "translateX(100.00%) scale(1.000, 1.000)");
  assert.equal(pillTransform(2, false), "translateX(200.00%) scale(1.000, 1.000)");
});

test("halfway between two tabs, the pill stretches like liquid, unless motion is reduced", () => {
  assert.equal(pillTransform(0.5, false), "translateX(50.00%) scale(1.250, 0.920)");
  assert.equal(pillTransform(1.5, false), "translateX(150.00%) scale(1.250, 0.920)");
  assert.equal(pillTransform(0.5, true), "translateX(50.00%) scale(1.000, 1.000)");
});

test("a drag past either end keeps the pill under a tab", () => {
  assert.equal(pillTransform(-0.2, false), pillTransform(0, false));
  assert.equal(pillTransform(2.3, false), pillTransform(2, false));
});

test("dragged past either end, the views give only a third as much", () => {
  assert.equal(dragged(1.4), 1.4);
  assert.ok(Math.abs(dragged(-0.6) + 0.2) < 1e-9);
  assert.ok(Math.abs(dragged(2.6) - 2.2) < 1e-9);
});

test("a slow swipe lands on the nearer view", () => {
  assert.equal(settle(1, -0.4, 0), 1);
  assert.equal(settle(1, -0.6, 0), 0);
  assert.equal(settle(1, 0.7, 0.1), 2);
});

test("a flick turns one view however short it was", () => {
  assert.equal(settle(1, -0.1, -0.8), 0);
  assert.equal(settle(1, 0.1, 0.8), 2);
  assert.equal(settle(0, 0.1, 3), 1);
});

test("a swipe never goes past the end views", () => {
  assert.equal(settle(0, -0.9, -2), 0);
  assert.equal(settle(2, 0.9, 2), 2);
});

test("a flick back against the drag lands on the nearer view", () => {
  assert.equal(settle(1, -0.3, 0.8), 1);
});
