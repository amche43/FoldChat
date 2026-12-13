import "./context.test.mjs";
import "./modules.test.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { build } from "esbuild";
const code = (
  await build({
    entryPoints: ["domain.ts"],
    bundle: true,
    write: false,
    format: "esm",
  })
).outputFiles[0].text;
const { seed, project } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
const c = seed(500).chats[0],
  before = JSON.stringify(c.m),
  p = { c: c.id, ids: [c.m[0].id, c.m[2].id] };
assert.equal(project(c, [p]).filter((r) => r.p).length, 2);
p.ids.push(c.m[1].id);
assert.equal(project(c, [p]).filter((r) => r.p).length, 1);
assert.throws(() => project(c, [p, p]));
assert.equal(before, JSON.stringify(c.m));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(3200);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (t) => (window.copied = t) },
    }),
  );
  await page.goto(new URL("outputs/FoldChat.html", import.meta.url).href);
  const L = (s) => page.locator(s),
    hit = async (a, scope = "") =>
      L(scope + ' [data-a="' + a + '"]')
        .first()
        .click();
  await L("article").last().waitFor();
  assert.equal(await L("article").count(), 180);
  await page.screenshot({ path: "outputs/Chat.png" });
  await hit("menu");
  await hit("demo");
  await page.waitForTimeout(300);
  const session = await page.context().newCDPSession(page);
  let runs = 0;
  const answer = L("article").nth(89);
  await answer.evaluate((el) => (el.parentNode.scrollTop += 840));
  async function swipe() {
    const pos = await answer
      .locator("p")
      .evaluateAll(
        (ps) =>
          ps
            .map((p) => p.getBoundingClientRect())
            .find((r) => r.top > 160 && r.top < 620)?.top,
      );
    assert(pos);
    if (!runs++) {
      for (const [i, x] of [280, 240, 200, 150, 110, 0].entries())
        await session.send("Input.dispatchTouchEvent", {
          type: !i ? "touchStart" : x ? "touchMove" : "touchEnd",
          touchPoints: x ? [{ x, y: pos + 10 }] : [],
        });
      await page.waitForTimeout(300);
      return;
    }
    await page.mouse.move(280, pos + 10);
    await page.mouse.down();
    await page.mouse.move(110, pos + 10, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(240);
  }
  await swipe();
  const y = async () => (await L("aside").boundingBox())?.y;
  const y0 = await y();
  assert(y0);
  await page.screenshot({ path: "outputs/Rail.png" });
  await answer.evaluate((el) => (el.parentNode.scrollTop += 1550));
  await page.waitForTimeout(120);
  assert.equal(await y(), y0);
  for (let i = 0; i < 6; i++) {
    await L("section").evaluate((el) => (el.scrollTop += 28));
    await page.waitForTimeout(40);
  }
  await L("aside.mini").waitFor();
  await page.screenshot({ path: "outputs/Reading.png" });
  await hit("resume", "aside");
  assert.equal(await y(), y0);
  await hit("star", "aside");
  await page.waitForTimeout(350);
  await answer.evaluate((el) => {
    const s = el.parentNode;
    s.scrollTop +=
      Math.floor(
        el.querySelector(".content").getBoundingClientRect().bottom -
          s.getBoundingClientRect().top,
      ) - 1;
  });
  await page.waitForTimeout(100);
  assert(await y());
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (t) => (window.copied = t) },
    }),
  );
  await hit("copy", "aside");
  const expected = await answer.locator("[data-k]").allTextContents();
  assert.equal(await page.evaluate(() => window.copied), expected.join("\n\n"));
  await answer.evaluate((el) => (el.parentNode.scrollTop += 3));
  await page.waitForTimeout(120);
  assert(!(await y()));
  console.log("rail OK", browser.version());
  console.log(
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const list = document.querySelector("section");
          let start = 0,
            last = 0,
            frames = [];
          function step(now) {
            if (!start) start = now;
            if (last) frames.push(now - last);
            last = now;
            list.scrollTop += 5;
            if (now - start < 10000) requestAnimationFrame(step);
            else
              resolve({
                frames: frames.length,
                within20: frames.filter((d) => d <= 20).length,
              });
          }
          requestAnimationFrame(step);
        }),
    ),
  );
  await hit("menu");
  await hit("demo");
  await page.waitForTimeout(300);
  await swipe();
  await hit("select", "aside");
  await hit("turn");
  await L("article").nth(86).click();
  await hit("choose", "footer");
  await hit("create");
  await L("dialog input").fill("复习重点");
  await L("dialog form button").click();
  await hit("confirm");
  await L(".pack").first().waitFor();
  assert.equal(await L(".pack").count(), 2);
  await L(".pack")
    .first()
    .evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(240);
  await page.screenshot({ path: "outputs/Pack-V08.png" });
  await hit("fold");
  await page.waitForTimeout(200);
  assert.equal(await L("article").count(), 177);
  await hit("drawer");
  await L("dialog").getByText("周末的城市散步").click();
  await hit("drawer");
  await hit("marks");
  await hit("jump");
  await L(".flash").waitFor();
  assert.equal(await L("article").count(), 180);
  await hit("return");
  await page.reload();
  await L("article").first().waitFor();
  await hit("drawer");
  await L("dialog").getByText("操作系统 · 期末复习").click();
  assert.equal(await L("article").count(), 177);
  await hit("detail");
  await hit("unpack");
  await page.waitForTimeout(160);
  assert.equal(await L("article").count(), 180);
  await hit("undo");
  assert.equal(await L(".pack").count(), 2);
  await L(".pack")
    .first()
    .evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(240);
  await page.waitForTimeout(2300);
  await page.screenshot({ path: "outputs/Pack-V08.png" });
  console.log("pack bookmark persistence OK");
  await hit("menu");
  await hit("index");
  await page.waitForTimeout(250);
  assert.equal(await L(".entry").count(), 90);
  await page.screenshot({ path: "outputs/Directory.png" });
  await L("dialog input").fill("虚拟内存");
  assert((await L(".entry:visible").count()) > 0);

  await L("[data-a=tab][data-id=groups]").click();
  const top = await L("section").evaluate((e) => e.scrollTop);
  await hit("read");
  await page.waitForTimeout(280);
  assert.equal(await L("article").count(), 3);
  await page.screenshot({ path: "outputs/Topic.png" });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(150);
  assert(await L("body.dark").count());
  await page.screenshot({ path: "outputs/Dark.png" });
  await page.emulateMedia({ colorScheme: "light" });
  await hit("chapters");
  await hit("chapter");
  await hit("leave");
  assert.equal(await L("article").count(), 177);
  assert(
    Math.abs(top - (await L("section").evaluate((e) => e.scrollTop))) <= 4,
  );
  await hit("menu");
  await hit("packs");
  await hit("expand");
  await page.waitForTimeout(200);
  assert.equal(await L("article").count(), 180);
  await hit("menu");
  await hit("packs");
  await hit("collapse");
  await page.waitForTimeout(200);
  assert.equal(await L("article").count(), 177);
  await hit("menu");
  await hit("index");
  await L(".entry").first().click();
  await page.waitForTimeout(200);
  await hit("menu");
  await hit("select");
  const a = await L(".sweep").first().boundingBox(),
    b = await L(".sweep").nth(2).boundingBox();
  await page.mouse.move(a.x + 20, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + 20, b.y + 16, { steps: 8 });
  await page.mouse.up();
  assert.equal(await L(".selected").count(), 3);
  await page.screenshot({ path: "outputs/Selection.png" });
  await hit("clear");
  assert.equal(await L(".selected").count(), 0);
  await page.waitForTimeout(200);
  for (let i = 0; i <= 9; i++)
    await session.send("Input.dispatchTouchEvent", {
      type: i === 0 ? "touchStart" : i === 9 ? "touchEnd" : "touchMove",
      touchPoints:
        i === 9 ? [] : [{ x: a.x + 20, y: a.y + 10 + ((b.y - a.y) * i) / 8 }],
    });
  await page.waitForTimeout(200);
  assert.equal(await L(".selected").count(), 3);
  await hit("cancel");
  console.log("V0.2 directory, reader, fold-all and sweep OK");
  await page.evaluate(() => {
    window.prevPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      throw new Error("simulated");
    };
  });
  await hit("fold");
  await page.waitForTimeout(120);
  assert.equal(await L("article").count(), 177);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = window.prevPut;
  });
  await L("footer textarea").fill("保留原草稿");
  await hit("menu");
  await hit("index");
  await L("[data-id=groups]").click();
  await hit("read");
  await L("footer textarea").fill("调度实验 302");
  await hit("ctxView");
  const downloadContext = page.waitForEvent("download");
  await hit("ctxExport");
  const exported = JSON.parse(
    (await import("node:fs")).readFileSync(
      await (await downloadContext).path(),
      "utf8",
    ),
  );
  assert.equal(exported.messages.length, 4);
  assert.deepEqual(exported.messages.at(-1), {
    role: "user",
    content: "调度实验 302",
  });
  await page.waitForTimeout(220);
  await page.screenshot({ path: "outputs/Preview.png" });
  await hit("close", "dialog");
  await hit("send", "footer");
  await L("footer [data-a=voice]").waitFor();
  await hit("more", "article:not(.q)");
  await hit("audit");
  await hit("ctxCopy");
  assert.deepEqual(
    JSON.parse(await page.evaluate(() => window.copied)),
    exported,
  );
  await hit("close", "dialog");
  await hit("ctx");
  await page.waitForTimeout(220);
  await page.screenshot({ path: "outputs/Context.png" });
  await L("[data-a=ctxPick][data-id=parent]").click();
  assert.match(await L("[data-a=ctxPreview]").innerText(), /182/);
  await L("[data-a=ctxPick][data-id=current]").click();
  assert.match(await L("[data-a=ctxPreview]").innerText(), /2 条/);
  await L("[data-a=ctxPick][data-id=custom]").click();
  await L("#ctxQuery").fill("调度实验");
  await L(".ctxEntry:visible").first().click();
  await L("#ctxQuery").fill("虚拟内存");
  await L(".ctxEntry:visible").first().click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: "outputs/Custom.png" });
  await hit("ctxDone");
  await hit("ctxApply");
  await page.reload();
  await L("[data-a=ctx]").waitFor();
  assert.match(await L("[data-a=ctx]").innerText(), /自选消息 · 2/);
  await hit("ctxView");
  await hit("ctxCopy");
  const selected = JSON.parse(
    await page.evaluate(() => window.copied),
  ).messages;
  assert.match(selected[0].content, /虚拟内存/);
  assert.equal(selected[1].content, "调度实验 302");
  await hit("close", "dialog");
  await hit("ctx");
  await L("[data-a=ctxPick][data-id=none]").click();
  await hit("ctxApply");
  await hit("ctxView");
  assert.equal(await L("details").count(), 0);
  await hit("close", "dialog");
  await hit("ctx");
  await L("[data-a=ctxPick][data-id=pack]").click();
  await hit("ctxApply");
  console.log("V0.4 preview, modes, export, persistence and audit PASS");

  assert.equal(await L("article").count(), 2);
  await page.screenshot({ path: "outputs/Followup.png" });
  await hit("lineage");
  await hit("origin");
  await L("footer textarea").fill("退出后继续 303");
  await hit("send", "footer");
  await hit("lineage");
  await hit("switch", "dialog");
  assert.equal(await L("footer textarea").inputValue(), "保留原草稿");
  assert.equal(await L("article").count(), 177);
  await hit("drawer");
  await hit("nodeMenu");
  await hit("assign");
  await L("dialog input").fill("期末复习");
  await L("dialog form button").click();
  await hit("toggleTree");
  assert.equal(await L("[data-a=switch]").count(), 3);
  await hit("toggleTree");
  await L("dialog").getByText("复习重点 · 追问 1").click();
  await L("footer [data-a=voice]").waitFor();
  assert.equal(await L("article").count(), 4);
  await hit("lineage");
  await hit("origin");
  await hit("branches");
  await hit("fork");
  await L("footer textarea").fill("时间片轮转举例");
  await hit("send", "footer");
  await L("footer [data-a=voice]").waitFor();
  await hit("drawer");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "outputs/Branches.png" });
  await L("dialog").getByText("操作系统 · 期末复习").click();
  await hit("drawer");
  await hit("search");
  await L("#query").fill("调度实验");
  assert.equal(await L(".result").count(), 2);
  await L("[data-id=q]").click();
  assert.equal(await L(".result").count(), 1);
  await hit("hit");
  await L(".flash").waitFor();
  assert.equal(await L("article").count(), 4);
  await hit("reopen");
  assert.equal(await L("#query").inputValue(), "调度实验");
  await L("[data-id=both]").click();
  await L("#query").fill("虚拟内存");
  await page.waitForTimeout(250);
  await page.screenshot({ path: "outputs/Search.png" });
  await L("#query").fill("咖啡馆");
  await hit("hit");
  await L(".flash").waitFor();
  assert.equal(await L("article").count(), 2);
  await hit("reopen");
  await hit("close", "dialog");
  await L("section").evaluate((e) => (e.scrollTop = 2000));
  await L("#scrub").waitFor();
  const handle = await L("#scrub").boundingBox();
  await page.mouse.move(handle.x + 31, handle.y + 18);
  await page.mouse.down();
  await page.mouse.move(handle.x + 31, 390, { steps: 6 });
  await L("#previewTurn").waitFor();
  await page.screenshot({ path: "outputs/Navigate.png" });
  await page.mouse.up();
  await L(".flash").waitFor();
  await hit("drawer");
  await hit("files");
  const pendingDownload = page.waitForEvent("download");
  await hit("everything");
  const file = await pendingDownload;
  const path = await file.path();
  const data = JSON.parse((await import("node:fs")).readFileSync(path, "utf8"));
  assert.equal(data.chats.length, 5);
  assert.equal(data.packs[0].ids.length, 3);
  const broken = structuredClone(data);
  broken.packs[0].ids[0] = "missing";
  await L("#file").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(broken)),
  });
  await L("#error").filter({ hasText: "无法导入" }).waitFor();
  await L("#file").setInputFiles(path);
  await L("dialog [data-a=confirm]").waitFor();
  await page.waitForTimeout(220);
  await page.screenshot({ path: "outputs/Backup.png" });
  await hit("confirm");
  await L("dialog").waitFor({ state: "hidden" });
  await page.reload();
  await L("article").first().waitFor();
  assert.equal(await L("article").count(), 177);
  await hit("drawer");
  assert.equal(await L("[data-a=switch]").count(), 10);
  await hit("close", "dialog");
  await hit("menu");
  await hit("index");
  await L("[data-id=groups]").click();
  await hit("read");
  assert.equal(await L("article").count(), 3);
  await hit("leave");
  await hit("drawer");
  await L("dialog").getByText("复习重点 · 追问 1 · 导入").click();
  await hit("lineage");
  await hit("origin");
  assert.equal(await L("article").count(), 3);
  await hit("leave");
  console.log("Branch tests PASS");
  await hit("menu");
  await hit("select");
  await L("article").first().click();
  await hit("ctxSelect");
  await hit("ctxApply");
  assert.match(await L("[data-a=ctx]").innerText(), /自选消息 · 1/);

  const base = new URL("outputs/FoldChat.html", import.meta.url);
  const disabledPage = new URL(base);
  disabledPage.search =
    "?off=folding,bookmarks,branching,navigation,floatingActions,context&theme=dark";
  await page.goto(disabledPage.href);
  await L("article").first().waitFor();
  assert.equal(await L("article").count(), 180);
  assert.equal(await L(".pack,.ctxbar").count(), 0);
  assert.equal(await L("body.dark").count(), 1);
  await hit("menu");
  for (const name of [
    "packs",
    "local",
    "autoRail",
    "select",
    "index",
    "searchHere",
  ])
    assert.equal(await L("[data-a=" + name + "]").count(), 0);
  await hit("close", "dialog");
  await hit("more", "article:not(.q)");
  for (const name of ["star", "pair", "choose", "select", "rail"])
    assert.equal(await L("[data-a=" + name + "]").count(), 0);
  await hit("close", "dialog");
  await hit("drawer");
  assert.equal(await L("[data-a=switch]").count(), 10);
  assert.equal(await L("[data-a=toggleTree]").count(), 0);
  await page.goto(base.href);
  await L(".pack").first().waitFor();
  assert.equal(await L("article").count(), 177);
  assert.match(await L("[data-a=ctx]").innerText(), /自选消息 · 1/);
  await hit("drawer");
  assert((await L("[data-a=toggleTree]").count()) > 0);
  await hit("close", "dialog");
  console.log("V0.5 feature flags and storage PASS");

  await hit("new");
  await L("textarea").fill("中文测试");
  await hit("send");
  await hit("stop");
  await hit("vote");
  await page.reload();
  await L("article").first().waitFor();
  assert.equal(await L("article").count(), 2);
  for (const [width, height] of [
    [360, 800],
    [430, 932],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
