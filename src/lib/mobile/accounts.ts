import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

export interface AppUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  profile: Record<string, unknown> | null;
  createdAt: string;
}

export class DuplicateEmailError extends Error {}

interface AccountStore {
  findByEmail(email: string): Promise<AppUser | null>;
  findById(id: string): Promise<AppUser | null>;
  create(user: Omit<AppUser, "id" | "createdAt" | "profile">): Promise<AppUser>;
  setProfile(id: string, profile: Record<string, unknown>): Promise<void>;
}

interface Row {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  profile: Record<string, unknown> | null;
  created_at: string;
}

const fromRow = (r: Row): AppUser => ({
  id: r.id,
  email: r.email,
  passwordHash: r.password_hash,
  name: r.name,
  profile: r.profile,
  createdAt: r.created_at,
});

function supabaseStore(url: string, serviceKey: string): AccountStore {
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const table = () => db.from("app_users");

  return {
    async findByEmail(email) {
      const { data, error } = await table().select("*").eq("email", email).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async findById(id) {
      const { data, error } = await table().select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async create(user) {
      const { data, error } = await table()
        .insert({ email: user.email, password_hash: user.passwordHash, name: user.name })
        .select("*")
        .single();
      if (error) {
        if (error.code === "23505") throw new DuplicateEmailError();
        throw new Error(error.message);
      }
      return fromRow(data as Row);
    },
    async setProfile(id, profile) {
      const { error } = await table().update({ profile }).eq("id", id);
      if (error) throw new Error(error.message);
    },
  };
}

const FILE = path.join(process.cwd(), ".data", "app-users.json");

async function readFile(): Promise<AppUser[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf-8")) as AppUser[];
  } catch {
    return [];
  }
}

async function writeFile(users: AppUser[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(users, null, 2));
}

const localStore: AccountStore = {
  async findByEmail(email) {
    return (await readFile()).find((u) => u.email === email) ?? null;
  },
  async findById(id) {
    return (await readFile()).find((u) => u.id === id) ?? null;
  },
  async create(user) {
    const users = await readFile();
    if (users.some((u) => u.email === user.email)) throw new DuplicateEmailError();
    const created: AppUser = {
      ...user,
      id: crypto.randomUUID(),
      profile: null,
      createdAt: new Date().toISOString(),
    };
    await writeFile([...users, created]);
    return created;
  },
  async setProfile(id, profile) {
    const users = await readFile();
    await writeFile(users.map((u) => (u.id === id ? { ...u, profile } : u)));
  },
};

/**
 * Accounts live in Supabase (service role, table app_users) when
 * SUPABASE_SERVICE_ROLE_KEY is set, otherwise in .data/app-users.json for local use.
 * The anon key is never used: it is public and would expose password hashes.
 */
export function getAccountStore(): AccountStore {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) return supabaseStore(url, serviceKey);
  return localStore;
}
