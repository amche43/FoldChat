# FoldChat V0.9.1 pre-release review

[中文](Audit.md) · [SDK](SDK.en.md) · [Playground](Playground-EN.html) · 2026-12-12

**Ready for local integration trials.** Choose a distribution license, test physical devices and measure large workloads before public release. No GitHub or npm publication. Demo V0.9.1 ships with SDK 0.7.0.

## Integration choices

- Existing database and renderer. Use createFoldChat or individual modules. Convert messages to entries, render segments and persist your state.
- Session state. Use createSession, subscribe and snapshot. The host owns controls, synchronous persistence and stable IDs.
- Existing model stream. Build input with context, then append entries and send accumulated text to updateMessage. The host manages requests, cancellation and batching.
- Browser gestures. Use attachRail from foldchat-sdk/dom. Supply a viewport, message lookup, rendering and teardown.

The package provides ESM and types. The reference UI is optional. There is no hosted HTTP service, model proxy, native mobile widget or project authorization layer. Feature switches cannot replace access checks.

## Findings and changes

| Area | Observed issue or gap | Resolution |
|---|---|---|
| Import | 0.6.0 accepted invalid roles, statuses, numeric IDs and non-text content | Reject before conversion and tighten snapshot validation |
| Persistence | A returned Promise allowed premature commit | Reject async hooks and thenables. Synchronous failures preserve state and notification count. External writes already started cannot be undone |
| Custom context | Missing ids silently accepted | Require a string ID array. Explicit empty selection is valid |
| Listeners | A failing error handler could interrupt subsequent listeners | Isolate errors and verify continued delivery |
| Background updates | No root insertion or pending reply updates in another chat | addChat, targeted append and updateMessage preserve view selection. Terminal replies reject late changes |
| Demo | Disabled actions appeared in reply hints, English replies used mixed punctuation | Check flags and test an English send |

## Coverage and limits

With Node 22 and Edge run npm ci and npm run verify in the source root. A fresh directory installs the actual local tarball offline, imports the root and nine subpaths, compiles examples/consumer.mts under strict TypeScript NodeNext and executes it alongside examples/regression.mjs. Tests cover terminal updates, duplicate IDs, rollback, snapshot restoration, missing branch sources and context. Browser checks cover both hosts, the guide and Playground including bookmarks, branches, language switching, phone through desktop viewports and generated snippets.

All 64 module combinations were checked at the module level. Browser checks sample configurations. No physical-device or Safari/Firefox validation, real model request, full accessibility review, external production deployment or ten-thousand-message stream benchmark. Session commits validate the entire snapshot and synchronous persistence copies it. Batch deltas or use standalone modules for large datasets.
