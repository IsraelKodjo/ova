import { execFileSync } from "node:child_process";

export function git(args, cwd = process.cwd()) {
  return execFileSync("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });
}

export function projectFiles(cwd = process.cwd()) {
  return [
    ...new Set(
      git(["ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd)
        .toString("utf8")
        .split("\0")
        .filter(Boolean),
    ),
  ];
}
