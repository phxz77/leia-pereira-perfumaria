import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { MISSING_ENV_MESSAGE, isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/env";

/** Cliente com a sessão do usuário (Server Components, Server Actions e Route Handlers). */
export async function createClient() {
  if (!isSupabaseConfigured) throw new Error(MISSING_ENV_MESSAGE);
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components não podem gravar cookies; o proxy renova a sessão.
        }
      },
    },
  });
}
