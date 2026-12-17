import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.warn("Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.");
}

// Each request receives a client carrying that user's access token. RLS remains
// the authorization boundary; never replace this with a service-role client.
export function userDb(accessToken) {
  if (!url || !anonKey) throw new Error("Supabase is not configured on the server.");
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  });
}

export function authClient() {
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}
