import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createUpdateHandler } from "../../engine/online-update.mjs";

function sh(cwd, ...args) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
}

function makeRepoPair() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "yuanshu-div-"));
  const remote = path.join(base, "remote.git");
  const local = path.join(base, "local");
  execFileSync("git", ["init", "-q", "--bare", remote]);
  execFileSync("git", ["clone", "-q", remote, local], { encoding: "utf8" });
  sh(local, "config", "user.email", "t@t"); sh(local, "config", "user.name", "t");
  fs.writeFileSync(path.join(local, "a.txt"), "v1");
  sh(local, "add", "a.txt"); sh(local, "commit", "-qm", "init"); sh(local, "branch", "-M", "main");
  execFileSync("git", ["-C", local, "push", "-q", "origin", "main"], { encoding: "utf8" });
  return { base, remote, local };
}

test("本地与远端分叉时拒绝覆盖本地提交且不重启", async () => {
  const { base, remote, local } = makeRepoPair();
  try {
    // 远端前进
    fs.writeFileSync(path.join(local, "a.txt"), "v1-remote");
    execFileSync("git", ["-C", local, "commit", "-aqm", "remote-advance"]);
    execFileSync("git", ["-C", local, "push", "-q", "origin", "main"]);
    // 本地 reset 到旧位置 + 本地独立提交 + 未提交改动 → 分叉
    execFileSync("git", ["-C", local, "reset", "-q", "--hard", "HEAD~1"]);
    fs.writeFileSync(path.join(local, "a.txt"), "v1-remote\nlocal-line");
    execFileSync("git", ["-C", local, "add", "a.txt"]);
    execFileSync("git", ["-C", local, "commit", "-qm", "local-commit"]);
    const before = sh(local, "rev-parse", "HEAD");
    let restarted = false;
    const res = { writeHead(code) { this.status = code; }, end() {} };
    await createUpdateHandler({ root: local, scheduleRestart: () => { restarted = true; } })(res, {});
    assert.equal(res.status, 409);
    assert.equal(restarted, false);
    assert.notEqual(sh(remote, "rev-parse", "main"), before);
    assert.equal(sh(local, "rev-parse", "HEAD"), before);
    assert.match(fs.readFileSync(path.join(local,"a.txt"), "utf8"), /local-line/);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});
