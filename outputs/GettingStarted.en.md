# FoldChat V0.9.3 · Host integration

[中文](GettingStarted.md) · [SDK](SDK.en.md)

In FoldChat, press ? outside text fields or choose Quick guide from the top menu. Folding refreshes only affected segments in ordinary chat view. Open a demo and click either Meeting point segment. Both segments toggle while the supplies stay visible. Desktop and tablet chat actions now offer a fixed layers button beside More. On mobile use More or swipe left.

[Vanilla](Vanilla-EN.html) · [React](React-EN.html) · [Vue](Vue-EN.html)

## Use in an existing app

1. Install the local package in your own project with npm install ./foldchat-sdk-0.7.1.tgz. Keep your existing framework. The SDK requires neither React nor Vue.
2. Copy examples/model.js and the renderer you need from the source bundle. Replace the message pairs with your own ordered entries using stable unique string IDs and positive integer turns. Use core.fromEntries, createSession, then group selected message IDs. Subscribe once per mounted view and unsubscribe on teardown.
3. Vanilla.js replaces a small list, React.jsx uses state and an effect, Vue.js uses a shallow ref. These examples demonstrate grouping only. See examples/consumer.mts for streaming, persistence and branch recovery.
4. From the source root run npm ci and npm run verify. The build aliases foldchat-sdk to the freshly built public ESM. For a separate host, resolve it from the installed package. Run node examples/bench.mjs to refresh Bench.json.

Troubleshooting. Invalid entry means check the role, string content, status, IDs and turn number. Explicit move required means a message already belongs to another pack. Confirm intent before passing move:true. Only pending assistant messages accept stream updates. SDK 0.7.1 adds session.rows(start, count). Use session.rows(0, 60) for the first 60 projected segments. The full chat is scanned but only requested segments are copied. The optional parameters preserve existing calls.

## Performance in milliseconds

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

Node v22.14.0 · Five warmups and 30 timed runs per case. One chat, short synthetic texts, one pack spanning the first and last messages. Fold includes rows(), window60 includes the same toggle and rows(0,60), search returns one match, resolve targets the last message, context includes all messages. No DOM, disk or network. For large lists, virtualize rendering and batch model deltas.