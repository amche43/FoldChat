import {
  tr,
  english,
  chooseLanguage,
  localizeDemo,
  tagDemo,
} from "../locale/runtime";
import {
  core,
  createSession,
  branching,
  type Snapshot,
  type Conversation as Chat,
  type Policy,
} from "../outputs/foldchat.mjs";
import { attachRail } from "../outputs/modules/dom.mjs";
import {
  createElement,
  Menu,
  Search,
  Bookmark,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Layers,
  CheckCheck,
  Ellipsis,
  X,
  Copy,
  ArrowUp,
  Check,
  Compass,
  Plus,
  BookOpen,
} from "lucide";
const icons = Object.fromEntries(
  Object.entries({
    Menu,
    Search,
    Bookmark,
    ChevronDown,
    ChevronRight,
    GitBranch,
    Layers,
    CheckCheck,
    Ellipsis,
    X,
    Copy,
    ArrowUp,
    Check,
    Compass,
    Plus,
    BookOpen,
  }).map(([k, v]) => [k, createElement(v).outerHTML]),
);
const $ = (s: string) => document.querySelector(s) as HTMLElement;
$("header").innerHTML = $("header").innerHTML.replace(
  /@(\w+)/g,
  (_, n) => icons[n],
);
const list = $("#scroll"),
  paper = $("#paper"),
  rail = $("aside"),
  foot = $("footer"),
  dialog = $("dialog") as HTMLDialogElement;
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (
  action: string,
  label: string,
  icon = "",
  id = "",
  css = "",
  show = true,
) =>
  '<button data-act="' +
  action +
  '" data-id="' +
  esc(id) +
  '" aria-label="' +
  esc(label) +
  '" class="' +
  css +
  '">' +
  (icons[icon] || "") +
  (show ? esc(label) : "") +
  "</button>";
const icon = (a: string, t: string, i: string, id = "", css = "") =>
  button(a, t, i, id, css, false);
const line = (a: string, t: string, i: string, id = "", css = "") =>
  button(a, t, i, id, "line " + css);
const key = "foldchat:field-notes:v06";
function seed() {
  const pairs = [
    [
      tr("今晚先准备什么？"),
      tr(
        "带上手绘星图、铅笔和小手电。找一处视野开阔的地方，先在纸上标出方向。",
      ),
    ],
    [
      tr("第一次记月相，要画得很准吗？"),
      tr(
        "先画一个圆，再勾出明暗交界线。每隔几晚在同一页记下所见，形状的变化比单张画的精细程度更有意思。",
      ),
    ],
    [
      tr("怎样把看到的星空记在纸上？"),
      tr(
        "把纸横过来，先给地平线留出四分之一。星图可以从三个亮点开始，不必一开始就认出所有星座。\n\n",
      ) +
        [
          tr("选一处固定的屋脊或山峰，作为每晚都能找到的参照。"),
          tr("在视野中挑三颗容易辨认的亮星，轻轻点出它们的位置。"),
          tr(
            "用铅笔比较三条边的相对长度。先找出最长的一边，再补上第三个顶点。",
          ),
          tr("用实心点标出亮星，淡一点的星只需轻轻一触。"),
          tr("在三角形外再选两颗星，沿着相同方向慢慢拓展。"),
          tr("标出云层遮住的区域，留白也可以是一条记录。"),
          tr("翻回上一页，把两次观察到的相对位置写在边上。"),
          tr("试着用一句话记住这个形状，比如一只斜着飞的风筝。"),
          tr("回到室内后，再对照星图添加名称。保留最初的铅笔线，方便追溯。"),
          tr("下次回到同一地点，先凭记忆重画，再抬头核对。"),
        ]
          .map((s, i) => String(i + 1).padStart(2, "0") + "   " + s)
          .join("\n\n"),
    ],
    [
      tr("月亮旁边的云怎么画？"),
      tr("用短线画出边缘，再用淡淡的斜线标出移动方向。"),
    ],
    [
      tr("如何整理这几页记录？"),
      tr("把同一主题放进一个章节。保留观测顺序，再用书签标记想重读的段落。"),
    ],
  ];
  const c = core.fromEntries(
    "night",
    tr("月下观测日志"),
    pairs.flatMap(([q, a], i) => [
      { id: "q" + i, role: "user" as const, content: q, turn: i + 1 },
      { id: "a" + i, role: "assistant" as const, content: a, turn: i + 1 },
    ]),
  );
  const demo = createSession({ initial: c });
  demo.group(tr("行前准备"), ["q0", "a0"], { fold: true });
  demo.bookmark("a0");
  return demo.snapshot();
}
const preview = !!document.documentElement.dataset.preview;
let memory = preview;
function load() {
  if (preview) return seed();
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const data = JSON.parse(saved) as Snapshot;
      localizeDemo(data, seed);
      return data;
    }
  } catch {
    memory = true;
  }
  const data = seed();
  tagDemo(data);
  return data;
}
function connect(initial: Snapshot) {
  return createSession({
    initial,
    persist(data) {
      if (!memory) localStorage.setItem(key, JSON.stringify(data));
    },
  });
}
function start() {
  try {
    return connect(load());
  } catch {
    memory = true;
    return connect(seed());
  }
}
let session = start();
let s = session.snapshot(),
  c: Chat = s.chats.find((x) => x.id === s.current)!,
  selected = new Set<string>(),
  selecting = false,
  temp = new Set<string>(),
  drafts = new Map<string, string>(),
  timer = 0;
let active = "";
function toast(t: string) {
  const o = $("output");
  o.textContent = t;
  o.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (o.hidden = true), 2400);
}
function sheet(title: string, html: string) {
  actions.close();
  $("output").hidden = true;
  dialog.innerHTML =
    "<div class=row><h2>" +
    esc(title) +
    "</h2>" +
    icon("close", tr("关闭"), "X") +
    "</div>" +
    html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const actions = attachRail({
  viewport: list,
  lookup: (id) =>
    document.getElementById("msg-" + id)?.querySelector(".text") ?? null,
  render(token) {
    document.getElementById("msg-" + active)?.classList.remove("linked");
    active = token?.id ?? "";
    rail.hidden = !token;
    if (!token) return;
    document.getElementById("msg-" + active)?.classList.add("linked");
    rail.innerHTML =
      icon("hide", tr("关闭工具"), "X") +
      "<small>#" +
      (c.m.findIndex((m) => m.id === active) + 1) +
      "</small>" +
      icon("mark", tr("切换书签"), "Bookmark", active) +
      icon("copy", tr("复制全文"), "Copy", active) +
      icon("select", tr("加入章节"), "Layers", active);
  },
});
function cover() {
  const dots = Array.from(
    { length: 46 },
    (_, i) =>
      '<circle cx="' +
      ((i * 79) % 227) +
      '" cy="' +
      ((i * i * 47) % 157) +
      '" r="' +
      (i % 4 === 0 ? 1.1 : 0.55) +
      '" fill="#fbe6bd" opacity=".7"/>',
  ).join("");
  return (
    '<div class=hero><svg viewBox="0 0 230 160" aria-hidden="true">' +
    dots +
    '<g fill="none" stroke="#aab7cb" opacity=".46" stroke-width=".65"><ellipse cx="158" cy="70" rx="96" ry="25" transform="rotate(-32 158 70)"/><circle cx="158" cy="70" r="54"/><path d="M60 138L97 106L134 135L195 111L224 149"/></g><path fill="#ffdc93" d="M175 36 A38 38 0 1 0 191 92 A35 35 0 0 1 175 36"/><path fill="#fff7e2" d="M204 33l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/><path fill="#101e35" d="M0 160L90 141L124 147L160 133L180 138L218 119L230 124V160Z"/></svg><small>' +
    (c.parent ? "BRANCH" : "OBSERVATION") +
    " / " +
    String(s.chats.indexOf(c) + 1).padStart(2, "0") +
    "</small><h1>" +
    esc(c.name) +
    "</h1><p>" +
    c.m.filter((x) => x.q).length +
    tr(" 轮对话　·　") +
    s.packs.filter((p) => p.c === c.id).length +
    tr(" 个章节</p></div>")
  );
}
function composer() {
  if (selecting) {
    foot.innerHTML =
      button("cancel", tr("取消"), "X") +
      tr("<small>已选 ") +
      selected.size +
      tr(" 条</small>") +
      button("group", tr("新建章节"), "Layers", "", "solid");
    return;
  }
  const policy = c.policy?.mode ?? (c.parent ? "pack" : "current");
  const name = {
    pack: tr("来源章 + 分支"),
    parent: tr("上级 + 分支"),
    current: tr("本篇"),
    none: tr("不带历史"),
    custom: tr("自选"),
  }[policy];
  foot.innerHTML =
    button(
      "policy",
      name + " · " + session.context().sourceIds.length + tr(" 条"),
      "Layers",
      "",
      "small",
    ) +
    button("preview", tr("预览输入"), "BookOpen", "", "small") +
    tr(
      '<div class=compose><textarea rows=1 aria-label="提问" placeholder="写下新的观察或问题…">',
    ) +
    esc(drafts.get(c.id) ?? "") +
    "</textarea>" +
    icon("send", tr("发送"), "ArrowUp", "", "solid") +
    "</div>";
  const t = foot.querySelector("textarea")!;
  t.oninput = () => {
    drafts.set(c.id, t.value);
    t.style.height = "auto";
    t.style.height = t.scrollHeight + "px";
  };
  t.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };
}
function paint() {
  actions.close();
  s = session.snapshot();
  c = s.chats.find((a) => a.id === s.current)!;
  list.toggleAttribute("data-no-swipe", selecting);
  const old = list.scrollTop;
  document.title = english ? "Night Notes · FoldChat" : "星野手记 · FoldChat";
  $("header").innerHTML =
    icon("tree", english ? "Journals" : "会话分支", "Menu") +
    "<b>" +
    (english ? "Night Notes" : "星野手记") +
    "</b><span>FIELD NOTES</span>" +
    (preview ? "" : button("language", english ? "中文" : "EN")) +
    icon("find", english ? "Search" : "检索", "Search") +
    icon("marks", tr("书签"), "Bookmark");
  notebookSide();
  let html =
    cover() +
    "<nav>" +
    button("index", tr("目录"), "Compass") +
    button("packs", tr("章节"), "Layers") +
    button("select", tr("多选"), "CheckCheck") +
    "</nav>";
  if (!c.m.length)
    html += tr(
      "<p class=empty>这是独立的追问分支。点击下方「预览输入」查看来源章节，或写下第一个问题。</p>",
    );
  for (const { m, p, part, parts } of session.rows()) {
    if (p) {
      const folded = p.fold && !temp.has(p.id);
      html +=
        "<div class=pack>" +
        button("fold", p.name, folded ? "ChevronRight" : "ChevronDown", p.id) +
        "<small>" +
        (temp.has(p.id)
          ? tr("临时展开")
          : parts > 1
            ? part + "/" + parts + tr(" 段")
            : p.ids.length + tr(" 条")) +
        "</small>" +
        icon("pack", tr("管理章节"), "Ellipsis", p.id) +
        "</div>";
      if (folded) continue;
    }
    for (const x of m) {
      const id = esc(x.id),
        checked = selected.has(x.id),
        marked = s.marks.some((b) => b.m === x.id);
      html +=
        '<article id="msg-' +
        id +
        '" data-message="' +
        id +
        '" class="' +
        (x.q ? "user" : "note") +
        (checked ? " checked" : "") +
        '"><div class=row><small class=tag>' +
        String(x.t).padStart(2, "0") +
        " / " +
        (x.q ? tr("我的提问") : tr("观测助手")) +
        "</small>" +
        (selecting
          ? icon(
              "pick",
              checked ? tr("取消选中") : tr("选中"),
              checked ? "Check" : "Plus",
              x.id,
            )
          : icon(
              "mark",
              marked ? tr("移除书签") : tr("添加书签"),
              "Bookmark",
              x.id,
              marked ? "marked" : "",
            ) + icon("rail", tr("操作"), "Ellipsis", x.id)) +
        "</div><div class=text>" +
        esc(core.toEntry(x).content) +
        "</div></article>";
    }
  }
  paper.innerHTML = html;
  composer();
  list.scrollTop = old;
}
function jump(chatId: string, id: string) {
  const plan = session.resolve(chatId, id);
  if (!plan) return toast(tr("找不到目标"));
  dialog.close();
  temp = new Set(plan.expand);
  selecting = false;
  selected.clear();
  if (c.id !== chatId) session.open(chatId);
  else paint();
  const el = document.getElementById("msg-" + id)!;
  el.scrollIntoView({ block: "start" });
  el.classList.add("highlight");
  setTimeout(() => el.classList.remove("highlight"), 1500);
}
function send() {
  const q = drafts.get(c.id)?.trim();
  if (!q) return;
  const input = session.context(q),
    turn = 1 + Math.max(0, ...c.m.map((x) => x.t));
  const response =
    tr("本地模拟 · 引用了 ") +
    input.sourceIds.length +
    tr(" 条历史。\n\n关于「") +
    q.slice(0, 40) +
    tr("」，可以分别记下看到的现象、你的推测和下一次想验证的问题。");
  session.append([
    { id: core.uid(), role: "user", turn, content: q },
    { id: core.uid(), role: "assistant", turn, content: response },
  ]);
  drafts.delete(c.id);
  composer();
  list.scrollTop = list.scrollHeight;
}
function tree() {
  const { roots, children } = branching.tree(s.chats);
  function row(x: Chat, depth = 0): string {
    return (
      '<div style="padding-left:' +
      Math.min(depth * 14, 56) +
      'px">' +
      line(
        "open",
        x.name,
        x.parent ? "GitBranch" : "BookOpen",
        x.id,
        x === c ? "active" : "",
      ) +
      "</div>" +
      (children.get(x.id) ?? []).map((y) => row(y, depth + 1)).join("")
    );
  }
  sheet(tr("笔记与分支"), roots.map((x) => row(x)).join(""));
}
function form(title: string, initial: string, save: (name: string) => void) {
  sheet(
    title,
    tr('<form><input required maxlength=40 aria-label="名称" value="') +
      esc(initial) +
      tr('"><button class=solid>确认</button></form>'),
  );
  const input = dialog.querySelector("input")!;
  input.select();
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim())
      try {
        save(input.value.trim());
        dialog.close();
      } catch {
        toast(tr("保存失败，请检查本地空间"));
      }
  };
}
function policy() {
  const keys = [
    "current",
    ...(c.parent ? ["pack", "parent"] : []),
    "custom",
    "none",
  ];
  const labels: Record<string, string> = {
    current: tr("仅本篇"),
    pack: tr("来源章 + 分支"),
    parent: tr("上级笔记 + 分支"),
    none: tr("不带历史"),
    custom: tr("自选消息"),
  };
  const current = c.policy?.mode ?? (c.parent ? "pack" : "current");
  sheet(
    tr("上下文"),
    keys
      .map((k) =>
        line(
          "mode",
          labels[k],
          k === current ? "Check" : "",
          k,
          k === current ? "active" : "",
        ),
      )
      .join(""),
  );
}
function custom() {
  const items = s.chats
    .filter((x) => x === c || x.id === c.parent)
    .flatMap((x) => x.m);
  sheet(
    tr("选择上下文"),
    items
      .map(
        (x) =>
          '<label><input type=checkbox value="' +
          esc(x.id) +
          '" ' +
          (c.policy?.ids?.includes(x.id) ? "checked" : "") +
          ">" +
          esc(core.toEntry(x).content.slice(0, 50)) +
          "</label>",
      )
      .join("") + button("use", tr("使用选中消息"), "Check", "", "solid"),
  );
}
function query() {
  sheet(
    tr("检索所有笔记"),
    tr(
      '<input type=search placeholder="输入关键词" aria-label="搜索"><div id=hits></div>',
    ),
  );
  const t = dialog.querySelector("input")!;
  t.focus();
  t.oninput = () => {
    $("#hits").innerHTML =
      session
        .find(t.value)
        .map((h) =>
          line(
            "jump",
            h.text.slice(Math.max(0, h.offset - 12), h.offset + 42),
            "Search",
            h.messageId,
          ),
        )
        .join("") || tr("<small>没有匹配的记录</small>");
  };
}
function pick(id: string) {
  if (s.packs.some((p) => p.ids.includes(id)))
    return toast(tr("已归入章节，请先解包"));
  if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  const el = document.getElementById("msg-" + id)!;
  el.classList.toggle("checked", selected.has(id));
  el.querySelector("button")!.outerHTML = icon(
    "pick",
    selected.has(id) ? tr("取消选中") : tr("选中"),
    selected.has(id) ? "Check" : "Plus",
    id,
  );
  composer();
}
const notebookNav = document.createElement("nav");
notebookNav.id = "notebookNav";
document.body.append(notebookNav);
function notebookSide() {
  if (innerWidth < 960) {
    notebookNav.innerHTML = "";
    return;
  }
  notebookNav.innerHTML =
    "<h3>" +
    tr("笔记与分支") +
    "</h3>" +
    s.chats
      .map((chat) =>
        line(
          "open",
          chat.name,
          chat.parent ? "GitBranch" : "BookOpen",
          chat.id,
          chat.id === c.id ? "active" : "",
        ),
      )
      .join("") +
    "<h3>" +
    tr("目录") +
    "</h3>" +
    c.m
      .filter((x) => x.q)
      .map((m) => line("jump", m.b[0].slice(0, 64), "", m.id))
      .join("");
}
window.addEventListener("resize", notebookSide);
session.subscribe(() => paint());
document.onclick = async (e) => {
  const el = e.target as HTMLElement,
    b = el.closest("button"),
    a = b?.dataset.act,
    id = b?.dataset.id ?? "";
  if (el === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
    return;
  }
  if (rail.contains(el)) {
    const token = actions.current();
    if (!token || (id && id !== token.id)) return;
  }
  if (selecting && el.closest("article"))
    return pick(el.closest("article")!.dataset.message!);
  if (!a) {
    if (!b) actions.close();
    return;
  }
  try {
    switch (a) {
      case "language": {
        chooseLanguage();
        localizeDemo(s, seed);
        session.dispose();
        session = connect(s);
        session.subscribe(() => paint());
        paint();
        if (!memory) localStorage.setItem(key, JSON.stringify(s));
        break;
      }
      case "tree":
        tree();
        break;
      case "find":
        query();
        break;
      case "close":
        dialog.close();
        break;
      case "hide":
        actions.close();
        break;
      case "open":
        selecting = false;
        selected.clear();
        dialog.close();
        temp.clear();
        session.open(id);
        list.scrollTop = 0;
        break;
      case "jump": {
        const target = s.chats.find((chat) => chat.m.some((m) => m.id === id));
        if (target) jump(target.id, id);
        break;
      }
      case "mark":
        session.bookmark(id);
        toast(
          s.marks.some((x) => x.m === id) ? tr("已加入书签") : tr("已移除书签"),
        );
        break;
      case "marks":
        sheet(
          tr("书签"),
          s.marks.map((x) => line("jump", x.name, "Bookmark", x.m)).join("") ||
            tr("<small>暂无书签</small>"),
        );
        break;
      case "index":
        sheet(
          tr("对话目录"),
          c.m
            .filter((x) => x.q)
            .map((x) => line("jump", x.t + " · " + x.b[0], "", x.id))
            .join("") || tr("<small>暂无提问</small>"),
        );
        break;
      case "rail":
        actions.open(id);
        break;
      case "copy": {
        const txt = core.toEntry(c.m.find((x) => x.id === id)!).content;
        try {
          await navigator.clipboard.writeText(txt);
          toast(tr("已复制全文"));
        } catch {
          sheet(tr("选择并复制"), "<p>" + esc(txt) + "</p>");
        }
        break;
      }
      case "select":
        selecting = true;
        paint();
        if (id) pick(id);
        break;
      case "cancel":
        selecting = false;
        selected.clear();
        paint();
        break;
      case "group":
        if (!selected.size) return toast(tr("请先选择消息"));
        form(tr("新建章节"), "", (name) => {
          session.group(name, [...selected]);
          selecting = false;
          selected.clear();
          paint();
        });
        break;
      case "packs":
        sheet(
          tr("章节"),
          s.packs
            .filter((p) => p.c === c.id)
            .map((p) => line("pack", p.name, "Layers", p.id))
            .join("") || tr("<small>通过多选创建章节</small>"),
        );
        break;
      case "pack": {
        const p = s.packs.find((p) => p.id === id)!;
        sheet(
          p.name,
          line("fork", tr("从本章追问"), "GitBranch", id) +
            line("ungroup", tr("解包并保留原文"), "Layers", id) +
            c.m
              .filter((m) => p.ids.includes(m.id))
              .map((m) =>
                line("jump", core.toEntry(m).content.slice(0, 40), "", m.id),
              )
              .join(""),
        );
        break;
      }
      case "fold": {
        const was = temp.delete(id),
          before = b!.getBoundingClientRect().top;
        session.fold(id, was ? true : undefined);
        const btn = Array.from(
          paper.querySelectorAll<HTMLElement>("[data-act=fold]"),
        )
          .filter((y) => y.dataset.id === id)
          .sort(
            (x, y) =>
              Math.abs(x.getBoundingClientRect().top - before) -
              Math.abs(y.getBoundingClientRect().top - before),
          )[0];
        if (btn) list.scrollTop += btn.getBoundingClientRect().top - before;
        break;
      }
      case "ungroup":
        session.unpack(id);
        dialog.close();
        break;
      case "fork":
        form(
          tr("新建分支"),
          s.packs.find((p) => p.id === id)!.name + tr(" · 追问"),
          (name) => {
            temp.clear();
            session.branch(id, name);
            list.scrollTop = 0;
          },
        );
        break;
      case "policy":
        policy();
        break;
      case "mode":
        if (id === "custom") custom();
        else {
          session.setPolicy({ mode: id as Policy["mode"] });
          dialog.close();
        }
        break;
      case "use": {
        const ids = Array.from(
          dialog.querySelectorAll<HTMLInputElement>("input:checked"),
          (el) => el.value,
        );
        if (ids.length) {
          session.setPolicy({ mode: "custom", ids });
          dialog.close();
        }
        break;
      }
      case "preview": {
        const v = session.context(drafts.get(c.id));
        sheet(
          tr("本次输入"),
          "<small>" +
            v.sourceIds.length +
            tr(" 条历史 · ") +
            v.characters +
            tr(" 字符 · 本地模拟</small>") +
            (v.warnings.length ? tr("<p>来源已不可用，已跳过。</p>") : "") +
            v.messages
              .map(
                (m, i) =>
                  "<details " +
                  (i === 0 ? "open" : "") +
                  "><summary>" +
                  (i + 1) +
                  " · " +
                  (m.role === "user" ? tr("提问") : tr("回答")) +
                  "</summary><p>" +
                  esc(m.content) +
                  "</p></details>",
              )
              .join(""),
        );
        break;
      }
      case "send":
        send();
        break;
    }
  } catch {
    toast(tr("操作未完成，请检查存储空间或重新打开页面"));
  }
};
paint();
if (memory && !preview) toast(tr("本次使用临时存储"));
