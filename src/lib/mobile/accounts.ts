import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

export interface AppUser {
  id: string;
  email: string | null;
  passwordHash: string | null;
  lineUserId: string | null;
  /** Set when the account belongs to a back-office (Supabase Auth) user. */
  supabaseUserId: string | null;
  name: string;
  profile: Record<string, unknown> | null;
  createdAt: string;
}

export class DuplicateEmailError extends Error {}
export class LineAlreadyLinkedError extends Error {}

export type NewAppUser = Pick<AppUser, "name"> &
  Partial<Pick<AppUser, "email" | "passwordHash" | "lineUserId" | "supabaseUserId">>;

interface AccountStore {
  findByEmail(email: string): Promise<AppUser | null>;
  findByLineId(lineUserId: string): Promise<AppUser | null>;
  findBySupabaseId(supabaseUserId: string): Promise<AppUser | null>;
  findById(id: string): Promise<AppUser | null>;
  deleteById(id: string): Promise<void>;
  create(user: NewAppUser): Promise<AppUser>;
  setProfile(id: string, profile: Record<string, unknown>): Promise<void>;
  attachLine(id: string, lineUserId: string): Promise<void>;
  attachEmail(id: string, email: string, passwordHash: string): Promise<void>;
}

interface Row {
  id: string;
  email: string | null;
  password_hash: string | null;
  line_user_id: string | null;
  supabase_user_id: string | null;
  name: string;
  profile: Record<string, unknown> | null;
  created_at: string;
}

const fromRow = (r: Row): AppUser => ({
  id: r.id,
  email: r.email,
  passwordHash: r.password_hash,
  lineUserId: r.line_user_id,
  supabaseUserId: r.supabase_user_id,
  name: r.name,
  profile: r.profile,
  createdAt: r.created_at,
});

function mapUniqueViolation(error: { code?: string; message: string }): Error {
  if (error.code !== "23505") return new Error(error.message);
  return error.message.includes("line_user_id") ? new LineAlreadyLinkedError() : new DuplicateEmailError();
}

function supabaseStore(url: string, serviceKey: string): AccountStore {
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const table = () => db.from("app_users");

  return {
    async findByEmail(email) {
      const { data, error } = await table().select("*").eq("email", email).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async findByLineId(lineUserId) {
      const { data, error } = await table().select("*").eq("line_user_id", lineUserId).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async findBySupabaseId(supabaseUserId) {
      const { data, error } = await table().select("*").eq("supabase_user_id", supabaseUserId).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async findById(id) {
      const { data, error } = await table().select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromRow(data as Row) : null;
    },
    async deleteById(id) {
      const { error } = await table().delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async create(user) {
      const { data, error } = await table()
        .insert({
          email: user.email ?? null,
          password_hash: user.passwordHash ?? null,
          line_user_id: user.lineUserId ?? null,
          supabase_user_id: user.supabaseUserId ?? null,
          name: user.name,
        })
        .select("*")
        .single();
      if (error) throw mapUniqueViolation(error);
      return fromRow(data as Row);
    },
    async setProfile(id, profile) {
      const { error } = await table().update({ profile }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    async attachLine(id, lineUserId) {
      const { error } = await table().update({ line_user_id: lineUserId }).eq("id", id);
      if (error) throw mapUniqueViolation(error);
    },
    async attachEmail(id, email, passwordHash) {
      const { error } = await table().update({ email, password_hash: passwordHash }).eq("id", id);
      if (error) throw mapUniqueViolation(error);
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
  async findByLineId(lineUserId) {
    return (await readFile()).find((u) => u.lineUserId === lineUserId) ?? null;
  },
  async findBySupabaseId(supabaseUserId) {
    return (await readFile()).find((u) => u.supabaseUserId === supabaseUserId) ?? null;
  },
  async findById(id) {
    return (await readFile()).find((u) => u.id === id) ?? null;
  },
  async deleteById(id) {
    await writeFile((await readFile()).filter((u) => u.id !== id));
  },
  async create(user) {
    const users = await readFile();
    if (user.email && users.some((u) => u.email === user.email)) throw new DuplicateEmailError();
    if (user.lineUserId && users.some((u) => u.lineUserId === user.lineUserId)) throw new LineAlreadyLinkedError();
    const created: AppUser = {
      name: user.name,
      email: user.email ?? null,
      passwordHash: user.passwordHash ?? null,
      lineUserId: user.lineUserId ?? null,
      supabaseUserId: user.supabaseUserId ?? null,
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
  async attachLine(id, lineUserId) {
    const users = await readFile();
    if (users.some((u) => u.lineUserId === lineUserId && u.id !== id)) throw new LineAlreadyLinkedError();
    await writeFile(users.map((u) => (u.id === id ? { ...u, lineUserId } : u)));
  },
  async attachEmail(id, email, passwordHash) {
    const users = await readFile();
    if (users.some((u) => u.email === email && u.id !== id)) throw new DuplicateEmailError();
    await writeFile(users.map((u) => (u.id === id ? { ...u, email, passwordHash } : u)));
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
