const roles = {
  "Software Engineer": ["ravindu", "ravidu"],
  "Associate Software Engineer": ["anji", "anjitha", "miran", "devindra", "nimantha"],
  Intern: ["achintha", "hirusha", "maleesha", "tharushi", "nimandhya", "nimandya"],
};

type Role = keyof typeof roles | "Staff Member";

// Display labels only. A typed name is not an authenticated identity.
export function roleForName(name: string): Role {
  const normalized = name.normalize("NFKC").toLowerCase().replace(/\p{Cf}/gu, "");
  let first = Infinity;
  let result: Role = "Staff Member";
  for (const role of Object.keys(roles) as (keyof typeof roles)[]) {
    for (const alias of roles[role]) {
      const index = normalized.indexOf(alias);
      if (index !== -1 && index < first) {
        first = index;
        result = role;
      }
    }
  }
  return result;
}

export interface StaffMember {
  id: string;
  name: string;
  role: Role;
}

export const staffMembers: StaffMember[] = [
  "Ravidu", "Anjitha", "Miran", "Hirusha", "Achintha", "Maleesha", "Tharushi", "Nimandya",
].map(name => ({ id: name.toLowerCase(), name, role: roleForName(name) }));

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
