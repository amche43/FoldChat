# FoldChat SDK 0.7.1

[中文](SDK.md) · [Modules](Integration.en.md)

Install the local package with `npm install ./foldchat-sdk-0.7.1.tgz` from the directory containing the archive. Alternatively import foldchat.mjs and modules/dom.mjs directly, keeping types/ and .d.mts files. ESM, no third-party runtime dependencies. Requires structuredClone and Web Crypto. Tested with Node 22. Unpublished, license pending.

~~~js
import { core, createSession } from 'foldchat-sdk'
const initial = core.fromEntries('main', 'Review', [
  { id: 'q1', role: 'user', content: 'What is a time slice?', turn: 1 },
  { id: 'a1', role: 'assistant', content: 'A unit of CPU time.', turn: 1 }
])
const session = createSession({ initial })
const unsubscribe = session.subscribe(event => console.log(event.type))
const pack = session.group('Scheduling', ['q1', 'a1'], { fold: true })
session.bookmark('a1')
console.log(session.rows(), session.resolve('main', 'a1'))
session.branch(pack, 'Algorithms')
console.log(session.context('How long should a slice be?').messages)
unsubscribe()
session.dispose()
~~~

## Session contract

- Pass a Chat or a complete snapshot() as initial. Each write validates, calls synchronous persist(snapshot), commits and notifies subscribers. A thrown persistence error prevents commit. Avoid promises in persist and synchronous writes inside listeners. Use onListenerError for rendering errors. rows() and snapshot() return copies.
- open(chatId) selects a chat. append(entries) adds records. group(name,ids,{packId,move,fold}) creates or extends a pack. Moving members requires move set to true. fold(id,value?) sets or toggles state. unpack(id,messageId?) removes one member or dissolves a group without deleting text.
- bookmark(messageId,{turn,block,name}) returns the new boolean state. find(term) searches loaded chats. resolve(chatId,messageId,block,turn) returns a temporary expansion plan or null. Apply expand before scrolling and keep saved fold settings.
- branch(packId,name?) opens a new branch. Use setPolicy({mode:'current'}) or choose parent, pack, custom with ids, or none. Call context(question) before appending the question to avoid duplication.
- createFoldChat selects modules independently of createSession. Hosts choose controls, enforce access, render, persist and call models. For large datasets consider the modules with incremental storage.

## Optional DOM adapter

~~~js
import { attachRail } from 'foldchat-sdk/dom'
const rail = attachRail({
  viewport: document.querySelector('#scroll'),
  lookup: id => document.getElementById('msg-' + id)?.querySelector('.text') ?? null,
  render: token => console.log(token?.id ?? 'closed')
})
~~~

Set data-message to the message ID and use touch-action: pan-y pinch-zoom on the body. Return that body from lookup. Render actions outside the scroller and hide on null. Code, tables and data-no-swipe regions are excluded. Use open(id) for keyboard controls, current()?.id to act, close() on structural changes and dispose() on teardown. The rail closes when its target leaves view. Requires Pointer Events, ResizeObserver and MutationObserver. See notebook/host.ts.



## Existing hosts and streaming in 0.7.1

[中文](SDK.md) · See examples/consumer.mts in the source bundle. This is a local ESM library. The host supplies UI, authorization and model callbacks.

~~~js
import { core, createSession } from 'foldchat-sdk'
const s = createSession({initial: core.fromEntries('A','Review',[])})
s.addChat(core.fromEntries('B','Another project',[]))
s.subscribe(({type, chatId, current}) => {
  if (chatId === current) console.log(type, s.rows())
})
s.append([
  {id:'u1',turn:1,role:'user',content:'Summarize'},
  {id:'a1',turn:1,role:'assistant',status:'pending',content:''}
], 'A')
s.updateMessage('A','a1','Three')
s.open('B')
s.updateMessage('A','a1','Three points.','complete')
s.open('A')
console.log(s.context().sourceIds)
~~~

- addChat(chat) copies an independent root conversation without switching views. open(id) changes views. append(entries, chatId?) defaults to the active chat. Capture the target chat and reply IDs before starting a request.
- updateMessage(chatId, messageId, content, status?) takes accumulated text. Default status is pending. Finish with complete or stopped. Late updates to terminal replies fail. Only pending assistant replies can change. Pending and stopped messages stay out of model context. Batch deltas in the host for long responses because each commit validates state.
- Event chatId identifies the target and current identifies the visible chat. persist is synchronous and should throw on failure. Promise returns are rejected. The SDK cannot undo external writes already started. For asynchronous storage, queue snapshot() saves in a subscription. Handle ordering, retries and unsaved state in the host. Restore via initial and decide whether to resume or stop pending replies.
- Migration requires valid roles, string text and IDs, known statuses, positive integer turn numbers for chat import and an ID array for custom context. Update exhaustive event switches for addChat and update. String turns remain available in the standalone context module.
0.7.1 adds rows(start, count). Copy a zero-based window of projected segments. Part numbers stay global. Omit both arguments for all rows. Each call still scans all messages.
