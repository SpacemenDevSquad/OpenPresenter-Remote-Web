import { test } from "node:test";
import assert from "node:assert/strict";
import { Inbox } from "../../ts/remote/inbox";

test("a message already waiting comes in a new task, so the page can draw between messages", async () => {
  const inbox = new Inbox();
  inbox.push("first");
  let handed: unknown = null;
  void inbox.next().then((item) => (handed = item));
  for (let turn = 0; turn < 10; turn++) await Promise.resolve();
  assert.equal(handed, null, "not before the current task ends");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(handed, "first");
});

test("messages come in the order they arrived", async () => {
  const inbox = new Inbox();
  inbox.push("first");
  inbox.push("second");
  assert.equal(await inbox.next(), "first");
  const later = inbox.next();
  inbox.push("third");
  assert.equal(await later, "second");
  assert.equal(await inbox.next(), "third");
});
