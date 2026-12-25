// Install only after a successful read from the organiser's production database.
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

if (process.platform !== "darwin") throw new Error("This scheduler requires macOS.");
const label = "com.vvh.christmas2026.backup";
const domain = "gui/" + process.getuid();
const directory = join(homedir(), "Library", "Application Support", "VVH Christmas Backup");
const agents = join(homedir(), "Library", "LaunchAgents");
const plist = join(agents, label + ".plist");
const credentials = join(directory, ".env.supabase-backup.local");
const script = join(directory, "community-backup.mjs");
const xml = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const args = [process.execPath, "--env-file=" + credentials, script, "snapshot"];
const config = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>Label</key><string>${label}</string>
  <key>WorkingDirectory</key><string>${xml(directory)}</string>
  <key>ProgramArguments</key><array>
    ${args.map(value => "<string>" + xml(value) + "</string>").join("\n    ")}
  </array>
  <key>StartCalendarInterval</key><array>
    ${[0, 6, 12, 18].map(hour => `<dict><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>17</integer></dict>`).join("\n    ")}
  </array>
  <key>StandardErrorPath</key><string>${xml(join(directory, "errors.log"))}</string>
</dict></plist>`;

if (process.argv[2] === "plist") {
  console.log(config);
} else if (process.argv[2] === "stop") {
  if (existsSync(plist)) {
    execFileSync("launchctl", ["bootout", domain, plist]);
    unlinkSync(plist);
  }
  console.log("Schedule stopped. Existing files remain in", directory);
} else if (process.argv[2] === "install") {
  if (existsSync(plist)) throw new Error("Run npm run backup:stop before reinstalling.");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (!existsSync(credentials)) {
    writeFileSync(credentials, "SUPABASE_BACKUP_URL=\n", { flag: "wx", mode: 0o600 });
    console.log("Add your read-only Supabase transaction pooler URL here, then run the install command again:", credentials);
    process.exit(1);
  }
  chmodSync(credentials, 0o600);
  copyFileSync(new URL("./community-backup.mjs", import.meta.url), script);
  copyFileSync(new URL("../supabase/prod-ca-2021.crt", import.meta.url), join(directory, "prod-ca-2021.crt"));
  cpSync(new URL("../node_modules/postgres/", import.meta.url), join(directory, "node_modules", "postgres"), { recursive: true });
  execFileSync(args[0], args.slice(1), { cwd: directory, stdio: "inherit", env: {} });
  mkdirSync(agents, { recursive: true });
  writeFileSync(plist, config, { flag: "wx", mode: 0o600 });
  try {
    execFileSync("launchctl", ["bootstrap", domain, plist]);
  } catch (error) {
    unlinkSync(plist);
    throw error;
  }
  console.log("Six-hourly backup enabled in", directory);
} else {
  throw new Error("Choose install, stop or plist.");
}
