import { randomUUID } from "node:crypto";
import { z } from "zod";
import { productionSchema } from "@/domain/production";
import { authenticated, body, databaseError, respond } from "@/server/http";
import { adminClient } from "@/server/supabase";
export async function POST(request: Request) {
  return respond(async () => {
    const { user } = await authenticated(request);
    const { document } = await body(request, z.strictObject({ document: productionSchema }));
    const id = randomUUID();
    const result = await adminClient().rpc("save_project", {
      p_owner: user.id,
      p_id: id,
      p_expected: 0,
      p_document: document,
    });
    databaseError(result.error);
    return { id };
  }, 201);
}
