import { promises as fs, readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

const file = path.join(process.cwd(), "data", "community.json");
const url = process.env.SUPABASE_DATABASE_URL;
const remote = Boolean(url || process.env.VERCEL || process.env.NODE_ENV === "production");
const scope = `christmas-2026-${process.env.VERCEL_ENV || process.env.NODE_ENV}`;
let pool: ReturnType<typeof postgres> | undefined;

function database() {
  if (!url) throw new Error("Supabase is not configured");
  return pool ??= postgres(url, {
    prepare: false, max: 1, idle_timeout: 15, connect_timeout: 8,
    ssl: new URL(url).hostname === "127.0.0.1" ? false : {
      ca: readFileSync(path.join(process.cwd(), "supabase", "prod-ca-2021.crt"), "utf8"),
      rejectUnauthorized: true,
    },
  });
}

export async function readCommunity(): Promise<string | null> {
  if (remote) {
    const sql = database();
    const [row] = await sql`select state::text as raw from vvh_private.community where scope = ${scope}`;
    return row?.raw ?? null;
  }
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return null;
  }
}

export class ConcurrentUpdate extends Error {}

export async function writeCommunity(previous: string | null, next: string, action: string) {
  if (remote) {
    const sql = database();
    await sql.begin(async tx => {
      await tx`select set_config('vvh.action', ${action}, true)`;
      // Compare the exact state read by this request. A conflicting writer
      // makes the route retry against the latest votes, PINs and wishes.
      const rows = previous === null
        ? await tx`insert into vvh_private.community(scope, state)
            values (${scope}, ${next}::text::jsonb) on conflict do nothing returning scope`
        : await tx`update vvh_private.community set state = ${next}::text::jsonb, updated_at = now()
            where scope = ${scope} and state = ${previous}::text::jsonb returning scope`;
      if (!rows.length) throw new ConcurrentUpdate();
    });
    return;
  }
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + "." + crypto.randomUUID();
  if (previous && action !== "attempt") await fs.writeFile(file + ".bak", previous, { mode: 0o600 });
  await fs.writeFile(temp, next, { mode: 0o600 });
  await fs.rename(temp, file);
}
