import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { jobSchema } from "@/domain/records";
import { compilePrompt, productionSchema } from "@/domain/production";
import { adminClient } from "./supabase";
import { AppError, databaseError } from "./http";
import { ownedProject } from "./projects";
import { generationConfiguration, required } from "./config";
import { falProvider } from "./providers/fal";
import { recoverVideo } from "./recovery";
import { storeVideo } from "./video-storage";
import { downloadVideo, inspectVideo } from "./media";

export const generationRequest = z.strictObject({
  version: z.number().int().positive(),
  position: z.number().int().min(1).max(3),
  key: z.uuid(),
});
export async function submitGeneration(
  owner: string,
  projectId: string,
  input: z.infer<typeof generationRequest>,
) {
  await ownedProject(projectId, owner);
  const config = generationConfiguration();
  if (!config)
    throw new AppError(
      503,
      "Generation is paused. Configure fal and verify the current model price first.",
    );
  const db = adminClient();
  const revision = await db
    .from("project_revisions")
    .select("document")
    .eq("project_id", projectId)
    .eq("version", input.version)
    .single();
  databaseError(revision.error);
  const production = productionSchema.parse(revision.data?.document);
  const shot = production.shots[input.position - 1];
  const frame = await db
    .from("assets")
    .select("path")
    .eq("id", shot.start_frame_asset_id ?? "00000000-0000-0000-0000-000000000000")
    .eq("project_id", projectId)
    .eq("status", "ready")
    .eq("kind", "start_frame")
    .maybeSingle();
  databaseError(frame.error);
  if (!frame.data) throw new AppError(409, "This shot needs an approved start frame.");
  const signed = await db.storage.from("production").createSignedUrl(frame.data.path, 86400);
  if (!signed.data) throw new AppError(503, "The start frame is unavailable.");
  const provider = falProvider(required("FAL_KEY"), config.microusdPerSecond);
  const prompt = compilePrompt(production, input.position);
  const videoInput = { prompt, imageUrl: signed.data.signedUrl, duration: shot.duration_seconds };
  const reserved = await db.rpc("reserve_generation", {
    p_owner: owner,
    p_project: projectId,
    p_revision: input.version,
    p_position: input.position,
    p_key: input.key,
    p_fingerprint: createHash("sha256")
      .update(JSON.stringify([input.version, input.position, config.model]))
      .digest("hex"),
    p_snapshot: {
      production,
      prompt,
      duration: shot.duration_seconds,
      pricing: { verified_on: config.verifiedOn, microusd_per_second: config.microusdPerSecond },
    },
    p_model: config.model,
    p_cost: provider.quote(videoInput),
  });
  databaseError(reserved.error);
  const { created, job } = z.object({ created: z.boolean(), job: jobSchema }).parse(reserved.data);
  if (!created) return { id: job.id, state: job.state };
  try {
    // Exactly one POST after the durable reservation. An ambiguous reply never authorizes a retry.
    const ticket = await provider.submit(videoInput);
    const saved = await db
      .from("jobs")
      .update({
        request_id: ticket.requestId,
        status_url: ticket.statusUrl,
        result_url: ticket.resultUrl,
        state: "queued",
        updated_at: new Date().toISOString(),
      })
      .eq("id", job.id)
      .in("state", ["submitting", "submission_unknown"]);
    databaseError(saved.error);
    return { id: job.id, state: "queued" };
  } catch {
    const saved = await db
      .from("jobs")
      .update({
        state: "submission_unknown",
        error_code: "submission_unconfirmed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", job.id)
      .eq("state", "submitting");
    databaseError(saved.error);
    return { id: job.id, state: "submission_unknown" };
  }
}

export async function syncGeneration(owner: string, id: string) {
  z.uuid().parse(id);
  const db = adminClient();
  const claimed = await db.rpc("claim_job", { p_owner: owner, p_job: id });
  databaseError(claimed.error);
  if (!claimed.data) return { synced: false };
  const job = jobSchema
    .extend({
      lease_token: z.uuid(),
      snapshot: z.object({ duration: z.union([z.literal(5), z.literal(10)]) }),
    })
    .parse(claimed.data);
  const ticket = {
    requestId: z.string().parse(job.request_id),
    statusUrl: z.url().parse(job.status_url),
    resultUrl: z.url().parse(job.result_url),
  };
  return recoverVideo({
    state: z.enum(["queued", "running", "saving"]).parse(job.state),
    ticket,
    provider: falProvider(required("FAL_KEY"), 1),
    update: async ({ state, error, release }) => {
      const result = await db.rpc("advance_generation", {
        p_job: id,
        p_lease: job.lease_token,
        p_state: state ?? null,
        p_error: error ?? null,
        p_release: release,
      });
      databaseError(result.error);
      return result.data === true;
    },
    persist: async (url) => {
      const bytes = await downloadVideo(url);
      const metadata = inspectVideo(bytes, job.snapshot.duration);
      const stored = await storeVideo(
        db.storage.from("production"),
        `${owner}/${job.project_id}/${job.id}`,
        bytes,
      );
      const completed = await db.rpc("complete_generation", {
        p_job: id,
        p_lease: job.lease_token,
        p_path: stored.path,
        p_bytes: bytes.length,
        p_width: metadata.width,
        p_height: metadata.height,
        p_duration: metadata.duration_seconds,
        p_hash: stored.sha256,
      });
      databaseError(completed.error);
      return completed.data === true;
    },
  });
}
