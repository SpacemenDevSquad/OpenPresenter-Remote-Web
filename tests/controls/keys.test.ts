import { test } from "node:test";
import assert from "node:assert/strict";
import { keyDirection } from "../../ts/controls/keys";

test("the arrows, Space and a clicker's Page keys move between slides", () => {
  for (const key of ["ArrowRight", "ArrowDown", "PageDown", " "]) {
    assert.equal(keyDirection(key), "next", key);
  }
  for (const key of ["ArrowLeft", "ArrowUp", "PageUp"]) {
    assert.equal(keyDirection(key), "previous", key);
  }
});

test("other keys don't move", () => {
  for (const key of ["Enter", "a", "Escape", "Home", "Tab"]) {
    assert.equal(keyDirection(key), null, key);
  }
});
