import { basename } from "node:path";

const signatures = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["Google API key", /\bAIza[A-Za-z0-9_-]{35}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/],
  ["Supabase secret", /\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
  ["credential URL", /\bpostgres(?:ql)?:\/\/[^\s:@]+:[^\s@]+@/i],
];

export function findSecrets(path, buffer) {
  const name = basename(path);
  if (
    (/^\.env(?:\.|$)/i.test(name) && name !== ".env.example") ||
    /\.(?:pem|p12|pfx)$/i.test(name)
  ) {
    return [{ path, line: 0, reason: "sensitive file must not be tracked" }];
  }
  if (buffer.includes(0)) return [];
  const findings = [];
  buffer
    .toString("utf8")
    .split(/\r?\n/)
    .forEach((line, index) => {
      for (const [reason, pattern] of signatures) {
        if (pattern.test(line)) findings.push({ path, line: index + 1, reason });
      }
      const assignment = line.match(
        /(?:FAL_KEY|GEMINI_API_KEY|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY)["']?\s*[:=]\s*["']?([^\s"',;]+)/,
      );
      if (
        assignment &&
        /^[A-Za-z0-9_:./+-]{16,}$/.test(assignment[1]) &&
        !assignment[1].startsWith("process.env.")
      ) {
        findings.push({ path, line: index + 1, reason: "literal server credential" });
      }
    });
  return findings;
}
