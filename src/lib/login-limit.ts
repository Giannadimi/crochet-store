import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Limits password guessing in the studio.
 *
 * Counted per visitor, and never for an email on its own: otherwise anyone who knows the owner's
 * email could lock them out by typing wrong passwords.
 *
 * Kept in Supabase (supabase/migrations/0008_login_attempts.sql). Without it, or if it can't be
 * reached, each server counts for itself, so signing in never depends on it.
 */
const WINDOW_SECONDS = 15 * 60;
const TRIES_PER_ACCOUNT = 5;
const TRIES_PER_VISITOR = 20;

export const TOO_MANY_TRIES = "Too many tries. Wait 15 minutes, then try again.";

let client: SupabaseClient | null = null;
function db(): SupabaseClient | null {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) return null;
  return (client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  }));
}

const memory = new Map<string, { attempts: number; expires: number }>();

function countInMemory(key: string): number {
  const now = Date.now();
  for (const [k, v] of memory) if (v.expires < now) memory.delete(k);
  const entry = memory.get(key) ?? { attempts: 0, expires: now + WINDOW_SECONDS * 1000 };
  entry.attempts++;
  memory.set(key, entry);
  return entry.attempts;
}

async function count(key: string): Promise<number> {
  const { data, error } = (await db()?.rpc("count_login_attempt", { p_key: key, p_seconds: WINDOW_SECONDS })) ?? {};
  if (typeof data === "number") return data;
  if (error) console.warn("[login] counting tries on this server only:", error.message);
  return countInMemory(key);
}

/** Call before checking a password. `clear` forgets the tries after a correct one. */
export async function startLoginTry(account: string): Promise<{ allowed: boolean; clear: () => Promise<void> }> {
  const h = await headers();
  // Set by Vercel itself, so visitors can't make them up there.
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const hash = (...parts: string[]) =>
    createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(["login-try", ...parts].join("\n")).digest("base64url");
  const accountKey = hash("account", ip, account);
  const [forAccount, forVisitor] = await Promise.all([count(accountKey), count(hash("visitor", ip))]);
  return {
    allowed: forAccount <= TRIES_PER_ACCOUNT && forVisitor <= TRIES_PER_VISITOR,
    // Only this account's: signing in to your own mustn't allow more guesses at someone else's.
    clear: async () => {
      memory.delete(accountKey);
      await db()?.from("login_attempts").delete().eq("key", accountKey);
    },
  };
}
