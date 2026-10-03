import { execFileSync } from "node:child_process";
import { chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const repository = git(["rev-parse", "--show-toplevel"]);
if (resolve(repository) !== resolve(root)) throw new Error("Run setup from the OVA repository.");
let configured = "";
try {
  configured = git(["config", "--get", "core.hooksPath"]);
} catch (error) {
  if (error.status !== 1) throw error;
}
if (configured && configured !== "hooks") {
  throw new Error("Another hooksPath is configured. Review it before replacing it with hooks.");
}
for (const name of ["pre-commit", "pre-push"]) chmodSync(resolve(root, "hooks", name), 0o755);
git(["config", "--local", "core.hooksPath", "hooks"]);
console.log("Local hooks enabled: pre-commit and pre-push. Global Git settings unchanged.");
