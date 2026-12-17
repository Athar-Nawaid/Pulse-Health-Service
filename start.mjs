import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: "inherit",
  });
const deps = JSON.parse(readFileSync("package.json")).dependencies;
if (
  Object.keys(deps).some(
    (name) => !existsSync("node_modules/" + name + "/package.json"),
  )
)
  npm("ci", "--no-audit");
npm("run", "build");
await import("./out/server/index.js");
