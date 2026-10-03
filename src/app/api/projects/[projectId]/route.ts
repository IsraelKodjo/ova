import { z } from "zod";
import { productionSchema } from "@/domain/production";
import { authenticated, body, databaseError, respond } from "@/server/http";
import { adminClient } from "@/server/supabase";
import { projectDetail } from "@/server/projects";
type Context = { params: Promise<{ projectId: string }> };
export async function GET(_request: Request, context: Context) {
  return respond(async () => {
    const { user } = await authenticated();
    return projectDetail((await context.params).projectId, user.id);
  });
}
export async function PUT(request: Request, context: Context) {
  return respond(async () => {
    const { user } = await authenticated(request);
    const projectId = z.uuid().parse((await context.params).projectId);
    const input = await body(
      request,
      z.strictObject({ expectedVersion: z.number().int().positive(), document: productionSchema }),
    );
    const saved = await adminClient().rpc("save_project", {
      p_owner: user.id,
      p_id: projectId,
      p_expected: input.expectedVersion,
      p_document: input.document,
    });
    databaseError(saved.error);
    return projectDetail(projectId, user.id);
  });
}
