import { indexMessages, type Chat, type Pack, type Msg } from "../core/index";
export type Segment = { p?: Pack; m: Msg[]; part: number; parts: number };
export function project(c: Chat, packs: readonly Pack[]): Segment[] {
  const index = indexMessages(c),
    members = new Map<string, Pack>(),
    counts = new Map<string, number>();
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
  const rows: Segment[] = [];
  for (const x of c.m) {
    const p = members.get(x.id),
      last = rows.at(-1);
    if (p && last?.p === p) {
      last.m.push(x);
      continue;
    }
    const part = p ? counts.get(p.id)! + 1 : 1;
    if (p) counts.set(p.id, part);
    rows.push({ p, m: [x], part, parts: 1 });
  }
  for (const row of rows) if (row.p) row.parts = counts.get(row.p.id)!;
  return rows;
}
export function assign(
  c: Chat,
  packs: readonly Pack[],
  target: Pack,
  ids: readonly string[],
  move = false,
): Pack[] {
  const byId = indexMessages(c),
    add = new Set(ids),
    existing = packs.find((p) => p.id === target.id);
  if (
    !target.id ||
    !target.name.trim() ||
    target.c !== c.id ||
    (existing && existing.c !== c.id) ||
    !add.size
  )
    throw Error("Invalid target");
  for (const id of add)
    if (!byId.has(id) || byId.get(id)?.pending) throw Error("Invalid message");
  const members = new Set([...(existing?.ids ?? []), ...add]);
  const result: Pack[] = [];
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
    ...(existing ?? target),
    ids: c.m.filter((x) => members.has(x.id)).map((x) => x.id),
  });
  project(c, result);
  return result;
}
export function remove(
  packs: readonly Pack[],
  packId: string,
  messageId?: string,
) {
  return packs.flatMap((p) => {
    if (p.id !== packId) return [p];
    const ids = messageId ? p.ids.filter((id) => id !== messageId) : [];
    return ids.length ? [{ ...p, ids }] : [];
  });
}
export function setFolded(
  packs: readonly Pack[],
  chatId: string,
  fold: boolean,
  packId?: string,
) {
  return packs.map((p) =>
    p.c === chatId && (!packId || p.id === packId) ? { ...p, fold } : p,
  );
}
