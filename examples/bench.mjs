import { core, createSession } from "../outputs/foldchat.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const results = [];
for (const n of [1000, 10000]) {
  const s = createSession({
    initial: core.fromEntries(
      "main",
      "Demo",
      Array.from({ length: n }, (_, i) => ({
        id: "m" + i,
        role: i % 2 ? "assistant" : "user",
        turn: 1 + Math.floor(i / 2),
        content: (i === n - 1 ? "needle" : "example") + " text ".repeat(10),
      })),
    ),
  });
  const id = "m" + (n - 1),
    p = s.group("Topic", ["m0", id], { fold: true });
  for (const [name, fn] of Object.entries({
    fold: () => {
      s.fold(p);
      s.rows();
    },
    window60: () => {
      s.fold(p);
      assert.equal(s.rows(0, 60).length, 60);
    },
    search: () => assert.equal(s.find("needle").length, 1),
    resolve: () => assert.equal(s.resolve("main", id).messageId, id),
    context: () => assert.equal(s.context().messages.length, n),
  })) {
    const times = [];
    for (let i = 0; i < 35; i++) {
      const start = performance.now();
      fn();
      if (i >= 5) times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    results.push({
      n,
      name,
      median: +((times[14] + times[15]) / 2).toFixed(3),
      p95: +times[28].toFixed(3),
    });
  }
}
console.table(results);
fs.writeFileSync(
  "outputs/Bench.json",
  JSON.stringify({ node: process.version, results }, null, 2),
);
