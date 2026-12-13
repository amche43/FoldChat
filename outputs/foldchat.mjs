var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/core/index.ts
var core_exports = {};
__export(core_exports, {
  chat: () => chat,
  fromEntries: () => fromEntries,
  indexMessages: () => indexMessages,
  make: () => make,
  toEntry: () => toEntry,
  uid: () => uid
});
var uid = () => crypto.randomUUID?.() ?? Array.from(
  crypto.getRandomValues(new Uint8Array(16)),
  (n) => n.toString(16).padStart(2, "0")
).join("");
var make = (t, q, ...b) => ({
  id: uid(),
  t,
  q,
  b
});
var chat = (name) => ({
  id: uid(),
  name,
  m: [],
  draft: "",
  time: Date.now()
});
function toEntry(m) {
  return {
    id: m.id,
    role: m.q ? "user" : "assistant",
    turn: m.t,
    content: m.b.map((b) => m.q || m.literal ? b : b.replace(/^[#~]/, "")).join("\n\n"),
    status: m.pending ? "pending" : m.stopped ? "stopped" : "complete"
  };
}
function fromEntries(id, name, entries) {
  if (typeof id !== "string" || !id.trim() || typeof name !== "string")
    throw Error("Invalid chat");
  const ids = /* @__PURE__ */ new Set();
  const m = entries.map((e) => {
    if (typeof e.id !== "string" || !e.id.trim() || e.id === id || e.role !== "user" && e.role !== "assistant" || typeof e.content !== "string" || e.status !== void 0 && !["complete", "pending", "stopped"].includes(e.status) || ids.has(e.id) || typeof e.turn !== "number" || !Number.isSafeInteger(e.turn) || e.turn < 1)
      throw Error("Invalid entry (id, turn, role, content or status)");
    ids.add(e.id);
    return {
      id: e.id,
      t: e.turn,
      q: e.role === "user",
      b: [e.content],
      pending: e.status === "pending",
      stopped: e.status === "stopped",
      literal: true
    };
  });
  return { id, name, m, draft: "", time: 0 };
}
function indexMessages(c) {
  const result = /* @__PURE__ */ new Map();
  for (const x of c.m) {
    if (!x.id || result.has(x.id)) throw Error("Duplicate or empty message ID");
    result.set(x.id, x);
  }
  return result;
}

// packages/folding/index.ts
var folding_exports = {};
__export(folding_exports, {
  assign: () => assign,
  project: () => project,
  remove: () => remove,
  setFolded: () => setFolded
});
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

// packages/bookmarks/index.ts
var bookmarks_exports = {};
__export(bookmarks_exports, {
  toggle: () => toggle
});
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

// packages/branching/index.ts
var branching_exports = {};
__export(branching_exports, {
  fork: () => fork,
  siblings: () => siblings,
  tree: () => tree
});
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

// packages/navigation/index.ts
var navigation_exports = {};
__export(navigation_exports, {
  locate: () => locate,
  search: () => search
});
function locate(chats, packs, target) {
  const chat2 = chats.find((c) => c.id === target.c), message = chat2?.m.find((m) => m.id === target.m);
  if (!chat2 || !message) return null;
  const matches = target.turn ? chat2.m.filter((m) => m.t === message.t) : [message];
  const ids = new Set(matches.map((m) => m.id));
  const expand = packs.filter((p) => p.c === chat2.id && p.fold && p.ids.some((id) => ids.has(id))).map((p) => p.id);
  const block = Number.isInteger(target.k) && target.k >= 0 && target.k < message.b.length ? target.k : 0;
  return { chat: chat2, message, block, matches, expand };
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

// packages/floating-actions/index.ts
var floating_actions_exports = {};
__export(floating_actions_exports, {
  canAct: () => canAct,
  createController: () => createController,
  inspect: () => inspect,
  swipe: () => swipe
});
function inspect(binding, target, viewport, threshold = 44) {
  if (!binding || !target) return null;
  const height = Math.min(target.bottom, viewport.bottom) - Math.max(target.top, viewport.top);
  const width = Math.min(target.right, viewport.right) - Math.max(target.left, viewport.left);
  if (!(height > 0 && width > 0)) return null;
  const direction = target.bottom - viewport.top < threshold ? "up" : viewport.bottom - target.top < threshold ? "down" : "";
  return { binding, height, width, direction };
}
function swipe(dx, dy, ms) {
  const d = Math.abs(dx);
  if (d < Math.abs(dy) * 1.6 || d < 28 || d < 48 && d / Math.max(1, ms) < 0.5)
    return null;
  return dx < 0 ? "left" : "right";
}
function canAct(binding, token) {
  return !!binding && binding.id === token.id && binding.epoch === token.epoch;
}
function createController() {
  let active = null, epoch = 0;
  function close() {
    active = null;
  }
  return {
    get current() {
      return active;
    },
    open(id, k = 0) {
      if (!id || !Number.isInteger(k) || k < 0) throw Error("Invalid target");
      active = Object.freeze({ id, k, epoch: ++epoch });
      return active;
    },
    close,
    measure(token, rect, view) {
      if (!canAct(active, token)) return null;
      const result = inspect(active, rect, view);
      if (!result) close();
      return result;
    }
  };
}

// packages/context/index.ts
var context_exports = {};
__export(context_exports, {
  assembleContext: () => assembleContext
});
function assembleContext(input) {
  const { current, parent = [], packIds, policy, question } = input;
  const warnings = [];
  if (policy.mode === "custom" && (!Array.isArray(policy.ids) || policy.ids.some((id) => typeof id !== "string" || !id.trim())))
    throw Error("Custom context requires message IDs");
  const selected = new Set(policy.ids);
  const members = new Set(packIds);
  const used = /* @__PURE__ */ new Set();
  const history = [];
  function collect(rows, filter) {
    const eligible = rows.filter(
      (r) => (!filter || filter.has(r.id)) && (!r.status || r.status === "complete")
    );
    const latest = new Map(
      eligible.filter((r) => r.role === "assistant").map((r) => [r.turn, r.id])
    );
    for (const r of eligible) {
      if (used.has(r.id) || policy.mode !== "custom" && r.role === "assistant" && latest.get(r.turn) !== r.id)
        continue;
      history.push(r);
      used.add(r.id);
    }
  }
  switch (policy.mode) {
    case "none":
      break;
    case "custom":
      collect(parent, selected);
      collect(current, selected);
      if (used.size < selected.size) warnings.push("missing-selection");
      break;
    case "pack":
      if (!packIds || !input.parent) warnings.push("missing-pack");
      else collect(parent, members);
      collect(current);
      break;
    case "parent":
      if (!input.parent) warnings.push("missing-parent");
      collect(parent);
      collect(current);
      break;
    case "current":
      collect(current);
      break;
    default:
      throw new Error("Unknown context mode");
  }
  const messages = history.map(({ role, content }) => ({ role, content }));
  if (question?.trim())
    messages.push({ role: "user", content: question.trim() });
  return {
    messages,
    sourceIds: history.map((r) => r.id),
    warnings,
    characters: messages.reduce(
      (sum, r) => sum + Array.from(r.content).length,
      0
    )
  };
}

// packages/session/index.ts
function validate(s) {
  if (s.version !== 1 || !s.current) throw Error("Unsupported snapshot");
  const ids = /* @__PURE__ */ new Set();
  function reserve(id) {
    if (typeof id !== "string" || !id.trim() || ids.has(id))
      throw Error("Missing or duplicate ID");
    ids.add(id);
  }
  const chats = new Map(s.chats.map((c) => [c.id, c]));
  if (!chats.has(s.current)) throw Error("Missing current chat");
  tree(s.chats);
  for (const c of s.chats) {
    reserve(c.id);
    if (typeof c.name !== "string" || typeof c.draft !== "string" || !Number.isFinite(c.time))
      throw Error("Invalid chat");
    if (c.policy) assembleContext({ current: [], policy: c.policy });
    if (c.parent && !chats.has(c.parent)) throw Error("Missing parent");
    for (const m of c.m) {
      reserve(m.id);
      if (typeof m.q !== "boolean" || !Number.isSafeInteger(m.t) || m.t < 1 || m.pending !== void 0 && typeof m.pending !== "boolean" || m.stopped !== void 0 && typeof m.stopped !== "boolean" || m.stopped && m.pending || !Array.isArray(m.b) || !m.b.length || m.b.some((b) => typeof b !== "string"))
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
function createSession(options) {
  if (options.persist?.constructor.name === "AsyncFunction")
    throw Error("persist must be synchronous");
  const initial = structuredClone(options.initial);
  let s = "version" in initial ? initial : {
    version: 1,
    chats: [initial],
    packs: [],
    marks: [],
    current: initial.id
  };
  validate(s);
  const listeners = /* @__PURE__ */ new Set();
  let committing = false, disposed = false;
  function current() {
    return s.chats.find((c) => c.id === s.current);
  }
  function pack(id) {
    const p = s.packs.find((p2) => p2.c === s.current && p2.id === id);
    if (!p) throw Error("Unknown pack in this chat");
    return p;
  }
  function commit(type, patch, chatId = patch.current ?? s.current) {
    if (disposed || committing)
      throw Error("Session disposed or nested update");
    committing = true;
    try {
      const next = { ...s, ...patch };
      if (type !== "fold") validate(next);
      const result = options.persist?.(structuredClone(next));
      if (result && typeof result.then === "function") {
        void Promise.resolve(result).catch(() => {
        });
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
          }
        }
    } finally {
      committing = false;
    }
  }
  function context(question = "") {
    const c = current(), parent = s.chats.find((a) => a.id === c.parent);
    const source = s.packs.find(
      (p) => p.id === c.sourcePack && p.c === c.parent
    );
    return assembleContext({
      current: c.m.map(toEntry),
      parent: parent?.m.map(toEntry),
      packIds: source?.ids,
      policy: c.policy ?? { mode: c.sourcePack ? "pack" : "current" },
      question
    });
  }
  return {
    snapshot: () => structuredClone(s),
    rows(start = 0, count) {
      if (!Number.isSafeInteger(start) || start < 0 || count !== void 0 && (!Number.isSafeInteger(count) || count < 0))
        throw Error("Invalid row window");
      const rows = project(current(), s.packs);
      return structuredClone(
        count === void 0 && start === 0 ? rows : rows.slice(start, count === void 0 ? void 0 : start + count)
      );
    },
    context,
    subscribe(fn) {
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
    open(id) {
      commit("open", { current: id });
    },
    /** Add an independent conversation without changing the active view. */
    addChat(chat2) {
      if (chat2.parent || chat2.sourcePack) throw Error("Expected a root chat");
      commit(
        "addChat",
        { chats: [...s.chats, structuredClone(chat2)] },
        chat2.id
      );
      return chat2.id;
    },
    /** Replace accumulated text, not a delta. Only a pending reply can be updated. */
    updateMessage(chatId, messageId, content, status = "pending") {
      const c = s.chats.find((x) => x.id === chatId);
      const m = c?.m.find((x) => x.id === messageId);
      if (!c || !m || m.q || !m.pending)
        throw Error("Expected a pending assistant reply");
      const updated = fromEntries(c.id, c.name, [
        { id: m.id, role: "assistant", turn: m.t, content, status }
      ]).m[0];
      const next = {
        ...c,
        time: Date.now(),
        m: c.m.map((x) => x === m ? updated : x)
      };
      commit(
        "update",
        { chats: s.chats.map((x) => x === c ? next : x) },
        chatId
      );
    },
    append(entries, chatId = s.current) {
      const c = s.chats.find((x) => x.id === chatId);
      if (!c) throw Error("Unknown chat");
      const incoming = fromEntries(c.id, c.name, entries).m;
      if (!incoming.length) throw Error("Expected messages");
      const next = { ...c, m: [...c.m, ...incoming], time: Date.now() };
      indexMessages(next);
      commit(
        "append",
        { chats: s.chats.map((a) => a === c ? next : a) },
        chatId
      );
    },
    group(name, ids, opts = {}) {
      const p = opts.packId ? pack(opts.packId) : {
        id: uid(),
        name: name.trim(),
        c: s.current,
        ids: [],
        fold: opts.fold ?? false
      };
      commit("pack", { packs: assign(current(), s.packs, p, ids, opts.move) });
      return p.id;
    },
    fold(id, value) {
      if (value !== void 0 && typeof value !== "boolean")
        throw Error("Invalid fold state");
      const p = pack(id);
      commit("fold", {
        packs: setFolded(s.packs, s.current, value ?? !p.fold, id)
      });
    },
    unpack(id, messageId) {
      pack(id);
      commit("unpack", { packs: remove(s.packs, id, messageId) });
    },
    bookmark(messageId, options2 = {}) {
      const change = toggle(current(), s.marks, {
        ...options2,
        messageId,
        id: uid()
      });
      commit("bookmark", { marks: change.marks });
      return change.added;
    },
    branch(packId, name) {
      const c = fork(s.chats, pack(packId), name);
      commit("fork", { chats: [...s.chats, c], current: c.id });
      return c.id;
    },
    setPolicy(policy) {
      const c = current();
      assembleContext({ current: [], policy });
      commit("policy", {
        chats: s.chats.map(
          (a) => a === c ? { ...a, policy: structuredClone(policy) } : a
        )
      });
    },
    find(term) {
      return search(s.chats, term).map(({ c, m, b, k, i }) => ({
        chatId: c.id,
        messageId: m.id,
        text: b,
        block: k,
        offset: i
      }));
    },
    resolve(chatId, messageId, block = 0, turn = false) {
      const plan = locate(s.chats, s.packs, {
        m: messageId,
        c: chatId,
        k: block,
        turn
      });
      return plan ? {
        chatId,
        messageId,
        block: plan.block,
        expand: plan.expand,
        matches: plan.matches.map((m) => m.id)
      } : null;
    }
  };
}

// packages/index.ts
var defaults = Object.freeze({
  folding: true,
  bookmarks: true,
  branching: true,
  navigation: true,
  floatingActions: true,
  context: true
});
function createFoldChat(options = {}) {
  const flags = { ...defaults };
  for (const name of Object.keys(defaults))
    flags[name] = options.features?.[name] !== false;
  return Object.freeze({
    core: core_exports,
    features: Object.freeze(flags),
    theme: options.theme ?? "inherit",
    platform: options.platform ?? "auto",
    folding: flags.folding ? folding_exports : void 0,
    bookmarks: flags.bookmarks ? bookmarks_exports : void 0,
    branching: flags.branching ? branching_exports : void 0,
    navigation: flags.navigation ? navigation_exports : void 0,
    floatingActions: flags.floatingActions ? floating_actions_exports : void 0,
    context: flags.context ? context_exports : void 0
  });
}
export {
  bookmarks_exports as bookmarks,
  branching_exports as branching,
  context_exports as context,
  core_exports as core,
  createFoldChat,
  createSession,
  defaults,
  floating_actions_exports as floatingActions,
  folding_exports as folding,
  navigation_exports as navigation
};
