// packages/core/index.ts
var uid = () => crypto.randomUUID?.() ?? Array.from(
  crypto.getRandomValues(new Uint8Array(16)),
  (n) => n.toString(16).padStart(2, "0")
).join("");
var chat = (name) => ({
  id: uid(),
  name,
  m: [],
  draft: "",
  time: Date.now()
});

// packages/branching/index.ts
function siblings(chats, pack) {
  return chats.filter((c) => c.parent === pack.c && c.sourcePack === pack.id).sort((a, b) => b.time - a.time);
}
function fork(chats, pack, name) {
  if (!chats.some((c) => c.id === pack.c)) throw Error("Missing parent");
  const branch = chat(
    name?.trim() || pack.name + " \xB7 \u8FFD\u95EE " + (siblings(chats, pack).length + 1)
  );
  return {
    ...branch,
    parent: pack.c,
    sourcePack: pack.id,
    sourceTitle: pack.name,
    policy: pack.policy ? { ...pack.policy } : void 0
  };
}
function tree(chats) {
  const sorted = [...chats].sort((a, b) => b.time - a.time);
  const index = new Map(sorted.map((c) => [c.id, c]));
  if (index.size !== chats.length) throw Error("Duplicate chat");
  const roots = [], children = /* @__PURE__ */ new Map(), done = /* @__PURE__ */ new Set();
  for (const c of sorted) {
    let node = c;
    const path = /* @__PURE__ */ new Set();
    while (node && !done.has(node.id)) {
      if (path.has(node.id)) throw Error("Cycle in chat tree");
      path.add(node.id);
      node = node.parent ? index.get(node.parent) : void 0;
    }
    for (const id of path) done.add(id);
    if (!c.parent || !index.has(c.parent)) {
      roots.push(c);
      continue;
    }
    if (!children.has(c.parent)) children.set(c.parent, []);
    children.get(c.parent).push(c);
  }
  return { roots, children };
}
export {
  fork,
  siblings,
  tree
};
