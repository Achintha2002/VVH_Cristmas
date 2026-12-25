"use client";

import { useInView } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, CalendarDays, Check, CircleCheck, FileText, Trash2, Users, X } from "lucide-react";
import { partyDates, partyMonths, summarizeParty, voters } from "@/data/party";
import { cleanName, nameKeyFor } from "@/data/names";
import { suggestedVoter } from "@/data/team";
import { postCommunity, useCommunity } from "./Community";

const field = "mt-1 block w-full min-w-0 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-base text-white placeholder:text-zinc-500 focus:border-[#e8cb79] focus:outline-none sm:text-sm";

export function PartyPoll({ memberName }: { memberName: string | null }) {
  const prompt = useRef<HTMLButtonElement>(null);
  const visible = useInView(prompt, { amount: 0.55 });
  const poll = useRef<HTMLDialogElement>(null);
  const store = useCommunity();
  const replies = store?.availability ?? [];
  const names = [...new Set([...voters, ...replies.map(r => r.name), ...(store?.reservedNames ?? [])])];
  const [selection, setSelection] = useState(() => suggestedVoter(memberName ?? ""));
  const [customName, setCustomName] = useState("");
  const adding = selection === "+";
  const name = adding ? cleanName(customName) : selection;
  const duplicate = adding && names.some(n => nameKeyFor(n) === nameKeyFor(name));
  const mine = replies.find(r => r.name === selection);
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [forgotPin, setForgotPin] = useState(false);
  const resetPin = forgotPin || !!mine?.needsPin;
  const hasPin = (mine && !mine.needsPin) || store?.reservedNames?.includes(selection);
  const creatingPin = !hasPin || resetPin;
  function clearSecrets() {
    setPin("");
    setCode("");
    setConfirmation("");
    setForgotPin(false);
  }
  const [draftNote, setNote] = useState<string | null>(null);
  const [draftDates, setDates] = useState<string[] | null>();
  const [monthKey, setMonthKey] = useState<string | null>(null);
  const activeMonth = monthKey ?? mine?.dates[0]?.slice(0, 7) ?? partyMonths[0].key;
  const calendar = partyDates.filter(d => d.month.key === activeMonth);
  const fullMonth = calendar.length > 7;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const note = draftNote ?? mine?.note ?? "";
  // Undefined follows the server, null is a deliberately cleared draft, [] means unavailable.
  const dates = draftDates === undefined ? mine?.dates : draftDates;
  const { results, highest, leaders, unavailable } = summarizeParty(replies);
  const notes = replies.filter(r => r.note);

  function change() {
    setSaved("");
    setError("");
  }

  function discardDraft() {
    change();
    clearSecrets();
    setDates(undefined);
    setMonthKey(null);
    setNote(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!name) return setError("Select or enter your name.");
    if (duplicate) return;

    const deleting = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "delete";
    if (deleting && (!mine || resetPin || !window.confirm(
      "Delete the saved vote for " + name + "? Your dates and note will be removed from the poll. Keep your PIN to vote again."
    ))) return;
    if (creatingPin && pin !== confirmation) return setError("The two PINs don’t match.");
    setBusy(true);
    setError("");
    try {
      if (deleting) {
        await postCommunity({ type: "deletePartyVote", name, pin });
        discardDraft();
        setSaved("Vote deleted. Use the same PIN to vote again.");
      } else if (resetPin) {
        await postCommunity({ type: "resetPartyPin", name, pin, code });
        discardDraft();
        setSaved("PIN updated. Your saved dates and note are unchanged.");
      } else {
        if (!dates) return setError("Choose a date or mark both months unavailable.");
        await postCommunity({
          type: "partyDates", name, dates, note, pin, newName: adding ? "yes" : "no",
          unavailable: dates.length ? "no" : "yes",
        });
        discardDraft();
        setSelection(name);
        setCustomName("");
        setSaved("Your availability is saved.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="party" aria-labelledby="party-title" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-10 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">VVH Solutions · Dec 2026 – Jan 2027</p>
        <h2 id="party-title" className="mt-3 font-serif text-4xl font-semibold text-white sm:text-6xl">
          Our Year-End <span className="gold-gradient-text italic">Party</span>
        </h2>
        <p className="mt-3 text-sm text-zinc-300">When can you join us? Choose all the dates that work for you across both months.</p>
      </div>

      <button ref={prompt} data-visible={visible} type="button" aria-haspopup="dialog" onClick={() => poll.current?.showModal()}
        className="luxury-card party-prompt relative mx-auto flex w-full max-w-3xl cursor-pointer flex-col items-center gap-4 rounded-3xl px-6 pb-6 pt-8 transition sm:flex-row sm:gap-6 sm:text-left">
        <span aria-hidden="true" className="poll-sheen" />
        <span className="absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[#e8cb79]/50 bg-[#201d14] px-4 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3dfa3] sm:left-7 sm:translate-x-0">
          <span className="poll-dot" aria-hidden="true" />Voting open
        </span>
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-[#e8cb79]/25 bg-[#e8cb79]/10 text-[#f3dfa3]">
          <CalendarDays size={30} strokeWidth={1.5} />
        </span>
        <span className="flex-1">
          <span className="block text-lg font-medium text-white">Party date poll</span>
          <span className="mt-1 block text-sm text-zinc-300">
            {!store ? "Loading responses…" : replies.length ? `${replies.length} ${replies.length === 1 ? "response" : "responses"}` : "Be the first to vote"}
            {highest > 0 && (leaders.length === 1 ? " · Most popular date — " + leaders[0].label : " · " + leaders.length + " dates tied")}
          </span>
        </span>
        <span className="poll-action relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3e5ab] to-[#dab660] px-6 py-3 text-sm font-semibold text-[#221a09]">Open poll <ArrowRight size={16} /></span>
      </button>
      <dialog ref={poll} onClose={discardDraft} aria-labelledby="poll-heading"
        onClick={event => {
          const dialog = event.currentTarget;
          if (event.target !== dialog) return;
          const rect = dialog.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX >= rect.right ||
              event.clientY < rect.top || event.clientY >= rect.bottom) dialog.close();
        }}
        className="holiday-dialog m-auto max-h-[96dvh] w-[min(96vw,72rem)] max-w-none overflow-y-auto overscroll-contain scroll-pt-16 rounded-3xl border border-[#cfb576]/40 bg-[#0b1417] text-white backdrop:bg-black/80 backdrop:backdrop-blur-md">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-white/10 bg-[#0b1417] px-4 py-2 sm:px-6">
          <h2 id="poll-heading" className="font-serif text-2xl text-[#f3dfa3]">Year-End Party Poll</h2>
          <button type="button" aria-label="Close poll" onClick={() => poll.current?.close()}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/15"><X size={18} /></button>
        </div>
        <div className="grid items-start gap-4 p-2 sm:p-4 lg:grid-cols-2">
          <form className="luxury-card min-w-0 gold-hairline rounded-3xl bg-[radial-gradient(ellipse_at_top_left,#d4af3715,transparent_65%)] p-4" onSubmit={submit}>
            <fieldset disabled={busy} className="min-w-0">
              <legend className="mb-3 flex items-center gap-3 font-serif text-2xl font-semibold text-white">
                <CalendarDays size={21} className="text-[#e8cb79]" />Your availability
              </legend>
              <label className="mb-3 block text-sm text-white lg:grid lg:grid-cols-[7rem_1fr] lg:items-center lg:gap-3 lg:[&>select]:mt-0">Your name
                <select required className={field + " cursor-pointer [color-scheme:dark]"} value={selection}
                  onChange={event => {
                    discardDraft();
                    setSelection(event.target.value);
                    setCustomName("");
                  }}>
                  <option value="" disabled>Select your name</option>
                  <option value="+">My name isn’t listed — add my name</option>
                  {names.map(voter => (
                    <option key={voter} value={voter} className="bg-zinc-900">
                      {voter}{replies.some(r => r.name === voter) ? " · Voted" : ""}
                    </option>
                  ))}
                </select>
              </label>
              {adding && (
                <label className="mb-3 block text-sm text-white">Enter your name
                  <input required maxLength={40} autoComplete="name" placeholder="First and last name"
                    className={field} value={customName} aria-invalid={duplicate}
                    onChange={event => { change(); setCustomName(event.target.value); }} />
                  {duplicate && <span role="alert" className="mt-2 block text-sm text-amber-200">
                    This name is already listed. Select it above or add your surname.
                  </span>}
                </label>
              )}
              {resetPin ? (
                <p className="text-sm text-[#f3dfa3]">Only your PIN will change. Your saved dates and note will stay the same.</p>
              ) : (
                <>
                  <div role="group" aria-label="Month" className="mb-2 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-black/25 p-1">
                    {partyMonths.map(month => (
                      <button type="button" key={month.key} aria-pressed={month.key === activeMonth}
                        onClick={() => setMonthKey(month.key)}
                        className="cursor-pointer rounded-xl px-1 py-2 text-xs font-semibold text-zinc-400 hover:text-white aria-pressed:bg-[#e8cb79]/15 aria-pressed:text-[#f3dfa3] sm:text-sm">
                        {month.label}
                      </button>
                    ))}
                  </div>
                  <div className={fullMonth ? "grid grid-cols-7 gap-0.5 min-[375px]:gap-1" : "grid grid-cols-3 gap-2 sm:grid-cols-6"}>
                    {fullMonth && ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(day => (
                      <span key={day} aria-hidden className="pb-1 text-center font-mono text-xs text-zinc-400">{day}</span>
                    ))}
                    {calendar.map(({ id, day, weekday, month, column }) => {
                      const selected = dates?.includes(id) ?? false;
                      return (
                        <button type="button" key={id} aria-pressed={selected} aria-label={weekday + ", " + day + " " + month.label}
                          style={fullMonth ? { gridColumnStart: column } : undefined}
                          onClick={() => {
                            change();
                            const next = selected ? dates?.filter(d => d !== id) : [...(dates ?? []), id];
                            setDates(next?.length ? next : null);
                          }}
                          className={`relative cursor-pointer ${fullMonth ? "rounded-lg py-2 text-sm lg:py-1" : "rounded-xl py-2"} border border-white/10 bg-white/[0.025] text-zinc-300 transition-colors hover:border-[#d4af37]/70 aria-pressed:border-[#e7ca73] aria-pressed:bg-[#f3dfa3] aria-pressed:text-[#2b200b]`}>
                          {fullMonth ? day : <>
                          {selected && <Check size={14} className="absolute right-1 top-1 sm:hidden" />}
                          <span className="block font-mono text-[10px] uppercase tracking-widest">{weekday.slice(0, 3)}</span>
                          <span className="block font-serif text-3xl font-semibold leading-none">{day}</span>
                          </>}
                        </button>
                      );
                    })}
                  </div>
                  {!!dates?.length && (
                    <p className="mt-2 text-xs leading-5 text-[#f3dfa3]" aria-live="polite">
                      Selected · {partyDates.filter(d => dates.includes(d.id)).map(d => d.label).join(", ")}
                    </p>
                  )}
                  <label className="my-1 flex min-h-11 lg:min-h-9 cursor-pointer items-center gap-2 text-sm text-zinc-300">
                    <input type="checkbox" className="size-4 accent-[#e8cb79]" checked={dates?.length === 0}
                      onChange={e => { change(); setDates(e.target.checked ? [] : null); }} />
                    I’m unavailable in both months
                  </label>
                  <label className="block text-sm text-white lg:grid lg:grid-cols-[7rem_1fr] lg:items-center lg:gap-3 lg:[&>input]:mt-0">
                    <span>Note or date <span className="text-zinc-400">(optional)</span></span>
                    <input maxLength={160} placeholder="I can join after 6 pm" className={field}
                      value={note} onChange={e => { change(); setNote(e.target.value); }} />
                  </label>
                </>
              )}
              {store && resetPin && !store.pinRecoveryAvailable && <p role="alert" className="mt-4 text-sm text-amber-200">PIN recovery is unavailable. Please contact the organiser.</p>}
              {store && name && !duplicate && (
                <div className="mt-3 rounded-2xl border border-[#e8cb79]/20 bg-[#e8cb79]/5 p-3">
                  {resetPin && store.pinRecoveryAvailable && <label className="mb-4 block text-sm text-white">Private code for {name}
                    <input type="password" required autoComplete="off" placeholder="Code from the organiser"
                      className={field} value={code} onChange={e => { change(); setCode(e.target.value.trim()); }} />
                  </label>}
                  <div className={creatingPin ? "grid gap-3 sm:grid-cols-2" : ""}>
                    <label className="text-sm text-white">{resetPin ? "New voting PIN" : creatingPin ? "Create a voting PIN" : "Your voting PIN"}
                      <input type="password" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6}
                        autoComplete="off" placeholder="6 digits" className={field} value={pin}
                        onChange={e => { change(); setPin(e.target.value.replace(/[^0-9]/g, "")); }} />
                    </label>
                    {creatingPin && <label className="text-sm text-white">Confirm PIN
                      <input type="password" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6}
                        autoComplete="off" placeholder="Repeat PIN" className={field} value={confirmation}
                        onChange={e => { change(); setConfirmation(e.target.value.replace(/[^0-9]/g, "")); }} />
                    </label>}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#f3dfa3]">
                    {creatingPin ? "Choose a new PIN just for this poll. Keep it to update or delete your vote on any device."
                      : mine ? "Enter your PIN to update or delete your vote." : "Use your existing PIN to vote again."}
                  </p>
                  {!voters.includes(name) && <p className="mt-2 text-xs text-zinc-300">Keep your PIN safe. Added names have no PIN reset code.</p>}
                  {hasPin && voters.includes(name) && store?.pinRecoveryAvailable && <button type="button"
                    className="mt-2 cursor-pointer text-sm text-[#f3dfa3] underline underline-offset-4"
                    onClick={() => { discardDraft(); setForgotPin(!resetPin); }}>
                    {resetPin ? "Use existing PIN" : "Forgot PIN?"}
                  </button>}
                </div>
              )}
              <p className="mt-2 text-xs leading-5 text-zinc-400">Anyone with the link can see your name, dates and note.</p>
              <button disabled={!store || busy || duplicate || (resetPin && !store.pinRecoveryAvailable)} className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f3e5ab] to-[#dab660] py-3 text-sm font-semibold text-[#221a09] hover:brightness-105 disabled:opacity-60">
                <CircleCheck size={17} />{busy ? "Saving…" : resetPin ? "Reset PIN" : mine ? "Update vote" : "Save availability"}
              </button>
              {mine && !resetPin && (
                <button type="submit" value="delete"
                  className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-300/30 text-sm font-medium text-rose-200 transition hover:bg-rose-400/10">
                  <Trash2 size={16} /> Delete vote
                </button>
              )}
              {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
              <div role="status" className="mt-2 text-sm text-emerald-200 empty:hidden">{saved}</div>
            </fieldset>
          </form>

          <div className="luxury-card min-w-0 rounded-3xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-2xl font-semibold text-white">Team availability</h3>
              <span className="flex items-center gap-2 text-xs text-zinc-300"><Users size={15} />{replies.length} {replies.length === 1 ? "response" : "responses"}</span>
            </div>
            <div className="mt-5 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.055] px-5 py-4" aria-live="polite">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-emerald-200">
                <span className="size-1.5 rounded-full bg-emerald-300" />
                {leaders.length > 1 ? "Tied for most available" : highest ? "Most available" : "Date pending"}
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-white">
                {!store ? "Loading responses…" : highest ? leaders.map(d => d.label).join(" · ") : replies.length ? "No matching dates yet" : "Be the first to respond"}
              </p>
              {!!highest && <p className="mt-1 text-xs text-zinc-300">{highest} of {replies.length} available · Awaiting confirmation</p>}
            </div>
            {!highest && <p className="mt-5 text-sm leading-6 text-zinc-400">Dates will appear here as people respond, along with the names of everyone who can join.</p>}
            <ul className="mt-2 divide-y divide-white/[0.07]">
              {results.filter(d => d.people.length > 0).map(({ id, label, weekday, people }) => (
                <li key={id} className="py-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-white">{weekday} <span className="ml-1 text-zinc-400">{label}</span></span>
                    <span className="font-mono text-xs text-[#f3dfa3]">{people.length} / {replies.length}</span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#ba923c] to-[#f3e5ab] motion-safe:transition-[width]" style={{ width: (100 * people.length / (replies.length || 1)) + "%" }} />
                  </div>
                  {!!people.length && <p className="mt-2 text-xs text-zinc-300 [overflow-wrap:anywhere]">{people.join(" · ")}</p>}
                </li>
              ))}
            </ul>
            {!!unavailable.length && <p className="mt-2 text-sm text-zinc-400 [overflow-wrap:anywhere]">Unavailable · {unavailable.map(r => r.name).join(" · ")}</p>}
            {!!notes.length && <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
              <h4 className="text-sm font-semibold text-white">Team notes</h4>
              {notes.map(r => <p key={r.name} className="text-sm text-zinc-300 [overflow-wrap:anywhere]"><span className="text-[#f3dfa3]">{r.name}</span> · {r.note}</p>)}
            </div>}
          </div>
        </div>
      </dialog>
      <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-4 px-2">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-white">Party date report</h3>
          <p className="mt-1 text-sm text-zinc-400">Review saved responses, compare dates and export a PDF or CSV.</p>
        </div>
        <Link href="/party-report" className="inline-flex w-full items-center justify-center gap-2 rounded-full border sm:w-auto border-[#d4af37]/50 bg-[#d4af37]/10 px-5 py-3 text-sm font-semibold text-[#f3e5ab] hover:bg-[#d4af37]/20">
          <FileText size={17} /> View report
        </Link>
      </div>
    </section>
  );
}
