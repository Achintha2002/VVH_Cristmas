import voters from "./voters.json";
export { voters };

export function pollName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function pollNameKey(value: string) {
  const key = pollName(value).replace(/\p{Cf}/gu, "").toLowerCase();
  return key === "nimandya" ? "nimadhya" : key;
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
