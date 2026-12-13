import { chat, type Chat, type Pack } from "../core/index";
export function siblings(chats: readonly Chat[], pack: Pack) {
  return chats
    .filter((c) => c.parent === pack.c && c.sourcePack === pack.id)
    .sort((a, b) => b.time - a.time);
}
export function fork(chats: readonly Chat[], pack: Pack, name?: string): Chat {
  if (!chats.some((c) => c.id === pack.c)) throw Error("Missing parent");
  const branch = chat(
    name?.trim() || pack.name + " · 追问 " + (siblings(chats, pack).length + 1),
  );
  return {
    ...branch,
    parent: pack.c,
    sourcePack: pack.id,
    sourceTitle: pack.name,
    policy: pack.policy ? { ...pack.policy } : undefined,
  };
}
export function tree(chats: readonly Chat[]) {
  const sorted = [...chats].sort((a, b) => b.time - a.time);
  const index = new Map(sorted.map((c) => [c.id, c]));
  if (index.size !== chats.length) throw Error("Duplicate chat");
  const roots: Chat[] = [],
    children = new Map<string, Chat[]>(),
    done = new Set<string>();
  for (const c of sorted) {
    let node: Chat | undefined = c;
    const path = new Set<string>();
    while (node && !done.has(node.id)) {
      if (path.has(node.id)) throw Error("Cycle in chat tree");
      path.add(node.id);
      node = node.parent ? index.get(node.parent) : undefined;
    }
    for (const id of path) done.add(id);
    if (!c.parent || !index.has(c.parent)) {
      roots.push(c);
      continue;
    }
    if (!children.has(c.parent)) children.set(c.parent, []);
    children.get(c.parent)!.push(c);
  }
  return { roots, children };
}
