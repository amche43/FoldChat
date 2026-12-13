import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const frame = (id) => p.frameLocator("#" + id + " iframe"),
    fold = frame("fold"),
    base = frame("base");
  const shot = async (n) => {
    await p.waitForTimeout(380);
    await p.screenshot({ path: "outputs/Play-" + n + ".png" });
  };
  const click = (s) => p.locator(s).click();
  const show = async (id, v) => click("#" + id + ' [data-value="' + v + '"]');
  async function runSnippet() {
    await click("#code");
    const src = await p.locator("pre").innerText();
    assert(src.includes("foldchat-sdk"));
    const sdk = await import("./outputs/foldchat.mjs");
    const body = src.replace(
      /import (.+) from 'foldchat-sdk'/,
      "const $1 = sdk",
    );
    new Function("sdk", "console", body)(sdk, { log() {} });
    await click("#close");
    return src;
  }
  await p.goto(new URL("outputs/Playground.html", import.meta.url).href);
  await shot("ZH");
  await fold.locator(".pack").first().waitFor();
  assert.equal(await base.locator("article").count(), 8);
  assert.equal(await fold.locator("article").count(), 4);
  const preserved = await fold.locator("article").first().elementHandle();
  const toggle = fold.locator('[data-a="fold"]').first();
  await toggle.click();
  assert(await preserved.evaluate((el) => el.isConnected));
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await toggle.press("Enter");
  assert.equal(await fold.locator("article").count(), 4);
  await toggle.click();
  assert.equal(await fold.locator("article").count(), 8);
  assert.equal(await base.locator(".pack").count(), 0);
  await click("#reset");
  await fold.locator(".pack").first().waitFor();
  const act = (a) =>
    fold
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  await act("detail");
  await act("branches");
  await act("fork");
  await fold.locator(".branchTitle").waitFor();
  await click("#reset");
  await act("drawer");
  await act("marks");
  await act("jump");
  await fold.locator(".flash").first().waitFor();
  await click("#folding");
  await fold.locator("article").first().waitFor();
  assert.equal(await fold.locator(".pack").count(), 0);
  assert.match(await runSnippet(), /"folding": false/);
  await click("#all");
  await fold.locator(".pack").first().waitFor();
  await click("#all");
  await fold.locator("article").first().waitFor();
  assert.equal(await fold.locator(".ctxbar,.pack").count(), 0);
  await click("#all");
  await click("#lang");
  await fold.locator(".pack").first().waitFor();
  await shot("EN");
  assert.match(
    await fold.locator(".pack").first().innerText(),
    /Walking route/,
  );
  await show("devices", "desktop");
  await fold.locator("#historyPane").waitFor();
  await shot("Desktop");
  assert(await fold.locator("textarea").evaluate((e) => e.clientHeight >= 44));
  await runSnippet();
  await show("devices", "tablet");
  await fold.locator("#guidePane").waitFor({ state: "hidden" });
  await show("modes", "notes");
  await frame("notes").locator("article").first().waitFor();
  await runSnippet();
  await show("modes", "compare");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("Phone");
  assert(await fold.locator("textarea").evaluate((e) => e.clientHeight >= 44));
  await show("swap", "base");
  await base.locator("article").first().waitFor();
  await show("swap", "fold");
  await click("#options");
  await click("#bookmarks");
  await click("#options");
  await p.goto(new URL("outputs/Playground-EN.html", import.meta.url).href);
  await fold.locator(".pack").first().waitFor();
  assert.match(
    await fold.locator(".pack").first().innerText(),
    /Walking route/,
  );
  await show("swap", "base");
  await base.locator("textarea").fill("a short walk");
  await base.locator('[data-a="send"]').click();
  await base.locator('[data-a="voice"]').waitFor({ timeout: 8500 });
  const answer = await base.locator("article .content").last().innerText();
  assert.match(answer, /About “a short walk”, /);
  assert.doesNotMatch(answer, /Swipe|bookmark|」，/);
  assert.deepEqual(errors, []);
  console.log("Playground V0.9 PASS");
} finally {
  await b.close();
}
