English · [简体中文](README.zh-CN.md)

# FoldChat

[FoldChat v1.0.0](https://github.com/amche43/FoldChat/releases/tag/v1.0.0) · [MIT](LICENSE)

Group messages from different parts of a conversation without losing their place. Start a branch from the group and preview which messages will travel with your next question.

**[Try the Playground](https://amche43.github.io/FoldChat/Playground-EN.html)**　·　[Full chat](https://amche43.github.io/FoldChat/FoldChat-EN.html)　·　[Night Notes](https://amche43.github.io/FoldChat/Notebook-EN.html)　·　[Design guide](https://amche43.github.io/FoldChat/Design-EN.html)

[![The same conversation in plain chat and FoldChat](outputs/Play-EN.png)](https://amche43.github.io/FoldChat/Playground-EN.html)

## Fold two parts of a conversation at once

In the Playground, click the arrow beside **Walking route**. Turns one and three unfold together while the photography question stays in place. Select the pack title to follow up or open the **Rainy day plan** bookmark to revisit a passage.

Replies are simulated locally. No account or API key required. Changing features resets the FoldChat preview. To try it offline, download the repository ZIP, extract it and open `outputs/Playground-EN.html`.

## Bring FoldChat to your own interface

Keep your UI, database and model service. Try [vanilla JavaScript](https://amche43.github.io/FoldChat/Vanilla-EN.html), [React](https://amche43.github.io/FoldChat/React-EN.html) or [Vue](https://amche43.github.io/FoldChat/Vue-EN.html). All three renderers share [the same message model](examples/model.js).

Run this example from the repository root with Node.js 22.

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

[Integration and benchmarks](outputs/GettingStarted.en.md) · [SDK 0.7.1](outputs/SDK.en.md) · [Module API](outputs/Integration.en.md) · [User guide](outputs/README.en.md)

## Local verification

With Node.js 22 and Microsoft Edge installed, run `npm ci` and `npm run verify` at the repository root. This includes a standalone SDK install, type checks and browser interaction tests.

The SDK is bundled with the repository and unpublished on npm. Licensed under the [MIT License](LICENSE). Third-party notices are in outputs/.
