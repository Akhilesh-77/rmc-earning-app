"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

export function isSupabaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

/**
 * Creates a browser Supabase client that forwards the Firebase ID token
 * using Supabase third-party auth integration so RLS evaluates `auth.jwt()->>'sub'`.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseClientConfigured()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  return createClient(url, key, {
    accessToken: async () => {
      const auth = getFirebaseClientAuth();
      const user = auth?.currentUser;
      if (!user) return null;
      return user.getIdToken();
    },
  });
}
