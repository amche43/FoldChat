// Host-owned rendering and persistence. Replace the demo chunks with your model callback.
import { core, createSession, type Snapshot } from "foldchat-sdk";
import { attachRail } from "foldchat-sdk/dom";

let saved: Snapshot | undefined;
const session = createSession({
  initial: core.fromEntries("chat-1", "Review", []),
  persist(data) {
    saved = data;
  },
});
function render() {
  return session
    .rows()
    .map((row) =>
      row.p?.fold
        ? row.p.name
        : row.m.map((m) => core.toEntry(m).content).join("\n"),
    );
}
const unsubscribe = session.subscribe((event) => {
  if (event.current === event.chatId) console.log(event.type, render());
});
session.addChat(core.fromEntries("chat-2", "Notes", []));
const target = session.snapshot().current;
const question = "What is a time slice?";
const request = session.context(question);
console.log(request.messages);
session.append(
  [
    { id: "q", role: "user", content: question, turn: 1 },
    { id: "a", role: "assistant", content: "", turn: 1, status: "pending" },
  ],
  target,
);
let text = "";
for (const chunk of ["A unit ", "of CPU time."]) {
  text += chunk;
  session.updateMessage(target, "a", text);
  session.open("chat-2");
}
session.updateMessage(target, "a", text, "complete");
if (session.rows().length) throw Error("Wrong chat");
session.open(target);
const pack = session.group("Scheduling", ["q", "a"], { fold: true });
session.bookmark("a");
if (!session.resolve(target, "a")?.expand.includes(pack))
  throw Error("Missing expansion");
session.branch(pack, "Follow-up");
unsubscribe();
session.dispose();
if (!saved) throw Error("No persisted state");
const restored = createSession({ initial: saved });
if (restored.context().sourceIds.join(",") !== "q,a")
  throw Error("Lost branch context");
restored.dispose();
if (typeof attachRail !== "function") throw Error("Missing DOM adapter");
console.log("Installed TypeScript consumer PASS");
