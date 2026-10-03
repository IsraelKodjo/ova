import { z } from "zod";

export const assetKind = z.enum(["character", "product", "start_frame", "video"]);
export const assetSchema = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  kind: assetKind,
  path: z.string(),
  status: z.enum(["pending", "ready"]),
  source: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  content_type: z.string(),
  bytes: z.number(),
});
export const jobState = z.enum([
  "submitting",
  "submission_unknown",
  "queued",
  "running",
  "saving",
  "succeeded",
  "failed",
]);
export const jobSchema = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  revision: z.number(),
  position: z.number(),
  state: jobState,
  model: z.string(),
  request_id: z.string().nullable(),
  status_url: z.string().nullable(),
  result_url: z.string().nullable(),
  output_asset_id: z.uuid().nullable(),
  error_code: z.string().nullable(),
  reserved_microusd: z.number(),
  actual_microusd: z.number().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export const projectSchema = z.object({
  id: z.uuid(),
  owner_id: z.uuid(),
  title: z.string(),
  version: z.number(),
  updated_at: z.string(),
});
export type Asset = z.infer<typeof assetSchema> & { url?: string };
export type Job = z.infer<typeof jobSchema>;
export type Project = z.infer<typeof projectSchema>;
export const usd = (micros: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(micros / 1_000_000);
