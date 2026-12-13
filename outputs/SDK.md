# FoldChat SDK 0.7.1

本地预览版。没有注册或发布到 npm。ESM，零第三方运行时依赖。需要 structuredClone、Web Crypto 和现代 JS 环境。测试环境 Node 22。采用 MIT 许可证。

## 接入一个已有聊天界面

下载 tgz，在自己的项目目录中执行 `npm install ./foldchat-sdk-0.7.1.tgz`。也可从源码包的 outputs/ 直接引入 foldchat.mjs 与 modules/dom.mjs。使用 TypeScript 时请一并保留 types/ 和 .d.mts 文件。

~~~js
import { core, createSession } from 'foldchat-sdk'

const initial = core.fromEntries('main', '复习', [
  { id: 'q1', role: 'user', content: '什么是时间片？', turn: 1 },
  { id: 'a1', role: 'assistant', content: '一次分配的执行时间。', turn: 1 }
])
const session = createSession({ initial })
const unsubscribe = session.subscribe(event => console.log(event.type))
const pack = session.group('调度', ['q1', 'a1'], { fold: true })
session.bookmark('a1')
console.log(session.rows(), session.resolve('main', 'a1'))
session.branch(pack, '调度算法')
console.log(session.context('时间片如何选择？').messages)
unsubscribe()
session.dispose()
~~~

### 会话与适配边界

- 使用稳定且全局唯一的 ID。turn 为正整数。输入数组按原始时间排序。status 可取 complete、pending、stopped。fromEntries 保留纯文本的 # 和 ~ 前缀。宿主负责身份校验、访问控制、模型调用和渲染。
- initial 可传 Chat 或本版本 snapshot() 的完整结果。每次成功写入按校验、同步 persist(snapshot)、替换状态、通知订阅者的顺序执行。persist 抛异常后不提交，不支持 Promise 存储回调。不要在订阅回调里同步写入。onListenerError 可记录渲染错误。snapshot() 与 rows() 返回副本。
- open(chatId) 切换聊天。append(entries) 向当前聊天追加完整记录。group(name,ids,{packId,move,fold}) 新建或追加，移动已有成员需 move:true。fold(id,value?) 切换或设置。unpack(id,messageId?) 移出一条或解散整包，不删原文。
- bookmark(messageId,{turn,block,name}) 切换书签，返回添加后的布尔状态。find(term) 检索全部已载入聊天。resolve(chatId,messageId,block,turn) 返回临时展开计划或 null。宿主按 expand 展开并定位；不要改持久开关。
- branch(packId,name?) 新建并进入分支。当前线程使用 setPolicy({mode:'current'}) 等选择上下文，支持 pack、parent、current、custom、none。custom 需指定 ids。context(question) 返回 messages、sourceIds、warnings、characters。先获取上下文，再调用 append，避免追加两次问题。
- 可单独导入 /core、/folding、/bookmarks、/navigation、/branching、/floating-actions、/context、/session、/dom。V0.5 的 createFoldChat 是模块选择器，createSession 是独立的组合接口，不会自动继承另一个实例的开关。宿主决定展示哪些操作。会话层以完整快照确保一致性，大型数据集建议使用底层模块搭配宿主自己的增量存储。

### 可选 DOM 侧滑适配器

~~~js
import { attachRail } from 'foldchat-sdk/dom'
const rail = attachRail({
  viewport: document.querySelector('#scroll'),
  lookup: id => document.getElementById('msg-' + id)?.querySelector('.text') ?? null,
  render: token => console.log(token?.id ?? 'closed')
})
// 点击操作按钮时使用 rail.current()?.id，离开视图时调用 rail.dispose()
~~~

宿主为每条消息设置 data-message 属性，值为消息 ID，正文使用 touch-action: pan-y pinch-zoom。lookup 须返回正文元素。侧栏由宿主渲染在滚动容器外，render(null) 时隐藏。代码块、表格及 data-no-swipe 区域不接管。可用 rail.open(id) 提供非手势入口。结构变化时主动 close()。同一实例只绑定一条消息，完全出界后不会自动换绑。浏览器适配器用 Pointer Events、ResizeObserver 和 MutationObserver。

完整接入示例见源码包 notebook/host.ts。两套界面共享规则，使用各自的存储。A 为 V0.5 低层模块接入；B 从生成的 ESM 引入会话与 DOM 适配器，采用独立日志样式。没有共享测试者的聊天内容。



## 0.7.1 接入已有聊天与流式回复

[English](SDK.en.md) · 可运行示例见源码包 examples/consumer.mts。SDK 是本地 ESM 库，宿主提供自己的界面、会话权限和模型回调。无需 FoldChat 账号或远程 API。

~~~js
import { core, createSession } from 'foldchat-sdk'
const s = createSession({initial: core.fromEntries('A','设计评审',[])})
s.addChat(core.fromEntries('B','另一个项目',[]))
s.subscribe(({type, chatId, current}) => {
  if (chatId === current) console.log(type, s.rows())
})
s.append([
  {id:'u1',turn:1,role:'user',content:'总结重点'},
  {id:'a1',turn:1,role:'assistant',status:'pending',content:''}
], 'A')
s.updateMessage('A','a1','重点')
s.open('B')
s.updateMessage('A','a1','重点有三项。','complete')
s.open('A')
console.log(s.context().sourceIds)
~~~

- addChat(chat) 复制一条独立根会话，保持当前窗口。open(id) 切换视图。append(entries, chatId?) 省略目标时仍写入当前会话。每次请求开始前捕获目标聊天 ID 和回复 ID，避免用回调时的当前窗口推断目标。
- updateMessage(chatId, messageId, content, status?) 接收累计全文。缺省 pending，完成传 complete，中止传 stopped。终态拒绝迟到的更新。仅更新生成中的助手回复。待完成和已停止的内容不进入模型上下文。大段回复请在宿主中合并增量再提交，每次会校验快照。
- 订阅事件的 chatId 是写入目标，current 是当前窗口。持久化仅接受同步函数，失败时抛错。Promise 返回值会被拒绝，SDK 无法撤销回调已发起的外部写入。异步存储请在订阅中排队保存 snapshot()，由宿主处理顺序、重试与未保存状态。恢复时把快照传给 initial，并由宿主决定是否恢复或停止未完成的回复。
- 升级注意：角色、正文、状态、字符串 ID、正整数轮次和自选消息 ID 列表校验更严格。新增事件 addChat 和 update，使用穷举分支的宿主须更新。类型 Entry.turn 允许字符串供独立上下文模块使用，导入聊天时请传正整数。
0.7.1 新增 rows(start, count)。从零开始按投影段取副本，折叠包是一段，跨段编号保持不变。省略参数仍返回全部。每次仍扫描全部消息。
