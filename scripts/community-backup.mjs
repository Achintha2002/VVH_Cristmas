// Run on the organiser's machine. Never serve this file or its output over HTTP.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const key = "vvh:{christmas-2026-production}:community";
const [action, target, index] = process.argv.slice(2);
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = action === "snapshot"
  ? process.env.UPSTASH_REDIS_REST_READ_ONLY_TOKEN
  : process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const file = action === "snapshot"
  ? "data/community.json." + new Date().toISOString().replaceAll(":", "-")
  : target;
if (!url || !token) throw new Error("Set production Redis REST credentials in .env.local.");
if (!file?.match(/^data\/community\.json[.a-zA-Z0-9_-]*$/)) {
  throw new Error("Use a private file such as data/community.json.backup1");
}

async function redis(...args) {
  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:" && endpoint.hostname !== "127.0.0.1") {
    throw new Error("Use the HTTPS Redis REST endpoint.");
  }
  const response = await fetch(endpoint, {
    redirect: "error",
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(args), signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error("Redis request failed");
  return data.result;
}

function validate(raw) {
  const state = JSON.parse(raw);
  if (!state || !["availability", "wishes", "ornaments"].every(k => Array.isArray(state[k]))) {
    throw new Error("Missing or invalid snapshot");
  }
  return raw;
}

if (action === "snapshot") {
  // The scheduled job has a dedicated read-only credential and no write token.
  const raw = validate(await redis("GET", key));
  mkdirSync("data", { recursive: true, mode: 0o700 });
  writeFileSync(file, raw, { flag: "wx", mode: 0o600 });
  console.log("Saved private snapshot to", file);
} else if (action === "export") {
  const raw = index === undefined ? await redis("GET", key) : await redis("LINDEX", key + ":history", index);
  writeFileSync(file, validate(raw), { flag: "wx", mode: 0o600 });
  console.log("Saved private snapshot to", file);
} else if (action === "seed") {
  const raw = validate(readFileSync(file, "utf8"));
  const result = await redis("SET", key, raw, "NX");
  if (!result) throw new Error("Production already contains data. No changes made.");
  console.log("Initialised empty production storage.");
} else {
  throw new Error("Choose snapshot, export or seed.");
}
