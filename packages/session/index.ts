import {
  type Chat,
  type Pack,
  type Mark,
  uid,
  toEntry,
  fromEntries,
  indexMessages,
} from "../core/index";
import { type Entry, type Policy, assembleContext } from "../context/index";
import {
  project,
  assign,
  remove,
  setFolded,
  type Segment,
} from "../folding/index";
import { tree, fork } from "../branching/index";
import { toggle } from "../bookmarks/index";
import { locate, search } from "../navigation/index";
export interface Snapshot {
  version: 1;
  chats: Chat[];
  packs: Pack[];
  marks: Mark[];
  current: string;
}
export type EventName =
  | "open"
  | "addChat"
  | "update"
  | "append"
  | "pack"
  | "fold"
  | "unpack"
  | "bookmark"
  | "fork"
  | "policy";
export interface Event {
  type: EventName;
  current: string;
  chatId: string;
}
export type Listener = (event: Event) => void;
export interface SessionOptions {
  initial: Snapshot | Chat;
  /** Synchronous storage hook. Throw to reject the whole change. */
  persist?: (data: Snapshot) => void;
  onListenerError?: (error: unknown) => void;
}
function validate(s: Snapshot) {
  if (s.version !== 1 || !s.current) throw Error("Unsupported snapshot");
  const ids = new Set<string>();
  function reserve(id: string) {
    if (typeof id !== "string" || !id.trim() || ids.has(id))
      throw Error("Missing or duplicate ID");
    ids.add(id);
  }
  const chats = new Map(s.chats.map((c) => [c.id, c]));
  if (!chats.has(s.current)) throw Error("Missing current chat");
  tree(s.chats);
  for (const c of s.chats) {
    reserve(c.id);
    if (
      typeof c.name !== "string" ||
      typeof c.draft !== "string" ||
      !Number.isFinite(c.time)
    )
      throw Error("Invalid chat");
    if (c.policy) assembleContext({ current: [], policy: c.policy });
    if (c.parent && !chats.has(c.parent)) throw Error("Missing parent");
    for (const m of c.m) {
      reserve(m.id);
      if (
        typeof m.q !== "boolean" ||
        !Number.isSafeInteger(m.t) ||
        m.t < 1 ||
        (m.pending !== undefined && typeof m.pending !== "boolean") ||
        (m.stopped !== undefined && typeof m.stopped !== "boolean") ||
        (m.stopped && m.pending) ||
        !Array.isArray(m.b) ||
        !m.b.length ||
        m.b.some((b) => typeof b !== "string")
      )
        throw Error("Invalid message");
    }
    project(c, s.packs);
  }
  for (const p of s.packs) {
    reserve(p.id);
    if (!chats.has(p.c)) throw Error("Missing pack owner");
  }
  for (const b of s.marks) {
    reserve(b.id);
    const plan = locate(s.chats, [], b);
    if (!plan || plan.block !== b.k || typeof b.turn !== "boolean")
      throw Error("Invalid bookmark target");
  }
}
/** Each view is detached. No shared mutable state between hosts or subscribers. */
export function createSession(options: SessionOptions) {
  if (options.persist?.constructor.name === "AsyncFunction")
    throw Error("persist must be synchronous");
  const initial = structuredClone(options.initial);
  let s: Snapshot =
    "version" in initial
      ? initial
      : {
          version: 1,
          chats: [initial],
          packs: [],
          marks: [],
          current: initial.id,
        };
  validate(s);
  const listeners = new Set<Listener>();
  let committing = false,
    disposed = false;
  function current() {
    return s.chats.find((c) => c.id === s.current)!;
  }
  function pack(id: string) {
    const p = s.packs.find((p) => p.c === s.current && p.id === id);
    if (!p) throw Error("Unknown pack in this chat");
    return p;
  }
  function commit(
    type: EventName,
    patch: Partial<Snapshot>,
    chatId = patch.current ?? s.current,
  ) {
    if (disposed || committing)
      throw Error("Session disposed or nested update");
    committing = true;
    try {
      const next = { ...s, ...patch };
      // A boolean toggle on an existing pack preserves previously verified membership.
      if (type !== "fold") validate(next);
      const result: unknown = options.persist?.(structuredClone(next));
      if (
        result &&
        typeof (result as PromiseLike<unknown>).then === "function"
      ) {
        // The host may have started I/O. Do not report a successful local commit.
        void Promise.resolve(result).catch(() => {});
        throw Error("persist must be synchronous");
      }
      s = next;
      for (const fn of [...listeners])
        try {
          fn({ type, current: s.current, chatId });
        } catch (error) {
          try {
            options.onListenerError?.(error);
          } catch {
            /* An error reporter cannot roll back committed state. */
          }
        }
    } finally {
      committing = false;
    }
  }
  function context(question = "") {
    const c = current(),
      parent = s.chats.find((a) => a.id === c.parent);
    const source = s.packs.find(
      (p) => p.id === c.sourcePack && p.c === c.parent,
    );
    return assembleContext({
      current: c.m.map(toEntry),
      parent: parent?.m.map(toEntry),
      packIds: source?.ids,
      policy: c.policy ?? { mode: c.sourcePack ? "pack" : "current" },
      question,
    });
  }
  return {
    snapshot: (): Snapshot => structuredClone(s),
    rows(start = 0, count?: number): Segment[] {
      if (
        !Number.isSafeInteger(start) ||
        start < 0 ||
        (count !== undefined && (!Number.isSafeInteger(count) || count < 0))
      )
        throw Error("Invalid row window");
      const rows = project(current(), s.packs);
      return structuredClone(
        count === undefined && start === 0
          ? rows
          : rows.slice(start, count === undefined ? undefined : start + count),
      );
    },
    context,
    subscribe(fn: Listener) {
      if (disposed) throw Error("Session disposed");
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    dispose() {
      disposed = true;
      listeners.clear();
    },
    open(id: string) {
      commit("open", { current: id });
    },
    /** Add an independent conversation without changing the active view. */
    addChat(chat: Chat) {
      if (chat.parent || chat.sourcePack) throw Error("Expected a root chat");
      commit(
        "addChat",
        { chats: [...s.chats, structuredClone(chat)] },
        chat.id,
      );
      return chat.id;
    },
    /** Replace accumulated text, not a delta. Only a pending reply can be updated. */
    updateMessage(
      chatId: string,
      messageId: string,
      content: string,
      status: "pending" | "complete" | "stopped" = "pending",
    ) {
      const c = s.chats.find((x) => x.id === chatId);
      const m = c?.m.find((x) => x.id === messageId);
      if (!c || !m || m.q || !m.pending)
        throw Error("Expected a pending assistant reply");
      const updated = fromEntries(c.id, c.name, [
        { id: m.id, role: "assistant", turn: m.t, content, status },
      ]).m[0];
      const next = {
        ...c,
        time: Date.now(),
        m: c.m.map((x) => (x === m ? updated : x)),
      };
      commit(
        "update",
        { chats: s.chats.map((x) => (x === c ? next : x)) },
        chatId,
      );
    },
    append(entries: readonly Entry[], chatId = s.current) {
      const c = s.chats.find((x) => x.id === chatId);
      if (!c) throw Error("Unknown chat");
      const incoming = fromEntries(c.id, c.name, entries).m;
      if (!incoming.length) throw Error("Expected messages");
      const next = { ...c, m: [...c.m, ...incoming], time: Date.now() };
      indexMessages(next);
      commit(
        "append",
        { chats: s.chats.map((a) => (a === c ? next : a)) },
        chatId,
      );
    },
    group(
      name: string,
      ids: readonly string[],
      opts: { packId?: string; move?: boolean; fold?: boolean } = {},
    ) {
      const p = opts.packId
        ? pack(opts.packId)
        : {
            id: uid(),
            name: name.trim(),
            c: s.current,
            ids: [],
            fold: opts.fold ?? false,
          };
      commit("pack", { packs: assign(current(), s.packs, p, ids, opts.move) });
      return p.id;
    },
    fold(id: string, value?: boolean) {
      if (value !== undefined && typeof value !== "boolean")
        throw Error("Invalid fold state");
      const p = pack(id);
      commit("fold", {
        packs: setFolded(s.packs, s.current, value ?? !p.fold, id),
      });
    },
    unpack(id: string, messageId?: string) {
      pack(id);
      commit("unpack", { packs: remove(s.packs, id, messageId) });
    },
    bookmark(
      messageId: string,
      options: { block?: number; turn?: boolean; name?: string } = {},
    ) {
      const change = toggle(current(), s.marks, {
        ...options,
        messageId,
        id: uid(),
      });
      commit("bookmark", { marks: change.marks });
      return change.added;
    },
    branch(packId: string, name?: string) {
      const c = fork(s.chats, pack(packId), name);
      commit("fork", { chats: [...s.chats, c], current: c.id });
      return c.id;
    },
    setPolicy(policy: Policy) {
      const c = current();
      assembleContext({ current: [], policy });
      commit("policy", {
        chats: s.chats.map((a) =>
          a === c ? { ...a, policy: structuredClone(policy) } : a,
        ),
      });
    },
    find(term: string) {
      return search(s.chats, term).map(({ c, m, b, k, i }) => ({
        chatId: c.id,
        messageId: m.id,
        text: b,
        block: k,
        offset: i,
      }));
    },
    resolve(chatId: string, messageId: string, block = 0, turn = false) {
      const plan = locate(s.chats, s.packs, {
        m: messageId,
        c: chatId,
        k: block,
        turn,
      });
      return plan
        ? {
            chatId,
            messageId,
            block: plan.block,
            expand: plan.expand,
            matches: plan.matches.map((m) => m.id),
          }
        : null;
    },
  };
}
export type Session = ReturnType<typeof createSession>;
