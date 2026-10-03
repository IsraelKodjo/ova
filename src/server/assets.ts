import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { assetSchema } from "@/domain/records";
import { adminClient } from "./supabase";
import { ownedProject } from "./projects";
import { AppError, databaseError } from "./http";
import { inspectImage } from "./media";

export const uploadRequest = z.strictObject({
  kind: z.enum(["character", "product", "start_frame"]),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  bytes: z
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024),
  source: z.string().trim().min(3).max(500),
  parentIds: z.array(z.uuid()).max(8),
  approved: z.literal(true),
});
export async function beginUpload(
  owner: string,
  projectId: string,
  input: z.infer<typeof uploadRequest>,
) {
  await ownedProject(projectId, owner);
  const db = adminClient();
  if (input.kind === "start_frame" && input.parentIds.length < 2)
    throw new AppError(
      422,
      "Choose character and product references before approving a start frame.",
    );
  const id = randomUUID();
  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[
    input.contentType
  ];
  const path = `${owner}/${projectId}/${id}.${extension}`;
  const inserted = await db.from("assets").insert({
    id,
    project_id: projectId,
    kind: input.kind,
    path,
    content_type: input.contentType,
    bytes: input.bytes,
    source: input.source,
    parent_ids: input.parentIds,
  });
  databaseError(inserted.error);
  const signed = await db.storage.from("production").createSignedUploadUrl(path, { upsert: false });
  if (!signed.data) throw new AppError(503, "Upload could not be prepared. Please retry.");
  return { id, path, token: signed.data.token };
}
export async function finishUpload(owner: string, projectId: string, id: string) {
  await ownedProject(projectId, owner);
  z.uuid().parse(id);
  const db = adminClient();
  const record = await db
    .from("assets")
    .select("*")
    .eq("project_id", projectId)
    .eq("id", id)
    .neq("kind", "video")
    .maybeSingle();
  databaseError(record.error);
  if (!record.data) throw new AppError(404, "Upload not found.");
  const asset = assetSchema.parse(record.data);
  if (asset.status === "ready") return { id };
  const file = await db.storage.from("production").download(asset.path);
  if (file.error || !file.data) throw new AppError(409, "Upload the image before confirming it.");
  if (file.data.size !== asset.bytes)
    throw new AppError(422, "The uploaded size does not match the selected file.");
  const bytes = Buffer.from(await file.data.arrayBuffer());
  const metadata = await inspectImage(bytes, asset.kind === "start_frame");
  if (metadata.content_type !== asset.content_type)
    throw new AppError(422, "The image content does not match its file type.");
  const saved = await db
    .from("assets")
    .update({
      ...metadata,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      status: "ready",
    })
    .eq("id", id)
    .eq("status", "pending");
  databaseError(saved.error);
  return { id };
}
