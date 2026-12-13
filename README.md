# FoldChat V0.9.3

Download the repository ZIP, extract it and open `outputs/Playground-EN.html` in your browser.

![Playground](outputs/Play-EN.png)

[Integration examples and benchmarks](outputs/GettingStarted.en.md)

English · [简体中文](outputs/README.md)

FoldChat lets people group scattered messages into collapsible packs while keeping the conversation in order. Start a follow-up from a pack, reopen it in the chat tree, and jump back to the original passage with a bookmark. Hosts keep their own interface, storage and model service.

## Start with the Playground

[Open Playground](outputs/Playground-EN.html) · [简体中文](outputs/Playground.html)

Open either standalone HTML file in a browser. Both hosts are embedded. No installation, network or API key required.

1. Compare the same walk by the river. Click the arrow next to Walking route to reveal turns one and three around a photography question. On narrow screens switch between Plain chat and FoldChat.
2. Select a pack title to start a branch, or choose Cafés along the way from the chat tree. Reset and open the Rainy day plan bookmark to jump into a folded answer.
3. Switch six features individually or together. Tablet and desktop switch from Compare to a single view. Devices are scaled viewports without hardware or OS emulation. Use the sliders button on smaller screens.
4. Try Night Notes with its own fixed set of chapter and bookmark controls. Get code shows the current FoldChat options or a Night Notes session example. Run the snippet with the local SDK from the source archive.

Both comparison windows start with the same messages and operate independently. Feature changes restart the FoldChat window. Reset and language changes restart all previews while preserving feature choices. Previews use temporary data separate from standalone chat history. See playground/ and playground.test.mjs.

[Interactive design guide](outputs/Design-EN.html) · [Mark](outputs/mark.svg) · [Theme tokens](outputs/tokens.css)

FoldChat adds folded corners, branch connectors and a reading position meter. Try both themes in the guide. The main host uses design/theme.css. Other hosts may opt into tokens.css alone. Night Notes keeps its own style.

## Two-minute tour

1. Open [FoldChat](outputs/FoldChat-EN.html) or the [Chinese edition](outputs/FoldChat.html) in a modern browser. On desktop, jump to a turn from the right pane. Ctrl-click or Command-click a message body, then Shift-click another to select a range and group it. On a phone, swipe left on a reply to open its actions.
2. Open a pack and start a follow-up. Reopen that branch from the chat tree. Before sending, preview the context and compare the current branch with a selection that includes the source pack.
3. Open [Night Notes](outputs/Notebook-EN.html) or the [Chinese edition](outputs/Notebook.html). Follow a bookmark into a folded passage and start a follow-up from the first chapter. Chapters use the same rules as packs. This host focuses on reading and branching, with fewer management controls and in-page drafts.

FoldChat uses one column below 740 px, switches between side panes at 740–1119 px and can show all three columns from 1120 px. Night Notes adds persistent navigation from 960 px. In FoldChat use Ctrl/Command + K for search, Alt + I for the outline, Alt + B for bookmarks and Alt + C for context.

Switch languages in the header. Each edition remembers your choice. Append `?lang=en` or `?lang=zh` to override it on load. Only the interface and tagged, unchanged samples switch languages. Existing conversations, user text and custom names stay in their original language. The hosts store data separately in IndexedDB and localStorage. Local file storage varies by browser. Replies are simulated locally and require no key.

## Development

[Review](outputs/Audit.en.md) · [Local SDK](outputs/foldchat-sdk-0.7.1.tgz) · [TypeScript example](outputs/consumer.mts)

Run npm ci and npm run verify in the source root to build, pack, install the SDK offline in a fresh directory and run regressions.

Read the [SDK guide](outputs/SDK.en.md) and [module guide](outputs/Integration.en.md). With Node 22 and Edge, run `npm ci`, `npm run build`, `npm run check`, `npm run check:host`, `npm run test:consumer` and `npm test` in the source root. See app.ts, notebook/host.ts and locale/ for both hosts and language resources.

V0.9.3 ships with SDK 0.7.1. Bilingual release preparation is next. Examples, help and release materials will be maintained in English and Chinese. No npm release yet. Distribution license pending.
