import type { StaffMember } from "@/data/team";
import { partyDates, type PartyReply } from "@/data/party";
import { NextResponse, type NextRequest } from "next/server";
import { promises as fs } from "fs";
import path from "path";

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
  createdAt: string;
}

export interface CommunityStore {
  staff: StaffMember[];
  availability: (PartyReply & { mine: boolean })[];
  wishes: WishEntry[];
  rsvps: RsvpEntry[];
  ornaments: TreeOrnament[];
  cheers: number;
}

type StoredCommunity = Omit<CommunityStore, "availability"> & {
  availability: (PartyReply & { owner: string })[];
  // Retain any prior activity poll on disk, separate from the date poll.
  ideas?: unknown[];
  votes?: unknown[];
};

const DEFAULT_STORE: StoredCommunity = {
  staff: [],
  availability: [],
  wishes: [
    {
      id: "seed-1",
      author: "Achintha",
      text: "2027 is our year to build defining software together.",
      createdAt: "2026-12-25T00:00:00.000Z",
    },
    {
      id: "seed-2",
      author: "Nethmi",
      text: "Wishing the VVH team a restful Christmas and an inspired New Year.",
      createdAt: "2026-12-25T00:01:00.000Z",
    },
    {
      id: "seed-3",
      author: "Dilini",
      text: "May our builds remain green and our 2027 releases effortless.",
      createdAt: "2026-12-25T00:02:00.000Z",
    },
  ],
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
      wishes: Array.isArray(parsed.wishes) ? parsed.wishes : DEFAULT_STORE.wishes,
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

function snapshot(store: StoredCommunity, owner?: string): CommunityStore {
  // Only staff-linked ornaments belong on the live tree. Leave old entries on disk.
  const staffIds = new Set(store.staff.map(member => member.id));
  return {
    staff: store.staff,
    wishes: store.wishes,
    ornaments: store.ornaments.filter(o => staffIds.has(o.id)),
    rsvps: store.rsvps,
    cheers: store.cheers,
    availability: store.availability.map(({ name, dates, note, owner: voter }) => ({
      name, dates, note, mine: !!owner && voter === owner,
    })),
  };
}

export async function GET(req: NextRequest) {
  const store = await readStore();
  return NextResponse.json(snapshot(store, req.cookies.get(pollCookie)?.value), {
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

    if (body.type === "joinStaff") {
      const name = typeof body.name === "string" ? body.name.normalize("NFC").trim().replace(/\s+/g, " ") : "";
      if (!name || name.length > 32 || !/\p{L}/u.test(name)) {
        return NextResponse.json({ error: "Enter a name with at least one letter and up to 32 characters." }, { status: 400 });
      }
      let member = store.staff.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (!member) {
        member = { id: crypto.randomUUID(), name, role: "Staff Member" };
        store.staff = [...store.staff, member];
      }
      if (!store.ornaments.some(o => o.id === member.id)) {
        const ornament: TreeOrnament = {
          id: member.id,
          author: member.name,
          note: "",
          style: "gold",
          y: 24 + ((store.staff.length * 19) % 53),
          createdAt: new Date().toISOString(),
        };
        store.ornaments = [...store.ornaments, ornament];
        await writeStore(store);
      }
      return NextResponse.json({ ok: true, store: snapshot(store, owner) });
    }

    if (body.type === "partyDates") {
      const clean = (value: unknown) => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
      const reject = (error: string) => NextResponse.json({ error }, { status: 400 });
      const name = clean(body.name);
      if (!name || name.length > 32) return reject("Enter your name in 32 characters or fewer.");

      const dates: unknown = body.dates;
      if (!Array.isArray(dates) || dates.length > partyDates.length ||
          dates.some(id => !partyDates.some(date => date.id === id)) ||
          (!dates.length && body.unavailable !== "yes")) {
        return reject("Choose a listed date or mark yourself unavailable.");
      }
      const note = clean(body.note);
      if (note.length > 160) return reject("Keep the note under 161 characters.");
      const others = store.availability.filter(v => v.owner !== owner);
      if (others.some(v => v.name.toLowerCase() === name.toLowerCase())) {
        return reject("That name has responded. Use your original browser or add your surname if you share a name.");
      }
      owner = owner || crypto.randomUUID();
      const selected = partyDates.filter(d => dates.includes(d.id)).map(d => d.id);
      store.availability = [...others, { name, dates: selected, note, owner }];
      await writeStore(store);
      const response = NextResponse.json({ ok: true, store: snapshot(store, owner) });
      response.cookies.set(pollCookie, owner, {
        path: "/api/community", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 90,
      });
      return response;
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
      store.wishes = [entry, ...store.wishes].slice(0, 60);
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store, owner) });
    }

    if (body.type === "rsvp") {
      const name = String(body.name || "VVH Member").trim().slice(0, 40);
      const choice = String(body.choice || "Attending").trim().slice(0, 40);
      store.rsvps = [
        { name, choice, createdAt: new Date().toISOString() },
        ...store.rsvps.filter((r) => r.name.toLowerCase() !== name.toLowerCase()),
      ].slice(0, 100);
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store, owner) });
    }

    if (body.type === "ornament") {
      const member = store.staff.find(s => s.id === body.memberId);
      if (!member || !store.ornaments.some(o => o.id === member.id)) {
        return NextResponse.json({ error: "Enter your staff name first." }, { status: 400 });
      }
      const note = String(body.note || "").trim().slice(0, 100);
      const style = (["gold", "ruby", "emerald", "diamond"].includes(body.style)
        ? body.style
        : "gold") as TreeOrnament["style"];
      store.ornaments = store.ornaments.map(o => o.id === member.id ? { ...o, note, style } : o);
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store, owner) });
    }

    if (body.type === "cheers") {
      store.cheers = (store.cheers || 0) + 1;
      await writeStore(store);
      return NextResponse.json({ ok: true, store: snapshot(store, owner) });
    }

    return NextResponse.json({ error: "Invalid action type." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to save entry." }, { status: 500 });
  }
}
