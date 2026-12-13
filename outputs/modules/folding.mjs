// packages/core/index.ts
function indexMessages(c) {
  const result = /* @__PURE__ */ new Map();
  for (const x of c.m) {
    if (!x.id || result.has(x.id)) throw Error("Duplicate or empty message ID");
    result.set(x.id, x);
  }
  return result;
}

// packages/folding/index.ts
function project(c, packs) {
  const index = indexMessages(c), members = /* @__PURE__ */ new Map(), counts = /* @__PURE__ */ new Map();
  for (const p of packs) {
    if (p.c !== c.id) continue;
    if (counts.has(p.id) || !p.ids.length)
      throw Error("Duplicate or empty pack");
    counts.set(p.id, 0);
    for (const id of p.ids) {
      if (members.has(id) || !index.has(id))
        throw Error("Invalid pack membership");
      members.set(id, p);
    }
  }
  const rows = [];
  for (const x of c.m) {
    const p = members.get(x.id), last = rows.at(-1);
    if (p && last?.p === p) {
      last.m.push(x);
      continue;
    }
    const part = p ? counts.get(p.id) + 1 : 1;
    if (p) counts.set(p.id, part);
    rows.push({ p, m: [x], part, parts: 1 });
  }
  for (const row of rows) if (row.p) row.parts = counts.get(row.p.id);
  return rows;
}
function assign(c, packs, target, ids, move = false) {
  const byId = indexMessages(c), add = new Set(ids), existing = packs.find((p) => p.id === target.id);
  if (!target.id || !target.name.trim() || target.c !== c.id || existing && existing.c !== c.id || !add.size)
    throw Error("Invalid target");
  for (const id of add)
    if (!byId.has(id) || byId.get(id)?.pending) throw Error("Invalid message");
  const members = /* @__PURE__ */ new Set([...existing?.ids ?? [], ...add]);
  const result = [];
  for (const p of packs) {
    if (p.id === target.id) continue;
    if (p.c !== c.id || !p.ids.some((id) => add.has(id))) {
      result.push(p);
      continue;
    }
    if (!move) throw Error("Explicit move required");
    const rest = p.ids.filter((id) => !add.has(id));
    if (rest.length) result.push({ ...p, ids: rest });
  }
  result.push({
    ...existing ?? target,
    ids: c.m.filter((x) => members.has(x.id)).map((x) => x.id)
  });
  project(c, result);
  return result;
}
function remove(packs, packId, messageId) {
  return packs.flatMap((p) => {
    if (p.id !== packId) return [p];
    const ids = messageId ? p.ids.filter((id) => id !== messageId) : [];
    return ids.length ? [{ ...p, ids }] : [];
  });
}
function setFolded(packs, chatId, fold, packId) {
  return packs.map(
    (p) => p.c === chatId && (!packId || p.id === packId) ? { ...p, fold } : p
  );
}
export {
  assign,
  project,
  remove,
  setFolded
};
