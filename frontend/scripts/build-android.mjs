import { spawnSync } from "node:child_process";
import { existsSync, copyFileSync } from "node:fs";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const result = spawnSync(npm, ["run", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, BUILD_ANDROID: "1" },
});
if (result.status !== 0) process.exit(result.status ?? 1);
if (existsSync(".output/public/_shell.html"))
  copyFileSync(".output/public/_shell.html", ".output/public/index.html");
if (!existsSync(".output/public/index.html")) throw new Error("Android bundle has no index.html");
