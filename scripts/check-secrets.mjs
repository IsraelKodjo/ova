import { existsSync, readFileSync } from "node:fs";
import { git, projectFiles } from "./lib/git.mjs";
import { findSecrets } from "./lib/secrets.mjs";

const staged = process.argv.includes("--staged");
const paths = staged
  ? git(["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"])
      .toString("utf8")
      .split("\0")
      .filter(Boolean)
  : projectFiles().filter((path) => existsSync(path));
const findings = paths.flatMap((path) => {
  const bytes = staged ? git(["show", `:${path}`]) : readFileSync(path);
  return findSecrets(path, bytes);
});
for (const item of findings)
  console.error(`${JSON.stringify(item.path)}:${item.line} — ${item.reason}`);
if (findings.length) {
  console.error(
    "Secret check failed. Remove the staged secret; rotate it if it was exposed. Values are never printed.",
  );
  process.exitCode = 1;
} else {
  console.log(
    `Secret check passed (${paths.length} ${staged ? "staged" : "working-tree"} files; known patterns only).`,
  );
}
