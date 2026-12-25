import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanName, guessDeviceName } from "../../ts/remote/device_name";

test("names lose hidden characters and extra spaces and stop at 20 characters", () => {
  assert.equal(cleanName("  Front\u202E   row\u200B  "), "Front row");
  assert.equal(cleanName("\u0000\u200B"), "");
  assert.equal(cleanName("😀".repeat(25)), "😀".repeat(20));
});

test("the guess names the device and the browser", () => {
  const iPhoneChrome =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/120.0 Mobile Safari/604.1";
  assert.equal(guessDeviceName(iPhoneChrome, 5), "iPhone · Chrome");
  const iPadSafari = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/17.0 Safari/605.1.15";
  assert.equal(guessDeviceName(iPadSafari, 5), "iPad · Safari");
  assert.equal(guessDeviceName(iPadSafari, 0), "Mac · Safari");
  assert.equal(guessDeviceName("curl/8", 0), "Remote");
});
