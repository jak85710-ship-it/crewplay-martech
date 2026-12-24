import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const mobile = path.join(root, "mobile");
const out = path.join(root, "public", "app");

const run = (cmd, args, options = {}) => {
  const result = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", ...options });
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(" ")} 失敗（代碼 ${result.status}）`);
};

try {
  if (!existsSync(path.join(mobile, "node_modules"))) {
    run("npm", ["ci", "--no-audit", "--no-fund"], { cwd: mobile });
  }
  rmSync(out, { recursive: true, force: true });
  run("npx", ["expo", "export", "--platform", "web", "--output-dir", out], {
    cwd: mobile,
    env: { ...process.env, EXPO_BASE_URL: "/app", CI: "1" },
  });
  console.log(`手機 App 網頁版已輸出到 ${out}，網址為 /app`);
} catch (err) {
  console.warn(`略過手機 App 網頁版：${err.message}`);
  rmSync(out, { recursive: true, force: true });
}
