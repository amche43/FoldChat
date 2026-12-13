import { toEntry, type Chat, type Mark } from "../core/index";
export function toggle(
  c: Chat,
  marks: readonly Mark[],
  input: {
    id: string;
    messageId: string;
    turn?: boolean;
    block?: number;
    name?: string;
  },
) {
  const turn = !!input.turn,
    hit = c.m.find((x) => x.id === input.messageId);
  const target = turn ? c.m.find((x) => x.q && x.t === hit?.t) : hit;
  if (!hit || !target || hit.pending)
    throw Error("Bookmark target unavailable");
  const existing = marks.find(
    (b) => b.c === c.id && b.m === target.id && b.turn === turn,
  );
  if (existing)
    return {
      marks: marks.filter((b) => b !== existing),
      added: false,
      bookmark: existing,
    };
  const k = turn ? 0 : (input.block ?? 0);
  if (
    !Number.isInteger(k) ||
    k < 0 ||
    k >= target.b.length ||
    !input.id ||
    marks.some((b) => b.id === input.id)
  )
    throw Error("Invalid bookmark");
  const bookmark: Mark = {
    id: input.id,
    c: c.id,
    m: target.id,
    k,
    turn,
    name: input.name?.trim() || toEntry(target).content.slice(0, 20) || "书签",
  };
  return { marks: [bookmark, ...marks], added: true, bookmark };
}
