import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { core, createSession } from "./outputs/foldchat.mjs";
const seed = core.fromEntries("abc", "Example", [
  { id: "q", role: "user", turn: 1, content: "Question" },
]);
const calls = [];
let reject = false;
const session = createSession({
  initial: seed,
  persist() {
    if (reject) throw Error("storage");
  },
});
const stop = session.subscribe((e) => calls.push(e.type));
const pack = session.group("Topic", ["q"]);
const snapshot = session.snapshot();
snapshot.chats[0].m.length = 0;
assert.equal(session.rows().length, 1);
reject = true;
assert.throws(() => session.fold(pack));
assert.equal(session.rows()[0].p.fold, false);
reject = false;
assert.throws(() => session.open("missing"));
assert.throws(() => session.group("Bad", ["other"]));
const child = session.branch(pack);
assert.deepEqual(session.context().sourceIds, ["q"]);
stop();
session.append([{ id: "r", turn: 1, role: "user", content: "follow-up" }]);
assert.equal(session.snapshot().current, child);
assert.deepEqual(session.context().sourceIds, ["q", "r"]);
assert.deepEqual(calls, ["pack", "fork"]);
session.dispose();
assert.throws(() => session.open("abc"));
console.log("Headless session / rollback / subscriptions PASS");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.setDefaultTimeout(3200);
  const L = (q) => p.locator(q),
    hit = async (a, r = "") =>
      L(r + " [data-act=" + a + "]")
        .first()
        .click(),
    shot = async (name) => p.screenshot({ path: "outputs/" + name + ".png" });
  await p.goto(new URL("outputs/Notebook.html", import.meta.url).href);
  await L("article").first().waitFor();
  assert.equal(await L("article").count(), 8);
  await shot("Notebook");
  await hit("marks");
  await hit("jump", "dialog");
  assert.equal(await L("article").count(), 10);
  await hit("fold");
  assert.equal(await L("article").count(), 8);
  await hit("select");
  await L("#msg-q1").click();
  await L("#msg-q2").click();
  await hit("group");
  await L("dialog input").fill("观测方法");
  await L("form button").click();
  assert.equal(await L(".pack").count(), 3);
  await L("[data-act=fold]").nth(1).click();
  assert.equal(await L("article").count(), 6);
  await L("[data-act=fold]").nth(1).click();
  await hit("find");
  await L("dialog input").fill("地平线");
  await hit("jump", "dialog");
  await p.waitForTimeout(200);
  const answer = L("#msg-a2 .text");
  const rect = await answer.boundingBox();
  const touch = await p.context().newCDPSession(p);
  for (const [i, x] of [270, 220, 160, 100, 0].entries())
    await touch.send("Input.dispatchTouchEvent", {
      type: i === 0 ? "touchStart" : x ? "touchMove" : "touchEnd",
      touchPoints: x ? [{ x, y: rect.y + 100 }] : [],
    });
  await L("aside").waitFor();
  await L("#scroll").evaluate((s) => (s.scrollTop += 200));
  await p.waitForTimeout(100);
  assert.equal(await L(".linked").getAttribute("id"), "msg-a2");
  await shot("NotebookRail");
  await hit("mark", "aside");
  await hit("marks");
  assert.equal(await L("dialog .line").count(), 2);
  await hit("close");
  await hit("packs");
  await L("dialog").getByText("观测方法").click();
  await hit("fork");
  await L("form button").click();
  assert.equal(await L("article").count(), 0);
  await L("textarea").fill("如何改进绘图？");
  await hit("preview");
  assert.equal(await L("details").count(), 3);
  await shot("NotebookContext");
  await hit("close");
  await hit("send");
  assert.equal(await L("article").count(), 2);
  await hit("policy");
  await L("[data-id=none]").click();
  await p.reload();
  await L("article").first().waitFor();
  assert.match(await L("[data-act=policy]").innerText(), /不带历史/);
  await hit("tree");
  assert.equal(await L("dialog .line").count(), 2);
  await hit("open", "dialog");
  assert.equal(await L("article").count(), 8);
  await hit("marks");
  await L("dialog .line").first().click();
  await hit("rail", "#msg-a2");
  await L("#scroll").evaluate((e) => (e.scrollTop = 0));
  await L("aside").waitFor({ state: "hidden" });
  for (const [width, height] of [
    [360, 800],
    [430, 932],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector("#scroll").scrollWidth <= innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Second host: projection / bookmark / search / touch rail / fork / context / restore PASS",
  );
} finally {
  await browser.close();
}
