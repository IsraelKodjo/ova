import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { generationConfiguration } from "../src/server/config.ts";

// Read-only readiness check, intentionally separate from offline CI. Never submits to fal.
try {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
} catch {
  console.error("Could not read .env.local. Check its permissions and format.");
  process.exit(1);
}
const keys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "FAL_KEY",
  "FAL_KLING_USD_PER_SECOND",
  "FAL_PRICE_VERIFIED_ON",
];
const missing = keys.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  console.error(
    `Missing configuration: ${missing.join(", ")}. Follow docs/SETUP.md. No remote request made.`,
  );
  process.exit(1);
}
if (!generationConfiguration()) {
  console.error(
    "The fal price is invalid, future-dated or older than seven days. No remote request made.",
  );
  process.exit(1);
}
let url;
try {
  url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
} catch {
  console.error("Invalid Supabase URL. No remote request made.");
  process.exit(1);
}
if (
  url.protocol !== "https:" ||
  url.username ||
  url.password ||
  url.pathname !== "/" ||
  url.search ||
  url.hash
) {
  console.error("Use the HTTPS base URL of your Supabase project.");
  process.exit(1);
}
const options = {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) }),
  },
};
const admin = createClient(url.href, process.env.SUPABASE_SECRET_KEY, options);
const checks = [
  ["Auth administration", () => admin.auth.admin.listUsers({ page: 1, perPage: 1 })],
  [
    "Project revisions",
    () => admin.from("project_revisions").select("project_id,version").limit(1),
  ],
  [
    "Job recovery migration",
    () => admin.rpc("project_jobs", { p_project: "00000000-0000-0000-0000-000000000000" }),
  ],
  [
    "Sprint budget",
    async () => {
      const result = await admin.rpc("budget_status");
      return {
        error:
          result.error ||
          (result.data?.limit !== 20000000 || result.data.committed > result.data.limit
            ? true
            : null),
      };
    },
  ],
  [
    "Private production bucket",
    async () => {
      const result = await admin.storage.getBucket("production");
      return { error: result.error || (result.data?.public !== false ? true : null) };
    },
  ],
];
const outcomes = await Promise.all(
  checks.map(async ([label, check]) => {
    try {
      return { label, ok: !(await check()).error };
    } catch {
      return { label, ok: false };
    }
  }),
);
for (const { label, ok } of outcomes) console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
console.log(
  "No data changed and no generation submitted. Public signup, two-owner isolation, actual fal billing and the deployed journey still require the live checks in docs/SETUP.md.",
);
if (outcomes.some(({ ok }) => !ok)) process.exitCode = 1;
