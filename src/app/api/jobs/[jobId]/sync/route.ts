import { authenticated, respond } from "@/server/http";
import { syncGeneration } from "@/server/jobs";
export const maxDuration = 60;
export async function POST(request: Request, context: { params: Promise<{ jobId: string }> }) {
  return respond(async () => {
    const { user } = await authenticated(request);
    return syncGeneration(user.id, (await context.params).jobId);
  });
}
