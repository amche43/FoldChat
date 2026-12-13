import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.setDefaultTimeout(2800);
  const L = (s) => p.locator(s),
    go = async (name) => {
      await p.goto(new URL("outputs/" + name + ".html", import.meta.url).href);
      await L("article").first().waitFor();
      await p.waitForTimeout(250);
    };
  const hit = async (act) =>
    L("[data-a=" + act + "]")
      .first()
      .click();
  const shot = async (n) => {
    await p.waitForTimeout(180);
    await p.screenshot({ path: "outputs/" + n + ".png" });
  };
  const check = async () => {
    const bad = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          "main,header,footer,section,#historyPane,#guidePane,dialog,.ctxbar,.packNav,.quick",
        ),
      ]
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
        .map((e) => [
          e.nodeName,
          e.id,
          e.className,
          e.scrollWidth,
          e.clientWidth,
        ]),
    );
    assert.deepEqual(bad, []);
  };
  await go("FoldChat");
  await shot("Desktop-ZH");
  const tool = L(".inlineRail").last();
  await tool.hover();
  await p.mouse.move(10, 10, { steps: 12 });
  await tool.click();
  assert.equal(
    await L("article.bound").getAttribute("id"),
    await tool.getAttribute("data-id"),
  );
  await hit("hide");
  await tool.focus();
  await p.keyboard.press("Enter");
  await L("article.bound").waitFor();
  await hit("hide");
  assert(
    await L(".turnMeter meter").evaluate((m) => m.value > 0 && m.max === 90),
  );
  await hit("sideTheme");
  await shot("Desktop-Dark");
  assert(await L("body.dark").count());
  await hit("sideTheme");
  await hit("sideTheme");
  await check();
  await hit("language");
  await shot("Desktop-EN");
  await check();
  assert.equal(await L("html").getAttribute("lang"), "en");
  assert(!/[一-鿿]/.test((await L("body").innerText()).replace("中文", "")));
  await L('[data-turn="45"]').click();
  await L(".flash").first().waitFor();
  await p.keyboard.press("Control+k");
  await L("#query").fill("virtual");
  assert((await L(".result").count()) > 1);
  await hit("close");
  await L("article .content")
    .nth(88)
    .click({ modifiers: ["Control"] });
  await L("article .content")
    .nth(90)
    .click({ modifiers: ["Shift"] });
  assert.equal(await L("article.selected").count(), 3);
  await hit("cancel");
  await L("[data-id=context][data-a=guideTab]").click();
  assert((await L("#guideList details").count()) > 0);
  await L("footer textarea").fill("草稿 English");
  await hit("language");
  assert.equal(await L("footer textarea").inputValue(), "草稿 English");
  await hit("language");
  await L("footer textarea").fill("");
  await p.setViewportSize({ width: 820, height: 1100 });
  await p.waitForTimeout(350);
  await check();
  assert(await L("#historyPane").isVisible());
  assert(!(await L("#guidePane").isVisible()));
  await hit("sideGuide");
  assert(await L("#guidePane").isVisible());
  await shot("Tablet-EN");
  await check();
  await p.setViewportSize({ width: 360, height: 800 });
  await p.waitForTimeout(250);
  await check();
  await hit("drawer");
  await check();
  await hit("close");
  await p.reload();
  await L("article").first().waitFor();
  assert.equal(await L("html").getAttribute("lang"), "en");
  await go("FoldChat-EN");
  await shot("Phone-EN");
  await check();
  await hit("ctx");
  await shot("Context-EN");
  await check();
  await hit("close");
  await hit("menu");
  await L("dialog [data-a=learn]").click();
  assert.equal(await L("dialog .guideStep").count(), 5);
  await shot("Guide-EN");
  await check();
  await hit("close");
  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [739, 450],[740, 450],[741, 450],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(200);
    await check();
    await L("header [data-a=menu]").click();
    await L("dialog [data-a=learn]").click();
    await check();
    await L("dialog [data-a=close]").click();
  }
  await p.setViewportSize({ width: 360, height: 800 });
  await go("Notebook-EN");
  await shot("Notebook-EN");
  await check();
  await L("[data-act=language]").click();
  assert.equal(await L("html").getAttribute("lang"), "zh-CN");
  assert.match(await L("h1").innerText(), /月下/);
  await L("[data-act=language]").click();
  await p.setViewportSize({ width: 1280, height: 850 });
  await p.waitForTimeout(200);
  await check();
  assert(await L("#notebookNav").isVisible());
  await shot("Notebook-Desktop");
  for (const name of ["Design", "Design-EN"]) {
    await p.goto(new URL("outputs/" + name + ".html", import.meta.url).href);
    assert.equal(await L("h1 span:visible").count(), 1);
    await L("summary").click();
    await L("#lang").click();
    await L("#theme").click();
    assert.equal(await L(".sample code").first().innerText(), "#BCB3FF");
    assert.equal(await L("details p:visible").count(), 2);
    await p.setViewportSize({ width: 360, height: 800 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  for (const name of ["Vanilla", "React", "Vue"])
    for (const lang of ["", "-EN"]) {
      await p.goto(
        new URL("outputs/" + name + lang + ".html", import.meta.url).href,
      );
      const buttons = L("main button");
      await buttons.first().click();
      await L("main p").nth(5).waitFor();
      await buttons.last().click();
      await L("main p").nth(2).waitFor({ state: "detached" });
      assert.equal(await L("main p").count(), 2);
    }
  assert.deepEqual(errors, []);
  console.log("V0.8 design, responsive and language checks PASS");
} finally {
  await browser.close();
}
