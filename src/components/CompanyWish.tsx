"use client";

import { roleForName } from "@/data/team";
import { useState, useEffect, useRef } from "react";
import { ArrowDown, MailOpen, Snowflake, X } from "lucide-react";
import { sound } from "@/lib/sound";

function Countdown2027() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const target = new Date("2027-01-01T00:00:00").getTime();
    const update = () => {
      const diff = Math.max(0, target - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!Object.values(timeLeft).some(Boolean)) return null;

  const units = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Minutes", value: timeLeft.mins },
    { label: "Seconds", value: timeLeft.secs },
  ];

  return (
    <div className="w-full text-center">
      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-400">Countdown to 2027</p>
      <div className="mx-auto grid w-full max-w-sm grid-cols-4 items-center divide-x divide-white/10 rounded-2xl border border-white/10 bg-black/40 py-3 backdrop-blur-md">
        {units.map((u) => (
          <div key={u.label} className="flex min-w-0 flex-col items-center">
            <span className="font-serif text-3xl font-semibold tracking-tight text-[#F3E5AB] sm:text-4xl">
              {String(u.value).padStart(2, "0")}
            </span>
            <span className="mt-0.5 font-mono text-[9px] uppercase tracking-wide text-zinc-400 sm:tracking-[0.2em]">
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Layered paper-cut firs along the bottom of the card.
function WinterScene() {
  return (
    <svg aria-hidden="true" viewBox="0 0 800 240" className="pointer-events-none absolute inset-x-0 bottom-0 w-full">
      <defs>
        <path id="fir" d="M0 0Q-5 24-17 34L-9 32Q-18 48-29 54L-16 51Q-24 68-40 76L-22 72Q-32 90-51 99Q-25 96-3 91L-3 107H3V91Q25 96 51 99Q32 90 22 72L40 76Q24 68 16 51L29 54Q18 48 9 32L17 34Q5 24 0 0Z" />
      </defs>
      <path fill="#396361" d="M0 140Q140 123 362 203Q590 238 800 106V240H0Z" />
      <path fill="#214545" d="M0 115Q130 212 442 207Q599 168 800 150V240H0Z" />
      {[0,1].map(side => (
        <g key={side} transform={side ? "translate(800 0) scale(-1 1)" : ""}>
          {[[51,1.6],[100,1.05],[126,0.76],[163,0.55],[196,0.7],[232,0.4],[265,0.27]].map(([x,k],i) => (
            <use key={x} href="#fir" transform={`translate(${x} ${188+x/8-k*96+side*8}) scale(${k})`}
              fill={i%2 ? "#143636" : "#0d292b"} stroke="#c8b176" strokeWidth=".75" />
          ))}
        </g>
      ))}
      <path d="M0 165Q168 198 350 223T800 163V240H0Z" fill="#071e21" stroke="#c8b176" />
    </svg>
  );
}

export function CompanyWish({ memberName }: { memberName: string }) {
  const wish = useRef<HTMLDialogElement>(null);
  return (
    <section id="act-1" className="mx-auto flex min-h-[88svh] max-w-5xl flex-col items-center justify-center gap-7 px-4 py-10">
      <h1 className="sr-only">Season’s greetings from VVH Solutions</h1>
      <button type="button" aria-haspopup="dialog" onClick={() => {
        wish.current?.showModal();
        sound.playSnowChime();
      }} className="winter-card group relative isolate w-full max-w-[46rem] cursor-pointer overflow-hidden rounded-3xl border border-[#cfb576]/60 px-7 pt-12 pb-20 text-center shadow-2xl transition-colors hover:border-[#ffdf95] sm:pt-14 sm:pb-28">
        <WinterScene />
        <span className="relative block">
          <Snowflake className="mx-auto mb-4 text-[#f0d18e]" size={36} strokeWidth={1.2} />
          <span className="block font-mono text-[10px] uppercase tracking-[0.28em] text-[#f0d18e]">VVH Solutions</span>
          <span className="mt-4 block font-serif text-[clamp(2.8rem,7vw,5rem)] leading-[0.96] text-[#fff7e1]">Season’s <i className="text-[#f4d594]">Greetings</i></span>
          <span className="mx-auto mt-5 block max-w-[78%] text-base text-white [overflow-wrap:anywhere]">For {memberName}</span>
          <span className="mt-1 block text-xs text-emerald-100/75">{roleForName(memberName)}</span>
          <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#fff0bf] to-[#ddb565] px-6 py-3 text-sm font-semibold text-[#30240d] transition group-hover:brightness-110">
            <MailOpen size={17} /> Open your card
          </span>
        </span>
      </button>
      <Countdown2027 />
      <a href="#party" className="inline-flex items-center gap-2 text-sm text-[#ead195] hover:text-white">Pick a party date <ArrowDown size={15} /></a>

      <dialog ref={wish} aria-labelledby="company-message"
        onClick={event => { if (event.target === event.currentTarget) wish.current?.close(); }}
        className="holiday-dialog m-auto max-h-[92dvh] w-[min(94vw,60rem)] max-w-none overflow-y-auto overscroll-contain rounded-3xl border border-[#cfb576]/60 bg-[#092425] text-center text-white backdrop:bg-black/80 backdrop:backdrop-blur-md">
        <article className="winter-card relative isolate px-7 pt-14 pb-16 sm:px-16 sm:pt-16 sm:pb-24">
          <button type="button" aria-label="Close card" onClick={() => wish.current?.close()}
            className="absolute top-4 right-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-white/20 bg-black/20 text-[#f4d594] hover:bg-white/10"><X size={18} /></button>
          <Snowflake size={32} strokeWidth={1.2} className="mx-auto mb-5 text-[#f0d18e]" />
          <h2 id="company-message" className="font-serif text-[clamp(2.3rem,6vw,4.6rem)] leading-[1.03] text-[#fff7e1]">
            Merry Christmas<br /><i className="text-[#f4d594]">&amp; Happy New Year 2027</i>
          </h2>
          <div className="mx-auto mt-7 max-w-lg space-y-4 text-sm leading-7 text-[#e0eae6] sm:text-base sm:leading-8">
            <p className="font-serif text-2xl text-[#f4d594] [overflow-wrap:anywhere]">Dear {memberName},</p>
            <p>Thank you for the ideas you shared, the problems you solved and the times you made a teammate’s day easier. You helped make 2026 a special year at VVH Solutions.</p>
            <p>May Christmas bring you quiet mornings and long laughs with the people you love. We wish you good health, new adventures and work you’ll be proud of in 2027.</p>
            <p className="font-serif text-2xl italic text-[#f4d594]">With warm wishes,<br />VVH Solutions</p>
          </div>
        </article>
      </dialog>
    </section>
  );
}
