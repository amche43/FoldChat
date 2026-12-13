# FoldChat V0.9.3 · 接入指南

[English](GettingStarted.en.md) · [SDK](SDK.md)

在主界面右上菜单选择「使用指南」，或在输入框外按 ?。普通聊天中切换问题包只刷新对应分段。打开任一示例，点击任一段「集合地点」，两段同步收放，画具讨论始终可见。主聊天的桌面和平板操作栏改为回答下方的固定叠层按钮。手机仍可左滑或从更多菜单打开。

[Vanilla](Vanilla.html) · [React](React.html) · [Vue](Vue.html)

## 接入自己的产品

1. 将本地安装包放入项目目录并运行 npm install ./foldchat-sdk-0.7.1.tgz。保留已有框架，SDK 本身无需 React 或 Vue。
2. 从源码包取 examples/model.js 和对应渲染文件。将示例问答替换为自己的有序消息，使用全局唯一的字符串 ID 和正整数轮次。用 core.fromEntries 转换，createSession 建立会话，group 接收用户选中的消息 ID。视图挂载后订阅，卸载时取消订阅。
3. Vanilla.js 直接替换小列表，React.jsx 使用状态与副作用，Vue.js 使用浅层引用。三个最小示例聚焦分段折叠。流式写入、保存与分支恢复见 examples/consumer.mts。
4. 在源码根目录执行 npm ci 和 npm run verify。示例构建时将 foldchat-sdk 指向刚生成的公开 ESM 文件。独立宿主直接使用已安装的包。运行 node examples/bench.mjs 刷新 Bench.json。

常见错误。Invalid entry 请核对角色、文本、状态、ID 和轮次。Explicit move required 表示消息已经归包，先确认移动意图，再传 move:true。仅生成中的助手回复允许更新。SDK 0.7.1 新增 session.rows(start, count)，例如 session.rows(0, 60) 读取前 60 段。仍扫描完整聊天，仅复制指定段。原有无参数调用保持兼容。

## 性能实测（毫秒）

| N | API | P50 | P95 |
|---:|---|---:|---:|
| 1000 | fold | 2.34 | 3.399 |
| 1000 | window60 | 0.282 | 0.427 |
| 1000 | search | 0.23 | 0.524 |
| 1000 | resolve | 0.009 | 0.062 |
| 1000 | context | 0.474 | 0.867 |
| 10000 | fold | 23.017 | 24.124 |
| 10000 | window60 | 1.029 | 2.129 |
| 10000 | search | 0.618 | 0.766 |
| 10000 | resolve | 0.056 | 0.1 |
| 10000 | context | 5.412 | 7.516 |

Node v22.14.0 · 每项预热 5 次，计时 30 次。单聊天合成短文本，首尾两条组成一个包。fold 包含 rows() 全量投影，window60 包含同一折叠操作和 rows(0,60)，search 命中一条，resolve 定位末条，context 组装全部消息。不含 DOM 绘制、磁盘或网络。长列表建议采用虚拟滚动，合并模型增量。