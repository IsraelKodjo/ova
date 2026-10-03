import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { required } from "./config";

export async function sessionClient() {
  const store = await cookies();
  return createServerClient(
    required("NEXT_PUBLIC_SUPABASE_URL"),
    required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (entries) => {
          // Server Components cannot set cookies. The proxy refreshes those sessions.
          try {
            entries.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            /* Route handlers and proxy perform session persistence. */
          }
        },
      },
    },
  );
}

export function adminClient() {
  return createClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
