import { test } from "node:test";
import assert from "node:assert/strict";
import { Turns, type Outcome } from "../../ts/slides/turns";

test("turns run in order, and one that fails doesn't stop the next", async () => {
  const turns = new Turns();
  const heard: Outcome<string>[] = [];
  const done = (outcome: Outcome<string>) => heard.push(outcome);
  turns.take(async () => "first", done);
  turns.take(async () => {
    throw new Error("unreachable");
  }, done);
  await new Promise<void>((resolve) => turns.take(async () => "third", (outcome) => {
    done(outcome);
    resolve();
  }));
  assert.equal(heard.length, 3, "every turn is answered");
  assert.deepEqual(heard[0], { value: "first" });
  assert.ok("error" in heard[1]);
  assert.deepEqual(heard[2], { value: "third" });
});
