import { staffMembers } from "./team";

export const voters = [...staffMembers.map(person => person.name), "Devindra", "Nimantha"];

// Suggest a voter from the greeting, but never use that guess as proof of identity.
export function suggestedVoter(name: string) {
  const aliases: Record<string, string> = { ravindu: "Ravidu", anji: "Anjitha", nimandhya: "Nimandya" };
  for (const part of name.toLowerCase().split(/[^a-z]+/)) {
    const match = voters.find(voter => voter.toLowerCase() === part || voter === aliases[part]);
    if (match) return match;
  }
  return "";
}

export const partyMonths = [
  { key: "2026-12", label: "December 2026", start: 26, end: 31 },
  { key: "2027-01", label: "January 2027", start: 1, end: 31 },
];

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });

export const partyDates = partyMonths.flatMap(month =>
  Array.from({ length: month.end - month.start + 1 }, (_, index) => {
    const day = month.start + index;
    const id = `${month.key}-${String(day).padStart(2, "0")}`;
    const date = new Date(id);
    return {
      id, day, month, weekday: weekday.format(date),
      column: date.getUTCDay() || 7,
      label: `${day} ${month.label.slice(0, 3)}`,
    };
  })
);

export type PartyReply = { name: string; dates: string[]; note: string };

export function summarizeParty(replies: PartyReply[]) {
  const results = partyDates.map(d => ({
    ...d, people: replies.filter(r => r.dates.includes(d.id)).map(r => r.name),
  }));
  const highest = Math.max(...results.map(d => d.people.length));
  const leaders = results.filter(d => highest && d.people.length === highest);
  const unavailable = replies.filter(r => !r.dates.length);
  return { results, highest, leaders, unavailable };
}
