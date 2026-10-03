import "server-only";
import { z } from "zod";

export const KLING_MODEL = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
const inputSchema = z.strictObject({
  prompt: z.string().min(1).max(10000),
  imageUrl: z.url(),
  duration: z.union([z.literal(5), z.literal(10)]),
});
export type VideoInput = z.infer<typeof inputSchema>;
export type Ticket = { requestId: string; statusUrl: string; resultUrl: string };
export type ProviderState = "queued" | "running" | "completed" | "failed";
export interface VideoProvider {
  capabilities: { durations: readonly number[]; input: "first_frame" };
  quote(input: VideoInput): number;
  submit(input: VideoInput): Promise<Ticket>;
  getStatus(ticket: Ticket): Promise<ProviderState>;
  getResult(ticket: Ticket): Promise<string>;
}
export class ProviderError extends Error {
  constructor(
    public code: "request_failed" | "invalid_response" | "submission_unknown" | "generation_failed",
  ) {
    super(code);
  }
}
export function queueUrl(value: string, requestId?: string) {
  const url = new URL(value);
  if (
    url.origin !== "https://queue.fal.run" ||
    url.username ||
    url.password ||
    url.hash ||
    !url.pathname.startsWith("/fal-ai/kling-video/") ||
    (requestId && !url.pathname.includes(`/requests/${requestId}`))
  )
    throw new ProviderError("invalid_response");
  return url.href;
}
export function falProvider(
  key: string,
  rateMicrousd: number,
  transport: typeof fetch = fetch,
): VideoProvider {
  if (!key || !Number.isSafeInteger(rateMicrousd) || rateMicrousd <= 0)
    throw new Error("Provider is not configured");
  async function read(url: string, input?: VideoInput, result = false) {
    let response: Response;
    try {
      response = await transport(queueUrl(url), {
        method: input ? "POST" : "GET",
        redirect: "error",
        cache: "no-store",
        headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
        body: input
          ? JSON.stringify({
              prompt: input.prompt,
              image_url: input.imageUrl,
              duration: String(input.duration),
            })
          : undefined,
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new ProviderError(input ? "submission_unknown" : "request_failed");
    }
    // A completed result returning model validation failure is terminal, not a copy outage.
    if (result && response.status === 422) throw new ProviderError("generation_failed");
    if (!response.ok) throw new ProviderError(input ? "submission_unknown" : "request_failed");
    try {
      return (await response.json()) as unknown;
    } catch {
      throw new ProviderError(input ? "submission_unknown" : "invalid_response");
    }
  }
  return {
    capabilities: { durations: [5, 10], input: "first_frame" },
    quote(input) {
      return inputSchema.parse(input).duration * rateMicrousd;
    },
    async submit(input) {
      const data = await read(`https://queue.fal.run/${KLING_MODEL}`, inputSchema.parse(input));
      const ticket = z
        .object({ request_id: z.uuid(), status_url: z.url(), response_url: z.url() })
        .safeParse(data);
      if (!ticket.success) throw new ProviderError("submission_unknown");
      return {
        requestId: ticket.data.request_id,
        statusUrl: queueUrl(ticket.data.status_url, ticket.data.request_id),
        resultUrl: queueUrl(ticket.data.response_url, ticket.data.request_id),
      };
    },
    async getStatus(ticket) {
      const result = z
        .object({
          status: z.enum(["IN_QUEUE", "IN_PROGRESS", "COMPLETED"]),
          error: z.unknown().optional(),
          error_type: z.string().nullish(),
        })
        .parse(await read(queueUrl(ticket.statusUrl, ticket.requestId)));
      return result.error || result.error_type
        ? "failed"
        : ({ IN_QUEUE: "queued", IN_PROGRESS: "running", COMPLETED: "completed" } as const)[
            result.status
          ];
    },
    async getResult(ticket) {
      const result = z
        .object({ video: z.object({ url: z.url() }) })
        .safeParse(await read(queueUrl(ticket.resultUrl, ticket.requestId), undefined, true));
      if (!result.success) throw new ProviderError("invalid_response");
      return result.data.video.url;
    },
  };
}
