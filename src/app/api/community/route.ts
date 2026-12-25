import { staffMembers, type StaffMember } from "@/data/team";
import { partyDates, voters, type PartyReply } from "@/data/party";
import { NextResponse, type NextRequest } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveKey = promisify(scrypt);

export interface WishEntry {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface RsvpEntry {
  name: string;
  choice: string;
  createdAt: string;
}

export interface TreeOrnament {
  id: string;
  author: string;
  note: string;
  style: "gold" | "ruby" | "emerald" | "diamond";
  y: number; // Height along the tree, from 24 to 76
  createdAt?: string;
}

export interface CommunityStore {
  staff: StaffMember[];
  availability: (PartyReply & { needsPin: boolean })[];
  wishes: WishEntry[];
  rsvps: RsvpEntry[];
  ornaments: TreeOrnament[];
  cheers: number;
}

type StoredCommunity = Omit<CommunityStore, "availability"> & {
  availability: (PartyReply & {
    owner?: string; // Legacy browser cookie, retired when the voter sets a PIN.
    credential?: { salt: string; hash: string };
    attempts?: { count: number; until: number };
  })[];
  // Retain any prior activity poll on disk, separate from the date poll.
  ideas?: unknown[];
  votes?: unknown[];
};

const WISH_LIMIT = 9;

const DEFAULT_STORE: StoredCommunity = {
  staff: [],
  availability: [],
  wishes: [],
  rsvps: [],
  ornaments: [],
  cheers: 12,
};

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "community.json");

async function readStore(): Promise<StoredCommunity> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoredCommunity>;
    return {
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      ideas: parsed.ideas,
      votes: parsed.votes,
      availability: Array.isArray(parsed.availability) ? parsed.availability : [],
      wishes: Array.isArray(parsed.wishes)
        ? parsed.wishes.filter(wish => !wish.id.startsWith("seed-")).slice(0, WISH_LIMIT)
        : [],
      rsvps: Array.isArray(parsed.rsvps) ? parsed.rsvps : [],
      ornaments: Array.isArray(parsed.ornaments) ? parsed.ornaments : DEFAULT_STORE.ornaments,
      cheers: typeof parsed.cheers === "number" ? parsed.cheers : DEFAULT_STORE.cheers,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { ...DEFAULT_STORE };
  }
}

async function writeStore(store: StoredCommunity): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = STORE_PATH + "." + crypto.randomUUID();
  await fs.writeFile(temp, JSON.stringify(store, null, 2), "utf-8");
  await fs.rename(temp, STORE_PATH);
}

const pollCookie = "vvh-party-voter";

function staffOrnaments(store: StoredCommunity): TreeOrnament[] {
  const styles = ["gold", "ruby", "emerald", "diamond"] as const;
  return staffMembers.map(({ id, name }, index) => {
    // Reuse earlier customisations only for an exact staff name, never a guest or seed entry.
    const previous = store.staff.find(s => s.name.toLowerCase() === id);
    const saved = store.ornaments.find(o => o.id === id)
      ?? store.ornaments.find(o => o.id === previous?.id);
    return {
      id, author: name, note: saved?.note ?? "", style: saved?.style ?? styles[index % styles.length],
      y: 27 + (index * 19) % 49, createdAt: saved?.createdAt,
    };
  });
}

function snapshot(store: StoredCommunity): CommunityStore {
  return {
    staff: staffMembers,
    wishes: store.wishes,
    ornaments: staffOrnaments(store),
    rsvps: store.rsvps,
    cheers: store.cheers,
    availability: store.availability.map(({ name, dates, note, credential }) => ({
      name, dates, note, needsPin: !credential,
    })),
  };
}

export async function GET() {
  const store = await readStore();
  return NextResponse.json(snapshot(store), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

// Serialize read-modify-write operations on this server.
let writes = Promise.resolve();
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const result = writes.then(() => updateStore(body, req.cookies.get(pollCookie)?.value));
  writes = result.then(() => {}, () => {});
  return result;
}

async function updateStore(body: Record<string, string>, owner?: string) {
  try {
    const store = await readStore();

    if (body.type === "partyDates") {
      const clean = (value: unknown) => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
      const reject = (error: string) => NextResponse.json({ error }, { status: 400 });
      const name = clean(body.name);
      if (!voters.includes(name)) return reject("Select a name from the staff list.");
      if (typeof body.pin !== "string" || !/^[0-9]{6}$/.test(body.pin)) {
        return reject("Enter a six-digit voting PIN.");
      }

      const dates: unknown = body.dates;
      if (!Array.isArray(dates) || dates.length > partyDates.length ||
          dates.some(id => !partyDates.some(date => date.id === id)) ||
          (!dates.length && body.unavailable !== "yes")) {
        return reject("Choose a listed date or mark yourself unavailable.");
      }
      const note = clean(body.note);
      if (note.length > 160) return reject("Keep the note under 161 characters.");
      const previous = store.availability.find(v => v.name.toLowerCase() === name.toLowerCase());
      if (previous && !previous.credential && (!owner || previous.owner !== owner)) {
        return reject("Use your original browser to set a PIN for this earlier vote.");
      }
      const now = Date.now();
      const attempts = previous?.attempts;
      if (attempts && attempts.until > now && attempts.count >= 5) {
        return NextResponse.json({ error: "Too many incorrect PINs. Try again in 15 minutes." }, { status: 429 });
      }
      const salt = previous?.credential?.salt ?? randomBytes(16).toString("hex");
      const key = await deriveKey(body.pin, salt, 32) as Buffer;
      if (previous?.credential && !timingSafeEqual(key, Buffer.from(previous.credential.hash, "hex"))) {
        previous.attempts = attempts && attempts.until > now
          ? { ...attempts, count: attempts.count + 1 }
          : { count: 1, until: now + 15 * 60 * 1000 };
        await writeStore(store);
        return NextResponse.json({ error: "Incorrect PIN. The saved vote has not changed." }, { status: 403 });
      }
      const selected = partyDates.filter(d => dates.includes(d.id)).map(d => d.id);
      const vote = { name, dates: selected, note, credential: { salt, hash: key.toString("hex") } };
      store.availability = previous
        ? store.availability.map(v => v === previous ? vote : v)
        : [...store.availability, vote];
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }

    if (body.type === "wish") {
      const author = String(body.author || "").trim().slice(0, 32);
      const text = String(body.text || "").trim().slice(0, 160);
      if (!author || !text) {
        return NextResponse.json({ error: "Author and wish are required." }, { status: 400 });
      }
      const entry: WishEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        author,
        text,
        createdAt: new Date().toISOString(),
      };
      store.wishes = [entry, ...store.wishes].slice(0, WISH_LIMIT);
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }

    if (body.type === "rsvp") {
      const name = String(body.name || "VVH Member").trim().slice(0, 40);
      const choice = String(body.choice || "Attending").trim().slice(0, 40);
      store.rsvps = [
        { name, choice, createdAt: new Date().toISOString() },
        ...store.rsvps.filter((r) => r.name.toLowerCase() !== name.toLowerCase()),
      ].slice(0, 100);
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }

    if (body.type === "ornament") {
      const ornament = staffOrnaments(store).find(o => o.id === body.memberId);
      if (!ornament) {
        return NextResponse.json({ error: "Unknown staff ornament." }, { status: 400 });
      }
      const note = String(body.note || "").trim().slice(0, 100);
      const style = (["gold", "ruby", "emerald", "diamond"].includes(body.style)
        ? body.style
        : "gold") as TreeOrnament["style"];
      store.ornaments = [
        ...store.ornaments.filter(o => o.id !== ornament.id),
        { ...ornament, note, style, createdAt: ornament.createdAt ?? new Date().toISOString() },
      ];
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }

    if (body.type === "cheers") {
      store.cheers = (store.cheers || 0) + 1;
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }

    return NextResponse.json({ error: "Invalid action type." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to save entry." }, { status: 500 });
  }
}
