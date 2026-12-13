import {
  tr,
  english,
  chooseLanguage,
  localizeDemo,
  tagDemo,
} from "./locale/runtime";
import {
  createFoldChat,
  defaults,
  core,
  folding,
  bookmarks,
  branching,
  navigation,
  floatingActions,
  type Feature,
} from "./packages/index";
import { example } from "./playground/sample";
const playgroundParams = document.documentElement.dataset.preview;
const params = new URLSearchParams(playgroundParams || location.search);
const disabled = new Set(params.get("off")?.split(","));
const forced = params.get("theme");
const kit = createFoldChat({
  features: Object.fromEntries(
    Object.keys(defaults).map((key) => [key, !disabled.has(key)]),
  ),
  theme: forced === "light" || forced === "dark" ? forced : "inherit",
  platform: "auto",
});
const flags = kit.features;
const controls: Partial<Record<Feature, string[]>> = {
  folding: ["choose", "packs", "detail", "raw", "origin", "add", "create"],
  bookmarks: ["star", "marks", "local", "pair"],
  branching: ["branches", "fork", "lineage"],
  navigation: ["index", "demo", "search", "searchHere"],
  floatingActions: ["rail", "autoRail"],
  context: ["ctxSelect", "audit"],
};
const hiddenActions = new Set(
  Object.entries(controls).flatMap(([k, v]) => (flags[k as Feature] ? [] : v)),
);
if (playgroundParams)
  for (const a of ["language", "files", "demo"]) hiddenActions.add(a);
if (!flags.context && !flags.folding) hiddenActions.add("select");
if (kit.theme !== "inherit") {
  hiddenActions.add("theme");
  hiddenActions.add("sideTheme");
}
if (!flags.navigation && !flags.folding && !flags.context)
  hiddenActions.add("sideGuide");
import { openDB } from "idb";
import {
  Menu,
  SquarePen,
  Ellipsis,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Plus,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCheck,
  Mic,
  X,
  FolderPlus,
  FolderOpen,
  GitBranch,
  MessageCircle,
  BookOpen,
  Layers,
  RotateCcw,
  Sun,
  Search,
  Square,
  Trash2,
  PenLine,
  MapPin,
  createElement,
} from "lucide";
import {
  seed,
  chat,
  make,
  uid,
  project,
  Msg,
  Pack,
  Chat,
  Mark,
} from "./domain";
const icons = {
  Menu,
  SquarePen,
  Ellipsis,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Plus,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCheck,
  Mic,
  X,
  FolderPlus,
  FolderOpen,
  GitBranch,
  MessageCircle,
  BookOpen,
  Layers,
  RotateCcw,
  Sun,
  Search,
  Square,
  Trash2,
  PenLine,
  MapPin,
};
const svg = Object.fromEntries(
  Object.entries(icons).map(([k, v]) => [k, createElement(v).outerHTML]),
);
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const list = $("section"),
  head = $("header"),
  foot = $("footer"),
  rail = $("aside"),
  out = $("output"),
  dlg = $("dialog") as HTMLDialogElement;
const esc = (x: any) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function btn(a: string, i = "", l = "", id = "", cls = "", text = "") {
  if (hiddenActions.has(a)) return "";
  return (
    '<button class="' +
    cls +
    '" data-a="' +
    a +
    '" data-id="' +
    id +
    '" aria-label="' +
    esc(l || text) +
    '" title="' +
    esc(l || text) +
    '">' +
    (svg[i] || "") +
    (a === "mode"
      ? "<span class=chatName>" +
        esc(C.name) +
        "</span><span class=wordmark>FoldChat</span>"
      : esc(text)) +
    "</button>"
  );
}
const item = (a: string, i: string, l: string, id = "") =>
  btn(a, i, l, id, "item", l);
const plain = (x: Msg) => x.b.map((b) => b.replace(/^[#~]/, "")).join("\n\n");
let db: any,
  S: ReturnType<typeof seed>,
  C: Chat,
  raw = false,
  temp = new Set<string>(),
  sel: Set<string> | null = null,
  last = "",
  range = false,
  returnTo: any,
  undo: any,
  toastTimer: any,
  nav = 0,
  saveTimer: any,
  back: any,
  prior: any;
const find = (id: string) => C.m.find((x) => x.id === id)!;
const owner = (id: string) => S.packs.find((p) => p.ids.includes(id));
const mark = (id: string) => S.marks.find((b) => b.m === id && !b.turn);
function toast(s: string, a = "", l = "", id = "") {
  clearTimeout(toastTimer);
  out.innerHTML = esc(s) + (a ? btn(a, "", l, id, "", l) : "");
  toastTimer = setTimeout(() => (out.innerHTML = ""), 6000);
}
function save() {
  if (busy) return;
  if (db)
    return db
      .put("state", S, "v1")
      .catch(() => toast(tr("保存失败，请检查浏览器空间")));
  document.title = tr("仅本次有效 · FoldChat");
}
function org() {
  return structuredClone({ packs: S.packs, marks: S.marks });
}
let busy = false;
async function change(
  fn: () => void,
  msg: string,
  a = "undo",
  label = tr("撤销"),
  id = "",
  anchor = readAnchor(),
  starTarget?: Msg,
  foldId?: string,
) {
  if (busy) return;
  busy = true;
  const before = org();
  if (!starTarget) closeRail();
  try {
    fn();
    const target = C;
    const rows = project(C, S.packs);
    if (db) await db.put("state", S, "v1");
    undo = before;
    sel = null;
    range = false;
    close();
    if (starTarget) {
      const row = document
        .getElementById(starTarget.id)
        ?.querySelector(".actions");
      if (row) row.innerHTML = actions(starTarget);
      if (binding?.id === starTarget.id && validate())
        rail
          .querySelector("[data-a=star]")
          ?.classList.toggle("active", !!mark(starTarget.id));
    } else if (!(
      foldId &&
      C === target &&
      !reader &&
      !raw &&
      patchFold(rows, foldId, anchor)
    ))
      render(anchor);
    toast(msg, a, label, id);
  } catch {
    Object.assign(S, before);
    toast(tr("未保存，已恢复原状态"));
    if (dlg.open) dlg.prepend(tr("保存失败，请重试。"));
  } finally {
    busy = false;
    save();
  }
}
function theme() {
  document.body.classList.toggle(
    "dark",
    kit.theme === "dark" ||
      (kit.theme === "inherit" &&
        (S.theme === "dark" ||
          (S.theme === "auto" &&
            matchMedia("(prefers-color-scheme: dark)").matches))),
  );
}
function readAnchor(): [string, number] {
  const top = list.getBoundingClientRect().top;
  const nodes = list.querySelectorAll<HTMLElement>("[data-key]");
  let lo = 0,
    hi = nodes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nodes[mid].getBoundingClientRect().bottom > top) hi = mid;
    else lo = mid + 1;
  }
  const el = nodes[lo];
  return [el?.dataset.key || "", el ? el.getBoundingClientRect().top - top : 0];
}
function restore(v?: [string, number]) {
  if (!v) {
    list.scrollTop = list.scrollHeight;
    return;
  }
  const id = v[0].split(":")[0],
    el =
      $('[data-key="' + v[0] + '"]') ||
      document.getElementById(id) ||
      document.getElementById("p" + id) ||
      document.getElementById(
        "p" +
          project(C, S.packs).find((r) => r.m.some((x) => x.id === id))?.m[0]
            .id,
      );
  if (el)
    list.scrollTop +=
      el.getBoundingClientRect().top - list.getBoundingClientRect().top - v[1];
}
function actions(x: Msg) {
  return (
    btn("copy", "Copy", tr("复制"), x.id) +
    ["ThumbsUp", "ThumbsDown"]
      .map((i, j) =>
        btn(
          "vote",
          i,
          j ? tr("踩") : tr("赞"),
          x.id,
          S.votes[x.id] === i ? "active" : "",
        ),
      )
      .join("") +
    (mark(x.id)
      ? btn("star", "Bookmark", tr("移除书签"), x.id, "active")
      : "") +
    btn("more", "Ellipsis", tr("更多操作"), x.id) +
    btn("rail", "Layers", tr("打开操作栏"), x.id, "inlineRail")
  );
}
function body(x: Msg) {
  return x.b
    .map((b, k) => {
      const tag = x.q
        ? "div"
        : b.startsWith("#")
          ? "h3"
          : b.startsWith("~")
            ? "pre"
            : "p";
      return (
        "<" +
        tag +
        ' class="' +
        (x.q ? "bubble" : "") +
        '" data-key="' +
        x.id +
        ":" +
        k +
        '" data-k="' +
        k +
        '">' +
        esc(x.q ? b : b.replace(/^[#~]/, "")) +
        "</" +
        tag +
        ">"
      );
    })
    .join("");
}
function article(x: Msg, p?: Pack) {
  return (
    '<article id="' +
    x.id +
    '" class="' +
    (x.q ? "q " : "") +
    (p ? "member " : "") +
    (sel?.has(x.id) ? "selected" : "") +
    '">' +
    (sel ? btn("sweep", "Check", tr("滑动多选"), x.id, "sweep") : "") +
    (x.q ? btn("more", "Ellipsis", tr("提问操作"), x.id) : "") +
    '<div class="content" style="' +
    (x.q ? "display:inline" : "") +
    '">' +
    body(x) +
    "</div>" +
    (x.stopped ? tr("<small>已停止</small>") : "") +
    (!x.q && !x.pending
      ? '<div class="actions">' + actions(x) + "</div>"
      : "") +
    (flags.floatingActions && !x.q && S.hint && x.b.length > 20
      ? btn(
          "hint",
          "",
          tr("关闭提示"),
          "",
          "hint",
          tr("在正文向左滑，随时操作这条回答  ×"),
        )
      : "") +
    "</article>"
  );
}
let reader: { pack: Pack; anchor: [string, number] } | undefined;
function readPack(p: Pack) {
  close();
  out.innerHTML = "";
  reader = { pack: p, anchor: readAnchor() };
  render();
  list.scrollTop = 0;
}
function exitReader() {
  const v = reader?.anchor;
  reader = undefined;
  close();
  render(v);
}
function bars() {
  document.body.classList.toggle("focusMode", !!reader);
  if (reader) {
    const p = reader.pack;
    head.innerHTML =
      btn("leave", "RotateCcw", tr("退出阅读")) +
      '<strong class="grow clip">' +
      esc(p.name) +
      "</strong><small>" +
      p.ids.length +
      tr(" 条</small>") +
      btn("chapters", "Menu", tr("包内目录"));
    packComposer(p);
    return;
  }
  head.innerHTML = sel
    ? btn("cancel", "X", tr("取消")) +
      tr("<strong class=grow>已选 ") +
      sel.size +
      tr(" 条</strong>") +
      btn("clear", "", tr("清空选择"), "", "", tr("清空")) +
      btn("all", "", tr("全选可见"), "", "", tr("全选"))
    : btn("drawer", "Menu", tr("聊天历史")) +
      (C.parent && flags.branching
        ? btn("lineage", "GitBranch", C.name, C.id, "branchTitle", C.name)
        : btn("mode", "ChevronDown", tr("模拟模式"), "", "brand", "FoldChat")) +
      "<span class=grow></span>" +
      btn(
        "language",
        "",
        english ? "切换到中文" : "Switch to English",
        "",
        "language",
        english ? "中文" : "EN",
      ) +
      btn("sideGuide", "Layers", word("导航", "Navigator"), "", "guideToggle") +
      btn("new", "SquarePen", tr("新聊天")) +
      btn("menu", "Ellipsis", tr("聊天菜单"));
  foot.innerHTML = sel
    ? btn("turn", "", tr("整轮"), "", "", tr("整轮")) +
      btn(
        "range",
        "",
        tr("选到这里"),
        "",
        "",
        range ? tr("点终点") : tr("选到这里"),
      ) +
      (dest
        ? ""
        : btn("ctxSelect", "", tr("用作上下文"), "", "", tr("上下文"))) +
      btn("choose", "", tr("打包"), "", "primary", tr("打包"))
    : (raw
        ? btn(
            "raw",
            "",
            tr("退出原始时间线"),
            "",
            "hint",
            tr("原始时间线 · 退出"),
          )
        : "") +
      (returnTo
        ? returnTo.search
          ? btn("reopen", "Search", tr("返回搜索"), "", "hint", tr("返回搜索"))
          : btn(
              "return",
              "RotateCcw",
              tr("返回原处"),
              "",
              "hint",
              tr("返回原处"),
            )
        : "") +
      tr('<button hidden class=down data-a="bottom" aria-label="回到底部">') +
      svg.ArrowDown +
      "</button>" +
      contextChip() +
      "<div class=composer>" +
      btn("plus", "Plus", tr("添加")) +
      tr('<textarea rows=1 placeholder="询问 FoldChat" aria-label="消息">') +
      esc(C.draft) +
      "</textarea><span id=send></span></div>";
  if (!sel) {
    const ta = $("textarea") as HTMLTextAreaElement;
    ta.oninput = () => {
      C.draft = ta.value;
      ta.style.height = "auto";
      ta.style.height = ta.scrollHeight + "px";
      sendButton();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        save();
        if (guideMode === "context") renderGuide();
      }, 250);
    };
    ta.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        send();
      }
    };
    ta.style.height = ta.scrollHeight + "px";
    sendButton();
  }
}
function sendButton() {
  if (reader && !flags.branching) return;
  if (reader) {
    $("#send").innerHTML = btn("send", "ArrowUp", tr("发送到追问分支"));
    return;
  }
  if (!sel)
    $("#send").innerHTML = C.m.some((x) => x.pending)
      ? btn("stop", "Square", tr("停止"))
      : C.draft.trim()
        ? btn("send", "ArrowUp", tr("发送"))
        : btn("voice", "Mic", tr("语音演示"));
}
type Segment = ReturnType<typeof project>[number];
function segmentHTML({ m, p, part: n, parts }: Segment) {
  if (!p) return article(m[0]);
  const folded = p.fold && !temp.has(p.id);
  return (
    '<div class="row pack" id="p' +
    m[0].id +
    '" data-key="' +
    m[0].id +
    ':h">' +
    btn(
      "fold",
      folded ? "ChevronRight" : "ChevronDown",
      (folded ? tr("展开") : tr("收起")) + tr("全部 ") + parts + tr(" 段"),
      p.id,
    ).replace("<button ", '<button aria-expanded="' + !folded + '" ') +
    '<div class="packBody">' +
    btn("detail", "", p.name, p.id, "grow", p.name) +
    "<small>" +
    n +
    "/" +
    parts +
    tr(" 段 · ") +
    m.length +
    "/" +
    p.ids.length +
    tr(" 条") +
    (temp.has(p.id) ? tr(" · 临时展开") : "") +
    "</small></div>" +
    "</div>" +
    (folded ? "" : m.map((x) => article(x, p)).join(""))
  );
}
// A fold changes only the affected headers and their consecutive members.
function patchFold(rows: Segment[], id: string, anchor: [string, number]) {
  const parts = rows.filter((r) => r.p?.id === id);
  const heads = parts.map((r) => document.getElementById("p" + r.m[0].id));
  if (!parts.length || heads.some((h) => !h || h.parentElement !== list))
    return false;
  const focused = document.activeElement;
  parts.forEach((row, i) => {
    const h = heads[i]!;
    const focus = h.contains(focused);
    while (h.nextElementSibling?.matches("article.member"))
      h.nextElementSibling.remove();
    h.outerHTML = segmentHTML(row);
    if (focus)
      document
        .getElementById("p" + row.m[0].id)
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
  });
  if (guideMode === "packs" && !right.hidden) renderGuide();
  restore(anchor);
  scrollUpdate();
  syncGuide(true);
  return true;
}
function render(v?: [string, number]) {
  hideScrub();
  turns = C.m.filter((x) => x.q);
  closeRail();
  nav++;
  bars();
  list.classList.toggle("selecting", !!sel);
  list.classList.toggle("reading", !!reader);
  if (reader) {
    const ids = new Set(reader.pack.ids);
    list.innerHTML = C.m
      .filter((x) => ids.has(x.id))
      .map(
        (x) =>
          '<div class="origin">' +
          (x.q ? tr("提问") : tr("回答")) +
          tr(" · 第 ") +
          x.t +
          tr(" 轮</div>") +
          article(x),
      )
      .join("");
    updatePanels();
    restore(v);
    syncGuide(true);
    return;
  }
  const rows = project(C, raw || !flags.folding ? [] : S.packs);
  list.innerHTML =
    rows.map(segmentHTML).join("") ||
    tr(
      "<div class=empty><h2>有什么可以帮忙的？</h2><small>本地模拟对话</small></div>",
    );
  updatePanels();
  restore(v);
  scrollUpdate();
  syncGuide(true);
}
function close() {
  if (dlg.open) dlg.close();
  back = null;
}
function sheet(title: string, html: string, prev?: () => void, drawer = false) {
  closeRail();
  hideScrub();
  dlg.onchange = null;
  dlg.onclick = null;
  back = prev;
  dlg.setAttribute("aria-label", title);
  dlg.className = drawer ? "drawer" : "";
  dlg.innerHTML =
    "<div class=row>" +
    (prev ? btn("back", "RotateCcw", tr("返回")) : "") +
    '<h3 class="grow clip">' +
    esc(title) +
    "</h3>" +
    btn("close", "X", tr("关闭")) +
    "</div>" +
    html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function edit(
  title: string,
  value: string,
  ok: (s: string) => void,
  prev?: () => void,
) {
  sheet(
    title,
    tr(
      '<form><input required maxlength=40 aria-label="名称"><button class="primary item">保存</button></form>',
    ),
    prev,
  );
  const input = dlg.querySelector("input")!;
  input.value = value;
  input.select();
  prior = () => input.value !== value;
  dlg.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) {
      prior = null;
      ok(input.value.trim());
    }
  };
}
function catalog(
  title: string,
  top: string,
  html: string,
  drawer = false,
  prev?: () => void,
) {
  sheet(
    title,
    top +
      tr('<input placeholder="搜索" aria-label="搜索"><div id=results>') +
      html +
      tr("</div><small id=none>暂无内容</small>"),
    prev,
    drawer,
  );
  const input = dlg.querySelector("input")!;
  const filter = () => {
    let count = 0;
    for (const el of Array.from($("#results").children) as HTMLElement[]) {
      el.hidden = !el
        .textContent!.toLowerCase()
        .includes(input.value.toLowerCase());
      if (!el.hidden) count++;
    }
    $("#none").hidden = !!count;
    $("#none").textContent = input.value
      ? tr("没有匹配项，请清空搜索")
      : tr("暂无内容");
  };
  input.oninput = filter;
  filter();
}
const foldedNodes = new Set<string>();
function siblings(p: Pack) {
  return branching.siblings(S.chats, p);
}
function newBranch(p: Pack) {
  const c = branching.fork(
    S.chats,
    p,
    english ? p.name + " · Follow-up " + (siblings(p).length + 1) : undefined,
  );
  delete p.policy;
  S.chats.push(c);
  foldedNodes.delete(p.c);
  return c;
}
function branches(p: Pack) {
  sheet(
    p.name,
    item("fork", "GitBranch", tr("新开分支"), p.id) +
      siblings(p)
        .map((c) => item("switch", "MessageCircle", c.name, c.id))
        .join(""),
    () => detail(p),
  );
}
function drawer() {
  sheet(
    "FoldChat",
    '<div class="quick">' +
      btn("new", "SquarePen", tr("新聊天"), "", "", tr("新聊天")) +
      btn("search", "Search", tr("全文搜索")) +
      btn("marks", "Bookmark", tr("全部书签")) +
      btn("files", "Layers", tr("导入与导出")) +
      btn(
        "theme",
        "Sun",
        tr("外观 · ") +
          (
            { auto: tr("跟随系统"), dark: tr("深色"), light: tr("浅色") } as any
          )[S.theme],
      ) +
      tr(
        '</div><input id="treeQ" placeholder="搜索聊天和项目" aria-label="搜索聊天和项目"><div id="tree"></div>',
      ),
    undefined,
    true,
  );
  const input = $("#treeQ") as HTMLInputElement;
  input.oninput = () => drawTree();
  drawTree();
}
function drawTree(side = false) {
  const query = ($(side ? "#sideQ" : "#treeQ") as HTMLInputElement).value
    .trim()
    .toLowerCase();
  const tree = branching.tree(S.chats);
  const roots = flags.branching
    ? tree.roots
    : [...S.chats].sort((a, b) => b.time - a.time);
  const folders = [
    ...new Set(roots.map((c) => c.folder).filter(Boolean)),
  ] as string[];
  function row(c: Chat, depth = 0): string {
    const children = flags.branching ? (tree.children.get(c.id) ?? []) : [];
    const collapsed = !query && foldedNodes.has(c.id);
    const content = collapsed
      ? ""
      : children.map((y) => row(y, depth + 1)).join("");
    if (
      query &&
      !content &&
      !(c.name + " " + (c.folder || "")).toLowerCase().includes(query)
    )
      return "";
    return (
      '<div class="node ' +
      (c.parent && flags.branching ? "fork " : "") +
      (C === c ? "current" : "") +
      '" style="--depth:' +
      Math.min(3, depth) +
      '">' +
      btn(
        "switch",
        c.parent && flags.branching ? "GitBranch" : "MessageCircle",
        c.name,
        c.id,
        "nodeLabel",
        c.name,
      ) +
      (children.length
        ? btn(
            "toggleTree",
            collapsed ? "ChevronRight" : "ChevronDown",
            collapsed ? tr("展开聊天分支") : tr("收起聊天分支"),
            c.id,
          )
        : "") +
      btn("nodeMenu", "Ellipsis", tr("聊天操作"), c.id) +
      "</div>" +
      content
    );
  }
  const groups = folders
    .map((f, i) => {
      const key = "f:" + f,
        collapsed = !query && foldedNodes.has(key);
      const body = roots
        .filter((c) => c.folder === f)
        .map((c) => row(c, 1))
        .join("");
      if (!body && query) return "";
      return (
        '<div class="node folder">' +
        btn("folder", "FolderOpen", f, String(i), "nodeLabel", f) +
        btn(
          "folder",
          collapsed ? "ChevronRight" : "ChevronDown",
          tr("展开或收起项目"),
          String(i),
        ) +
        btn("inFolder", "SquarePen", tr("在项目中新建聊天"), String(i)) +
        "</div>" +
        (collapsed ? "" : body)
      );
    })
    .join("");
  const other = roots
    .filter((c) => !c.folder)
    .map((c) => row(c))
    .join("");
  $(side ? "#sideTree" : "#tree").innerHTML =
    (groups ? tr("<small>项目</small>") + groups : "") +
      (other ? tr("<small>聊天</small>") + other : "") ||
    tr("<small>没有匹配的聊天</small>");
  folderNames = folders;
}
let folderNames: string[] = [];
function nodeMenu(c: Chat) {
  sheet(
    c.name,
    item("nodeName", "PenLine", tr("重命名"), c.id) +
      (c.parent
        ? item("switch", "GitBranch", tr("回到上级聊天"), c.parent)
        : item("assign", "FolderOpen", tr("设置项目名称"), c.id) +
          (c.folder ? item("unfile", "X", tr("移出项目"), c.id) : "")) +
      item("switch", "MessageCircle", tr("打开聊天"), c.id),
    drawer,
  );
}
function unfoldPath(c: Chat) {
  let z: Chat | undefined = c;
  while (z) {
    foldedNodes.delete(z.id);
    if (z.folder) foldedNodes.delete("f:" + z.folder);
    z = S.chats.find((y) => y.id === z?.parent);
  }
}
function directory(tab = "questions") {
  const packs = S.packs.filter((p) => p.c === C.id),
    marks = S.marks.filter((b) => b.c === C.id);
  const questions = C.m.filter((x) => x.q);
  const current = find(readAnchor()[0].split(":")[0])?.t;
  const tabs = [
    ["questions", tr("提问"), questions.length],
    ["groups", tr("问题包"), packs.length],
    ["saved", tr("书签"), marks.length],
  ].filter(
    ([key]) =>
      key === "questions" ||
      (key === "saved" && flags.bookmarks) ||
      (key === "groups" && flags.folding),
  );
  const top =
    "<div class=tabs>" +
    tabs
      .map(([key, label, count]) =>
        btn(
          "tab",
          "",
          String(label),
          String(key),
          key === tab ? "on" : "",
          label + " " + count,
        ),
      )
      .join("") +
    "</div>";
  const entries =
    tab === "questions"
      ? questions
          .map(
            (x) =>
              '<button class="entry ' +
              (x.t === current ? "here" : "") +
              '" data-a="locate" data-id="' +
              x.id +
              '"><small>' +
              String(x.t).padStart(2, "0") +
              "</small><span>" +
              esc(plain(x)) +
              "</span></button>",
          )
          .join("")
      : tab === "groups"
        ? packs
            .map(
              (p) =>
                "<div class=row>" +
                btn(
                  "read",
                  "Layers",
                  p.name,
                  p.id,
                  "grow item",
                  p.name + " · " + p.ids.length + tr(" 条"),
                ) +
                btn("detail", "Ellipsis", tr("管理"), p.id) +
                "</div>",
            )
            .join("")
        : marks.map((b) => item("jump", "Bookmark", b.name, b.id)).join("");
  catalog(tr("聊天目录"), top, entries, false, menu);
  dlg.classList.add("directory");
  const results = $("#results"),
    here = results.querySelector<HTMLElement>(".here");
  if (here) results.scrollTop = here.offsetTop - results.clientHeight / 2;
  const input = dlg.querySelector("input")!;
  input.addEventListener("input", () => (results.scrollTop = 0));
}
function quickGuide() {
  const step = (title: string, body: string) =>
    '<div class="guideStep"><b>' + title + "</b><p>" + body + "</p></div>";
  sheet(
    word("使用指南", "Quick guide"),
    (flags.folding
      ? step(
          word("把不同位置的消息归为一包", "Group scattered messages"),
          word(
            "从右上角菜单进入「选择消息」，点选几条消息后归包。点箭头同步收放各段，点包名集中阅读。",
            "Choose Select messages in the top menu and group several messages. Use an arrow to toggle all segments or select the title to read the pack.",
          ),
        )
      : "") +
      (flags.branching && flags.folding
        ? step(
            word("从问题包追问", "Follow up"),
            word(
              "点包名进入追问分支。之后可从聊天列表的分支图标重新进入。",
              "Open a pack and choose a follow-up branch. Reopen it from the chat tree.",
            ),
          )
        : "") +
      (flags.floatingActions
        ? step(
            word("操作长回答", "Long answers"),
            word(
              "左滑回答打开操作栏。宽屏也可点回答下方的叠层按钮。",
              "Swipe left on an answer or use the layers button beneath it on wider screens.",
            ),
          )
        : "") +
      (flags.context
        ? step(
            word("确认发送范围", "Check context"),
            word(
              "点输入框上方的预览，检查本轮使用哪些消息。",
              "Preview above the composer to see which messages are included.",
            ),
          )
        : "") +
      step(
        word("关于演示", "About the demo"),
        word("回复由本地模拟生成。", "Replies are simulated locally."),
      ) +
      (flags.folding ? item("select", "CheckCheck", tr("选择消息")) : ""),
    menu,
  );
}
function menu() {
  sheet(
    C.name,
    item("learn", "BookOpen", word("使用指南", "Quick guide")) +
      item("index", "Menu", tr("聊天目录")) +
      item("searchHere", "Search", tr("搜索本聊天")) +
      item("local", "Bookmark", tr("本聊天书签")) +
      item("packs", "Layers", tr("问题包")) +
      item("select", "CheckCheck", tr("选择消息")) +
      item("raw", "Menu", raw ? tr("恢复分组") : tr("原始时间线")) +
      item("rename", "PenLine", tr("重命名聊天")) +
      (undo ? item("undo", "RotateCcw", tr("撤销上次整理")) : "") +
      item(
        "autoRail",
        "ArrowDown",
        tr("滚动时收起操作栏 · ") + (autoRail ? tr("开") : tr("关")),
      ) +
      item("demo", "MapPin", tr("体验长回答 · 第 45 轮")),
  );
}
function more(x: Msg) {
  if (x.pending) return toast(tr("请等待生成结束"));
  sheet(
    (x.q ? tr("提问") : tr("回答")) + " · " + x.t,
    (receipt?.id === x.id
      ? item("audit", "Layers", tr("查看本次上下文"), x.id)
      : "") +
      item("rail", "Menu", tr("打开操作栏"), x.id) +
      item("copy", "Copy", tr("复制全文"), x.id) +
      item(
        "star",
        "Bookmark",
        mark(x.id) ? tr("移除书签") : tr("添加书签"),
        x.id,
      ) +
      item("pair", "CheckCheck", tr("收藏整轮"), x.id) +
      item(
        "choose",
        "FolderPlus",
        owner(x.id) ? tr("移动到问题包") : tr("加入问题包"),
        x.id,
      ) +
      (owner(x.id)
        ? item("detail", "Layers", tr("管理所属包"), owner(x.id)!.id)
        : "") +
      item("select", "Check", tr("选择消息"), x.id) +
      (!x.q
        ? item("retry", "RotateCcw", tr("模拟重新生成"), x.id) +
          item("vote", "ThumbsUp", tr("赞"), x.id) +
          item("vote", "ThumbsDown", tr("踩"), x.id)
        : ""),
  );
}

function setAll(fold: boolean) {
  change(
    () => {
      raw = false;
      temp.clear();
      S.packs = folding.setFolded(S.packs, C.id, fold);
    },
    fold ? tr("全部已折叠") : tr("全部已展开"),
  );
}
function packs() {
  catalog(
    tr("问题包"),
    btn("collapse", "", tr("全部折叠"), "", "", tr("全部折叠")) +
      btn("expand", "", tr("全部展开"), "", "", tr("全部展开")),
    S.packs
      .filter((p) => p.c === C.id)
      .map((p) =>
        item(
          "detail",
          "Layers",
          p.name + " · " + p.ids.length + tr(" 条"),
          p.id,
        ),
      )
      .join(""),
    false,
    menu,
  );
}
function detail(p: Pack) {
  sheet(
    p.name,
    item("read", "Layers", tr("集中阅读"), p.id) +
      item(
        "branches",
        "GitBranch",
        tr("追问分支 · ") + siblings(p).length,
        p.id,
      ) +
      item("pname", "PenLine", tr("重命名"), p.id) +
      item("add", "Plus", tr("继续添加"), p.id) +
      item("unpack", "Trash2", tr("解除打包，保留原文"), p.id) +
      p.ids
        .map(
          (id) =>
            "<div class=row>" +
            btn(
              "locate",
              "",
              plain(find(id)).slice(0, 38),
              id,
              "grow",
              plain(find(id)).slice(0, 38),
            ) +
            btn("remove", "X", tr("移出"), id) +
            "</div>",
        )
        .join(""),
    packs,
  );
}
let picked: string[] = [],
  dest = "";
function choose(id = "") {
  picked = id ? [id] : Array.from(sel || []);
  if (!picked.length) return toast(tr("请先选择消息"));
  if (dest && !id) return review(S.packs.find((p) => p.id === dest)!);
  sheet(
    tr("整理 ") + picked.length + tr(" 条消息"),
    item("create", "Plus", tr("新建问题包")) +
      S.packs
        .filter((p) => p.c === C.id)
        .map((p) =>
          item(
            "into",
            "Layers",
            p.name +
              " · " +
              (/^\d{13}$/.test(p.id)
                ? new Date(Number(p.id)).toLocaleTimeString()
                : tr("已导入")) +
              " · " +
              p.ids.length +
              tr(" 条"),
            p.id,
          ),
        )
        .join(""),
  );
}
let confirmFn: () => void;
function confirmSheet(
  title: string,
  html: string,
  fn: () => void,
  prev?: () => void,
) {
  confirmFn = fn;
  sheet(
    title,
    html + btn("confirm", "", tr("确认"), "", "primary item", tr("确认")),
    prev,
  );
}
function review(p: Pack) {
  const conflicts = picked.filter((id) => owner(id) && owner(id) !== p),
    fresh = picked.filter((id) => !owner(id));
  confirmSheet(
    p.name,
    (conflicts.length
      ? tr('<label><input style="width:auto" type=checkbox>移动 ') +
        conflicts.length +
        tr(" 条（来自 ") +
        esc([...new Set(conflicts.map((id) => owner(id)!.name))].join("、")) +
        tr("，空包解散）</label>")
      : "") +
      "<p id=preview></p>" +
      (p.fold ? tr("<p>保存后将收起</p>") : ""),
    () => {
      const add = ids();
      change(
        () => {
          S.packs = folding.assign(C, S.packs, p, add, true);
          dest = "";
          temp.delete(p.id);
          raw = false;
        },
        tr("已加入问题包"),
        "undo",
        tr("撤销"),
        "",
        [add[0] + ":0", 12],
      );
    },
    () => chooseAgain(),
  );
  const ids = () =>
    fresh.concat(dlg.querySelector("input")?.checked ? conflicts : []);
  const update = () => {
    const set = new Set([...p.ids, ...ids()]);
    $("#preview").textContent =
      tr("共 ") +
      set.size +
      tr(" 条 · ") +
      C.m.filter((x, i) => set.has(x.id) && !set.has(C.m[i - 1]?.id)).length +
      tr(" 段 · 新增 ") +
      ids().length +
      tr(" 条");
    (dlg.querySelector("[data-a=confirm]") as HTMLButtonElement).disabled =
      !ids().length;
  };
  dlg.onchange = update;
  update();
}
function chooseAgain() {
  choose(sel ? "" : picked[0]);
}
function select(id = "") {
  out.innerHTML = "";
  const v = readAnchor();
  close();
  sel = new Set();
  range = false;
  last = "";
  render(v);
  if (id) toggle(id);
}
function toggle(id: string) {
  if (find(id).pending) return toast(tr("生成中"));
  if (range && last) {
    const a = C.m.indexOf(find(last)),
      b = C.m.indexOf(find(id));
    let skipped = 0;
    for (const x of C.m.slice(Math.min(a, b), Math.max(a, b) + 1))
      if (document.getElementById(x.id) && !x.pending) sel!.add(x.id);
      else skipped++;
    if (skipped) toast(tr("跳过 ") + skipped + tr(" 条"));
    range = false;
  } else if (sel!.has(id)) sel!.delete(id);
  else sel!.add(id);
  last = id;
  highlightSelection();
}
function highlightSelection() {
  list
    .querySelectorAll("article")
    .forEach((el) => el.classList.toggle("selected", sel!.has(el.id)));
  bars();
}
let local = false;
function marks() {
  catalog(
    local ? tr("本聊天书签") : tr("全部书签"),
    item("filter", "Search", local ? tr("显示全部") : tr("只看本聊天")),
    S.marks
      .filter((b) => !local || b.c === C.id)
      .map((b) => {
        const c = S.chats.find((c) => c.id === b.c),
          x = c?.m.find((x) => x.id === b.m);
        return (
          '<div class=row><button class="grow item" data-a=jump data-id="' +
          b.id +
          '"><span>' +
          esc(b.name) +
          "<small>" +
          esc(
            x
              ? (b.turn ? tr("整轮") : x.q ? tr("提问") : tr("回答")) +
                  " · " +
                  c!.name +
                  " · " +
                  (owner(x.id)?.name || "") +
                  " " +
                  plain(x).slice(0, 25)
              : tr("目标已失效"),
          ) +
          "</small></span></button>" +
          btn("bm", "Ellipsis", tr("管理书签"), b.id) +
          "</div>"
        );
      })
      .join(""),
    false,
    local ? menu : drawer,
  );
}
function star(x: Msg, pair = false, k = 0) {
  const id = uid();
  const result = bookmarks.toggle(C, S.marks, {
    id,
    messageId: x.id,
    turn: pair,
    block: k,
  });
  const b = !result.added;
  change(
    () => {
      S.marks = result.marks;
    },
    b ? tr("已移除") : tr("已加书签"),
    b ? "undo" : "bname",
    b ? tr("撤销") : tr("命名"),
    id,
    undefined,
    x,
  );
}
function switchChat(c: Chat) {
  out.innerHTML = "";
  close();
  C.anchor = reader?.anchor ?? readAnchor();
  reader = undefined;
  C = c;
  unfoldPath(c);
  S.current = c.id;
  raw = false;
  temp.clear();
  returnTo = null;
  dest = "";
  sel = null;
  render(c.anchor);
  save();
}
function jump(b: Mark) {
  const plan = navigation.locate(S.chats, flags.folding ? S.packs : [], b);
  if (!plan) return toast(tr("目标已失效"));
  const { chat: c, message: x } = plan;
  const from = {
    c: C,
    v: reader?.anchor ?? readAnchor(),
    raw,
    temp: new Set(temp),
  };
  switchChat(c);
  returnTo = from;
  for (const id of plan.expand) temp.add(id);
  const v: [string, number] = [
    x.id + ":" + plan.block,
    list.clientHeight * 0.2,
  ];
  render(v);
  const token = nav;
  let frames = 3;
  function fix() {
    if (token !== nav) return;
    restore(v);
    if (--frames) requestAnimationFrame(fix);
  }
  requestAnimationFrame(fix);
  for (const y of plan.matches) {
    const el = b.turn
      ? document.getElementById(y.id)
      : $('[data-key="' + v[0] + '"]');
    el?.classList.add("flash");
    setTimeout(() => el?.classList.remove("flash"), 1500);
  }
  save();
}
function locate(x: Msg) {
  jump({ id: "", c: C.id, m: x.id, k: 0, turn: false, name: "" });
}
let receipt:
  | { id: string; policy: Policy; built: ReturnType<typeof assembleContext> }
  | undefined;
function send(retry?: Msg, fromPack?: string) {
  if (reader) {
    const p = reader.pack,
      question = p.draft?.trim();
    if (!question) return;
    const c = siblings(p)[0] ?? newBranch(p);
    if (c.m.some((x) => x.pending))
      return toast(tr("此分支正在回答，请稍后再试"));
    p.draft = "";
    switchChat(c);
    send(undefined, question);
    return;
  }
  const c = C,
    draft = fromPack ?? c.draft.trim();
  if (c.m.some((x) => x.pending) || (!retry && !draft)) return;
  const t = retry?.t ?? Math.max(0, ...c.m.map((z) => z.t)) + 1;
  if (!retry) {
    if (!c.m.length && !c.parent) c.name = draft.slice(0, 20);
    c.m.push(make(t, true, draft));
    if (!fromPack) c.draft = "";
  }
  const q = c.m.find((x) => x.q && x.t === t)!;
  const built = payload(flags.context ? sources().policy : { mode: "none" }, q);
  const history = built.messages;
  const x = make(t, false, "");
  x.pending = true;
  x.retry = retry?.id;
  receipt = { id: x.id, policy: structuredClone(sources().policy), built };
  c.m.push(x);
  c.time = Date.now();
  close();
  render();
  save();
  const text =
    (retry ? tr("重新生成 · ") : "") +
    (flags.context
      ? tr("本地模拟回答 · 引用 ") + built.sourceIds.length + tr(" 条历史")
      : tr("本地模拟回答")) +
    tr("\n\n关于「") +
    history.at(-1)!.content.slice(0, 60) +
    (english ? "”, " : "」，") +
    (history
      .slice(0, -1)
      .find(
        (y) =>
          y.role === "assistant" &&
          y.content.includes(tr("：")) &&
          y.content.split(tr("："))[0].length >= 2 &&
          q.b[0].includes(y.content.split(tr("："))[0]),
      )
      ?.content.split("\n\n")
      .slice(1, 4)
      .join("\n\n") ||
      (flags.floatingActions && flags.bookmarks && flags.folding
        ? tr(
            "可以先列出关键概念，再用一个例子检验理解。你可以试着左滑这条消息，添加书签或加入问题包。",
          )
        : word(
            "可以先列出关键概念，再用一个例子检验理解。",
            "start by listing the key ideas, then test them with an example.",
          )));
  let pos = 0;
  const timer = setInterval(() => {
    if (!x.pending) {
      clearInterval(timer);
      return;
    }
    pos += 3;
    x.b[0] = text.slice(0, pos);
    if (pos >= text.length) x.pending = false;
    if (C === c) {
      const bottom =
          list.scrollHeight - list.scrollTop - list.clientHeight < 65,
        el = document.getElementById(x.id);
      if (el) {
        el.querySelector(".content")!.innerHTML = body(x);
        if (!x.pending) {
          el.outerHTML = article(x);
          sendButton();
        }
        if (bottom) list.scrollTop = list.scrollHeight;
      } else if (!x.pending) sendButton();
      validate();
    }
    if (!x.pending && C === c) refreshChip();
    if (!x.pending || pos % 30 === 0) save();
  }, 60);
}

const controller = floatingActions.createController();
let binding: floatingActions.Binding | null = null,
  g: any,
  blockClick = 0;
let autoRail = true,
  travel = 0,
  steps = 0,
  previousTop = 0,
  previousTime = 0;
function resetTravel() {
  travel = steps = 0;
  previousTop = list.scrollTop;
  previousTime = performance.now();
}
function readingMotion() {
  if (!binding || !autoRail || rail.classList.contains("mini")) return;
  const now = performance.now();
  if (now - previousTime > 180) {
    travel = 0;
    steps = 0;
  }
  travel += Math.abs(previousTop - list.scrollTop);
  steps++;
  previousTime = now;
  previousTop = list.scrollTop;
  if (steps >= 3 && travel > 95 && !rail.contains(document.activeElement))
    rail.classList.add("mini");
}
function closeRail() {
  g = null;
  if (binding) document.getElementById(binding.id)?.classList.remove("bound");
  binding = null;
  rail.innerHTML = "";
  controller.close();
}
function validate() {
  if (!binding) return false;
  const r = document
      .getElementById(binding.id)
      ?.querySelector(".content")
      ?.getBoundingClientRect(),
    v = list.getBoundingClientRect();
  const visible = controller.measure(binding, r, v);
  if (!visible) {
    closeRail();
    return false;
  }
  const label =
    document.getElementById(binding.id)!.dataset.tag! +
    (visible.direction === "up"
      ? " ↑"
      : visible.direction === "down"
        ? " ↓"
        : "");
  const el = rail.querySelector("[data-a=target]")!;
  if (el.textContent !== label) el.textContent = label;
  const mini = rail.querySelector<HTMLElement>("[data-a=resume]")!;
  mini.dataset.label = label;
  mini.setAttribute("aria-label", tr("展开操作栏 ") + label);
  return true;
}
function openRail(id: string, k = 0) {
  if (!flags.floatingActions) return;
  close();
  closeRail();
  const x = find(id);
  if (!x || x.pending) return;
  hideScrub();
  binding = controller.open(id, k);
  resetTravel();
  const el = document.getElementById(id)!;
  el.dataset.tag =
    (x.q ? tr("问") : tr("答")) + String(C.m.indexOf(x) + 1).padStart(2, "0");
  el.classList.add("bound");
  const r = list.getBoundingClientRect();
  rail.style.top =
    r.top + r.height / 2 - $("main").getBoundingClientRect().top + "px";
  rail.className = r.height < 235 ? "compact" : "";
  rail.innerHTML =
    btn("resume", "Ellipsis", tr("展开操作栏"), id) +
    btn("hide", "X", tr("关闭工具栏")) +
    btn("target", "", tr("查看目标"), id) +
    (r.height >= 235
      ? btn("copy", "Copy", tr("复制全文"), id) +
        btn("star", "Bookmark", tr("书签"), id, mark(id) ? "active" : "")
      : "") +
    (r.height >= 325
      ? btn("choose", "FolderPlus", tr("加入问题包"), id) +
        btn("select", "CheckCheck", tr("选择消息"), id)
      : "") +
    btn("more", "Ellipsis", tr("更多操作"), id);
  validate();
}
function scrollUpdate() {
  if (validate()) readingMotion();
  const b = $(".down");
  if (b)
    b.hidden =
      list.scrollHeight - list.scrollTop - list.clientHeight <=
      list.clientHeight;
}
let frame = 0,
  anchorTimer: any;
list.onscroll = () => {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0;
      scrollUpdate();
      syncGuide();
      showScrub();
    });
  clearTimeout(anchorTimer);
  anchorTimer = setTimeout(() => {
    C.anchor = reader?.anchor ?? readAnchor();
    save();
  }, 350);
};
function resize() {
  const v = visualViewport!;
  $("main").style.height = v.height + "px";
  $("main").style.top = v.offsetTop + "px";
  if (binding) {
    const mini = rail.classList.contains("mini");
    openRail(binding.id, binding.k);
    if (binding && mini) rail.classList.add("mini");
  }
}
visualViewport!.onresize = resize;
visualViewport!.onscroll = resize;
new ResizeObserver(resize).observe(list);
// Only the check gutter captures vertical drags. Text stays scrollable.
let brush:
  | {
      pointer: number;
      first: number;
      rows: HTMLElement[];
      base: Set<string>;
      add: boolean;
      y: number;
      start: number;
      moved: boolean;
    }
  | undefined;
let paintFrame = 0;
function paint() {
  cancelAnimationFrame(paintFrame);
  const d = brush;
  if (!d || !sel) return;
  const rect = list.getBoundingClientRect();
  const speed = d.y < rect.top + 40 ? -9 : d.y > rect.bottom - 40 ? 9 : 0;
  if (speed && d.moved) list.scrollTop += speed;
  let end = d.rows.findIndex((el) => el.getBoundingClientRect().bottom >= d.y);
  if (end < 0) end = d.rows.length - 1;
  if (end !== d.first || Math.abs(d.start - d.y) > 7) d.moved = true;
  if (d.moved) {
    sel = new Set(d.base);
    for (const row of d.rows.slice(
      Math.min(end, d.first),
      Math.max(end, d.first) + 1,
    )) {
      if (!find(row.id).pending) d.add ? sel.add(row.id) : sel.delete(row.id);
    }
    last = d.rows[end].id;
    highlightSelection();
  }
  if (speed && d.moved)
    paintFrame = requestAnimationFrame(() => {
      if (brush === d) paint();
    });
}
document.onpointerdown = (e) => {
  g = null;
  const el = e.target as HTMLElement;
  if (sel && e.isPrimary && !dlg.open && el.closest(".sweep") && !range) {
    const rows = Array.from(list.querySelectorAll<HTMLElement>("article"));
    const first = rows.indexOf(el.closest("article")!);
    brush = {
      pointer: e.pointerId,
      rows,
      first,
      base: new Set(sel),
      add: !sel.has(rows[first].id),
      start: e.clientY,
      y: e.clientY,
      moved: false,
    };
    el.closest(".sweep")!.setPointerCapture(e.pointerId);
    return;
  }
  if (!e.isPrimary || dlg.open || sel) return;
  if (
    list.contains(el) &&
    binding &&
    (document.activeElement as HTMLElement)?.closest("aside")
  )
    (document.activeElement as HTMLElement).blur();
  if (rail.contains(el)) {
    g = { rail: true, x: e.clientX, y: e.clientY };
    if (el.closest("[data-a=target]")) rail.classList.add("peek");
    return;
  }
  if (!list.contains(el)) return;
  nav++;
  if (
    e.clientX < 28 ||
    e.clientX > innerWidth - 28 ||
    el.closest("button,a,pre,input,table") ||
    getSelection()?.toString()
  )
    return;
  g = {
    id: el.closest("article")?.id,
    k: Number(el.dataset.k || 0),
    x: e.clientX,
    y: e.clientY,
    s: list.scrollTop,
    time: e.timeStamp,
  };
};
document.onpointermove = (e) => {
  if (brush?.pointer === e.pointerId) {
    brush.y = e.clientY;
    paint();
    return;
  }
  if (!g || g.rail || g.lock) return;
  const x = Math.abs(e.clientX - g.x),
    y = Math.abs(e.clientY - g.y);
  if (!flags.floatingActions && e.clientX < g.x) {
    g = null;
    return;
  }
  if (Math.max(x, y) < 10) return;
  if (y >= x || Math.abs(list.scrollTop - g.s) > 4 || (x < 1.6 * y && x > 20)) {
    g = null;
    return;
  }
  if (x >= 1.6 * y) {
    g.lock = true;
    getSelection()?.removeAllRanges();
    list.setPointerCapture(e.pointerId);
  }
};
document.onpointercancel = () => {
  brush = undefined;
  g = null;
  rail.classList.remove("peek");
};
window.onblur = () => {
  g = null;
};
document.onpointerup = (e) => {
  if (brush?.pointer === e.pointerId) {
    if (brush.moved) blockClick = performance.now() + 160;
    brush = undefined;
    return;
  }
  rail.classList.remove("peek");
  const h = g;
  g = null;
  if (!h) return;
  const dx = e.clientX - h.x;
  if (!floatingActions.swipe(dx, e.clientY - h.y, e.timeStamp - h.time)) return;
  getSelection()?.removeAllRanges();
  if (h.rail && dx > 0) closeRail();
  else if (!h.rail && dx < 0 && h.id) openRail(h.id, h.k);
  else if (dx > 0 && h.x <= 88) drawer();
  else return;
  blockClick = performance.now() + 200;
};
function dismiss() {
  if (prior?.() && !confirm(tr("放弃未保存的名称？"))) return;
  prior = null;
  close();
}
dlg.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
document.onkeydown = (e) => {
  if (!dlg.open && !e.isComposing && !sel) {
    const k = e.key.toLowerCase();
    if (
      k === "?" &&
      !reader &&
      !(e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable]")
    ) {
      e.preventDefault();
      quickGuide();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === "k" && flags.navigation) {
      e.preventDefault();
      scope = "all";
      searchPanel();
      return;
    }
    if (e.altKey && k === "i" && flags.navigation) {
      e.preventDefault();
      directory();
      return;
    }
    if (e.altKey && k === "b" && flags.bookmarks) {
      e.preventDefault();
      local = false;
      marks();
      return;
    }
    if (e.altKey && k === "c" && flags.context) {
      e.preventDefault();
      contextMenu(true);
      return;
    }
  }
  if (e.key === "Escape" && sel && !dlg.open) {
    dest = "";
    sel = null;
    render(readAnchor());
    return;
  }
  if (e.key === "Escape" && !dlg.open) {
    if (reader && !binding) exitReader();
    else closeRail();
  }
};
document.onclick = async (e) => {
  const el = e.target as HTMLElement,
    b = el.closest("button")!,
    a = b?.dataset.a,
    id = b?.dataset.id || "";
  if (busy) return;
  if (performance.now() < blockClick && list.contains(el)) return;
  if (sel && (left.contains(el) || right.contains(el))) return;
  if (el === dlg) {
    const r = dlg.getBoundingClientRect();
    if (e.clientY < r.top || e.clientX > r.right) dismiss();
    return;
  }
  if (
    reader &&
    [
      "choose",
      "select",
      "retry",
      "add",
      "detail",
      "unpack",
      "remove",
      "pname",
    ].includes(a || "")
  ) {
    close();
    toast(tr("请回到原聊天进行整理"));
    return;
  }
  if (rail.contains(el) && (!validate() || (id && id !== binding?.id))) return;
  const art = el.closest("article");
  if (
    art &&
    !el.closest("button,a,input,textarea") &&
    !sel &&
    tablet() &&
    (e.ctrlKey || e.metaKey || e.shiftKey) &&
    (flags.folding || flags.context) &&
    !reader
  ) {
    e.preventDefault();
    select(art.id);
    return;
  }
  if (sel && art) {
    if (e.shiftKey && last) range = true;
    toggle(art.id);
    return;
  }
  if (!b) {
    if (list.contains(el)) closeRail();
    return;
  }
  if (
    [
      "sideHide",
      "language",
      "sideGuide",
      "sideTheme",
      "guideTab",
      "guidePack",
      "guideBack",
      "sideJump",
      "shortcuts",
    ].includes(a || "") &&
    doLayout(a!, id)
  )
    return;
  const x = find(id),
    p = S.packs.find((o) => o.id === id)!,
    bm = S.marks.find((o) => o.id === id)!;
  switch (a) {
    case "audit":
      if (receipt?.id === id) {
        staged = receipt.policy;
        contextPreview(true);
      }
      break;
    case "ctxSelect": {
      const ids = C.m
        .filter((m) => sel?.has(m.id) && !m.pending && !m.stopped)
        .map((m) => m.id);
      if (!ids.length) return toast(tr("请先选中已完成的消息"));
      staged = { mode: "custom", ids };
      contextMenu();
      break;
    }
    case "ctx":
      contextMenu(true);
      break;
    case "ctxPick":
      if (id === "custom") picker();
      else {
        staged = { mode: id as ContextMode };
        contextMenu();
      }
      break;
    case "ctxApply":
      applyContext();
      break;
    case "ctxView":
      staged = structuredClone(sources().policy);
      contextPreview();
      break;
    case "ctxPreview":
      contextPreview();
      break;
    case "read":
      readPack(p);
      break;
    case "leave":
      exitReader();
      break;
    case "chapters":
      sheet(
        reader!.pack.name,
        reader!.pack.ids
          .map((mid) =>
            item(
              "chapter",
              "MapPin",
              tr("第 ") +
                find(mid).t +
                tr(" 轮 · ") +
                plain(find(mid)).slice(0, 32),
              mid,
            ),
          )
          .join(""),
      );
      break;
    case "chapter":
      close();
      restore([id + ":0", 24]);
      break;
    case "source": {
      const v = readAnchor(),
        m = find(v[0].split(":")[0]);
      if (m)
        jump({
          id: "",
          c: C.id,
          m: m.id,
          k: Number(v[0].split(":")[1]),
          turn: false,
          name: "",
        });
      break;
    }
    case "index":
      directory();
      break;
    case "tab":
      directory(id);
      break;
    case "collapse":
      setAll(true);
      break;
    case "expand":
      setAll(false);
      break;
    case "autoRail":
      autoRail = !autoRail;
      Object.assign(S, { autoRail });
      save();
      menu();
      break;
    case "resume":
      rail.classList.remove("mini");
      resetTravel();
      break;
    case "back":
      if (!prior?.() || confirm(tr("放弃编辑？"))) {
        prior = null;
        back?.();
      }
      break;
    case "close":
      dismiss();
      break;
    case "files":
      files();
      break;
    case "one":
    case "everything":
      download(a === "one");
      break;
    case "import":
      $("#file").click();
      break;
    case "search":
    case "searchHere":
      scope = a === "search" ? "all" : "current";
      searchPanel();
      break;
    case "scope":
      scope = id;
      searchResults();
      break;
    case "role":
      role = id;
      searchResults();
      break;
    case "hit": {
      searchY = $("#results").scrollTop;
      jump(hits[Number(id)]);
      if (returnTo) {
        returnTo.search = true;
        bars();
      }
      break;
    }
    case "reopen": {
      const f = returnTo;
      switchChat(f.c);
      raw = f.raw;
      temp = f.temp;
      render(f.v);
      searchPanel(true);
      break;
    }
    case "toggleTree":
    case "folder": {
      const key = a === "folder" ? "f:" + folderNames[Number(id)] : id;
      foldedNodes.has(key) ? foldedNodes.delete(key) : foldedNodes.add(key);
      drawTree(!!el.closest("#historyPane"));
      break;
    }
    case "inFolder": {
      const c = chat(tr("新聊天"));
      c.folder = folderNames[Number(id)];
      S.chats.unshift(c);
      switchChat(c);
      break;
    }
    case "nodeMenu":
      nodeMenu(S.chats.find((c) => c.id === id)!);
      break;
    case "assign":
    case "nodeName":
    case "unfile": {
      const c = S.chats.find((c) => c.id === id)!;
      if (a === "unfile") {
        delete c.folder;
        save();
        drawer();
        break;
      }
      edit(
        a === "assign" ? tr("项目名称 · 同名自动归组") : tr("重命名聊天"),
        a === "assign" ? c.folder || "" : c.name,
        (n) => {
          if (a === "assign") c.folder = n;
          else c.name = n;
          unfoldPath(c);
          save();
          if (c === C) bars();
          drawer();
        },
        () => nodeMenu(c),
      );
      break;
    }
    case "lineage": {
      const source =
        flags.folding &&
        S.packs.find((y) => y.id === C.sourcePack && y.c === C.parent);
      sheet(
        C.name,
        item("switch", "MessageCircle", tr("返回上级聊天"), C.parent) +
          (source
            ? item(
                "origin",
                "Layers",
                tr("查看来源包 · ") + source.name,
                source.id,
              )
            : tr("<small>来源问题包已解除，分支独立保留。</small>")) +
          item("nodeName", "PenLine", tr("重命名分支"), C.id),
      );
      break;
    }
    case "origin":
      switchChat(S.chats.find((c) => c.id === p.c)!);
      readPack(p);
      break;
    case "branches":
      branches(p);
      break;
    case "fork": {
      const c = newBranch(p);
      switchChat(c);
      $("textarea").focus();
      break;
    }
    case "drawer":
      if (tablet()) doLayout("sideHide", "");
      else drawer();
      break;
    case "theme":
      S.theme =
        S.theme === "auto" ? "dark" : S.theme === "dark" ? "light" : "auto";
      theme();
      drawer();
      save();
      break;
    case "learn":
      quickGuide();
      break;
    case "menu":
      menu();
      break;
    case "new": {
      const c = chat(tr("新聊天"));
      S.chats.unshift(c);
      switchChat(c);
      break;
    }
    case "switch":
      switchChat(S.chats.find((c) => c.id === id)!);
      break;
    case "mode":
      sheet(tr("对话模式"), item("close", "Check", tr("本地模拟 · 无需联网")));
      break;
    case "rename":
      edit(
        tr("聊天名称"),
        C.name,
        (n) => {
          C.name = n;
          save();
          close();
        },
        menu,
      );
      break;
    case "demo":
      if (C.m[89]) {
        locate(C.m[89]);
        returnTo = null;
        bars();
      } else {
        close();
        toast(tr("请打开操作系统复习聊天"));
      }
      break;
    case "hint":
      S.hint = false;
      list.querySelectorAll(".hint").forEach((e) => e.remove());
      save();
      break;
    case "plus":
    case "voice":
      sheet(
        tr("本地演示"),
        item(
          "insert",
          a === "plus" ? "Plus" : "Mic",
          a === "plus" ? tr("插入示例附件") : tr("模拟语音转文字"),
          a,
        ),
      );
      break;
    case "insert":
      close();
      C.draft +=
        id === "plus"
          ? tr("[示例附件：复习笔记.txt]")
          : tr("请帮我复习虚拟内存。");
      bars();
      save();
      break;
    case "send":
      send();
      break;
    case "retry":
      send(x);
      break;
    case "stop": {
      const y = C.m.find((x) => x.pending)!;
      y.stopped = true;
      y.pending = false;
      y.b[0] ||= "…";
      render(readAnchor());
      save();
      break;
    }
    case "bottom":
      list.scrollTop = list.scrollHeight;
      break;
    case "rail":
      openRail(id);
      break;
    case "target":
      sheet(
        plain(x).slice(0, 22),
        item("locate", "ArrowUp", tr("回到消息开头"), id),
      );
      break;
    case "hide":
      closeRail();
      break;
    case "more":
      more(x);
      break;
    case "copy":
      close();
      try {
        await navigator.clipboard.writeText(plain(x));
        toast(
          tr("已复制") +
            (x.q ? tr("提问") : tr("回答")) +
            (C.m.indexOf(x) + 1) +
            tr(" 全文"),
        );
      } catch {
        sheet(
          tr("请手动复制"),
          "<textarea readonly>" + esc(plain(x)) + "</textarea>",
        );
        dlg.querySelector("textarea")!.select();
      }
      break;
    case "vote": {
      const i =
        b.getAttribute("aria-label") === tr("赞") ? "ThumbsUp" : "ThumbsDown";
      S.votes[id] = S.votes[id] === i ? "" : i;
      document.getElementById(id)!.querySelector(".actions")!.innerHTML =
        actions(x);
      close();
      save();
      break;
    }
    case "star":
    case "pair":
      star(x, a === "pair", binding?.k);
      break;
    case "marks":
    case "local":
      local = a === "local";
      marks();
      break;
    case "filter":
      local = !local;
      marks();
      break;
    case "jump":
      jump(bm);
      break;
    case "bm":
      sheet(
        bm.name,
        item("bname", "PenLine", tr("命名"), id) +
          item("bdel", "Trash2", tr("移除书签"), id),
        marks,
      );
      break;
    case "bname":
      if (bm)
        edit(
          tr("书签名称"),
          bm.name,
          (n) => change(() => (bm.name = n), tr("已命名")),
          marks,
        );
      break;
    case "bdel":
      change(() => (S.marks = S.marks.filter((o) => o !== bm)), tr("已移除"));
      break;
    case "return": {
      const f = returnTo;
      switchChat(f.c);
      raw = f.raw;
      temp = f.temp;
      render(f.v);
      break;
    }
    case "locate":
      locate(x);
      break;
    case "raw": {
      const v = readAnchor();
      raw = !raw;
      close();
      render(v);
      break;
    }
    case "select":
      dest = "";
      select(id);
      break;
    case "cancel":
      dest = "";
      sel = null;
      render(readAnchor());
      break;
    case "turn":
      if (last) {
        C.m
          .filter((y) => y.t === find(last).t && !y.pending)
          .forEach((y) => sel!.add(y.id));
        highlightSelection();
      } else toast(tr("请先点选一条"));
      break;
    case "range":
      if (last) {
        range = !range;
        bars();
      } else toast(tr("请先选择起点"));
      break;
    case "clear":
      sel!.clear();
      last = "";
      range = false;
      highlightSelection();
      break;
    case "all":
      list.querySelectorAll("article").forEach((el) => {
        if (!find(el.id).pending) sel!.add(el.id);
      });
      highlightSelection();
      break;
    case "choose":
      choose(id);
      break;
    case "create":
      edit(
        tr("新建问题包"),
        plain(picked.map(find).find((y) => y.q) || find(picked[0])).slice(
          0,
          16,
        ),
        (name) =>
          review({
            id: String(Date.now()),
            name,
            c: C.id,
            ids: [],
            fold: false,
          }),
        chooseAgain,
      );
      break;
    case "into":
      review(p);
      break;
    case "confirm":
      confirmFn();
      break;
    case "packs":
      packs();
      break;
    case "detail":
      detail(p);
      break;
    case "add":
      dest = id;
      select();
      break;
    case "pname":
      edit(
        tr("重命名"),
        p.name,
        (n) => change(() => (p.name = n), tr("已重命名")),
        () => detail(p),
      );
      break;
    case "fold": {
      const h = b.parentElement!;
      const chosen = sel;
      change(
        () => {
          S.packs = folding.setFolded(
            S.packs,
            C.id,
            temp.has(id) || !p.fold,
            id,
          );
          temp.delete(id);
        },
        tr("已切换全部段"),
        "undo",
        tr("撤销"),
        "",
        [
          h.dataset.key!,
          h.getBoundingClientRect().top - list.getBoundingClientRect().top,
        ],
        undefined,
        chosen ? undefined : id,
      ).then(() => {
        if (chosen) {
          sel = chosen;
          render(readAnchor());
        }
      });
      break;
    }
    case "remove": {
      const o = owner(id)!;
      if (
        o.ids.length === 1 &&
        !confirm(tr("最后一条移出后将解散问题包，继续？"))
      )
        return;
      change(() => {
        S.packs = folding.remove(S.packs, o.id, id);
      }, tr("已移出"));
      break;
    }
    case "unpack":
      change(() => (S.packs = folding.remove(S.packs, p.id)), tr("已解除打包"));
      break;
    case "undo":
      if (undo) {
        const v = readAnchor();
        Object.assign(S, undo);
        undo = null;
        close();
        render(v);
        save();
        toast(tr("已撤销"));
      }
      break;
  }
};
async function init() {
  if (playgroundParams) S = example(flags);
  else
    try {
      db = await openDB("FoldChat", 1, {
        upgrade(db) {
          db.createObjectStore("state");
        },
      });
      S = await db.get("state", "v1");
    } catch {
      db = null;
      toast(tr("存储不可用，仅本次有效"));
    }
  if (!S) {
    S = seed();
    tagDemo(S);
  } else localizeDemo(S, seed);
  autoRail = (S as any).autoRail !== false;
  C = S.chats.find((c) => c.id === S.current) || S.chats[0];
  for (const c of S.chats)
    for (const x of c.m)
      if (x.pending) {
        x.pending = false;
        x.stopped = true;
      }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  theme();
  render(C.anchor);
  save();
  window.onpagehide = () => {
    C.anchor = reader?.anchor ?? readAnchor();
    save();
  };
}
import { archive, decode, maxSize } from "./archive";
function files() {
  sheet(
    tr("聊天数据"),
    tr(
      '<p class="muted">JSON 文件含消息、草稿、问题包、书签和评价。文件未加密，请妥善保管。</p>',
    ) +
      item("one", "ArrowDown", tr("导出当前聊天")) +
      item("everything", "ArrowDown", tr("导出全部聊天")) +
      item("import", "ArrowUp", tr("导入为新副本")) +
      '<input type=file id=file hidden accept=".json,application/json"><small id=error></small>',
    drawer,
  );
  const input = $("#file") as HTMLInputElement;
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > maxSize) throw Error(tr("文件超过 16 MB"));
      const batch = decode(await file.text());
      if (!dlg.open || !input.isConnected) return;
      confirmSheet(
        tr("确认导入"),
        "<p>" +
          batch.chats.length +
          tr(" 个聊天 · ") +
          batch.packs.length +
          tr(" 个问题包 · ") +
          batch.marks.length +
          tr(
            " 个书签</p><p class=muted>将追加独立副本，保留原有数据。重复导入也会产生新副本。</p><p>",
          ) +
          batch.chats
            .slice(0, 5)
            .map((c) => esc(c.name))
            .join("<br>") +
          "</p>",
        async () => {
          if (!db || S.chats.some((c) => c.m.some((m) => m.pending))) {
            dlg.prepend(
              db ? tr("请先停止生成，再导入。") : tr("本地存储不可用。"),
            );
            return;
          }
          busy = true;
          try {
            const next = {
              ...S,
              chats: [...batch.chats, ...S.chats],
              packs: [...S.packs, ...batch.packs],
              marks: [...batch.marks, ...S.marks],
              votes: { ...S.votes, ...batch.votes },
              current: batch.chats[0].id,
            };
            await db.put("state", next, "v1");
            S = next;
            undo = null;
            switchChat(batch.chats[0]);
            toast(tr("已导入 ") + batch.chats.length + tr(" 个聊天"));
          } catch {
            dlg.prepend(tr("导入失败，请检查存储空间。"));
          } finally {
            busy = false;
          }
        },
        files,
      );
    } catch {
      if (input.isConnected) {
        $("#error").textContent = tr(
          "无法导入，请选择 16 MB 内的有效 FoldChat 备份。原数据未改变。",
        );
        input.value = "";
      }
    }
  };
}
function download(one: boolean) {
  try {
    const url = URL.createObjectURL(
      new Blob([archive(S, one ? C : undefined)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "FoldChat-" + (one ? "chat" : "all") + "-" + Date.now() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("#error").textContent = tr("已请求下载，请检查浏览器下载列表。");
  } catch (e) {
    $("#error").textContent = String((e as Error).message);
  }
}
let hits: Mark[] = [],
  term = "",
  scope = "all",
  role = "both",
  searchY = 0;
function searchPanel(again = false) {
  if (!again) {
    term = "";
    role = "both";
    searchY = 0;
  }
  sheet(
    tr("全文搜索"),
    tr(
      '<input id=query type=search placeholder="搜索提问和回答" aria-label="搜索提问和回答"><div class="tabs">',
    ) +
      btn("scope", "", tr("所有聊天"), "all", "", tr("所有聊天")) +
      btn("scope", "", tr("当前聊天"), "current", "", tr("当前聊天")) +
      '</div><div class="roles">' +
      [tr("全部"), tr("提问"), tr("回答")]
        .map((l, i) => btn("role", "", l, ["both", "q", "a"][i], "", l))
        .join("") +
      "</div><small id=total></small><div id=results></div>",
    scope === "current" ? menu : drawer,
  );
  dlg.classList.add("directory", "searchPanel");
  const input = $("#query") as HTMLInputElement;
  input.value = term;
  input.oninput = () => {
    term = input.value;
    searchResults();
  };
  searchResults(searchY);
  $("#results").scrollTop = searchY;
  input.focus();
}
function searchResults(restoreY = 0) {
  for (const el of Array.from(
    dlg.querySelectorAll<HTMLButtonElement>("[data-a=role],[data-a=scope]"),
  ))
    el.classList.toggle(
      "on",
      el.dataset.id === (el.dataset.a === "role" ? role : scope),
    );
  const key = term.trim().toLowerCase(),
    rows: string[] = [];
  hits = [];
  for (const { c, m, b, k, i } of navigation.search(
    scope === "current" ? [C] : S.chats,
    key,
    role as "q" | "a" | "both",
  )) {
    const snippet =
      (i > 20 ? "…" : "") +
      esc(b.slice(Math.max(0, i - 20), i)) +
      "<mark>" +
      esc(b.slice(i, i + key.length)) +
      "</mark>" +
      esc(b.slice(i + key.length, i + key.length + 40)) +
      (b.length > i + key.length + 40 ? "…" : "");
    const j =
      hits.push({ id: "", c: c.id, m: m.id, k, turn: false, name: "" }) - 1;
    rows.push(
      '<button class="result" data-a=hit data-id="' +
        j +
        '"><small>' +
        esc(c.name) +
        tr(" · 第 ") +
        m.t +
        tr(" 轮 · ") +
        (m.q ? tr("提问") : tr("回答")) +
        (flags.folding && owner(m.id)?.fold ? tr(" · 已折叠") : "") +
        "</small><span>" +
        snippet +
        "</span></button>",
    );
  }
  $("#total").textContent = key
    ? rows.length
      ? rows.length + tr(" 个匹配段落")
      : tr("没有匹配内容，试试其他关键词")
    : tr("输入关键词，搜索已保存的消息。");
  const result = $("#results");
  result.innerHTML = "";
  result.scrollTop = 0;
  let count = 0;
  function moreRows() {
    result.insertAdjacentHTML(
      "beforeend",
      rows.slice(count, count + 60).join(""),
    );
    count += 60;
  }
  moreRows();
  while (
    count < rows.length &&
    result.scrollHeight - result.clientHeight < restoreY
  )
    moreRows();
  result.onscroll = () => {
    if (
      count < rows.length &&
      result.scrollHeight - result.scrollTop - result.clientHeight < 240
    )
      moreRows();
  };
}
function packComposer(p: Pack) {
  if (!flags.branching) {
    foot.innerHTML =
      btn("leave", "Layers", tr("返回聊天"), "", "", tr("返回聊天")) +
      btn("source", "MapPin", tr("查看原文"), "", "", tr("查看原文"));
    return;
  }
  foot.innerHTML =
    '<div class="packNav">' +
    btn("leave", "Layers", tr("返回聊天"), "", "", tr("返回聊天")) +
    btn(
      "branches",
      "GitBranch",
      tr("追问分支"),
      p.id,
      "",
      tr("分支 ") + siblings(p).length,
    ) +
    btn("source", "MapPin", tr("查看原文"), "", "", tr("查看原文")) +
    "</div>" +
    contextChip() +
    tr(
      '<div class=composer><textarea rows=1 aria-label="包内追问" placeholder="',
    ) +
    (siblings(p).length
      ? tr("继续最近分支 · ") + esc(siblings(p)[0].name)
      : tr("发送后新开追问分支")) +
    '">' +
    esc(p.draft || "") +
    "</textarea><span id=send></span></div>";
  const ta = foot.querySelector("textarea")!;
  ta.oninput = () => {
    p.draft = ta.value;
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      save();
      if (guideMode === "context") renderGuide();
    }, 250);
  };
  ta.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };
  sendButton();
}
const scrub = document.createElement("button"),
  preview = document.createElement("div");
scrub.id = "scrub";
scrub.setAttribute("aria-label", tr("拖动定位提问"));
scrub.innerHTML = svg.Menu;
preview.id = "previewTurn";
$("main").append(scrub, preview);
let scrubTimer: any,
  scrubbing = false,
  turns: Msg[] = [],
  targetIndex = 0;
function hideScrub() {
  scrubbing = false;
  scrub.hidden = preview.hidden = true;
}
hideScrub();
function showScrub() {
  if (
    !flags.navigation ||
    scrubbing ||
    sel ||
    reader ||
    binding ||
    dlg.open ||
    turns.length < 10
  )
    return;
  const r = list.getBoundingClientRect();
  if (r.height < 240) return;
  const m = find(readAnchor()[0].split(":")[0]);
  targetIndex = Math.max(
    0,
    turns.findIndex((q) => q.t === m?.t),
  );
  scrub.hidden = false;
  positionThumb();
  clearTimeout(scrubTimer);
  scrubTimer = setTimeout(hideScrub, 1800);
}
function positionThumb() {
  const r = list.getBoundingClientRect(),
    top = r.top - $("main").getBoundingClientRect().top;
  const y = top + 28 + (targetIndex / (turns.length - 1)) * (r.height - 56);
  scrub.style.top = y + "px";
  preview.style.top = y + "px";
  if (scrubbing)
    preview.innerHTML =
      tr("<small>第 ") +
      (targetIndex + 1) +
      " / " +
      turns.length +
      tr(" 轮</small><br>") +
      esc(plain(turns[targetIndex]).slice(0, 32));
}
scrub.onpointerdown = (e) => {
  e.stopPropagation();
  clearTimeout(scrubTimer);
  scrubbing = true;
  preview.hidden = false;
  scrub.setPointerCapture(e.pointerId);
  positionThumb();
};
scrub.onpointermove = (e) => {
  if (!scrubbing) return;
  const r = list.getBoundingClientRect();
  targetIndex = Math.min(
    turns.length - 1,
    Math.max(
      0,
      Math.round(
        ((e.clientY - r.top - 28) / (r.height - 56)) * (turns.length - 1),
      ),
    ),
  );
  positionThumb();
};
scrub.onpointerup = (e) => {
  if (!scrubbing) return;
  e.stopPropagation();
  hideScrub();
  locate(turns[targetIndex]);
};
scrub.onpointercancel = hideScrub;
scrub.onkeydown = (e) => {
  if (["Enter", " "].includes(e.key)) {
    hideScrub();
    directory();
  }
};

import {
  assembleContext,
  type Policy,
  type ContextMode,
} from "./packages/context/index";
const contextKey = core.toEntry;
function sources() {
  const branch = reader ? siblings(reader.pack)[0] : C;
  const parent = reader ? C : S.chats.find((c) => c.id === C.parent);
  const pack =
    reader?.pack ??
    S.packs.find((p) => p.c === parent?.id && p.id === C.sourcePack);
  const holder = branch ?? reader!.pack;
  const policy: Policy = holder.policy ?? {
    mode: pack || branch?.sourcePack ? "pack" : "current",
  };
  return { branch, parent, pack, holder, policy };
}
function payload(policy = sources().policy, before?: Msg) {
  const { branch, parent, pack } = sources();
  const records = branch?.m ?? [];
  const rows = before ? records.slice(0, records.indexOf(before)) : records;
  return assembleContext({
    parent: parent?.m.map(contextKey),
    current: rows.map(contextKey),
    packIds: pack?.ids,
    policy,
    question: before
      ? before.b.join("\n\n")
      : reader
        ? reader.pack.draft
        : C.draft,
  });
}
function labels(): Record<ContextMode, string> {
  const { parent } = sources();
  return {
    current: parent ? tr("仅当前分支") : tr("当前聊天"),
    pack: tr("来源包 + 分支"),
    parent: tr("上级聊天 + 分支"),
    custom: tr("自选消息"),
    none: tr("不带历史"),
  };
}
function contextChip() {
  if (!flags.context) return "";
  const policy = sources().policy,
    result = payload(policy);
  return (
    '<div class="ctxbar">' +
    btn(
      "ctx",
      "Layers",
      tr("设置上下文"),
      "",
      "ctxChip",
      tr("上下文 · ") +
        labels()[policy.mode] +
        " · " +
        result.sourceIds.length +
        tr(" 条") +
        (result.warnings.length ? " ⚠" : ""),
    ) +
    btn("ctxView", "", tr("预览上下文"), "", "ctxView", tr("预览")) +
    "</div>"
  );
}
function refreshChip() {
  const chip = foot.querySelector(".ctxbar");
  if (chip) chip.outerHTML = contextChip();
  if (guideMode === "context") renderGuide();
}
let staged: Policy = { mode: "current" };
function contextMenu(reset = false) {
  const { branch, parent, pack, policy } = sources();
  if (reset) staged = structuredClone(policy);
  const options: ContextMode[] = [
    ...(pack ? ["pack" as const] : []),
    "current",
    ...(parent ? ["parent" as const] : []),
    "custom",
    "none",
  ];
  const descriptions: Record<ContextMode, string> = {
    current: parent
      ? tr("只使用这条分支的历史")
      : tr("使用本聊天的历史，不含子分支"),
    pack: tr("引用「") + (pack?.name ?? "") + tr("」的现有成员和本分支"),
    parent: tr("包含上级聊天的其他话题，不含同级分支"),
    custom: tr("固定选择的消息，后续新消息需手动加入"),
    none: tr("只使用输入框中的新问题"),
  };
  const result = payload(staged);
  const choices = options
    .map(
      (key) =>
        '<button class="ctxOption ' +
        (key === staged.mode ? "chosen" : "") +
        '" data-a="ctxPick" data-id="' +
        key +
        '" aria-pressed="' +
        (key === staged.mode) +
        '"><span><b>' +
        labels()[key] +
        "</b><small>" +
        esc(descriptions[key]) +
        "</small></span>" +
        (key === "custom"
          ? svg.ChevronRight
          : key === staged.mode
            ? svg.Check
            : "") +
        "</button>",
    )
    .join("");
  sheet(
    tr("上下文范围"),
    '<div class="ctxNote">' +
      esc(branch?.name ?? tr("即将新建的追问分支")) +
      tr(" · 本地模拟</div>") +
      choices +
      warn(result.warnings) +
      '<div class="ctxActions">' +
      btn(
        "ctxPreview",
        "",
        tr("预览"),
        "",
        "",
        tr("预览 ") + result.sourceIds.length + tr(" 条历史"),
      ) +
      btn("ctxApply", "", tr("应用范围"), "", "primary", tr("应用范围")) +
      "</div>",
  );
  dlg.classList.add("ctxSheet");
}
function warn(w: string[]) {
  return w.length
    ? '<p class="ctxWarning">' +
        (w.includes("missing-selection")
          ? tr("部分自选消息已不可用，已跳过。")
          : tr("来源已不可用，仅保留当前聊天。")) +
        "</p>"
    : "";
}
function applyContext() {
  const { holder } = sources();
  holder.policy = structuredClone(staged);
  if (sel) {
    const v = readAnchor();
    sel = null;
    range = false;
    dest = "";
    render(v);
  }
  close();
  refreshChip();
  save();
}
function picker() {
  const { parent, branch } = sources();
  const selected = new Set(staged.mode === "custom" ? staged.ids : []);
  const candidates = [parent, branch].flatMap((c) =>
    c ? c.m.filter((m) => !m.pending && !m.stopped).map((m) => ({ m, c })) : [],
  );
  const entries = candidates
    .map(
      ({ m, c }, i) =>
        '<button class="ctxEntry" data-a="ctxRow" data-id="' +
        i +
        '"><span><small>' +
        esc(
          c === parent
            ? tr("上级聊天")
            : parent
              ? tr("当前分支")
              : tr("当前聊天"),
        ) +
        tr(" · 第 ") +
        m.t +
        tr(" 轮 · ") +
        (m.q ? tr("提问") : tr("回答")) +
        "</small><span>" +
        esc(contextKey(m).content.slice(0, 96)) +
        "</span></span>" +
        svg.Check +
        "</button>",
    )
    .join("");
  sheet(
    tr("自选消息"),
    tr(
      '<input id="ctxQuery" placeholder="搜索完整消息" aria-label="搜索完整消息"><div class="ctxTools">',
    ) +
      btn("ctxVisible", "", tr("选择匹配项"), "", "", tr("选择匹配项")) +
      btn("ctxClear", "", tr("清空"), "", "", tr("清空")) +
      '</div><div id="ctxRows">' +
      entries +
      tr(
        '</div><small id="ctxEmpty">没有匹配的完整消息</small><div class="ctxActions"><small id="ctxCount"></small>',
      ) +
      btn("ctxDone", "", tr("完成选择"), "", "primary", tr("完成选择")) +
      "</div>",
    () => contextMenu(),
  );
  dlg.classList.add("ctxPicker");
  const rows = Array.from(dlg.querySelectorAll<HTMLElement>(".ctxEntry"));
  function paint() {
    rows.forEach((row, i) =>
      row.setAttribute(
        "aria-pressed",
        String(selected.has(candidates[i].m.id)),
      ),
    );
    $("#ctxCount").textContent = tr("已选 ") + selected.size + tr(" 条");
    $("#ctxEmpty").hidden = rows.some((r) => !r.hidden);
    (dlg.querySelector("[data-a=ctxDone]") as HTMLButtonElement).disabled =
      !selected.size;
  }
  const input = $("#ctxQuery") as HTMLInputElement;
  input.oninput = () => {
    rows.forEach(
      (row, i) =>
        (row.hidden = !contextKey(candidates[i].m)
          .content.toLowerCase()
          .includes(input.value.trim().toLowerCase())),
    );
    paint();
  };
  dlg.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    const a = b?.dataset.a;
    if (!["ctxRow", "ctxVisible", "ctxClear", "ctxDone"].includes(a || ""))
      return;
    e.stopPropagation();
    if (a === "ctxRow") {
      const id = candidates[Number(b!.dataset.id)].m.id;
      selected.has(id) ? selected.delete(id) : selected.add(id);
    }
    if (a === "ctxVisible")
      rows.forEach((r, i) => {
        if (!r.hidden) selected.add(candidates[i].m.id);
      });
    if (a === "ctxClear") selected.clear();
    if (a === "ctxDone") {
      staged = { mode: "custom", ids: [...selected] };
      contextMenu();
      return;
    }
    paint();
  };
  paint();
}
function contextPreview(audit = false) {
  const { branch, parent } = sources(),
    result = audit ? receipt!.built : payload(staged);
  const byId = new Map(
    [parent, branch].flatMap((c) =>
      c ? c.m.map((m) => [m.id, { m, c }] as const) : [],
    ),
  );
  const entries = result.messages
    .map((x, i) => {
      const origin = byId.get(result.sourceIds[i]);
      const tag = origin
        ? (origin.c === parent
            ? tr("上级聊天")
            : parent
              ? tr("当前分支")
              : tr("当前聊天")) +
          tr(" · 第 ") +
          origin.m.t +
          tr(" 轮 · ") +
          (x.role === "user" ? tr("提问") : tr("回答"))
        : audit
          ? tr("本次提问")
          : tr("本次提问 · 草稿");
      return (
        "<details " +
        (i < 2 || !origin ? "open" : "") +
        "><summary>" +
        tag +
        "</summary><div>" +
        esc(x.content) +
        "</div></details>"
      );
    })
    .join("");
  sheet(
    audit ? tr("本次模拟输入") : tr("上下文预览"),
    "<div class=ctxNote>" +
      labels()[staged.mode] +
      " · " +
      result.sourceIds.length +
      tr(" 条历史") +
      (result.messages.length > result.sourceIds.length
        ? audit
          ? tr(" + 本次提问")
          : tr(" + 草稿")
        : "") +
      " · " +
      result.characters.toLocaleString() +
      tr(" 字符</div>") +
      warn(result.warnings) +
      '<div id="ctxRows">' +
      (entries || tr("<p>暂无内容。可先输入问题，再来预览。</p>")) +
      tr(
        '</div><small id="ctxInfo">按列表顺序组装，仅在本地处理。导出包含完整正文。</small><div class=ctxActions>',
      ) +
      btn("ctxCopy", "Copy", tr("复制 JSON"), "", "", tr("复制")) +
      btn(
        "ctxExport",
        "ArrowDown",
        tr("导出 JSON"),
        "",
        "primary",
        tr("导出 JSON"),
      ) +
      "</div>",
    audit ? undefined : () => contextMenu(),
  );
  dlg.classList.add("ctxPicker");
  const json = JSON.stringify({ messages: result.messages }, null, 2);
  dlg.onclick = async (e) => {
    const a = (e.target as HTMLElement).closest("button")?.dataset.a;
    if (a === "ctxCopy") {
      e.stopPropagation();
      const info = $("#ctxInfo");
      try {
        await navigator.clipboard.writeText(json);
        info.textContent = tr("已复制 JSON");
      } catch {
        info.textContent = tr("复制不可用，请使用导出 JSON");
      }
    }
    if (a === "ctxExport") {
      e.stopPropagation();
      const url = URL.createObjectURL(
        new Blob([json], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "FoldChat-context.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  };
}

const left = document.createElement("nav"),
  right = document.createElement("nav");
left.id = "historyPane";
right.id = "guidePane";
document.body.append(left, right);
const wide = () => innerWidth >= 1120;
const tablet = () => innerWidth >= 740;
let leftOff = false,
  rightOff = false,
  tabletGuide = false,
  guideMode = "outline",
  guidePack = "",
  guideKey = "",
  lastSize = "";
const word = (zh: string, en: string) => (english ? en : zh);
function updatePanels() {
  if (!C) return;
  const useLeft = tablet() && !leftOff && (!tabletGuide || wide()),
    useRight =
      (flags.navigation || flags.folding || flags.context) &&
      tablet() &&
      (wide() ? !rightOff : tabletGuide);
  document.body.classList.toggle("historyVisible", useLeft);
  document.body.classList.toggle("guideVisible", useRight);
  left.hidden = !useLeft;
  right.hidden = !useRight;
  if (useLeft) {
    const query =
      (left.querySelector("input") as HTMLInputElement)?.value ?? "";
    const y = left.querySelector("#sideTree")?.scrollTop ?? 0;
    left.innerHTML =
      '<div class="sideTitle"><strong>FoldChat</strong>' +
      btn("sideHide", "Menu", word("隐藏侧栏", "Hide sidebar")) +
      "</div>" +
      item("new", "SquarePen", tr("新聊天")) +
      item("search", "Search", tr("全文搜索")) +
      item("marks", "Bookmark", tr("全部书签")) +
      '<input id=sideQ placeholder="' +
      word("筛选聊天", "Filter chats") +
      '" aria-label="' +
      word("筛选聊天", "Filter chats") +
      '"><div id=sideTree></div><div class=sideEnd>' +
      item("files", "Layers", tr("导入与导出")) +
      btn(
        "sideTheme",
        "Sun",
        word("切换外观", "Change theme"),
        "",
        "item",
        word("外观", "Appearance") +
          " · " +
          (S.theme === "auto"
            ? word("系统", "System")
            : S.theme === "dark"
              ? word("深色", "Dark")
              : word("浅色", "Light")),
      ) +
      item("learn", "BookOpen", word("使用指南", "Quick guide")) +
      item("shortcuts", "Menu", word("快捷键", "Shortcuts")) +
      "</div>";
    const input = left.querySelector("input")!;
    input.value = query;
    input.oninput = () => drawTree(true);
    drawTree(true);
    $("#sideTree").scrollTop = y;
  } else left.innerHTML = "";
  if (useRight) renderGuide();
  else right.innerHTML = "";
}
function renderGuide() {
  if (right.hidden || !C) return;
  const key = C.id + guideMode + guidePack;
  const y = guideKey === key ? right.querySelector("#guideList")?.scrollTop : 0;
  guideKey = key;
  const tabs = [
    ...(flags.navigation ? [["outline", word("目录", "Outline")]] : []),
    ...(flags.folding ? [["packs", word("问题包", "Packs")]] : []),
    ...(flags.context ? [["context", tr("上下文")]] : []),
  ];
  if (!tabs.some(([id]) => id === guideMode)) guideMode = tabs[0][0];
  const rows = reader
    ? C.m.filter((x) => reader!.pack.ids.includes(x.id))
    : C.m;
  const current = find(readAnchor()[0].split(":")[0])?.t;
  let html = "";
  if (guideMode === "outline") {
    html = rows
      .filter((x) => x.q || reader)
      .map(
        (x) =>
          '<button data-a="sideJump" data-id="' +
          x.id +
          '" data-turn="' +
          x.t +
          '" class="outlineItem ' +
          (x.t === current ? "here" : "") +
          '"><small>' +
          String(x.t).padStart(2, "0") +
          "</small><span>" +
          esc(plain(x).slice(0, 110)) +
          "</span></button>",
      )
      .join("");
  } else if (guideMode === "packs") {
    const p = S.packs.find((p) => p.id === guidePack && p.c === C.id);
    if (p)
      html =
        btn("guideBack", "RotateCcw", tr("问题包"), "", "item", p.name) +
        item("read", "Layers", word("集中阅读", "Focus view"), p.id) +
        C.m
          .filter((x) => p.ids.includes(x.id))
          .map(
            (x) =>
              "<div class=sideBlock><small>" +
              esc(x.q ? tr("提问") : tr("回答")) +
              " · " +
              x.t +
              "</small><p>" +
              esc(plain(x)) +
              "</p>" +
              btn(
                "sideJump",
                "MapPin",
                word("定位", "Locate"),
                x.id,
                "",
                word("定位", "Locate"),
              ) +
              "</div>",
          )
          .join("");
    else
      html =
        S.packs
          .filter((p) => p.c === C.id)
          .map((p) =>
            item("guidePack", "Layers", p.name + " · " + p.ids.length, p.id),
          )
          .join("") ||
        "<p class=tip>" +
          word(
            "多选消息后点击「打包」创建问题包。",
            "Select messages and choose Group to create a pack.",
          ) +
          "</p>";
  } else {
    const policy = sources().policy,
      r = payload(policy);
    html =
      item("ctx", "Layers", labels()[policy.mode]) +
      "<small>" +
      r.messages.length +
      word(" 条消息 · ", " messages · ") +
      r.characters +
      word(" 字符", " characters") +
      "</small>" +
      warn(r.warnings) +
      r.messages
        .map(
          (m, i) =>
            "<details " +
            (i === 0 ? "open" : "") +
            "><summary>" +
            String(i + 1).padStart(2, "0") +
            " · " +
            (m.role === "user" ? tr("提问") : tr("回答")) +
            "</summary><p>" +
            esc(m.content) +
            "</p></details>",
        )
        .join("") +
      item("ctxView", "ArrowDown", word("预览与导出", "Preview & export"));
  }
  right.innerHTML =
    '<div class="sideTitle"><strong>' +
    word("对话导航", "Navigator") +
    "</strong>" +
    btn("sideGuide", "X", tr("关闭")) +
    "</div><div class=tabs>" +
    tabs
      .map(([id, l]) =>
        btn("guideTab", "", l, id, id === guideMode ? "on" : "", l),
      )
      .join("") +
    "</div>" +
    (guideMode === "outline" && !reader && turns.length
      ? '<div class="turnMeter"><span>' +
        word("阅读位置", "Reading position") +
        '</span><meter min="0" max="' +
        turns.length +
        '" aria-label="' +
        word("阅读位置", "Reading position") +
        '"></meter><b></b></div>'
      : "") +
    "<div id=guideList>" +
    (html || "<small>" + tr("暂无内容") + "</small>") +
    "</div>";
  const gl = $("#guideList");
  gl.scrollTop = y ?? 0;
  if (guideMode === "outline") syncGuide(!y);
}
function syncGuide(force = false) {
  if (!C || right.hidden || guideMode !== "outline") return;
  const turn = find(readAnchor()[0].split(":")[0])?.t;
  const gl = right.querySelector<HTMLElement>("#guideList");
  if (!gl) return;
  const el = gl.querySelector<HTMLElement>('[data-turn="' + turn + '"]');
  const meter = right.querySelector("meter");
  if (meter && el) {
    meter.value = turns.findIndex((x) => x.t === turn) + 1;
    meter.nextElementSibling!.textContent = meter.value + " / " + meter.max;
  }
  if (!el || (!force && el.classList.contains("here"))) return;
  gl.querySelectorAll(".here").forEach((e) => e.classList.remove("here"));
  el.classList.add("here");
  if (
    force ||
    el.offsetTop < gl.scrollTop ||
    el.offsetTop + el.offsetHeight > gl.scrollTop + gl.clientHeight
  )
    gl.scrollTop = el.offsetTop - gl.clientHeight * 0.4;
}
function layoutChanged() {
  const key = [wide(), tablet()].join();
  if (key === lastSize || !C) return;
  lastSize = key;
  tabletGuide = false;
  const v = readAnchor();
  updatePanels();
  restore(v);
  scrollUpdate();
}
function hotkeys() {
  sheet(
    word("键盘快捷键", "Keyboard shortcuts"),
    [
      ["?", word("使用指南", "Quick guide")],
      ...(flags.navigation
        ? [
            ["Ctrl / ⌘ + K", tr("全文搜索")],
            ["Alt + I", tr("聊天目录")],
          ]
        : []),
      ...(flags.bookmarks ? [["Alt + B", tr("全部书签")]] : []),
      ...(flags.context ? [["Alt + C", tr("设置上下文")]] : []),
      ...(flags.context || flags.folding
        ? [
            [
              "Ctrl / ⌘ + " + word("点击", "click"),
              word("切换选中", "Toggle selection"),
            ],
            ["Shift + " + word("点击", "click"), tr("选到这里")],
          ]
        : []),
      ["Esc", word("退出当前操作", "Dismiss")],
    ]
      .map(
        ([k, label]) =>
          '<p class="keyline"><kbd>' + k + "</kbd> " + label + "</p>",
      )
      .join(""),
  );
}
function doLayout(a: string, id: string) {
  const v = readAnchor();
  switch (a) {
    case "language":
      const end = list.scrollHeight - list.scrollTop - list.clientHeight < 3;
      chooseLanguage();
      localizeDemo(S, seed);
      out.innerHTML = "";
      render(end ? undefined : v);
      save();
      break;
    case "sideHide":
      leftOff = !leftOff;
      tabletGuide = false;
      updatePanels();
      restore(v);
      break;
    case "sideGuide":
      if (wide()) rightOff = !rightOff;
      else tabletGuide = !tabletGuide;
      updatePanels();
      restore(v);
      break;
    case "sideTheme":
      S.theme =
        S.theme === "auto" ? "dark" : S.theme === "dark" ? "light" : "auto";
      theme();
      save();
      updatePanels();
      break;
    case "guideTab":
      guideMode = id;
      guidePack = "";
      renderGuide();
      break;
    case "guidePack":
      guidePack = id;
      renderGuide();
      break;
    case "guideBack":
      guidePack = "";
      renderGuide();
      break;
    case "sideJump":
      if (reader && reader.pack.ids.includes(id)) {
        restore([id + ":0", 20]);
      } else locate(find(id));
      break;
    case "shortcuts":
      hotkeys();
      break;
    default:
      return false;
  }
  return true;
}
window.addEventListener("resize", layoutChanged);

init();
