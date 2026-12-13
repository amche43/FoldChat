import { catalog } from "./catalog";
const page = typeof document === "undefined" ? null : document.documentElement;
const preference = "foldchat:language:" + (page?.dataset.edition ?? "zh");
function initial() {
  if (!page) return false;
  if (page.dataset.preview) return page.dataset.edition === "en";
  const locale = new URLSearchParams(location.search).get("lang");
  if (locale === "zh" || locale === "en") return locale === "en";
  try {
    return (localStorage.getItem(preference) || page.dataset.edition) === "en";
  } catch {
    return page.dataset.edition === "en";
  }
}
export let english = initial();
export function tr(key: string) {
  return english ? (catalog[key] ?? key) : key;
}
export function chooseLanguage() {
  english = !english;
  if (page) page.lang = english ? "en" : "zh-CN";
  try {
    localStorage.setItem(preference, english ? "en" : "zh");
  } catch {}
}
if (page) page.lang = english ? "en" : "zh-CN";
type Data = {
  chats: { id: string; name: string; m: { id: string; b: string[] }[] }[];
  packs: { id: string; name: string }[];
  marks: { id: string; name: string }[];
};
type Demo = {
  samples?: { chat: string; name: string; ids: string[] }[];
  starterPack?: string;
  starterMark?: string;
};
export function tagDemo(data: Data) {
  Object.assign(data, {
    samples: data.chats.map((c) => ({
      chat: c.id,
      name: c.name,
      ids: c.m.map((m) => m.id),
    })),
    starterPack: data.packs[0]?.id,
    starterMark: data.marks[0]?.id,
  });
}
// Only translate the original sample IDs while their values match the shipped defaults.
export function localizeDemo(data: Data, factory: () => Data) {
  const info = data as Data & Demo;
  if (!info.samples) return;
  const target = factory();
  let old: Data;
  english = !english;
  try {
    old = factory();
  } finally {
    english = !english;
  }
  info.samples.forEach((meta, i) => {
    const chat = data.chats.find((c) => c.id === meta.chat),
      prev = old.chats[i],
      next = target.chats[i];
    if (!chat || !prev || !next) return;
    if (chat.name === prev.name) chat.name = next.name;
    const messages = new Map(chat.m.map((m) => [m.id, m]));
    meta.ids.forEach((id, j) => {
      const m = messages.get(id);
      if (
        m &&
        prev.m[j] &&
        next.m[j] &&
        JSON.stringify(m.b) === JSON.stringify(prev.m[j].b)
      )
        m.b = next.m[j].b;
    });
  });
  const p = data.packs.find((p) => p.id === info.starterPack),
    b = data.marks.find((b) => b.id === info.starterMark);
  if (p && p.name === old.packs[0]?.name) p.name = target.packs[0].name;
  if (b && b.name === old.marks[0]?.name) b.name = target.marks[0].name;
}
