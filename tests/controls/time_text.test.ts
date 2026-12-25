import { test } from "node:test";
import assert from "node:assert/strict";
import { timeText } from "../../ts/controls/time_text";

test("time left rounds up to the second", () => {
  assert.equal(timeText(299_001), "5:00");
  assert.equal(timeText(299_000), "4:59");
  assert.equal(timeText(3_723_000), "1:02:03");
});

test("overtime shows a minus only from a whole second over", () => {
  assert.equal(timeText(0), "0:00");
  assert.equal(timeText(-999), "0:00");
  assert.equal(timeText(-12_500), "-0:12");
});
