import { test } from "node:test";
import assert from "node:assert/strict";
import { readPiece } from "../../ts/remote/link";

test("a piece gives its name and where its bytes start", () => {
  const plain = new Uint8Array([0, 0, 6, ...new TextEncoder().encode("font/9"), 1, 2]);
  assert.deepEqual(readPiece(plain), { name: "font/9", offset: 9 });
  assert.deepEqual([...plain.subarray(9)], [1, 2]);
});

test("JSON, and a piece whose name runs past its end, aren't pieces", () => {
  assert.equal(readPiece(new TextEncoder().encode('{"type":"live"}')), null);
  assert.equal(readPiece(new Uint8Array([0, 0, 9, 102])), null);
});
