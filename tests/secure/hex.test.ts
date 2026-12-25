import { test } from "node:test";
import assert from "node:assert/strict";
import { fromHex, toHex } from "../../ts/secure/hex";

test("bytes come back from their hex", () => {
  const bytes = new Uint8Array([0, 1, 15, 16, 171, 255]);
  assert.equal(toHex(bytes), "00010f10abff");
  assert.deepEqual(fromHex("00010F10abff"), bytes);
});

test("text that isn't whole hex bytes is refused", () => {
  assert.equal(fromHex("abc"), null);
  assert.equal(fromHex("zz"), null);
  assert.deepEqual(fromHex(""), new Uint8Array());
});
