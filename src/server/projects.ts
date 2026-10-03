import "server-only";
import { z } from "zod";
import { assetSchema, jobSchema, projectSchema } from "@/domain/records";
import { productionSchema } from "@/domain/production";
import { adminClient, sessionClient } from "./supabase";
import { AppError, databaseError } from "./http";
import { generationConfiguration } from "./config";

export async function ownedProject(id: string, owner: string) {
  z.uuid().parse(id);
  const { data, error } = await adminClient()
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("owner_id", owner)
    .maybeSingle();
  databaseError(error);
  if (!data) throw new AppError(404, "Project not found.");
  return projectSchema.parse(data);
}
export async function projectDetail(id: string, owner: string) {
  const project = await ownedProject(id, owner);
  const db = await sessionClient();
  const [revision, media, attempts, budget] = await Promise.all([
    db
      .from("project_revisions")
      .select("document")
      .eq("project_id", id)
      .eq("version", project.version)
      .single(),
    db.from("assets").select("*").eq("project_id", id).eq("status", "ready").order("created_at"),
    db.rpc("project_jobs", { p_project: id }),
    adminClient().rpc("budget_status"),
  ]);
  [revision, media, attempts, budget].forEach((result) => databaseError(result.error));
  const assets = await Promise.all(
    z
      .array(assetSchema)
      .parse(media.data)
      .map(async (asset) => {
        const { data } = await db.storage.from("production").createSignedUrl(asset.path, 3600);
        return { ...asset, url: data?.signedUrl };
      }),
  );
  return {
    project,
    document: productionSchema.parse(revision.data?.document),
    assets,
    jobs: z.array(jobSchema.omit({ status_url: true, result_url: true })).parse(attempts.data),
    budget: z
      .object({
        limit: z.number(),
        protected: z.number(),
        committed: z.number(),
        confirmed: z.number(),
      })
      .parse(budget.data),
    generation: generationConfiguration(),
  };
}
