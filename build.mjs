import { build } from "esbuild";
import fs from "node:fs";
const js = (
  await build({
    entryPoints: ["app.ts"],
    bundle: true,
    minify: true,
    write: false,
    target: "es2021",
  })
).outputFiles[0].text;
fs.writeFileSync(
  "outputs/FoldChat.html",
  `<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>FoldChat</title><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(fs.readFileSync("design/mark.svg", "utf8"))}"><style>${fs.readFileSync("style.css")}${fs.readFileSync("design/tokens.css")}${fs
    .readFileSync("design/theme.css")
    .toString()
    .replaceAll(
      "MARK_URI",
      encodeURIComponent(fs.readFileSync("design/mark.svg", "utf8")),
    )}</style><body class="fc-surface"><main><header></header><section tabindex="0"></section><aside></aside><footer></footer><output aria-live="polite"></output></main><dialog></dialog><script>${js}</script></body></html>`,
);
await build({
  entryPoints: ["packages/context/index.ts"],
  format: "esm",
  bundle: true,
  target: "es2021",
  outfile: "outputs/foldchat-context.mjs",
});
await build({
  entryPoints: ["packages/index.ts"],
  format: "esm",
  bundle: true,
  target: "es2021",
  outfile: "outputs/foldchat.mjs",
});
await build({
  entryPoints: Object.fromEntries(
    [
      "dom",
      "session",
      "core",
      "folding",
      "bookmarks",
      "branching",
      "navigation",
      "floating-actions",
      "context",
    ].map((name) => [name, "packages/" + name + "/index.ts"]),
  ),
  format: "esm",
  bundle: true,
  target: "es2021",
  outdir: "outputs/modules",
  outExtension: { ".js": ".mjs" },
});
// Declaration shims resolve against the relative paths in the distribution.
fs.writeFileSync(
  "outputs/foldchat.d.mts",
  'export * from "./types/index.js";\n',
);
for (const filename of fs
  .readdirSync("outputs/modules")
  .filter((f) => f.endsWith(".mjs"))) {
  const key = filename.slice(0, -4);
  fs.writeFileSync(
    "outputs/modules/" + key + ".d.mts",
    'export * from "../types/' + key + '/index.js";\n',
  );
}
if (fs.existsSync("outputs/types")) {
  for (const filename of fs
    .readdirSync("outputs/types", { recursive: true })
    .filter((f) => f.endsWith(".d.ts"))) {
    const file = "outputs/types/" + filename;
    fs.writeFileSync(
      file,
      fs
        .readFileSync(file, "utf8")
        .replace(/(from ["'][^"']*?\/index)(["'])/g, "$1.js$2"),
    );
  }
}

const host = await build({
  entryPoints: ["notebook/host.ts"],
  bundle: true,
  minify: true,
  write: false,
  target: "es2021",
  metafile: true,
});
if (
  Object.keys(host.metafile.inputs).some(
    (file) =>
      file.startsWith("packages/") ||
      ["app.ts", "domain.ts", "archive.ts"].includes(file),
  )
)
  throw Error("Host must consume public artifacts only");
fs.writeFileSync(
  "outputs/Notebook.html",
  fs
    .readFileSync("notebook/index.html", "utf8")
    .replace("/*CSS*/", () => fs.readFileSync("notebook/style.css", "utf8"))
    .replace("/*JS*/", () => host.outputFiles[0].text),
);
for (const name of ["Notebook", "FoldChat"]) {
  const path = "outputs/" + name + ".html";
  const html = fs
    .readFileSync(path, "utf8")
    .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-edition="zh">');
  fs.writeFileSync(path, html);
  fs.writeFileSync(
    "outputs/" + name + "-EN.html",
    html.replace(
      'lang="zh-CN" data-edition="zh"',
      'lang="en" data-edition="en"',
    ),
  );
}
const guide = fs
  .readFileSync("design/guide.html", "utf8")
  .replace("/*tokens*/", fs.readFileSync("design/tokens.css", "utf8"))
  .replace("<!--mark-->", fs.readFileSync("design/mark.svg", "utf8"));
fs.writeFileSync("outputs/Design.html", guide);
fs.writeFileSync(
  "outputs/Design-EN.html",
  guide.replace('<html lang="zh-CN">', '<html lang="en">'),
);
for (const file of ["mark.svg", "tokens.css"])
  fs.copyFileSync("design/" + file, "outputs/" + file);
const pg = await build({
  entryPoints: ["playground/main.ts"],
  bundle: true,
  minify: true,
  write: false,
  target: "es2021",
});
const pages = ["FoldChat", "Notebook"].map((n) =>
  fs.readFileSync("outputs/" + n + ".html", "utf8"),
);
const shell = fs
  .readFileSync("playground/index.html", "utf8")
  .replace(
    "/*CSS*/",
    () =>
      fs.readFileSync("design/tokens.css", "utf8") +
      fs.readFileSync("playground/style.css", "utf8"),
  )
  .replace("<!--LOGO-->", () => fs.readFileSync("design/mark.svg", "utf8"))
  .replace(
    "/*APP*/",
    () =>
      "const DEMOS=" +
      JSON.stringify(pages).replaceAll("<", "\\u003c") +
      ";" +
      pg.outputFiles[0].text,
  );
fs.writeFileSync("outputs/Playground.html", shell);
fs.writeFileSync(
  "outputs/Playground-EN.html",
  shell.replace('lang="zh-CN"', 'lang="en"'),
);
for (const name of ["Vanilla", "React", "Vue"]) {
  const { outputFiles } = await build({
    entryPoints: ["examples/" + name + (name === "React" ? ".jsx" : ".js")],
    bundle: true,
    minify: true,
    write: false,
    alias: { "foldchat-sdk": fs.realpathSync("outputs/foldchat.mjs") },
    define: {
      "process.env.NODE_ENV": '"production"',
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
  });
  for (const en of [false, true])
    fs.writeFileSync(
      "outputs/" + name + (en ? "-EN" : "") + ".html",
      `<!doctype html><html lang="${en ? "en" : "zh-CN"}"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>FoldChat · ${name}</title><style>body{max-width:620px;margin:6vh auto;padding:0 20px;color:#232339;font:16px/1.65 system-ui;background:#f7f7fc}b,a{color:#5040c7}a{float:right}h1{font-size:26px}main{background:white;padding:20px;border:1px solid #e0e0ef;border-radius:20px}button{width:100%;border:0;background:#efedff;color:#4938b7;padding:14px;text-align:left;border-radius:12px;font:inherit;cursor:pointer}.user{background:#f3f4f8;margin:20px 0 20px auto;padding:10px 16px;width:fit-content;border-radius:15px}</style><a href="${name}${en ? "" : "-EN"}.html">${en ? "中文" : "EN"}</a><b>FoldChat / ${name}</b><h1>${en ? "Saturday sketch club" : "周六写生小组"}</h1><p>${en ? "Select either segment to toggle both. The supplies stay in place." : "点击任一段「集合地点」，观察两段同步收放，画具讨论保留原位。"}</p><main></main><script>${outputFiles[0].text}</script></html>`,
    );
}
