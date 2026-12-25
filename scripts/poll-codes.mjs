import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const file = ".env.local";
const names = JSON.parse(readFileSync("src/data/voters.json", "utf8"));
const current = existsSync(file) ? readFileSync(file, "utf8") : "";
if (/^\s*(?:export\s+)?POLL_CODES[ \t]*=[ \t]*\S/m.test(current)) {
  console.log("Existing POLL_CODES kept in .env.local.");
} else {
  const codes = Object.fromEntries(names.map(name => [name, randomBytes(10).toString("hex")]));
  appendFileSync(file, "\nPOLL_CODES='" + JSON.stringify(codes) + "'\n", { mode: 0o600 });
  console.log("Created private voting codes in .env.local. Share only each person's own code.");
}
