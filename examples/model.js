import { core, createSession } from "foldchat-sdk";
export const en = document.documentElement.lang === "en";
const messages = en
  ? [
      "Where should we meet?",
      "At the east gate at 4.",
      "What should I bring?",
      "A pencil and a sketchbook.",
      "And if it rains?",
      "Meet inside the café opposite the gate.",
    ]
  : [
      "我们在哪儿集合？",
      "下午四点，公园东门见。",
      "写生要带什么？",
      "铅笔和一本速写本就够了。",
      "如果下雨呢？",
      "改在东门对面的咖啡馆集合。",
    ];
export function connect() {
  const initial = core.fromEntries(
    "main",
    "Sketch",
    messages.map((content, i) => ({
      id: String(i),
      turn: 1 + Math.floor(i / 2),
      role: i % 2 ? "assistant" : "user",
      content,
    })),
  );
  const session = createSession({ initial });
  session.group(en ? "Meeting point" : "集合地点", ["0", "1", "4", "5"], {
    fold: true,
  });
  function rows() {
    return session.rows().flatMap(({ p, m, part, parts }) => {
      const header = p
        ? [
            {
              key: "p" + part,
              text:
                (p.fold ? "▸ " : "▾ ") + p.name + " · " + part + "/" + parts,
              click: () => session.fold(p.id),
            },
          ]
        : [];
      return p?.fold
        ? header
        : header.concat(
            m.map((x) => ({
              key: x.id,
              text: core.toEntry(x).content,
              user: x.q,
            })),
          );
    });
  }
  return { session, rows };
}
