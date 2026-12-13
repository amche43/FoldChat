// packages/core/index.ts
var uid = () => crypto.randomUUID?.() ?? Array.from(
  crypto.getRandomValues(new Uint8Array(16)),
  (n) => n.toString(16).padStart(2, "0")
).join("");
var make = (t, q, ...b) => ({
  id: uid(),
  t,
  q,
  b
});
var chat = (name) => ({
  id: uid(),
  name,
  m: [],
  draft: "",
  time: Date.now()
});
function toEntry(m) {
  return {
    id: m.id,
    role: m.q ? "user" : "assistant",
    turn: m.t,
    content: m.b.map((b) => m.q || m.literal ? b : b.replace(/^[#~]/, "")).join("\n\n"),
    status: m.pending ? "pending" : m.stopped ? "stopped" : "complete"
  };
}
function fromEntries(id, name, entries) {
  if (typeof id !== "string" || !id.trim() || typeof name !== "string")
    throw Error("Invalid chat");
  const ids = /* @__PURE__ */ new Set();
  const m = entries.map((e) => {
    if (typeof e.id !== "string" || !e.id.trim() || e.id === id || e.role !== "user" && e.role !== "assistant" || typeof e.content !== "string" || e.status !== void 0 && !["complete", "pending", "stopped"].includes(e.status) || ids.has(e.id) || typeof e.turn !== "number" || !Number.isSafeInteger(e.turn) || e.turn < 1)
      throw Error("Invalid entry (id, turn, role, content or status)");
    ids.add(e.id);
    return {
      id: e.id,
      t: e.turn,
      q: e.role === "user",
      b: [e.content],
      pending: e.status === "pending",
      stopped: e.status === "stopped",
      literal: true
    };
  });
  return { id, name, m, draft: "", time: 0 };
}
function indexMessages(c) {
  const result = /* @__PURE__ */ new Map();
  for (const x of c.m) {
    if (!x.id || result.has(x.id)) throw Error("Duplicate or empty message ID");
    result.set(x.id, x);
  }
  return result;
}
export {
  chat,
  fromEntries,
  indexMessages,
  make,
  toEntry,
  uid
};
