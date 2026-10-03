import { authenticated, body, respond } from "@/server/http";
import { beginUpload, uploadRequest } from "@/server/assets";
export async function POST(request: Request, context: { params: Promise<{ projectId: string }> }) {
  return respond(async () => {
    const { user } = await authenticated(request);
    return beginUpload(
      user.id,
      (await context.params).projectId,
      await body(request, uploadRequest),
    );
  }, 201);
}
