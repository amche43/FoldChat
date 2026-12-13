import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
fs.mkdirSync("work", { recursive: true });
const cwd = fs.mkdtempSync("work/consumer-");
const run = (bin, args) => execFileSync(bin, args, { cwd, stdio: "inherit" });
fs.writeFileSync(
  path.join(cwd, "package.json"),
  JSON.stringify({ private: true, type: "module" }),
);
for (const file of ["consumer.mts", "regression.mjs"])
  fs.copyFileSync("examples/" + file, path.join(cwd, file));
const sdk = path.resolve("outputs/foldchat-sdk-0.7.1.tgz");
run(process.execPath, [
  process.env.npm_execpath,
  "install",
  sdk,
  "--offline",
  "--no-audit",
  "--no-fund",
  "--ignore-scripts",
]);
run(process.execPath, [
  path.resolve("node_modules/typescript/bin/tsc"),
  "--strict",
  "--target",
  "es2022",
  "--module",
  "nodenext",
  "--ignoreConfig",
  "consumer.mts",
]);
run(process.execPath, ["consumer.mjs"]);
run(process.execPath, ["regression.mjs"]);
