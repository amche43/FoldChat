// packages/core/index.ts
function toEntry(m) {
  return {
    id: m.id,
    role: m.q ? "user" : "assistant",
    turn: m.t,
    content: m.b.map((b) => m.q || m.literal ? b : b.replace(/^[#~]/, "")).join("\n\n"),
    status: m.pending ? "pending" : m.stopped ? "stopped" : "complete"
  };
}

// packages/bookmarks/index.ts
function toggle(c, marks, input) {
  const turn = !!input.turn, hit = c.m.find((x) => x.id === input.messageId);
  const target = turn ? c.m.find((x) => x.q && x.t === hit?.t) : hit;
  if (!hit || !target || hit.pending)
    throw Error("Bookmark target unavailable");
  const existing = marks.find(
    (b) => b.c === c.id && b.m === target.id && b.turn === turn
  );
  if (existing)
    return {
      marks: marks.filter((b) => b !== existing),
      added: false,
      bookmark: existing
    };
  const k = turn ? 0 : input.block ?? 0;
  if (!Number.isInteger(k) || k < 0 || k >= target.b.length || !input.id || marks.some((b) => b.id === input.id))
    throw Error("Invalid bookmark");
  const bookmark = {
    id: input.id,
    c: c.id,
    m: target.id,
    k,
    turn,
    name: input.name?.trim() || toEntry(target).content.slice(0, 20) || "\u4E66\u7B7E"
  };
  return { marks: [bookmark, ...marks], added: true, bookmark };
}
export {
  toggle
};
