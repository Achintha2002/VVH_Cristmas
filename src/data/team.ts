import voters from "./voters.json";

const aliases: Record<string, string[]> = {
  Ravidu: ["ravindu"],
  Anjitha: ["anji"],
  Nimadhya: ["nimandya", "nimandhya"],
};

const managers = {
  Hiru: "Project Manager",
  Sanduni: "HR Manager",
} as const;

// Prefer the longer name at the same position (Hirusha before Hiru).
const names = [...voters, "Devindra"].flatMap(voter =>
  [voter.toLowerCase(), ...(aliases[voter] ?? [])].map(alias => ({ voter, alias }))
).sort((a, b) => b.alias.length - a.alias.length);

// Match the earliest known name, even when it is joined to initials or a surname.
function matchedName(name: string) {
  const normalized = name.normalize("NFKC").toLowerCase().replace(/\p{Cf}/gu, "");
  let first = Infinity;
  let result = "";
  for (const { voter, alias } of names) {
    const index = normalized.indexOf(alias);
    if (index !== -1 && index < first) {
      first = index;
      result = voter;
    }
  }
  return result;
}

export function suggestedVoter(name: string) {
  const match = matchedName(name);
  return voters.includes(match) ? match : "";
}

const roles: Partial<Record<string, Role>> = {
  ...managers,
  Ravidu: "Software Engineer",
  Anjitha: "Associate Software Engineer",
  Miran: "Associate Software Engineer",
  Devindra: "Associate Software Engineer",
  Nimantha: "Associate Software Engineer",
  Achintha: "Intern",
  Hirusha: "Intern",
  Maleesha: "Intern",
  Tharushi: "Intern",
  Nimadhya: "Intern",
} as const;

type Role = "Software Engineer" | "Associate Software Engineer" | "Intern" | "Staff Member"
  | (typeof managers)[keyof typeof managers];

export function roleForName(name: string): Role {
  return roles[matchedName(name)] ?? "Staff Member";
}

export interface StaffMember {
  id: string;
  name: string;
  role: Role;
}

const directoryNames = [
  "Anjitha", "Achintha", "Ravidu", "Miran", "Hirusha", "Maleesha", "Tharushi", "Nimadhya", "Nimantha",
  ...Object.keys(managers),
];
export const staffMembers: StaffMember[] = directoryNames.map(name => ({
  // Keep the existing ornament ID when correcting the display spelling.
  id: name === "Nimadhya" ? "nimandya" : name.toLowerCase(),
  name,
  role: roleForName(name),
}));

const colors = ["#F8BC53", "#E95C79", "#4FD7A5", "#8BCBFF", "#C49BFF", "#FFA79B"];

export function staffOrnament(member: StaffMember, index: number) {
  const parts = member.name.split(" ");
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const initials = parts.slice(0, 2).map(part =>
    Array.from(segments.segment(part), item => item.segment).slice(0, parts.length > 1 ? 1 : 2).join("")
  ).join("").toUpperCase();
  return { ...member, initials, accentColor: colors[index % colors.length] };
}

export type TeamMember = ReturnType<typeof staffOrnament>;
