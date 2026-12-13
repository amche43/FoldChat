import assert from "node:assert/strict";
import { core, createSession } from "foldchat-sdk";
for (const n of [
  "core",
  "session",
  "context",
  "dom",
  "folding",
  "bookmarks",
  "floating-actions",
  "branching",
  "navigation",
])
  await import("foldchat-sdk/" + n);
const row = {
  id: "a",
  turn: 1,
  role: "assistant",
  content: "",
  status: "pending",
};
const initial = core.fromEntries("root", "One", [row]);
for (const change of [
  { id: 2 },
  { id: "root" },
  { id: " " },
  { status: "unknown" },
  { role: "other" },
  { content: 1 },
  { turn: 0 },
])
  assert.throws(() => core.fromEntries("root", "One", [{ ...row, ...change }]));
assert.throws(() => createSession({ initial, persist: async () => {} }));
const thenable = createSession({
  initial,
  persist() {
    return Promise.reject(Error("later"));
  },
});
assert.throws(() => thenable.updateMessage("root", "a", "lost", "complete"));
assert.deepEqual(thenable.context().sourceIds, []);
let reject = false;
const s = createSession({
  initial,
  persist() {
    if (reject) throw Error("storage");
  },
  onListenerError() {
    throw Error("reporter");
  },
});
const log = [];
s.subscribe(() => {
  throw Error("listener");
});
s.subscribe((e) => log.push(e));
assert.throws(() => s.setPolicy({ mode: "custom" }));
assert.throws(() => s.addChat(initial));
s.addChat(core.fromEntries("next", "Next", []));
s.open("next");
s.updateMessage("root", "a", "a partial");
assert.deepEqual(log.at(-1), {
  type: "update",
  current: "next",
  chatId: "root",
});
assert.throws(() => s.updateMessage("next", "a", "wrong"));
assert.throws(() => s.append([row], "missing"));
assert.throws(() => s.append([row], "next"));
const snapshot = s.snapshot();
const count = log.length;
reject = true;
assert.throws(
  () => s.updateMessage("root", "a", "lost", "complete"),
  /storage/,
);
assert.deepEqual(s.snapshot(), snapshot);
assert.equal(log.length, count);
reject = false;
s.updateMessage("root", "a", "stopped", "stopped");
assert.throws(() => s.updateMessage("root", "a", "late", "complete"));
assert.equal(s.rows().length, 0);
s.open("root");
assert.deepEqual(s.context().sourceIds, []);
s.append([{ ...row, id: "b" }], "root");
s.updateMessage("root", "b", "new", "complete");
assert.deepEqual(s.context().sourceIds, ["b"]);
const bad = s.snapshot();
bad.chats[0].m[0].t = 0;
assert.throws(() => createSession({ initial: bad }));
const pack = s.group("P", ["b"]);
const child = s.branch(pack);
s.open("root");
s.unpack(pack);
s.open(child);
assert.deepEqual(s.context().warnings, ["missing-pack"]);
console.log(
  "SDK subpaths, validation, background replies, termination, rollback, listener isolation and context PASS",
);
s.open("root");
assert.deepEqual(s.rows(1, 1), s.rows().slice(1, 2));
assert.throws(() => s.rows(-1));
assert.throws(() => s.rows(0, 1.1));
const windowRows = s.rows(0, 1);
windowRows[0].m[0].b[0] = "changed";
assert.notEqual(s.rows()[0].m[0].b[0], "changed");
