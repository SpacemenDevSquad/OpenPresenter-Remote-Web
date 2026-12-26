import { test } from "node:test";
import assert from "node:assert/strict";
import { fittedSize } from "../../ts/slides/decoding";

test("a photo is shrunk to fit the drawing, keeping its shape", () => {
  assert.deepEqual(fittedSize(4000, 3000, 1170), { width: 1170, height: 878 });
  assert.deepEqual(fittedSize(3000, 4000, 1170), { width: 878, height: 1170 });
});

test("a picture smaller than the drawing isn't enlarged", () => {
  assert.deepEqual(fittedSize(640, 480, 1170), { width: 640, height: 480 });
});
