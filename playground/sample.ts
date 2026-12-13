import { seed } from "../domain";
import { make, uid } from "../packages/core";
import { fork } from "../packages/branching";
import { english } from "../locale/runtime";
import type { Feature } from "../packages/index";

export function example(flags: Record<Feature, boolean>) {
  const s = seed(0),
    c = s.chats[0];
  const t = (zh: string, en: string) => (english ? en : zh);
  c.name = t("周六 · 河岸散步", "Saturday by the river");
  s.chats = [c];
  s.marks = [];
  const pairs = [
    [
      t("周六下午去哪儿走走？", "Where could we walk on Saturday?"),
      t(
        "从旧码头出发，沿河走到红砖书店，路上可以顺道看看水塔。",
        "Start at the old pier. Follow the river to the brick bookshop, past the water tower.",
      ),
    ],
    [
      t("带什么镜头拍街景？", "Which lens should I bring?"),
      t(
        "带一支 35 mm 就够了。留一点环境，让画面里的人和街道有联系。",
        "A 35 mm lens is enough. Leave room around people to show the street.",
      ),
    ],
    [
      t("如果下雨，路线怎么改？", "What if it rains?"),
      t(
        "从码头直接去书店，再穿过连廊去老邮局看展。两段路都能避雨。",
        "Head straight to the bookshop and take the covered walkway to the old post office gallery.",
      ),
    ],
    [
      t("傍晚拍什么好？", "What should I photograph at dusk?"),
      t(
        "试试桥下的倒影。等一辆单车经过，把它和水里的灯光拍进同一张照片。",
        "Try the reflections under the bridge. Wait for a cyclist to cross the pool of light.",
      ),
    ],
  ];
  pairs.forEach(([q, a], i) =>
    c.m.push(make(i + 1, true, q), make(i + 1, false, a)),
  );
  c.anchor = [c.m[0].id + ":0", 0];
  const p = {
    id: uid(),
    c: c.id,
    name: t("散步路线", "Walking route"),
    ids: [0, 1, 4, 5].map((i) => c.m[i].id),
    fold: true,
  };
  if (flags.folding) s.packs.push(p);
  if (flags.bookmarks)
    s.marks.push({
      id: uid(),
      c: c.id,
      k: 0,
      m: c.m[5].id,
      turn: false,
      name: t("雨天备选", "Rainy day plan"),
    });
  if (flags.branching) {
    const b = fork([c], p, t("沿途的咖啡馆", "Cafés along the way"));
    if (!flags.folding) {
      delete b.sourcePack;
      delete b.sourceTitle;
    }
    b.m.push(
      make(1, true, t("在哪里歇脚？", "Where can we stop?")),
      make(
        1,
        false,
        t("书店二楼有临河的窗座。", "Try a window seat above the bookshop."),
      ),
    );
    s.chats.push(b);
  }
  return s;
}
