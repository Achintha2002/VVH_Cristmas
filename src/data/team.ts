export interface StaffMember {
  id: string;
  name: string;
  role: "Staff Member";
}

export const staffMembers: StaffMember[] = [
  "Ravidu", "Anjitha", "Miran", "Hirusha", "Achintha", "Maleesha", "Tharushi", "Nimandya",
].map(name => ({ id: name.toLowerCase(), name, role: "Staff Member" }));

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
