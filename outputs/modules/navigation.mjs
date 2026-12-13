// packages/navigation/index.ts
function locate(chats, packs, target) {
  const chat = chats.find((c) => c.id === target.c), message = chat?.m.find((m) => m.id === target.m);
  if (!chat || !message) return null;
  const matches = target.turn ? chat.m.filter((m) => m.t === message.t) : [message];
  const ids = new Set(matches.map((m) => m.id));
  const expand = packs.filter((p) => p.c === chat.id && p.fold && p.ids.some((id) => ids.has(id))).map((p) => p.id);
  const block = Number.isInteger(target.k) && target.k >= 0 && target.k < message.b.length ? target.k : 0;
  return { chat, message, block, matches, expand };
}
function search(chats, term, role = "both") {
  const hits = [];
  const key = term.trim().toLowerCase();
  if (key)
    for (const c of chats)
      for (const m of c.m) {
        if (m.pending || role === "q" && !m.q || role === "a" && m.q)
          continue;
        m.b.forEach((block, k) => {
          const b = m.q || m.literal ? block : block.replace(/^[#~]/, "");
          const i = b.toLowerCase().indexOf(key);
          if (i >= 0) hits.push({ c, m, k, b, i });
        });
      }
  return hits;
}
export {
  locate,
  search
};
