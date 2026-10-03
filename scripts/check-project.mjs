import { existsSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { parse } from "yaml";
import { projectFiles } from "./lib/git.mjs";
import { productionErrors } from "./lib/production.mjs";
import { productionJsonSchema } from "./lib/contract.mjs";
import { isDeepStrictEqual } from "node:util";

const files = projectFiles().filter((path) => existsSync(path));
const fileSet = new Set(files);
const issues = [];
if (
  !isDeepStrictEqual(
    JSON.parse(readFileSync("contracts/production.schema.json", "utf8")),
    productionJsonSchema(),
  )
)
  issues.push(
    "Production contract is stale. Run npm run contract after changing the canonical schema.",
  );
for (const required of [
  "AGENTS.md",
  "CONTRIBUTING.md",
  "docs/STATUS.md",
  "docs/PRD.md",
  "docs/DECISIONS.md",
  "package-lock.json",
  "hooks/pre-commit",
  "hooks/pre-push",
]) {
  if (!fileSet.has(required)) issues.push(`Missing ${required}`);
}

for (const path of files.filter((path) => path.endsWith(".md"))) {
  const content = readFileSync(path, "utf8");
  if (path.startsWith(".agents/")) {
    const header = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!header) {
      issues.push(`${path}: YAML frontmatter missing`);
      continue;
    }
    const meta = parse(header[1]);
    if (!meta || typeof meta.description !== "string" || !meta.description.trim())
      issues.push(`${path}: description missing`);
    if (
      path.endsWith("/SKILL.md") &&
      (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta?.name ?? "") || path.split("/").at(-2) !== meta.name)
    )
      issues.push(`${path}: skill name must match folder`);
    if (
      path.startsWith(".agents/rules/") &&
      !["always_on", "model_decision", "glob", "manual"].includes(meta?.trigger)
    )
      issues.push(`${path}: invalid rule trigger`);
    if (meta?.trigger === "glob" && typeof (meta.globs ?? meta.glob) !== "string")
      issues.push(`${path}: globs missing`);
  }
  const prose = content.replace(/```[\s\S]*?```/g, "");
  for (const match of prose.matchAll(/\[[^\]]*\]\(([^\s)]+)\)/g)) {
    const target = match[1];
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
    const destination = relative(
      process.cwd(),
      resolve(dirname(path), decodeURIComponent(target.split(/[?#]/)[0])),
    ).replaceAll("\\", "/");
    if (!fileSet.has(destination))
      issues.push(`${path}: missing or case-mismatched local link ${target}`);
  }
}
for (const path of files.filter(
  (path) => path.startsWith("examples/") && path.endsWith(".project.json"),
)) {
  for (const error of productionErrors(JSON.parse(readFileSync(path, "utf8"))))
    issues.push(`${path}: ${error}`);
}
for (const name of ["pre-commit", "pre-push"]) {
  const path = `hooks/${name}`;
  if (existsSync(path) && readFileSync(path, "utf8").includes("\r"))
    issues.push(`${path}: use LF line endings`);
}
if (issues.length) {
  issues.forEach((issue) => console.error(issue));
  process.exitCode = 1;
} else
  console.log(
    "Project checks passed: required files, agent metadata, local links and production drafts.",
  );
