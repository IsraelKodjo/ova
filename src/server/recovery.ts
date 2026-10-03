import "server-only";
import { AppError } from "./http";
import { ProviderError, type Ticket, type VideoProvider } from "./providers/fal";

type RecoveryState = "queued" | "running" | "saving" | "failed";
export type RecoveryUpdate = {
  state?: RecoveryState;
  error?: string;
  release: boolean;
};

// Only status/result reads are available here. Recovering a job cannot submit a new generation.
export async function recoverVideo({
  state,
  ticket,
  provider,
  update,
  persist,
}: {
  state: "queued" | "running" | "saving";
  ticket: Ticket;
  provider: Pick<VideoProvider, "getStatus" | "getResult">;
  update: (change: RecoveryUpdate) => Promise<boolean>;
  persist: (url: string) => Promise<boolean>;
}) {
  try {
    const status = state === "saving" ? "completed" : await provider.getStatus(ticket);
    if (status !== "completed") {
      return {
        synced: await update({
          state: status === "queued" && state === "running" ? "running" : status,
          error: status === "failed" ? "provider_failed_cost_unconfirmed" : undefined,
          release: true,
        }),
      };
    }
    // A replaced or expired lease is not permission to fetch or overwrite a result.
    if (!(await update({ state: "saving", release: false }))) return { synced: false };
    return { synced: await persist(await provider.getResult(ticket)) };
  } catch (error) {
    if (error instanceof ProviderError && error.code === "generation_failed") {
      return {
        synced: await update({
          state: "failed",
          error: "provider_failed_cost_unconfirmed",
          release: true,
        }),
      };
    }
    const updated = await update({
      error: error instanceof ProviderError ? error.code : "recovery_pending",
      release: true,
    });
    if (!updated) return { synced: false };
    throw new AppError(
      503,
      "Status or video recovery is temporarily unavailable. No new generation was submitted; use Sync to retry recovery.",
    );
  }
}
