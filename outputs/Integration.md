# FoldChat SDK 0.7.1 · 无界面模块接入指南

此包适合已有聊天界面的开发者。解压后在当前目录运行 `node example.mjs`（验证环境 Node 22）。示例用五条外部消息创建两个不连续的调度段，并定位到第二段。无需浏览器、API Key 或安装依赖。完整工程中这些文件位于 outputs/。

## 接入选择

- 需要配置开关时使用 foldchat.mjs。默认启用所有能力。在工厂返回值中，关闭的模块为 undefined，核心始终保留。不同实例的配置互不影响。
- 只用单项能力时直接导入 modules/ 下的对应 .mjs。文件已独立打包。仅凭关掉功能不会减少总入口的下载体积。
- TypeScript 使用者保留同级 .d.mts 及 types/。每个模块的参数和返回值见 types/模块名/index.d.ts。完整工程提供 packages/ 源码。
- 核心不创建 HTML，不读写浏览器存储，不执行模型请求。宿主负责状态提交、持久化、手势监听、授权过滤和视觉样式。返回的新集合可能共享未变更对象，建议只读使用。

~~~js
import {createFoldChat} from './foldchat.mjs'
const fc = createFoldChat({
  features: {folding:true, bookmarks:true, branching:false,
    navigation:true, floatingActions:true, context:true},
  theme:'inherit', platform:'auto'
})
~~~

theme 可为 inherit、light、dark。platform 可为 auto、phone、tablet、desktop。两者作为配置传给宿主，由宿主决定具体渲染。V0.7 演示支持手机、平板与桌面布局。功能开关是展示与能力配置，不是权限边界。具名导出不受实例配置限制。

## 数据与操作

1. core.fromEntries(chatId, name, entries) 接收有序的纯文本消息。每条包含全局唯一字符串 id、正整数 turn、role（user 或 assistant）、content 和可选 status（complete、pending、stopped）。轮次在各聊天内独立。core.toEntry 反向转换。保留前导 # 和 ~。内部短字段兼容原型数据，Chat.m 是消息列表，Msg.t 是轮次，q 表示是否为提问，b 是正文块数组。用自己的稳定 ID，不要将不可信字符串直接拼入 HTML。
2. folding.assign(chat, packs, target, ids, move) 创建或添加成员。target 为 {id,c,name,ids:[],fold:false}，c 是所属聊天 ID。若成员已归入其他包，须显式传 true 才会移动。返回新数组。setFolded(packs,chatId,fold,packId?) 控制单包或全部。remove(packs,packId,messageId?) 移出成员或解包。project(chat,packs) 返回按原顺序排列的段，p 是可选问题包，m 是段内消息，part/parts 是从 1 开始的段号与总段数。宿主依据 p.fold 决定是否渲染正文。
3. bookmarks.toggle(chat,marks,{id,messageId,turn?,block?,name?}) 按单条或整轮切换，返回 marks、added 和 bookmark。block 从 0 开始。整轮锚定提问。navigation.locate(chats,packs,bookmark) 返回 chat、message、block、matches 和应临时展开的包 ID 列表 expand。目标缺失返回 null。宿主先展开再滚动，不必修改持久开关。navigation.search(chats,term,role?) 按块检索，角色取 q、a、both。
4. branching.fork(chats,pack,name?) 返回空白新分支，宿主将其加入聊天集合。不会复制主聊天。siblings 按最近活动排序，tree 返回 roots 和 children 映射，循环关系报错。宿主负责更新 time。生成 ID 需要 Web Crypto。
5. floatingActions.createController() 每个滚动视图一个实例。open(messageId,blockIndex) 得到绑定令牌。measure(token,bodyRect,viewportRect) 使用同坐标系矩形，交集为零时清除目标，返回 null。旧令牌不会关闭新目标。关闭或结构变化调用 close()。执行动作前再测量一次，始终使用令牌中的 id。swipe(dx,dy,ms) 返回 left、right 或 null。系统边缘、文本选区和横滚容器由宿主排除。
6. context.assembleContext({current,parent,packIds,policy,question}) 使用 Entry 数组，输入前确保 question 未重复追加。policy.mode 取 current、parent、pack、custom、none。自选用 policy.ids。返回 messages、sourceIds、characters、warnings，不执行模型请求。仅传入用户有权查看的消息。

## 演示配置

在浏览器打开 FoldChat.html 后，向地址末尾追加 ?off=folding,bookmarks&theme=dark 并刷新即可隐藏折叠和书签，强制深色。去掉参数恢复。可用的 off 值与工厂开关名称相同，区分大小写。关闭分支时历史平铺，包阅读不再提供追问。关闭导航时书签仍可独立定位。关闭上下文时本地模拟仅取本次问题。开关不会删除记录。

## 已验证与限制

已验证独立导入、64 种开关组合的模块可用性、TypeScript NodeNext 消费端、非连续分段、移动冲突、书签展开、分支环检测、上下文过滤、侧栏 1px 边界与旧令牌。浏览器覆盖全功能路径和全部关闭再恢复，未逐一跑完 64 套界面。尚未做真机验证或 npm 发布。公开分发授权尚未确定。
