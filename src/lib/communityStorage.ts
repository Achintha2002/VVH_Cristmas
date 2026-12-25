import { promises as fs } from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "data", "community.json");
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const remote = Boolean(url || token || process.env.VERCEL || process.env.NODE_ENV === "production");
const key = `vvh:{christmas-2026-${process.env.VERCEL_ENV || process.env.NODE_ENV}}:community`;

async function command(args: string[]) {
  if (!url || !token) throw new Error("Redis is not configured");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Redis request failed");
  const body = await response.json();
  if (body.error || !("result" in body)) throw new Error("Redis command failed");
  return body.result;
}

export async function readCommunity(): Promise<string | null> {
  if (remote) {
    const value = await command(["GET", key]);
    if (value !== null && typeof value !== "string") throw new Error("Invalid community record");
    return value;
  }
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return null;
  }
}

// Multiple Vercel instances can read the same version. Commit only if it is
// still current, retaining recent snapshots and a separate history for votes.
const commit = `
  local old = redis.call("GET", KEYS[1]) or ""
  if old ~= ARGV[1] then return 0 end
  if ARGV[3] ~= "attempt" then
    redis.call("LPUSH", KEYS[2], ARGV[2])
    redis.call("LTRIM", KEYS[2], 0, 29)
    if ARGV[3] == "partyDates" then
      redis.call("LPUSH", KEYS[3], ARGV[2])
      redis.call("LTRIM", KEYS[3], 0, 29)
    end
  end
  redis.call("SET", KEYS[1], ARGV[2])
  return 1
`;

export class ConcurrentUpdate extends Error {}

export async function writeCommunity(previous: string | null, next: string, action: string) {
  if (remote) {
    const result = await command(["EVAL", commit, "3", key, key + ":history", key + ":votes", previous ?? "", next, action]);
    if (result === 0) throw new ConcurrentUpdate();
    if (result !== 1) throw new Error("Save not confirmed");
    return;
  }
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + "." + crypto.randomUUID();
  if (previous && action !== "attempt") await fs.writeFile(file + ".bak", previous, { mode: 0o600 });
  await fs.writeFile(temp, next, { mode: 0o600 });
  await fs.rename(temp, file);
}
