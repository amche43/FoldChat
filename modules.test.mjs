import assert from "node:assert/strict";
import { createFoldChat, defaults } from "./outputs/foldchat.mjs";
import {
  core,
  folding,
  bookmarks,
  branching,
  navigation,
  floatingActions,
} from "./outputs/foldchat.mjs";
for (const key of ["core", ...Object.keys(defaults)]) {
  const filename = key === "floatingActions" ? "floating-actions" : key;
  const mod = await import("./outputs/modules/" + filename + ".mjs");
  assert.deepEqual(
    Object.keys(mod).sort(),
    Object.keys(createFoldChat()[key]).sort(),
  );
}
const flags = Object.keys(defaults);
for (let mask = 0; mask < 64; mask++) {
  const features = Object.fromEntries(
    flags.map((f, i) => [f, !!(mask & (1 << i))]),
  );
  const kit = createFoldChat({ features });
  assert.deepEqual(kit.features, features);
  for (const f of flags) assert.equal(Boolean(kit[f]), features[f]);
}
const rows = [
  ["q", "user", "why"],
  ["a", "assistant", "# Heading"],
  ["q2", "user", "when"],
  ["a2", "assistant", "~ literal"],
];
const entries = rows.map(([id, role, content], i) => ({
  id,
  role,
  content,
  turn: 1 + Math.floor(i / 2),
}));
const c = core.fromEntries("c", "Host", entries);
const snapshot = JSON.stringify(c);
assert.equal(core.toEntry(c.m[1]).content, "# Heading");
assert.throws(() => core.fromEntries("c", "Bad", entries.concat(entries[0])));
const p = { id: "p", c: "c", name: "one", fold: true, ids: [] };
const packs = folding.assign(c, [], p, ["a2", "a", "a"]);
assert.deepEqual(packs[0].ids, ["a", "a2"]);
assert.deepEqual(
  folding
    .project(c, packs)
    .filter((r) => r.p)
    .map((r) => [r.part, r.parts]),
  [
    [1, 2],
    [2, 2],
  ],
);
assert.throws(() => folding.assign(c, packs, { ...p, id: "z" }, ["a"]));
assert.throws(() => folding.assign(c, packs, p, ["foreign"]));
const moved = folding.assign(c, packs, { ...p, id: "z" }, ["a"], true);
assert.deepEqual(
  moved.map((x) => x.ids),
  [["a2"], ["a"]],
);
assert.equal(folding.remove(moved, "z", "a").length, 1);
assert.equal(folding.setFolded(packs, c.id, false)[0].fold, false);
assert.equal(packs[0].fold, true);
const mark = bookmarks.toggle(c, [], { id: "b", messageId: "a", turn: true });
assert.equal(mark.bookmark.m, "q");
assert.equal(
  bookmarks.toggle(c, mark.marks, { id: "b2", messageId: "q", turn: true })
    .marks.length,
  0,
);
const jump = navigation.locate([c], packs, mark.bookmark);
assert.deepEqual(jump.expand, ["p"]);
assert.equal(jump.matches.length, 2);
assert.equal(navigation.locate([], packs, mark.bookmark), null);
assert.equal(navigation.search([c], "heading", "a")[0].i, 2);
const child = branching.fork([c], packs[0]);
assert.equal(branching.tree([c, child]).children.get(c.id)[0], child);
assert.deepEqual(branching.siblings([c, child], p), [child]);
assert.throws(() => branching.tree([child, { ...c, parent: child.id }]));
assert.equal(JSON.stringify(c), snapshot);
const v = { top: 50, left: 0, right: 390, bottom: 700 };
const rail = floatingActions.createController();
const a = rail.open("a"),
  b = rail.open("b", 3);
assert.equal(rail.measure(a, undefined, v), null);
assert.equal(rail.current.id, "b");
assert.equal(rail.measure(b, { ...v, top: -100, bottom: 51 }, v).height, 1);
assert.equal(rail.measure(b, { ...v, top: -100, bottom: 50 }, v), null);
assert.equal(rail.measure(b, v, v), null);
assert.equal(rail.current, null);
assert.equal(floatingActions.swipe(-60, 1, 200), "left");
assert.equal(floatingActions.swipe(-60, 100, 100), null);
console.log(
  "V0.5 standalone ESM, 64 feature configurations, domain and rail PASS",
);
