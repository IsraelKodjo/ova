import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const npmPath = process.env.npm_execpath;
if (!npmPath) throw new Error("Run this command through npm run check.");
const commands = ["check:project", "check:secrets", "format:check", "test"];
const hasApplication = Boolean(
  packageJson.dependencies?.next ||
  packageJson.devDependencies?.next ||
  existsSync("src/app") ||
  existsSync("app"),
);
if (hasApplication) {
  for (const command of ["lint", "typecheck", "build"]) {
    if (!packageJson.scripts?.[command]?.trim())
      throw new Error(`Application detected: a real ${command} script is required.`);
    commands.push(command);
  }
}
for (const command of commands) {
  const result = spawnSync(process.execPath, [npmPath, "run", command], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log(
  hasApplication
    ? "Application quality checks passed."
    : "Foundation checks passed. No application build or live provider has been validated.",
);
