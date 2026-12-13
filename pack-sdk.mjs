import fs from "node:fs";
const dir = "work/sdk07";
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync("LICENSE", dir + "/LICENSE");
const exports = {
  ".": { types: "./foldchat.d.mts", import: "./foldchat.mjs" },
};
for (const key of [
  "core",
  "folding",
  "bookmarks",
  "branching",
  "navigation",
  "floating-actions",
  "context",
  "session",
  "dom",
]) {
  exports["./" + key] = {
    types: "./modules/" + key + ".d.mts",
    import: "./modules/" + key + ".mjs",
  };
}
for (const name of [
  "foldchat.mjs",
  "foldchat.d.mts",
  "modules",
  "types",
  "example.mjs",
  "SDK.md",
  "Integration.md",
  "Integration.en.md",
])
  fs.cpSync("outputs/" + name, dir + "/" + name, { recursive: true });
fs.mkdirSync(dir + "/examples", { recursive: true });
fs.copyFileSync("examples/consumer.mts", dir + "/examples/consumer.mts");
fs.copyFileSync("outputs/SDK.en.md", dir + "/SDK.en.md");
fs.copyFileSync("outputs/SDK.md", dir + "/README.md");
fs.writeFileSync(
  dir + "/package.json",
  JSON.stringify(
    {
      name: "foldchat-sdk",
      version: "0.7.1",
      type: "module",
      private: true,
      license: "MIT",
      sideEffects: false,
      types: "./foldchat.d.mts",
      exports,
      files: [
        "*.mjs",
        "*.d.mts",
        "modules",
        "types",
        "*.md",
        "examples/consumer.mts",
      ],
    },
    null,
    2,
  ),
);
