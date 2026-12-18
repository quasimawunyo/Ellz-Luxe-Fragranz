import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";

/** Cookie-free anon client for public catalog reads. Safe to use while rendering cacheable pages. */
export function createPublicSupabase() {
  if (!isSupabaseConfigured()) return null;
  return createClient(env.supabaseUrl!, env.supabaseAnonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
