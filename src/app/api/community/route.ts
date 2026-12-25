import { staffMembers, type StaffMember } from "@/data/team";
import { partyDates, voters, type PartyReply } from "@/data/party";
import { connection, NextResponse, type NextRequest } from "next/server";
import { ConcurrentUpdate, readCommunity, writeCommunity } from "@/lib/communityStorage";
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
  pinRecoveryAvailable: boolean;
  reservedNames: string[];
  staff: StaffMember[];
  availability: (PartyReply & { needsPin: boolean })[];
  wishes: WishEntry[];
  rsvps: RsvpEntry[];
  ornaments: TreeOrnament[];
  cheers: number;
}

type VoteOwner = {
  name: string;
  credential?: { salt: string; hash: string };
  attempts?: { count: number; until: number };
};

type StoredCommunity = Omit<CommunityStore, "availability" | "pinRecoveryAvailable" | "reservedNames"> & {
  availability: (PartyReply & VoteOwner)[];
  reservedPins?: VoteOwner[];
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

function parseStore(raw: string | null): StoredCommunity {
  if (raw === null) return { ...DEFAULT_STORE };
  const parsed = JSON.parse(raw) as StoredCommunity;
  if (!Array.isArray(parsed.availability)) throw new Error("Invalid vote storage");
  // Keep existing votes and PIN ownership under the corrected spelling.
  for (const owner of [...parsed.availability, ...(parsed.reservedPins ?? [])]) {
    if (owner.name === "Nimandya") owner.name = "Nimadhya";
  }
  return {
    ...DEFAULT_STORE,
    ...parsed,
    wishes: (parsed.wishes ?? []).filter(wish => !wish.id.startsWith("seed-")).slice(0, WISH_LIMIT),
  };
}

function pollCodes(): Record<string, string> | null {
  try {
    const codes = JSON.parse(process.env.POLL_CODES || "{}");
    codes.Nimadhya ??= codes.Nimandya;
    const values = voters.map(name => codes[name]);
    if (new Set(values).size !== voters.length || values.some(code =>
      typeof code !== "string" || !/^[a-f0-9]{20}$/.test(code))) return null;
    return codes;
  } catch {
    return null;
  }
}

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
    pinRecoveryAvailable: !!pollCodes(),
    reservedNames: store.reservedPins?.map(owner => owner.name).filter(name => voters.includes(name)) ?? [],
    staff: staffMembers,
    wishes: store.wishes,
    ornaments: staffOrnaments(store),
    rsvps: store.rsvps,
    cheers: store.cheers,
    availability: store.availability.filter(v => voters.includes(v.name)).map(({ name, dates, note, credential }) => ({
      name, dates, note, needsPin: !credential,
    })),
  };
}

function unavailable() {
  return NextResponse.json({ error: "Storage unavailable. Please retry before leaving." }, { status: 503 });
}

export async function GET() {
  await connection();
  try {
    const store = parseStore(await readCommunity());
    return NextResponse.json(snapshot(store), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return unavailable();
  }
}

let writes = Promise.resolve();
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const result = writes.then(async () => {
    for (let n = 0; n < 10; n++) {
      try {
        return await updateStore(body);
      } catch (error) {
        if (!(error instanceof ConcurrentUpdate)) break;
        await new Promise(resolve => setTimeout(resolve, Math.random() * 80));
      }
    }
    return unavailable();
  });
  writes = result.then(() => {}, () => {});
  return result;
}

async function updateStore(body: Record<string, string>) {
  const original = await readCommunity();
  const store = parseStore(original);
  const save = (action = body.type) => writeCommunity(original, JSON.stringify(store), action);

  const resetPin = body.type === "resetPartyPin";
  const deleting = body.type === "deletePartyVote";
  if (body.type === "partyDates" || resetPin || deleting) {
    const clean = (value: unknown) => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
    const reject = (error: string) => NextResponse.json({ error }, { status: 400 });
    const name = clean(body.name);
    if (!voters.includes(name)) return reject("Select a name from the staff list.");
    if (typeof body.pin !== "string" || !/^[0-9]{6}$/.test(body.pin)) {
      return reject("Enter a six-digit voting PIN.");
    }

    if (body.resetPin === "yes") return reject("Reopen the poll to reset your PIN separately.");
    const active = store.availability.find(v => v.name.toLowerCase() === name.toLowerCase());
    const previous = active ?? store.reservedPins?.find(owner => owner.name === name);
    if (deleting && !active?.credential) return reject("A saved vote with a PIN is required.");
    const settingPin = !previous?.credential || resetPin;
    if (resetPin || (previous && !previous.credential)) {
      const codes = pollCodes();
      if (!codes) return NextResponse.json({ error: "Ask the organiser to configure PIN recovery." }, { status: 503 });
      const code = clean(body.code).toLowerCase();
      if (!/^[a-f0-9]{20}$/.test(code) || !timingSafeEqual(Buffer.from(code), Buffer.from(codes[name]))) {
        return NextResponse.json({ error: "Use the private code issued for this name." }, { status: 403 });
      }
    }
    if (resetPin) {
      if (!previous) return reject("No vote exists for this name.");
      const salt = randomBytes(16).toString("hex");
      const key = await deriveKey(body.pin, salt, 32) as Buffer;
      previous.credential = { salt, hash: key.toString("hex") };
      delete previous.attempts;
      await save("partyDates");
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }
    const dates: unknown = deleting ? [] : body.dates;
    if (!Array.isArray(dates) || dates.length > partyDates.length ||
        dates.some(id => !partyDates.some(date => date.id === id)) ||
        (!deleting && !dates.length && body.unavailable !== "yes")) {
      return reject("Choose a listed date or mark yourself unavailable.");
    }
    const note = deleting ? "" : clean(body.note);
    if (note.length > 160) return reject("Keep the note under 161 characters.");
    const now = Date.now();
    const attempts = previous?.attempts;
    if (!settingPin && attempts && attempts.until > now && attempts.count >= 5) {
      return NextResponse.json({ error: "Too many incorrect PINs. Try again in 15 minutes." }, { status: 429 });
    }
    const salt = (!settingPin && previous?.credential) ? previous.credential.salt : randomBytes(16).toString("hex");
    const key = await deriveKey(body.pin, salt, 32) as Buffer;
    if (!settingPin && previous?.credential && !timingSafeEqual(key, Buffer.from(previous.credential.hash, "hex"))) {
      previous.attempts = attempts && attempts.until > now
        ? { ...attempts, count: attempts.count + 1 }
        : { count: 1, until: now + 15 * 60 * 1000 };
      await save("attempt");
      return NextResponse.json({ error: "Incorrect PIN. The saved vote has not changed." }, { status: 403 });
    }
    if (deleting && active?.credential) {
      // Retain ownership without keeping the dates or note in the active poll.
      store.reservedPins = [...(store.reservedPins ?? []), { name, credential: active.credential }];
      store.availability = store.availability.filter(v => v !== active);
      await save("partyDates");
      return NextResponse.json({ ok: true, store: snapshot(store) });
    }
    store.reservedPins = store.reservedPins?.filter(owner => owner.name !== name);
    const selected = partyDates.filter(d => dates.includes(d.id)).map(d => d.id);
    const vote = { name, dates: selected, note, credential: { salt, hash: key.toString("hex") } };
    store.availability = active
      ? store.availability.map(v => v === active ? vote : v)
      : [...store.availability, vote];
    await save();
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
    await save();
    return NextResponse.json({ ok: true, store: snapshot(store) });
  }

  if (body.type === "rsvp") {
    const name = String(body.name || "VVH Member").trim().slice(0, 40);
    const choice = String(body.choice || "Attending").trim().slice(0, 40);
    store.rsvps = [
      { name, choice, createdAt: new Date().toISOString() },
      ...store.rsvps.filter((r) => r.name.toLowerCase() !== name.toLowerCase()),
    ].slice(0, 100);
    await save();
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
    await save();
    return NextResponse.json({ ok: true, store: snapshot(store) });
  }

  if (body.type === "cheers") {
    store.cheers = (store.cheers || 0) + 1;
    await save();
    return NextResponse.json({ ok: true, store: snapshot(store) });
  }

  return NextResponse.json({ error: "Invalid action type." }, { status: 400 });
}
