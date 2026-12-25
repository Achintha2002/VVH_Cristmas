// Run on the organiser's machine. Keep the snapshot and credentials private.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";

const [action, target, index] = process.argv.slice(2);
const scheduled = action === "snapshot";
const url = scheduled ? process.env.SUPABASE_BACKUP_URL : process.env.SUPABASE_DATABASE_URL;
const file = scheduled ? "data/community.json." + new Date().toISOString().replaceAll(":", "-") : target;
if (!url) throw new Error(scheduled ? "Set SUPABASE_BACKUP_URL." : "Set SUPABASE_DATABASE_URL.");
if (!file?.match(/^data\/community\.json[.a-zA-Z0-9_-]*$/)) {
  throw new Error("Use a private file such as data/community.json.backup1");
}
if (scheduled && new URL(url).username.split(".")[0] !== "vvh_christmas_backup") {
  throw new Error("Use the read-only vvh_christmas_backup login.");
}

function validate(raw) {
  const state = JSON.parse(raw);
  if (!state || !["availability", "wishes", "ornaments"].every(k => Array.isArray(state[k]))) {
    throw new Error("Missing or invalid snapshot");
  }
  return raw;
}

const sql = postgres(url, {
  prepare: false, max: 1, connect_timeout: 8,
  ssl: new URL(url).hostname === "127.0.0.1" ? false : {
    ca: readFileSync(new URL(scheduled ? "./prod-ca-2021.crt" : "../supabase/prod-ca-2021.crt", import.meta.url), "utf8"),
    rejectUnauthorized: true,
  },
});
try {
  if (scheduled || action === "export") {
    if (index !== undefined && !/^([0-9]|[12][0-9])$/.test(index)) throw new Error("Choose history index 0–29.");
    const [row] = scheduled || index === undefined
      ? await sql`select state::text as raw from vvh_private.production_backup`
      : await sql`select state::text as raw from vvh_private.history
          where scope = 'christmas-2026-production' order by id desc limit 1 offset ${Number(index)}`;
    if (!row) throw new Error("No snapshot found. Save a production response first.");
    mkdirSync("data", { recursive: true, mode: 0o700 });
    writeFileSync(file, validate(row.raw), { flag: "wx", mode: 0o600 });
    console.log("Saved private snapshot to", file);
  } else if (action === "seed") {
    const raw = validate(readFileSync(file, "utf8"));
    const rows = await sql`insert into vvh_private.community (scope, state)
      values ('christmas-2026-production', ${raw}::text::jsonb)
      on conflict do nothing returning scope`;
    if (!rows.length) throw new Error("Production already contains data. No changes made.");
    console.log("Initialised empty production storage.");
  } else {
    throw new Error("Choose snapshot, export or seed.");
  }
} finally {
  await sql.end();
}
