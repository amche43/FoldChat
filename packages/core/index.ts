import type { Policy } from "../context/index";
export type Msg = {
  literal?: boolean;
  id: string;
  t: number;
  q: boolean;
  b: string[];
  pending?: boolean;
  stopped?: boolean;
  retry?: string;
};
export type Chat = {
  policy?: Policy;
  folder?: string;
  parent?: string;
  sourcePack?: string;
  sourceTitle?: string;

  id: string;
  name: string;
  m: Msg[];
  draft: string;
  time: number;
  anchor?: [string, number];
};
export type Pack = {
  policy?: Policy;
  draft?: string;
  id: string;
  c: string;
  name: string;
  ids: string[];
  fold: boolean;
};
export type Mark = {
  id: string;
  c: string;
  name: string;
  m: string;
  k: number;
  turn: boolean;
};
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
export const make = (t: number, q: boolean, ...b: string[]): Msg => ({
  id: uid(),
  t,
  q,
  b,
});
export const chat = (name: string): Chat => ({
  id: uid(),
  name,
  m: [],
  draft: "",
  time: Date.now(),
});

import type { Entry } from "../context/index";
export type Message = Msg;
export type Conversation = Chat;
export type MessagePack = Pack;
export type Bookmark = Mark;
export function toEntry(m: Msg): Entry {
  return {
    id: m.id,
    role: m.q ? "user" : "assistant",
    turn: m.t,
    content: m.b
      .map((b) => (m.q || m.literal ? b : b.replace(/^[#~]/, "")))
      .join("\n\n"),
    status: m.pending ? "pending" : m.stopped ? "stopped" : "complete",
  };
}
/** Adapter for hosts with their own stable IDs, turn numbers and plain text. */
export function fromEntries(
  id: string,
  name: string,
  entries: readonly Entry[],
): Chat {
  if (typeof id !== "string" || !id.trim() || typeof name !== "string")
    throw Error("Invalid chat");
  const ids = new Set<string>();
  const m = entries.map((e) => {
    if (
      typeof e.id !== "string" ||
      !e.id.trim() ||
      e.id === id ||
      (e.role !== "user" && e.role !== "assistant") ||
      typeof e.content !== "string" ||
      (e.status !== undefined &&
        !["complete", "pending", "stopped"].includes(e.status)) ||
      ids.has(e.id) ||
      typeof e.turn !== "number" ||
      !Number.isSafeInteger(e.turn) ||
      e.turn < 1
    )
      throw Error("Invalid entry (id, turn, role, content or status)");
    ids.add(e.id);
    return {
      id: e.id,
      t: e.turn,
      q: e.role === "user",
      b: [e.content],
      pending: e.status === "pending",
      stopped: e.status === "stopped",
      literal: true,
    };
  });
  return { id, name, m, draft: "", time: 0 };
}
export function indexMessages(c: Chat) {
  const result = new Map<string, Msg>();
  for (const x of c.m) {
    if (!x.id || result.has(x.id)) throw Error("Duplicate or empty message ID");
    result.set(x.id, x);
  }
  return result;
}
