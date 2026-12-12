import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const ROOT = join(import.meta.dirname, "..", "..");
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");

export const ADMIN_ID = "00000000-0000-4000-8000-000000000001";
export const USER_ID = "00000000-0000-4000-8000-000000000002";

/** Banco novo com o shim do Supabase + todas as migrações, em ordem de nome. */
export async function createTestDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(readFileSync(join(import.meta.dirname, "supabase-shim.sql"), "utf8"));
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    try {
      await db.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
    } catch (error) {
      throw new Error(`Falha ao aplicar ${file}: ${(error as Error).message}`);
    }
  }
  await db.exec(`
    insert into auth.users (id, email) values
      ('${ADMIN_ID}', 'admin@example.test'),
      ('${USER_ID}', 'user@example.test');
    insert into public.admin_roles (user_id, note) values ('${ADMIN_ID}', 'teste');
  `);
  return db;
}

type Role = "anon" | "authenticated" | "service_role" | "postgres";

/**
 * Executa `fn` como um papel do Supabase. Para "authenticated", `userId` vira o auth.uid().
 * Sempre volta para o superusuário no fim, mesmo com erro.
 */
export async function as<T>(db: PGlite, role: Role, fn: () => Promise<T>, userId?: string): Promise<T> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${userId ?? ""}', false)`);
  if (role !== "postgres") await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
    await db.exec(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}
