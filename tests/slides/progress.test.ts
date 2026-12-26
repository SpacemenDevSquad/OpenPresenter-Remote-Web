import { test } from "node:test";
import assert from "node:assert/strict";
import { progressDetails, progressFraction } from "../../ts/slides/progress";

test("the details name the playlist and how much has arrived", () => {
  assert.equal(
    progressDetails("Sunday.opp", 12_400_000, 48_049_999),
    "Downloading Sunday.opp\nDownloaded: 12.4 of 48.0 MB",
  );
});

test("the bar fills with what has arrived, and is full when nothing was missing", () => {
  assert.equal(progressFraction(0, 200), 0);
  assert.equal(progressFraction(50, 200), 0.25);
  assert.equal(progressFraction(300, 200), 1);
  assert.equal(progressFraction(0, 0), 1);
});
