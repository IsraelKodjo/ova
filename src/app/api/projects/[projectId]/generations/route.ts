import { authenticated, body, respond } from "@/server/http";
import { generationRequest, submitGeneration } from "@/server/jobs";
export const maxDuration = 60;
export async function POST(request: Request, context: { params: Promise<{ projectId: string }> }) {
  return respond(async () => {
    const { user } = await authenticated(request);
    return submitGeneration(
      user.id,
      (await context.params).projectId,
      await body(request, generationRequest),
    );
  }, 202);
}
