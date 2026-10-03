import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "./http";

type Storage = Pick<ReturnType<SupabaseClient["storage"]["from"]>, "upload" | "download">;
export async function storeVideo(storage: Storage, scope: string, bytes: Buffer) {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const path = `${scope}/${sha256}.mp4`;
  const { error } = await storage.upload(path, bytes, { contentType: "video/mp4", upsert: false });
  if (error) {
    // A prior upload may have succeeded before its caller lost the reply or database connection.
    // Only reuse the existing object after verifying the bytes; never overwrite it.
    if (!("statusCode" in error) || String(error.statusCode) !== "409")
      throw new AppError(503, "Video storage is temporarily unavailable.");
    const existing = await storage.download(path);
    if (
      !existing.data ||
      existing.error ||
      existing.data.size !== bytes.length ||
      createHash("sha256")
        .update(Buffer.from(await existing.data.arrayBuffer()))
        .digest("hex") !== sha256
    )
      throw new AppError(503, "The stored video could not be verified. No file was overwritten.");
  }
  return { path, sha256 };
}
