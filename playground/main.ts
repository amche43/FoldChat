import {
  createElement,
  Columns2,
  PanelsTopLeft,
  BookOpen,
  Monitor,
  Tablet,
  Smartphone,
  Maximize2,
  RotateCcw,
  SlidersHorizontal,
  CodeXml,
  Layers,
  Bookmark,
  GitBranch,
  Search,
  MousePointer2,
  ScanText,
  Lightbulb,
  X,
  Copy,
} from "lucide";
import { defaults, type Feature } from "../packages/index";
declare const DEMOS: string[];
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const icon = (i: Parameters<typeof createElement>[0]) =>
  createElement(i).outerHTML;
const flags = { ...defaults } as Record<Feature, boolean>,
  keys = Object.keys(flags) as Feature[];
let en = document.documentElement.lang === "en",
  mode = "compare",
  device = "auto",
  side = "fold";
const t = (z: string, e: string) => (en ? e : z);
const narrow = matchMedia("(max-width:800px)");
const dlg = $("dialog") as HTMLDialogElement;
const modes = () => [
  ["compare", icon(Columns2), t("并排对比", "Compare")],
  ["fold", icon(PanelsTopLeft), "FoldChat"],
  ["notes", icon(BookOpen), t("星野手记", "Night Notes")],
];
const devices = () => [
  ["auto", icon(Maximize2), t("自适应", "Auto")],
  ["phone", icon(Smartphone), t("手机", "Phone")],
  ["tablet", icon(Tablet), t("平板", "Tablet")],
  ["desktop", icon(Monitor), t("桌面", "Desktop")],
];
const labels = () => [
  t("普通聊天", "Plain chat"),
  "FoldChat",
  t("星野手记", "Night Notes"),
];
const ids = ["base", "fold", "notes"];
function segment(id: string, items: string[][], value: string) {
  $("#" + id).innerHTML = items
    .map(
      ([k, i, l]) =>
        '<button data-value="' +
        k +
        '" aria-pressed="' +
        (value === k) +
        '" title="' +
        l +
        '" aria-label="' +
        l +
        '">' +
        i +
        "<span>" +
        l +
        "</span></button>",
    )
    .join("");
}
function action(id: string, i: Parameters<typeof createElement>[0], l: string) {
  const b = $("#" + id);
  b.title = l;
  b.setAttribute("aria-label", l);
  b.innerHTML = icon(i) + "<span>" + l + "</span>";
}
function controls() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  $("#done").textContent = t("返回体验", "Back to preview");
  $("#lang").textContent = en ? "中文" : "EN";
  action("reset", RotateCcw, t("重置示例", "Reset demo"));
  action("options", SlidersHorizontal, t("设置", "Settings"));
  action("code", CodeXml, t("接入代码", "Get code"));
  action("copy", Copy, t("复制", "Copy"));
  action("close", X, t("关闭", "Close"));
  const notes = mode === "notes";
  $("#heading").textContent = notes
    ? t("独立宿主", "Independent host")
    : t("功能模块", "Features");
  $("#all").hidden = notes;
  $("#all").textContent = keys.every((k) => flags[k])
    ? t("全部关闭", "Disable all")
    : t("全部开启", "Enable all");
  const names = en
    ? [
        "Folding",
        "Bookmarks",
        "Branches",
        "Navigation",
        "Floating actions",
        "Context",
      ]
    : ["问题包折叠", "书签定位", "追问分支", "对话导航", "悬浮操作", "上下文"];
  const hints = en
    ? [
        "Group separated turns",
        "Reveal a saved passage",
        "Follow up in a new chat",
        "Search and jump to a turn",
        "Swipe left on an answer",
        "Preview before sending",
      ]
    : [
        "同步收起分散的消息",
        "回到折叠中的原文",
        "从聊天树打开子对话",
        "搜索与轮次跳转",
        "左滑回答打开操作栏",
        "发送前预览消息范围",
      ];
  const icons = [Layers, Bookmark, GitBranch, Search, MousePointer2, ScanText];
  $("#features").innerHTML = notes
    ? "<p>" +
      t(
        "星野手记把问题包呈现为章节，使用独立的排版和会话接口。这里保留它自己的功能组合。",
        "Night Notes presents packs as chapters. This host uses its own typography and a fixed set of session controls.",
      ) +
      "</p>"
    : keys
        .map(
          (k, i) =>
            '<label class="feature">' +
            icon(icons[i]) +
            "<span>" +
            names[i] +
            "<small>" +
            hints[i] +
            '</small></span><input type="checkbox" role="switch" id="' +
            k +
            '" ' +
            (flags[k] ? "checked" : "") +
            "></label>",
        )
        .join("");
  $("#notice").textContent = t(
    "仅本页临时体验 · 本地模拟回复。切换功能会重建 FoldChat 示例，切换语言或重置会清空所有预览更改。",
    "Temporary, simulated chats. Feature changes restart FoldChat. Changing language or resetting clears all previews.",
  );
  const tip = notes
    ? t(
        "点击顶部书签，跳到收起的「行前准备」。再打开章节，试试从本章追问。",
        "Open bookmarks to reveal the folded chapter, then start a follow-up from it.",
      )
    : flags.folding
      ? t(
          "点「散步路线」左边的箭头。两段路线会一起展开，摄影讨论仍在原位。" +
            (flags.branching ? " 点包名可以继续追问。" : ""),
          "Click the arrow beside Walking route. Both segments unfold around the photography discussion." +
            (flags.branching ? " Select the pack title to follow up." : ""),
        )
      : flags.branching
        ? t(
            "打开聊天列表，选择「沿途的咖啡馆」，试试在子对话里继续聊。",
            "Open the chat list and choose Cafés along the way to explore a branch.",
          )
        : t(
            "打开「问题包折叠」，观察两处路线讨论如何收起。",
            "Enable Folding to see two parts of the walk collapse together.",
          );
  $("#tip").innerHTML =
    "<b>" + icon(Lightbulb) + t("试一试", "Try this") + "</b>" + tip;
  ids.forEach((id, i) => ($("#" + id + " .label").textContent = labels()[i]));
}
function load(id: string) {
  const w = $("#" + id + " .well"),
    f = document.createElement("iframe");
  const off = keys.filter((k) => id === "base" || !flags[k]);
  f.title = labels()[ids.indexOf(id)];
  f.setAttribute(
    "sandbox",
    "allow-scripts allow-forms allow-downloads allow-modals",
  );
  f.srcdoc = DEMOS[id === "notes" ? 1 : 0].replace(
    'data-edition="zh"',
    'data-edition="' +
      (en ? "en" : "zh") +
      '" data-preview="off=' +
      off.join(",") +
      '"',
  );
  w.replaceChildren(f);
  fit();
}
function fit() {
  for (const id of ids) {
    const w = $("#" + id + " .well"),
      f = w.querySelector("iframe");
    if (!f || !w.clientWidth) continue;
    const W = w.clientWidth,
      H = w.clientHeight;
    const width = (
      {
        phone: 390,
        tablet: 820,
        desktop: 1200,
        auto: mode === "compare" ? Math.min(W, 480) : W,
      } as Record<string, number>
    )[device];
    const minH =
      device === "desktop"
        ? 760
        : device === "tablet"
          ? 900
          : device === "phone"
            ? 780
            : 0;
    const scale = Math.min(1, W / width, minH ? H / minH : 1);
    const height = Math.round(
      Math.min(H / scale, minH ? minH * 1.32 : Infinity),
    );
    Object.assign(f.style, {
      width: width + "px",
      height: height + "px",
      transform: "scale(" + scale + ")",
      left: (W - width * scale) / 2 + "px",
      top: Math.max(0, (H - height * scale) / 2) + "px",
    });
  }
}
function layout() {
  segment("modes", modes(), mode);
  segment("devices", devices(), device);
  segment(
    "swap",
    [
      ["base", "", labels()[0]],
      ["fold", "", "FoldChat"],
    ],
    side,
  );
  $("#swap").hidden = mode !== "compare";
  for (const id of ids) {
    const visible =
      mode === "compare"
        ? id !== "notes" && (!narrow.matches || side === id)
        : mode === id;
    $("#" + id).hidden = !visible;
    if (visible && !$("#" + id).querySelector("iframe")) load(id);
  }
  fit();
}
function reset() {
  ids.forEach((id) => $("#" + id + " .well").replaceChildren());
  controls();
  layout();
}
const settings = (show: boolean) => {
  document.body.classList.toggle("settings", show);
  $("#options").setAttribute("aria-expanded", String(show));
};
$("#done").onclick = () => settings(false);
$("#options").onclick = () =>
  settings(!document.body.classList.contains("settings"));
document.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest("aside,#options")) settings(false);
});
window.addEventListener("blur", () => {
  if (document.activeElement?.tagName === "IFRAME") settings(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") settings(false);
});
$("#lang").onclick = () => {
  en = !en;
  reset();
};
$("#reset").onclick = reset;
function change() {
  side = "fold";
  load("fold");
  controls();
  layout();
}
$("#features").onchange = (e) => {
  const box = e.target as HTMLInputElement;
  flags[box.id as Feature] = box.checked;
  change();
  document.getElementById(box.id)?.focus({ preventScroll: true });
};
$("#all").onclick = () => {
  const value = !keys.every((k) => flags[k]);
  keys.forEach((k) => (flags[k] = value));
  change();
};
for (const id of ["modes", "devices", "swap"])
  $("#" + id).onclick = (e) => {
    const v = (e.target as Element).closest("button")?.dataset.value;
    if (!v) return;
    if (id === "modes") {
      mode = v;
      side = "fold";
      if (v === "compare") device = "auto";
      controls();
    }
    if (id === "devices") {
      device = v;
      if (mode === "compare" && (v === "tablet" || v === "desktop"))
        mode = "fold";
    }
    if (id === "swap") side = v;
    layout();
    $("#" + id + ' [data-value="' + v + '"]').focus({ preventScroll: true });
  };
function snippet() {
  if (mode === "notes")
    return `import { core, createSession } from 'foldchat-sdk'
const chat = core.fromEntries('night', '${labels()[2]}', [
  { id:'q1', turn:1, role:'user', content:'${t("今晚带什么？", "What should I bring?")}' },
  { id:'a1', turn:1, role:'assistant', content:'${t("星图与铅笔", "A map and pencil")}' }
])
const session = createSession({ initial: chat })
session.group('${t("行前准备", "Preparation")}', ['q1','a1'], { fold:true })
console.log(session.rows())
session.dispose()`;
  return `import { createFoldChat } from 'foldchat-sdk'
const fc = createFoldChat(${JSON.stringify({ platform: device, features: flags }, null, 2)})
const chat = fc.core.fromEntries('walk', '${t("河岸散步", "River walk")}', [
  { id:'q1', turn:1, role:'user', content:'${t("下雨怎么办？", "What if it rains?")}' },
  { id:'a1', turn:1, role:'assistant', content:'${t("走连廊。", "Take the covered walkway.")}' }
])
${
  flags.folding
    ? `const packs = fc.folding.assign(chat, [], {
  id:'p', c:chat.id, name:'${t("散步路线", "Walking route")}', ids:[], fold:true
}, ['q1','a1'])
console.log(fc.folding.project(chat, packs))`
    : "console.log(chat.m.map(fc.core.toEntry))"
}`;
}
$("#code").onclick = () => {
  $("dialog h2").textContent =
    (mode === "notes" ? labels()[2] : "FoldChat") + " · SDK 0.7.1";
  $("dialog p").textContent = t(
    "在源码包的 outputs 目录运行 npm install ./foldchat-sdk-0.7.1.tgz。将下方示例保存为 demo.mjs，用 node demo.mjs 运行。界面和设备布局由宿主实现。",
    "In outputs/ of the source bundle run npm install ./foldchat-sdk-0.7.1.tgz. Save as demo.mjs and run node demo.mjs. The host renders the UI and handles device layout.",
  );
  $("pre").textContent = snippet();
  $("dialog small").textContent = "";
  dlg.showModal();
};
$("#close").onclick = () => dlg.close();
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("pre").textContent!);
    $("dialog small").textContent = t("已复制", "Copied");
  } catch {
    getSelection()?.selectAllChildren($("pre"));
    $("dialog small").textContent = t(
      "已选中，请手动复制",
      "Selected. Copy manually.",
    );
  }
};
new ResizeObserver(fit).observe($(".views"));
narrow.onchange = layout;
reset();
