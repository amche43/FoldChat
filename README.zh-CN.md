简体中文 · [English](README.md)

# FoldChat

[FoldChat v1.0.0](https://github.com/amche43/FoldChat/releases/tag/v1.0.0) · [MIT](LICENSE)

把散落在长对话中的消息收进同一个问题包，保留原来的顺序。需要深入讨论时，从包里开一条分支，发送前查看将带入哪些消息。

**[打开交互体验场](https://amche43.github.io/FoldChat/Playground.html)**　·　[完整聊天](https://amche43.github.io/FoldChat/FoldChat.html)　·　[星野手记](https://amche43.github.io/FoldChat/Notebook.html)　·　[设计说明](https://amche43.github.io/FoldChat/Design.html)

[![同一段河岸散步对话的普通视图与折叠视图](outputs/Play-ZH.png)](https://amche43.github.io/FoldChat/Playground.html)

## 试试一次折叠两段讨论

在体验场里点「散步路线」左侧的箭头。第一轮和第三轮会一起展开，夹在中间的摄影讨论留在原位。点问题包的名字继续追问，或从书签「雨天备选」跳回原文。

演示使用本地模拟回复，无需账号或密钥。切换功能会重建 FoldChat 示例。离线使用时下载并解压仓库，打开 `outputs/Playground.html`。

## 在已有界面中接入

保留自己的界面、数据库与模型服务。先看 [原生 JavaScript](https://amche43.github.io/FoldChat/Vanilla.html)、[React](https://amche43.github.io/FoldChat/React.html) 或 [Vue](https://amche43.github.io/FoldChat/Vue.html) 示例。三个界面使用同一份[消息与分组代码](examples/model.js)。

在仓库根目录用 Node.js 22 运行以下示例。

```js
import { core, createSession } from './outputs/foldchat.mjs'

const initial = core.fromEntries('walk', 'Saturday', [
  { id: 'q1', turn: 1, role: 'user', content: 'Where do we meet?' },
  { id: 'q2', turn: 2, role: 'user', content: 'Which lens should I bring?' },
  { id: 'q3', turn: 3, role: 'user', content: 'What if it rains?' }
])
const chat = createSession({ initial })
chat.group('Walking route', ['q1', 'q3'], { fold: true })
console.log(chat.rows().map(row => row.p?.name ?? row.m[0].b[0]))
chat.dispose()
```

[接入与性能实测](outputs/GettingStarted.md) · [SDK 0.7.1](outputs/SDK.md) · [模块接口](outputs/Integration.md) · [使用说明](outputs/README.md)

## 本地验证

安装 Node.js 22 和 Microsoft Edge 后，在仓库根目录执行 `npm ci` 和 `npm run verify`。验证包含独立安装 SDK、类型检查和浏览器交互测试。

SDK 随仓库提供，尚未发布到 npm。项目采用 [MIT 许可证](LICENSE)。第三方许可见 outputs 目录。
