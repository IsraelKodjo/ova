import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sessionClient } from "./supabase";

export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function body<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const raw = await request.text();
  if (raw.length > 64_000) throw new AppError(413, "Request is too large.");
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new AppError(400, "Invalid JSON.");
  }
  return schema.parse(value);
}
export async function authenticated(request?: Request) {
  if (
    request &&
    request.method !== "GET" &&
    request.headers.get("origin") !== new URL(request.url).origin
  )
    throw new AppError(403, "This request must originate from OVA.");
  const db = await sessionClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw new AppError(401, "Please sign in again.");
  return { db, user };
}
export async function respond(work: () => Promise<unknown>, status = 200) {
  try {
    return NextResponse.json(await work(), { status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : error instanceof z.ZodError
          ? "Some fields are invalid. Check the project and try again."
          : "The operation could not be confirmed. Refresh the status before trying again.";
    return NextResponse.json(
      { error: message },
      {
        status: error instanceof AppError ? error.status : error instanceof z.ZodError ? 422 : 500,
      },
    );
  }
}
export function databaseError(error: { code?: string; message: string } | null) {
  if (!error) return;
  const messages: Record<string, string> = {
    OVA_CONFLICT: "This project changed in another session. Reload before saving.",
    OVA_BUDGET: "The available sprint budget is exhausted. No generation was submitted.",
    OVA_ACTIVE: "This shot already has a pending request. Sync its status before starting another.",
    OVA_KEY: "This request key was already used for different inputs.",
    OVA_ASSET: "Upload and verify the character, product and start frame before generating.",
    OVA_ACCESS: "Project not found or access denied.",
  };
  for (const [code, message] of Object.entries(messages))
    if (error.message.includes(code))
      throw new AppError(code === "OVA_ACCESS" ? 404 : 409, message);
  throw new AppError(
    503,
    "Database unavailable or not configured. Please retry after checking the project setup.",
  );
}
