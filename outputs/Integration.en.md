# FoldChat modules

[中文](Integration.md) · [Session API](SDK.en.md)

Run `node example.mjs` here to group five sample messages into a timeline with two separated segments and locate a bookmark. The sample uses Chinese content. No browser or key required.

~~~js
import { createFoldChat } from './foldchat.mjs'
const fc = createFoldChat({
  features: { folding:true, bookmarks:true, branching:false,
    navigation:true, floatingActions:true, context:true },
  theme:'inherit', platform:'auto'
})
~~~

Enabled by default. Disabled features return undefined. Core is always available. Use individual files under modules/ to reduce download size. Keep types/ and .d.mts for TypeScript. Theme (inherit/light/dark) and platform (auto/phone/tablet/desktop) are host hints. Feature flags do not enforce access. Treat returned data as immutable because unchanged objects may be shared.

1. core.fromEntries(chatId,name,entries) accepts ordered records with globally unique string id, positive integer turn, role user or assistant, text content and optional status complete, pending or stopped. core.toEntry reverses the conversion. Escape user text before rendering.
2. folding.assign(chat,packs,target,ids,move) uses a target like {id,c:chat.id,name,ids:[],fold:false}. Pass true to move existing members. setFolded(packs,chatId,fold,packId?) and remove(packs,packId,messageId?) act on groups or members. project(chat,packs) returns ordered segments with optional pack p, messages m and one-based part/parts. Render according to p.fold.
3. bookmarks.toggle(chat,marks,{id,messageId,turn?,block?,name?}) returns marks, added and bookmark. Blocks start at zero. Whole turns anchor to the question. navigation.locate(chats,packs,bookmark) returns null or chat, message, block, matches and expand. Temporarily expand before scrolling. navigation.search(chats,term,role?) accepts q, a or both.
4. branching.fork(chats,pack,name?) returns an empty branch. Add it to the collection and maintain time for siblings ordering. tree returns roots and children and rejects cycles.
5. Create one floatingActions.createController() per viewport. open(messageId,blockIndex) binds a token. measure(token,bodyRect,viewportRect) checks overlap in one coordinate system. Measure again before acting on the token ID. Zero overlap closes the target. Stale tokens cannot close newer targets. Call close() on structural changes. swipe(dx,dy,ms) returns left, right or null. Exclude screen edges, selections and horizontal scrollers.
6. context.assembleContext({current,parent,packIds,policy,question}) accepts authorized Entry arrays. Modes include current, parent, pack, custom with policy.ids, and none. Returns messages, sourceIds, characters and warnings. Supply the new question once. No model call is made.

Try ?off=folding,bookmarks&theme=dark on FoldChat-EN.html. Remove the query to restore defaults. Flags leave stored records intact. Tests exercise all 64 module configurations, with selected UI combinations in headless Edge. Physical devices remain unverified.
