"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Printer, RefreshCw } from "lucide-react";
import { partyDates, summarizeParty, type PartyReply } from "@/data/party";

const timestamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short",
});

function selectedDates(reply: PartyReply) {
  return partyDates.filter(d => reply.dates.includes(d.id)).map(d => d.label).join(", ") || "Unavailable";
}

function csvCell(value: string | number) {
  const text = String(value);
  // Keep spreadsheet apps from evaluating names or notes as formulas.
  const safe = /^[\s\uFEFF]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function downloadCsv(replies: PartyReply[], generated: string) {
  const { results, highest, leaders, unavailable } = summarizeParty(replies);
  const rows = [
    ["VVH Solutions", "Year-End Party Date Report"],
    ["Generated (Sri Lanka)", generated],
    ["Responses", replies.length],
    ["Unavailable", unavailable.length],
    ["Most available", leaders.map(d => d.id).join(", ") || "No dates selected", highest],
    [],
    ["Date", "Weekday", "Available", "Respondents", "Names"],
    ...results.map(d => [d.id, d.weekday, d.people.length, replies.length, d.people.join(", ")]),
    [],
    ["Name", "Available dates (Dec 2026 / Jan 2027)", "Note"],
    ...replies.map(r => [r.name, selectedDates(r), r.note]),
  ];
  const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "VVH-year-end-party-2026-27.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const action = "inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10";

export function PartyReport() {
  const [report, setReport] = useState<{ replies: PartyReply[]; generated: string } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [failed, setFailed] = useState(false);

  // Freeze the displayed results so printing and exporting use the same responses.
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/community", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { availability } = await response.json();
        if (!Array.isArray(availability)) throw new Error();
        setReport({ replies: availability, generated: timestamp.format(new Date()) });
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [refresh]);

  const replies = report?.replies ?? [];
  const { results, highest, leaders, unavailable } = summarizeParty(replies);
  const ranked = results.filter(d => d.people.length).sort((a, b) => b.people.length - a.people.length);

  return (
    <main className="mx-auto max-w-5xl px-3 py-8 sm:px-6 print:max-w-none print:p-0">
      <nav className="mb-6 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:gap-3 print:hidden max-sm:[&>button]:justify-center max-sm:[&>button]:px-2 max-sm:[&>button]:text-xs">
        <Link href="/#party" className="mr-auto inline-flex min-h-11 items-center gap-2 text-sm text-[#f3e5ab]"><ArrowLeft size={16} /> Party poll</Link>
        <button className={action} onClick={() => { setReport(null); setFailed(false); setRefresh(n => n + 1); }}><RefreshCw size={15} /> Refresh</button>
        {report && <>
          <button className={action} onClick={() => downloadCsv(replies, report.generated)}><Download size={16} /> Download CSV</button>
          <button className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#f3dfa3] px-4 py-2 text-sm font-semibold text-black" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
        </>}
      </nav>
      {!report ? <p role="status">{failed ? "Couldn’t load responses. Refresh to try again." : "Preparing report…"}</p> :
        <article className="rounded-2xl bg-[#fffdf8] p-5 text-sm text-slate-900 [overflow-wrap:anywhere] sm:p-10 print:rounded-none print:bg-white print:p-0 print:text-[10pt]">
          <p className="font-mono text-xs uppercase tracking-widest text-[#835d21]">VVH Solutions · Dec 2026 – Jan 2027</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">Year-End Party Date Report</h1>
          <p className="mt-2 text-xs text-slate-600">Saved responses as of {report.generated} · Sri Lanka time</p>
          <div className="my-6 break-inside-avoid border-y border-[#c9b283] py-5">
            <p className="font-semibold text-emerald-900">{leaders.length > 1 ? "Tied for best turnout" : "Best turnout"}</p>
            <p className="my-1 font-serif text-3xl font-semibold">{highest ? leaders.map(d => d.label).join(" · ") : replies.length ? "No dates selected" : "No responses yet"}</p>
            <p>{highest > 0 && <>{highest} of {replies.length} can attend · </>}{replies.length} total responses · {unavailable.length} unavailable</p>
            <p className="mt-2 text-xs text-slate-600">The party date is awaiting confirmation. Each person can select multiple dates.</p>
          </div>
          {!!ranked.length && <>
            <h2 className="mb-2 break-after-avoid font-serif text-2xl font-semibold">Availability by date</h2>
            <table className="w-full table-fixed text-left">
              <thead><tr className="text-xs text-slate-600"><th className="w-1/4 pb-2">Date</th><th className="w-1/5">Count</th><th>Can attend</th></tr></thead>
              <tbody>{ranked.map(d => (
                <tr key={d.id} className="break-inside-avoid border-t border-slate-200 align-top">
                  <th className="py-2 pr-2 font-medium">{d.weekday.slice(0, 3)} {d.label}</th>
                  <td className="py-2 font-semibold">{d.people.length}</td>
                  <td className="py-2">{d.people.join(" · ")}</td>
                </tr>
              ))}</tbody>
            </table>
          </>}
          {!!replies.length && <>
            <h2 className="mb-2 mt-7 break-after-avoid font-serif text-2xl font-semibold">Individual responses</h2>
            {replies.map(r => (
              <div key={r.name} className="grid break-inside-avoid gap-1 border-t border-slate-200 py-3 sm:grid-cols-[1fr_3fr] print:grid-cols-[1fr_3fr]">
                <strong className="pr-3">{r.name}</strong>
                <div>{selectedDates(r)}{r.note && <p className="mt-1 text-slate-600">{r.note}</p>}</div>
              </div>
            ))}
          </>}
        </article>}
    </main>
  );
}
