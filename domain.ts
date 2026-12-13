import { tr, english } from "./locale/runtime";
import { chat, make, uid, type Pack, type Mark } from "./packages/core/index";
export * from "./packages/core/index";
export { project } from "./packages/folding/index";
const topicsForLocale = () => [
  [
    tr("时间片轮转"),
    tr("每个就绪进程依次获得一段 CPU 时间。用完时间片还没结束，就回到队尾。"),
    tr(
      "A、B 同时到达，分别需要 5ms 和 3ms。时间片为 2ms，执行顺序是 A、B、A、B、A。",
    ),
    tr("时间片太短会增加上下文切换开销，太长则接近先来先服务。"),
  ],
  [
    tr("虚拟内存"),
    tr(
      "进程看到的是自己的地址空间。页表把虚拟页号映射到物理页框，页内偏移保持不变。",
    ),
    tr("页大小为 4KB 时，地址 0x3120 落在第 3 页，偏移为 0x120。"),
    tr("TLB 未命中只说明需要查页表，并不意味着必须从磁盘读数据。"),
  ],
  [
    tr("文件系统"),
    tr("目录记录文件名与索引节点的对应关系，索引节点再指向数据块。"),
    tr("两个硬链接共享同一份内容。删除其中一个名字后，另一个依然可以读取。"),
    tr("文件名消失时，已经打开的文件描述符可能仍然有效。"),
  ],
  [
    tr("优先级调度"),
    tr(
      "每次选择优先级最高的就绪任务。抢占式调度允许新到的高优先级任务提前运行。",
    ),
    tr("低优先级任务持有锁时，高优先级任务也可能被迫等待。"),
    tr("长期等待可以通过老化缓解，优先级反转则可考虑优先级继承。"),
  ],
  [
    tr("缺页处理"),
    tr("访问合法但尚未驻留的页时，处理器触发异常，内核检查映射并准备页框。"),
    tr("首次访问匿名内存可以按需分配零页，读取文件映射则可能需要等待 I/O。"),
    tr("缺页不一定涉及磁盘，也不能把非法访问当作正常调页。"),
  ],
  [
    tr("写入与持久化"),
    tr("写入可能先到页缓存，稍后才由内核提交到存储设备。"),
    tr("编辑器可以写临时文件，刷盘后用重命名替换旧文件，再同步目录。"),
    tr("要区分写入调用返回、其他进程可见和断电后可恢复。"),
  ],
];
export function seed(n = 90) {
  const topics = topicsForLocale();
  const c = chat(tr("操作系统 · 期末复习")),
    d = chat(tr("周末的城市散步")),
    e = chat(tr("新聊天"));
  for (let t = 1; t <= n; t++) {
    const [a, b, f, g] = topics[(t - 1) % 6],
      i = Math.floor((t - 1) / 6) % 3;
    const long = [20, 45, 75].includes(t);
    const blocks = [
      "#" + a + tr("：") + [tr("核心原理"), tr("实例推演"), tr("常见误区")][i],
      [b, f, g][i],
      ...[b, f, g].filter((_, j) => j !== i),
    ];
    if (long)
      for (let j = 0; j < 36; j++) {
        const h = topics[j % 6];
        blocks.push(
          "#" +
            (j + 1) +
            " · " +
            h[0] +
            " / " +
            [
              tr("概念"),
              tr("例子"),
              tr("易错点"),
              tr("自测"),
              tr("对比"),
              tr("回顾"),
            ][Math.floor(j / 6)],
          h[1 + (Math.floor(j / 6) % 3)] +
            " " +
            [
              tr("试着画出状态变化图。"),
              tr("如果同时有两个进程，哪些资源可以共享？"),
              tr("想一想这个结论需要哪些前提。"),
            ][j % 3],
        );
        if (j === 3)
          blocks.push(
            "~while (ready.length) { const task = ready.shift(); run(task, quantum); }",
            tr(
              "~进程           到达时间           运行时间           首次响应           完成时间\nA              0                  5                  0                  8",
            ),
          );
      }
    c.m.push(
      make(
        t,
        true,
        long
          ? tr("用") +
              (english ? a.toLowerCase() : a) +
              tr("串讲这学期的知识点")
          : t === 90
            ? tr("最后，写入成功就意味着文件保存好了吗？")
            : [tr("讲一下"), tr("举例说明"), tr("复习一下")][i] +
              (english ? a.toLowerCase() : a) +
              tr("。"),
      ),
      make(t, false, ...blocks),
    );
  }
  d.m.push(
    make(1, true, tr("周六下午怎么安排？")),
    make(1, false, tr("沿河走到旧书店，再去附近的咖啡馆。")),
  );
  return {
    chats: [c, d, e],
    current: c.id,
    packs: [] as Pack[],
    marks: [
      {
        id: uid(),
        c: d.id,
        m: d.m[1].id,
        k: 0,
        name: tr("周末路线"),
        turn: false,
      },
    ],
    theme: "auto",
    votes: {} as Record<string, string>,
    hint: true,
  };
}
