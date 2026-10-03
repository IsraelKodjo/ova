import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
// Git hooks export repository variables. Clear only these for isolated test repos.
const env = { ...process.env };
for (const name of [
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_PREFIX",
  "GIT_COMMON_DIR",
  "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
])
  delete env[name];

function fixture(t) {
  const parent = realpathSync(tmpdir());
  const cwd = mkdtempSync(join(parent, "ova-hooks-"));
  t.after(() => {
    const target = realpathSync(cwd);
    assert.ok(
      target.startsWith(parent + sep) && target !== parent,
      "cleanup must stay inside the temporary directory",
    );
    rmSync(target, { recursive: true, force: true });
  });
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  git("init", "-b", "main");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "OVA hook test");
  git("config", "commit.gpgSign", "false");
  for (const path of [
    "hooks/pre-commit",
    "hooks/pre-push",
    "scripts/check-secrets.mjs",
    "scripts/install-hooks.mjs",
    "scripts/lib/git.mjs",
    "scripts/lib/secrets.mjs",
  ]) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    copyFileSync(resolve(root, path), join(cwd, path));
  }
  chmodSync(join(cwd, "hooks/pre-commit"), 0o755);
  chmodSync(join(cwd, "hooks/pre-push"), 0o755);
  git("config", "core.hooksPath", "hooks");
  return { cwd, git };
}

test("Git blocks a staged credential even after the working copy is cleaned, without leaking it", (t) => {
  const { cwd, git } = fixture(t);
  const secret = "AIza" + "x".repeat(35);
  writeFileSync(join(cwd, "example.txt"), secret + "\n");
  git("add", "example.txt");
  writeFileSync(join(cwd, "example.txt"), "clean working tree\n");
  const result = spawnSync("git", ["commit", "-m", "blocked credential test"], {
    cwd,
    env,
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Google API key/);
  assert.ok(!(result.stdout + result.stderr).includes(secret));
  git("add", "example.txt");
  assert.match(git("commit", "-m", "clean fixture"), /clean fixture/);
});

test("Git blocks an environment file even if its contents have no known token signature", (t) => {
  const { cwd, git } = fixture(t);
  writeFileSync(join(cwd, ".env.local"), "PRIVATE_SETTING=small\n");
  git("add", ".env.local");
  const result = spawnSync("git", ["commit", "-m", "blocked environment test"], {
    cwd,
    env,
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /sensitive file/);
});

test("hook setup refuses to replace an existing hooksPath", (t) => {
  const { cwd, git } = fixture(t);
  git("config", "core.hooksPath", "custom-hooks");
  const result = spawnSync(process.execPath, ["scripts/install-hooks.mjs"], {
    cwd,
    env,
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.equal(git("config", "--get", "core.hooksPath"), "custom-hooks");
});

test("Git pre-push propagates a failed quality check", (t) => {
  const { cwd, git } = fixture(t);
  writeFileSync(
    join(cwd, "package.json"),
    JSON.stringify({ private: true, scripts: { check: 'node -e "process.exit(7)"' } }),
  );
  const result = spawnSync("git", ["hook", "run", "pre-push"], { cwd, env, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /process.exit/);
  assert.equal(git("config", "--get", "core.hooksPath"), "hooks");
});
