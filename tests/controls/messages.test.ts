import { test } from "node:test";
import assert from "node:assert/strict";
import { pictureAddress, readMacros, readTimers } from "../../ts/controls/messages";

test("macros without a whole-number id are left out", () => {
  const macros = readMacros({
    macros: [{ id: 1, name: "Start", running: true }, { id: 1.5 }, null, "x"],
  });
  assert.deepEqual(macros, [{ id: 1, name: "Start", symbol: "", running: true }]);
  assert.deepEqual(readMacros({ macros: "none" }), []);
});

test("a timer keeps only fields of the right kind", () => {
  assert.deepEqual(readTimers({ timers: [{ id: 2, left: "soon", keeps_counting: true }] }), [
    { id: 2, name: "", running: false, left: null, until: null, keepsCounting: true },
  ]);
});

test("a picture is used only when it is plain base64", () => {
  assert.equal(pictureAddress("QUJD"), "data:image/jpeg;base64,QUJD");
  assert.equal(pictureAddress("QUJD\"><script>"), null);
  assert.equal(pictureAddress(3), null);
});
