import "server-only";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Role } from "@/lib/roles";

/**
 * People who can sign in to the studio.
 *
 * - Production: Supabase table "staff" (supabase/migrations/0006_staff.sql).
 * - Local dev fallback: .data/staff.json. Never used on Vercel, whose files disappear: accounts
 *   would be lost and the studio would ask for a new owner again and again.
 */

export interface StaffRow {
  id: string;
  /** Always lowercase. */
  email: string;
  name: string;
  role: Role;
  password_hash: string;
  /** Set while they still have the temporary password the owner gave them. */
  must_change_password: boolean;
  created_at: string;
}

export type NewStaff = Omit<StaffRow, "id" | "created_at">;
export type StaffPatch = Partial<Pick<StaffRow, "role" | "password_hash" | "must_change_password">>;

export class EmailTakenError extends Error {}

interface StaffStore {
  /** Oldest first. */
  list(): Promise<StaffRow[]>;
  get(id: string): Promise<StaffRow | null>;
  getByEmail(email: string): Promise<StaffRow | null>;
  /** Throws EmailTakenError when the email already has an account. */
  add(staff: NewStaff): Promise<StaffRow>;
  /** Returns the updated row, or null if the person no longer exists. */
  update(id: string, patch: StaffPatch): Promise<StaffRow | null>;
  remove(id: string): Promise<void>;
}

function supabaseStaff(): StaffStore {
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Never cached, so removing someone or changing their role applies at once.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const find = async (column: "id" | "email", value: string) => {
    const { data, error } = await db.from("staff").select("*").eq(column, value).maybeSingle();
    if (error) throw error;
    return data as StaffRow | null;
  };
  return {
    async list() {
      const { data, error } = await db.from("staff").select("*").order("created_at");
      if (error) throw error;
      return data as StaffRow[];
    },
    get: (id) => find("id", id),
    getByEmail: (email) => find("email", email),
    async add(staff) {
      const { data, error } = await db.from("staff").insert(staff).select("*").single();
      if (error?.code === "23505") throw new EmailTakenError();
      if (error) throw error;
      return data as StaffRow;
    },
    async update(id, patch) {
      const { data, error } = await db.from("staff").update(patch).eq("id", id).select("*").maybeSingle();
      if (error) throw error;
      return data as StaffRow | null;
    },
    async remove(id) {
      const { error } = await db.from("staff").delete().eq("id", id);
      if (error) throw error;
    },
  };
}

function fileStaff(): StaffStore {
  const file = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.PRODUCTS_DIR ?? ".data", "staff.json");
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<StaffRow[]> {
    try {
      return JSON.parse(await fs.readFile(file, "utf8")) as StaffRow[];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }
  }

  /** Read, change and write the file with no other write in between. */
  function change<T>(fn: (rows: StaffRow[]) => T): Promise<T> {
    const run = queue.then(async () => {
      const rows = await load();
      const result = fn(rows);
      await fs.mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(rows, null, 2));
      await fs.rename(tmp, file);
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  }

  return {
    list: load,
    get: async (id) => (await load()).find((r) => r.id === id) ?? null,
    getByEmail: async (email) => (await load()).find((r) => r.email === email) ?? null,
    add: (staff) =>
      change((rows) => {
        if (rows.some((r) => r.email === staff.email)) throw new EmailTakenError();
        const row: StaffRow = { ...staff, id: randomUUID(), created_at: new Date().toISOString() };
        rows.push(row);
        return row;
      }),
    update: (id, patch) =>
      change((rows) => {
        const row = rows.find((r) => r.id === id);
        return row ? Object.assign(row, patch) : null;
      }),
    remove: (id) =>
      change((rows) => {
        const at = rows.findIndex((r) => r.id === id);
        if (at >= 0) rows.splice(at, 1);
      }),
  };
}

let store: StaffStore | null = null;
export function staffStore(): StaffStore {
  if (store) return store;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return (store = supabaseStaff());
  if (process.env.VERCEL) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY: studio accounts can't be kept without them");
  return (store = fileStaff());
}

/* ---------- Passwords ---------- */

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64url")}$${(await derive(password, salt)).toString("base64url")}`;
}

/** Pass null when there is no such account: it takes just as long, so it doesn't reveal which emails exist. */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const [, salt, hash] = (stored ?? "").split("$");
  const key = await derive(password, salt ? Buffer.from(salt, "base64url") : Buffer.alloc(16));
  const expected = Buffer.from(hash ?? "", "base64url");
  return expected.length === key.length && timingSafeEqual(expected, key);
}

/** For the owner to pass on. No look-alike characters, about 79 bits. */
export function temporaryPassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  // Skip the top bytes so every character is equally likely.
  const limit = 256 - (256 % chars.length);
  let out = "";
  while (out.length < 16) for (const b of randomBytes(32)) if (b < limit && out.length < 16) out += chars[b % chars.length];
  return out.match(/.{4}/g)!.join("-");
}
