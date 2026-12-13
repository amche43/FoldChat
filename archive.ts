import { tr, english, chooseLanguage, localizeDemo } from "./locale/runtime";
import { uid, seed, Chat, Msg, Pack, Mark } from "./domain";
type State = ReturnType<typeof seed>;
export const maxSize = 16 * 1024 * 1024;
export function archive(s: State, only?: Chat) {
  const chats = only ? [only] : s.chats;
  if (chats.some((c) => c.m.some((m) => m.pending)))
    throw Error(tr("请等待回答完成，或先停止生成"));
  const ids = new Set(chats.map((c) => c.id));
  const votes = Object.fromEntries(
    chats.flatMap((c) =>
      c.m.filter((m) => s.votes[m.id]).map((m) => [m.id, s.votes[m.id]]),
    ),
  );
  const json = JSON.stringify({
    format: "FoldChat",
    version: 1,
    chats,
    packs: s.packs.filter((p) => ids.has(p.c)),
    marks: s.marks.filter((b) => ids.has(b.c)),
    votes,
  });
  if (new Blob([json]).size > maxSize)
    throw Error(tr("文件超过 16 MB，请按聊天导出"));
  return json;
}
function check(v: unknown): asserts v {
  if (!v) throw Error(tr("文件格式或引用关系无效"));
}
function string(v: unknown) {
  check(typeof v === "string");
  return v;
}
function name(v: unknown) {
  check(string(v).trim());
  return string(v);
}
function array(v: unknown): any[] {
  check(Array.isArray(v));
  return v;
}
export function decode(json: string) {
  const data = JSON.parse(json);
  check(data?.format === "FoldChat" && data.version === 1);
  const all = new Map<string, string>();
  function newId(id: string) {
    check(name(id) && !all.has(id));
    const fresh = uid();
    all.set(id, fresh);
    return fresh;
  }
  function ref(id: string) {
    const value = all.get(id);
    check(value);
    return value;
  }
  const votes: Record<string, string> = {};
  const messages = new Map<string, { c: string; m: Msg }>();
  const chats: Chat[] = array(data.chats).map((c) => {
    const id = newId(c.id),
      turns = new Set<number>();
    const m: Msg[] = array(c.m).map((raw) => {
      check(
        typeof raw.q === "boolean" &&
          Number.isSafeInteger(raw.t) &&
          raw.t > 0 &&
          !raw.pending,
      );
      check(raw.q ? !turns.has(raw.t) : turns.has(raw.t));
      turns.add(raw.t);
      const msg: Msg = {
        id: newId(raw.id),
        t: raw.t,
        q: raw.q,
        b: array(raw.b).map(string),
        stopped: raw.stopped === true,
      };
      check(msg.b.length);
      if (raw.retry) {
        const source = messages.get(raw.retry);
        check(source?.c === id && !source.m.q && source.m.t === raw.t);
        msg.retry = source.m.id;
      }
      messages.set(raw.id, { c: id, m: msg });
      const v = data.votes?.[raw.id];
      if (v === "ThumbsUp" || v === "ThumbsDown") votes[msg.id] = v;
      return msg;
    });
    return {
      id,
      name: name(c.name) + tr(" · 导入"),
      draft: string(c.draft),
      time: Date.now(),
      m,
    };
  });
  check(chats.length);
  const taken = new Set<string>();
  const packs: Pack[] = array(data.packs).map((p) => {
    const c = ref(p.c);
    const ids = array(p.ids).map((i) => {
      check(messages.get(i)?.c === c && !taken.has(i));
      taken.add(i);
      return ref(i);
    });
    check(ids.length && typeof p.fold === "boolean");
    return {
      id: newId(p.id),
      name: name(p.name),
      c,
      ids,
      fold: p.fold,
      draft: string(p.draft ?? ""),
    };
  });
  const marks: Mark[] = array(data.marks).map((b) => {
    const c = ref(b.c),
      target = messages.get(b.m);
    check(
      target?.c === c &&
        Number.isInteger(b.k) &&
        b.k >= 0 &&
        b.k < target.m.b.length &&
        typeof b.turn === "boolean",
    );
    return {
      id: newId(b.id),
      c,
      m: ref(b.m),
      k: b.k,
      turn: b.turn,
      name: name(b.name),
    };
  });
  // Rebuild links only inside this import. A single exported branch stands alone.
  const byId = new Map(chats.map((c) => [c.id, c]));
  for (const [i, c] of chats.entries()) {
    const raw = data.chats[i];
    if (raw.folder) c.folder = name(raw.folder);
    if (raw.parent && all.has(raw.parent)) {
      c.parent = ref(raw.parent);
      check(byId.has(c.parent));
      if (raw.sourcePack && all.has(raw.sourcePack)) {
        const pack = ref(raw.sourcePack);
        check(packs.some((p) => p.id === pack && p.c === c.parent));
        c.sourcePack = pack;
      }
      if (raw.sourceTitle) c.sourceTitle = string(raw.sourceTitle);
    }
  }
  for (const chat of chats) {
    let c = chat;
    for (let depth = 0; c.parent; depth++) {
      check(depth < 100);
      c = byId.get(c.parent)!;
    }
  }
  function restorePolicy(raw: any, allowed: string[]) {
    if (raw == null) return undefined;
    check(["none", "current", "pack", "parent", "custom"].includes(raw.mode));
    const ids =
      raw.mode === "custom"
        ? array(raw.ids).flatMap((id) => {
            const x = messages.get(id);
            return x && allowed.includes(x.c) ? [x.m.id] : [];
          })
        : undefined;
    return { mode: raw.mode, ids };
  }
  chats.forEach(
    (c, i) =>
      (c.policy = restorePolicy(data.chats[i].policy, [c.id, c.parent ?? ""])),
  );
  packs.forEach(
    (p, i) => (p.policy = restorePolicy(data.packs[i].policy, [p.c])),
  );
  return { chats, packs, marks, votes };
}
