# FoldChat V0.9.3

下载仓库 ZIP，解压后用浏览器打开 `outputs/Playground.html`。

![Playground](outputs/Play-ZH.png)

[框架接入与性能测试](outputs/GettingStarted.md)

[English](outputs/README.en.md) · 简体中文

FoldChat 让已有聊天产品把分散的问答整理成问题包，折叠后仍保留原来的顺序。用户可以从包里分出一条追问，在聊天树中重新打开，再通过书签回到原文。产品可以保留自己的界面、存储和模型服务。

## 从交互体验场开始

[打开 Playground](outputs/Playground.html) · [English](outputs/Playground-EN.html)

直接用浏览器打开任一 HTML，文件已内嵌两套宿主。无需联网、安装或 API Key。

1. 对比同一段河岸散步对话。点 FoldChat 中「散步路线」旁的箭头，同步展开第一和第三轮。中间的摄影讨论留在原位。窄屏可切换「普通聊天」与 FoldChat。
2. 点包名，打开追问分支。也可以在聊天树中直接选择「沿途的咖啡馆」。重置示例后打开书签「雨天备选」，观察如何定位到收起的回答。
3. 逐项切换六个功能，或全部关闭。平板和桌面预览会从对比切到单窗口。设备模拟使用缩放后的浏览器视口，不模拟硬件或操作系统。窄屏的功能设置在滑杆按钮中。
4. 选择星野手记，体验它自己的章节和书签。右上「接入代码」展示当前 FoldChat 配置或手记的会话示例。运行代码请使用完整源码包中的本地 SDK。

两个对比窗口只有起始消息相同，之后可独立操作。切换功能会重建 FoldChat 窗口，重置或换语言会清空所有预览数据，保留功能选择。体验场不读取正式演示的历史。源码见 playground/ 与 playground.test.mjs。

[交互设计说明](outputs/Design.html) · [标志](outputs/mark.svg) · [主题变量](outputs/tokens.css)

主界面采用折角问题包、分支连线和阅读位置指示。可在设计说明中切换明暗主题。design/theme.css 仅用于主界面，接入时可独立选用 tokens.css。星野手记保留原有样式。

## 两分钟体验

1. 用现代浏览器打开 [FoldChat](outputs/FoldChat.html) 或 [英文入口](outputs/FoldChat-EN.html)。在桌面右侧目录跳到任意一轮，按 Ctrl 或 ⌘ 点击正文，再按 Shift 点击另一条消息，选择整段并归包。手机上可左滑回答打开操作栏。
2. 打开问题包，继续追问。在左侧聊天树找到新分支，发送前预览上下文。试着对比仅当前分支与包含来源问题包的范围。
3. 打开 [星野手记](outputs/Notebook.html) 或 [英文入口](outputs/Notebook-EN.html)。从书签跳到折叠的段落，再从「章节 → 行前准备」发起追问。章节与问题包共用组织规则。手记专注阅读和分支，管理功能较少，草稿仅在当前页面保留。

主界面宽度小于 740 像素时为单栏，740 至 1119 可切换左右侧栏，1120 起可同时显示三栏。星野手记从 960 起显示常驻导航。主界面支持 Ctrl / ⌘ + K 搜索，Alt + I 打开目录，Alt + B 查看书签，Alt + C 预览上下文。

顶部可切换语言。入口记忆上次选择，地址末尾加 `?lang=zh` 或 `?lang=en` 可指定启动语言。仅切换界面与带标记且未修改的内置示例。旧会话、用户内容和自定义名称保留原文。两个产品分别使用 IndexedDB 和 localStorage，本地文件的存储范围取决于浏览器。演示为本地模拟回复，无需密钥。

## 开发

[审查报告](outputs/Audit.md) · [本地 SDK](outputs/foldchat-sdk-0.7.1.tgz) · [TypeScript 示例](outputs/consumer.mts)

源码包解压后执行 npm ci 和 npm run verify，可构建、打包、在新目录离线安装 SDK 并运行回归。

阅读 [SDK](outputs/SDK.md) 和 [模块接入](outputs/Integration.md)。在源码根目录使用 Node 22 和 Edge，依次运行 `npm ci`、`npm run build`、`npm run check`、`npm run check:host`、`npm run test:consumer`、`npm test`。主界面见 app.ts，第二套接入见 notebook/host.ts，语言资源见 locale/。

V0.9.3 随附 SDK 0.7.1。下一阶段准备双语发布资料。示例、帮助和发布介绍将同步提供中英文。尚未发布到 npm，公开授权待定。
