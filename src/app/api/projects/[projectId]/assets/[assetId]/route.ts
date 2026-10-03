import { authenticated, respond } from "@/server/http";
import { finishUpload } from "@/server/assets";
export const maxDuration = 60;
export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string; assetId: string }> },
) {
  return respond(async () => {
    const { user } = await authenticated(request);
    const { projectId, assetId } = await context.params;
    return finishUpload(user.id, projectId, assetId);
  });
}
