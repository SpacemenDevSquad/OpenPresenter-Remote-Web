import { test } from "node:test";
import assert from "node:assert/strict";
import { Channel } from "../../ts/secure/channel";

const keyA = new Uint8Array(32).fill(1);
const keyB = new Uint8Array(32).fill(2);
const decoded = (bytes: Uint8Array | null): unknown =>
  bytes === null ? null : JSON.parse(new TextDecoder().decode(bytes));

test("messages open in the order they were sealed", () => {
  const device = new Channel(keyA, keyB);
  const server = new Channel(keyB, keyA);
  const first = device.seal({ type: "next" });
  const second = device.seal({ type: "previous" });
  assert.deepEqual(decoded(server.open(first)), { type: "next" });
  assert.deepEqual(decoded(server.open(second)), { type: "previous" });
});

test("a replayed, reordered or changed message fails to open", () => {
  const device = new Channel(keyA, keyB);
  const server = new Channel(keyB, keyA);
  const first = device.seal({ n: 1 });
  const second = device.seal({ n: 2 });
  assert.equal(server.open(second), null);
  assert.ok(server.open(first));
  assert.equal(server.open(first), null);
  const changed = second.slice();
  changed[0] ^= 1;
  assert.equal(server.open(changed), null);
});
