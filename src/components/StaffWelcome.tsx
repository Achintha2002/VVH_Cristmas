"use client";

import { roleForName } from "@/data/team";
import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Snowflake } from "lucide-react";
import Image from "next/image";
import { sound } from "@/lib/sound";
import { SnowOverlay } from "./SnowOverlay";

const VisitorName = createContext<string | null>(null);

export function useVisitorName() {
  const member = useContext(VisitorName);
  if (!member) throw new Error("Visitor name required");
  return member;
}

function Santa({ reduced }: { reduced: boolean }) {
  return (
    <motion.svg viewBox="0 0 420 360" aria-hidden="true"
      className="mx-auto w-[min(88vw,48svh,530px)] drop-shadow-2xl"
      initial={reduced ? false : { y: "65%", scale: 0.15, rotate: -18, opacity: 0 }}
      animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 110, damping: 13 }}>
      <defs>
        <linearGradient id="velvet" x2="0.85" y2="1">
          <stop stopColor="#ff6154" /><stop offset=".5" stopColor="#da2439" /><stop offset="1" stopColor="#80152b" />
        </linearGradient>
        <linearGradient id="fur" x2=".3" y2="1">
          <stop stopColor="white" /><stop offset=".65" stopColor="#fff5de" /><stop offset="1" stopColor="#ddd1c4" />
        </linearGradient>
        <radialGradient id="cheek"><stop stopColor="#fc7768"/><stop offset="1" stopColor="#fc7768" stopOpacity="0"/></radialGradient>
      </defs>
      <circle cx="200" cy="180" r="159" fill="#153638" stroke="#d7b56a" strokeWidth="2" />
      <circle cx="200" cy="180" r="151" fill="none" stroke="#f9e6ac" strokeDasharray="1 9" strokeWidth="3" />
      <motion.g style={{ transformOrigin: "275px 263px" }}
        animate={reduced ? {} : { rotate: [12,-10,16,-10,16,-8,4] }}
        transition={{ delay: 0.48, duration: 2.25 }}>
        <path d="M266 275Q332 278 351 195" stroke="url(#velvet)" strokeWidth="65" fill="none" />
        <path fill="#b91930" d="M325 190Q320 167 307 149C295 128 319 122 330 143L337 117C344 80 398 96 387 134L369 196Z"/>
        <rect x="314" y="175" width="73" height="31" rx="15" fill="url(#fur)" transform="rotate(15 350 190)" />
      </motion.g>
      <path d="M67 289Q81 214 185 212Q298 202 321 289Q209 398 67 289" fill="url(#velvet)" />
      <path d="M92 284Q203 328 298 284L296 307Q200 365 95 307Z" fill="#301d2a" />
      <rect x="171" y="298" width="48" height="33" rx="5" fill="#ffcd56" />
      <rect x="179" y="305" width="32" height="19" rx="2" fill="#301d2a" />
      <path d="M100 143C72 159 76 201 99 211Q92 244 130 254Q138 280 164 274Q196 312 225 274Q257 279 265 250Q299 244 293 209C320 183 307 150 284 140Z" fill="url(#fur)" />
      <ellipse cx="195" cy="162" rx="90" ry="70" fill="#ffc199" />
      <path d="M98 139Q75 10 220 24Q289 25 296 129Z" fill="url(#velvet)" />
      <path d="M212 25Q70 -1 54 112L120 87Q144 41 212 25" fill="url(#velvet)" />
      <circle cx="55" cy="108" r="26" fill="url(#fur)" />
      <path d="M99 130Q193 93 290 128" stroke="url(#fur)" strokeWidth="39" fill="none" strokeLinecap="round" />
      {[147,243].map(x => <g key={x}>
        <ellipse cx={x} cy="184" rx="32" ry="21" fill="url(#cheek)" />
        <path d={`M${x-13} 148q13 -11 26 -3`} stroke="white" strokeWidth="9" strokeLinecap="round" fill="none" />
        <path d={`M${x-9} 166q9 -15 18 0`} stroke="#422132" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx={x} cy="168" r="24" fill="none" stroke="#a56831" strokeWidth="3" />
      </g>)}
      <path d="M171 166Q195 153 219 166" fill="none" stroke="#a56831" strokeWidth="3" />
      <ellipse cx="195" cy="215" rx="26" ry="24" fill="#681d32"/>
      <ellipse cx="195" cy="229" rx="16" ry="8" fill="#ff8080"/>
      <path d="M195 186C138 164 150 209 110 200Q146 249 195 210Q243 249 280 200C240 209 252 164 195 186" fill="white" />
      <ellipse cx="195" cy="183" rx="22" ry="15" fill="#f37a60" />
      <ellipse cx="189" cy="178" rx="8" ry="4" fill="#ffd0ab" />
      <g transform="rotate(-12 78 262)">
        <rect x="20" y="244" width="110" height="88" rx="7" fill="#147660" />
        <rect x="14" y="237" width="122" height="24" rx="5" fill="#32ac89" />
        <path d="M75 239Q18 232 40 209Q57 196 75 239Q94 196 111 209Q132 232 75 239" stroke="#ffdb74" strokeWidth="9" fill="none" />
        <path d="M75 237V332" stroke="#ffdb74" strokeWidth="18"/>
      </g>
    </motion.svg>
  );
}

const visitorKey = "vvh-2026.visitor";
const viewKey = "vvh-2026.view";

function saveView() {
  const section = Array.from(document.querySelectorAll("main > section[id]"))
    .findLast(el => el.getBoundingClientRect().top <= innerHeight * 0.42);
  const dialog = document.querySelector<HTMLDialogElement>("main section dialog[open]");
  try {
    sessionStorage.setItem(viewKey, JSON.stringify({
      path: location.pathname,
      top: window.scrollY,
      section: section?.id,
      offset: section?.getBoundingClientRect().top,
      dialogSection: dialog?.closest("section")?.id,
      dialogTop: dialog?.scrollTop,
    }));
  } catch {
    // Storage may be disabled in this browser.
  }
}

function restoreView() {
  try {
    const view = JSON.parse(sessionStorage.getItem(viewKey) ?? "null");
    sessionStorage.removeItem(viewKey);
    if (view?.path === location.pathname && Number.isFinite(view.top)) {
      const dialog = document.getElementById(view.dialogSection)?.querySelector("dialog");
      if (dialog && !dialog.open) {
        dialog.showModal();
        dialog.scrollTop = view.dialogTop ?? 0;
      }
      const section = document.getElementById(view.section);
      const align = () => {
        const top = section && Number.isFinite(view.offset)
          ? window.scrollY + section.getBoundingClientRect().top - view.offset
          : view.top;
        window.scrollTo({ top, behavior: "instant" });
      };
      align();
      // Recheck after the initial layout and browser scroll restoration.
      let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(align); });
      return () => cancelAnimationFrame(frame);
    }
  } catch {
    // Fall back to the current section if the saved view is unavailable.
  }
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
}

export function StaffWelcome({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [name, setName] = useState("");
  const [member, setMember] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [stage, setStage] = useState<"checking" | "welcome" | "entered" | "resumed">("checking");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        const saved = sessionStorage.getItem(visitorKey);
        if (navigation?.type === "reload" && saved && saved.length <= 32 && /\p{L}/u.test(saved)) {
          setMember(saved);
          setStage("resumed");
          return;
        }
        sessionStorage.removeItem(visitorKey);
        sessionStorage.removeItem(viewKey);
      } catch {
        // Visitors can still enter normally without session storage.
      }
      setStage("welcome");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useLayoutEffect(() => {
    if (stage !== "entered" && stage !== "resumed") return;
    const cancel = stage === "resumed" ? restoreView() : undefined;
    window.addEventListener("pagehide", saveView);
    return () => {
      cancel?.();
      window.removeEventListener("pagehide", saveView);
    };
  }, [stage]);

  function enterSite() {
    if (!member) return;
    if (location.pathname === "/" && location.hash) {
      window.history.replaceState(null, "", location.pathname + location.search);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    try {
      sessionStorage.removeItem(viewKey);
      sessionStorage.setItem(visitorKey, member);
    } catch {
      // Keep the visitor in memory for this page.
    }
    setStage("entered");
  }

  function join(event: React.FormEvent) {
    event.preventDefault();
    const clean = name.normalize("NFC").trim().replace(/\s+/g, " ");
    if (!/\p{L}/u.test(clean)) return setError("Please enter your name.");
    setMember(clean);
    sound.playSnowChime();
  }

  if (stage === "checking") return <main aria-busy="true" className="min-h-dvh bg-[#05090f]" />;
  if (member && (stage === "entered" || stage === "resumed")) return <VisitorName.Provider value={member}>{children}</VisitorName.Provider>;

  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_44%,#194443_0%,#0a1a21_48%,#05090f_85%)] px-4 py-5 text-center">
      <SnowOverlay intense={!!member} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {[0,1].map(layer => (
          <svg key={layer} viewBox="0 0 1440 290" preserveAspectRatio="none" className="absolute bottom-0 h-[26vh] w-full" fill={layer ? "#040d14" : "#0c262c"}>
            {Array.from({ length: 46 }, (_, i) => {
              const x = i * 33 + layer * 12;
              const h = (70 + (i * 73 + layer * 27) % 120 + Math.abs(720-x) / 9) * (layer ? 0.7 : 1);
              return <path key={i} transform={`translate(${x} 290) scale(1 ${h/200})`} d="M-43 0L-16 -56H-32L-10 -112H-21L0 -200L21 -112H10L32 -56H16L43 0Z" />;
            })}
          </svg>
        ))}
      </div>
      {member ? (
        <div role="status" className="relative w-full min-w-0 max-w-4xl">
          {!reduced && Array.from({length: 22}, (_, i) => (
            <motion.span key={i} aria-hidden className="absolute left-1/2 top-[40%] text-2xl text-[#f9da84]"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ x: Math.cos(i*2.4)*38+"vmin", y: Math.sin(i*2.4)*37+"vmin", opacity: [0,1,0], scale: [0,1.2,0.3] }}
              transition={{ duration: 1.35, delay: 0.25 + (i%5)*0.09, repeat: 1 }}>✦</motion.span>
          ))}
          <Santa reduced={!!reduced} />
          <motion.h1 initial={reduced ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.48 }} className="font-serif text-[clamp(1.7rem,7vw,2.5rem)] font-semibold leading-tight text-white [overflow-wrap:anywhere] sm:text-[clamp(2rem,7svh,3.75rem)]">
            Merry Christmas, <span className="italic text-[#f3dfa3]">{member}!</span>
          </motion.h1>
          <motion.p initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.4 }}
            className="mt-4 inline-flex rounded-full border border-[#e7c577]/40 bg-black/25 px-5 py-2 text-sm tracking-wide text-[#f3dfa3]">
            {roleForName(member)}
          </motion.p>
          <button type="button" autoFocus onClick={enterSite}
            onKeyDown={event => { if (event.key === "Enter" && event.repeat) event.preventDefault(); }}
            className="relative mx-auto mt-5 flex cursor-pointer items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#f3dfa3] to-[#d9ac52] px-8 py-3 text-sm font-semibold text-[#241907] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3dfa3]">
            Enter site <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <form onSubmit={join} className="relative z-40 w-full max-w-[490px] rounded-[2rem] border border-[#dfbf79]/40 bg-[#080f15]/80 px-5 py-7 shadow-2xl min-[375px]:px-7 min-[375px]:py-10 backdrop-blur-lg sm:px-14 sm:py-14">
          <Image src="/vvh-logo.png" alt="VVH Solutions" width={196} height={48} priority className="mx-auto h-12 w-48 object-contain mix-blend-screen [mask-image:radial-gradient(ellipse_80%_85%_at_50%_50%,black_55%,transparent_80%)]" />
          <div aria-hidden className="mx-auto my-5 sm:my-7 flex items-center justify-center gap-4 text-[#e7c577]">
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#dfbf79]/60" /><Snowflake size={21} />
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#dfbf79]/60" />
          </div>
          <h1 className="font-serif text-[clamp(2.5rem,12vw,3rem)] font-semibold leading-none text-white sm:text-6xl">Welcome to<br /><span className="italic text-[#f3dfa3]">Christmas</span></h1>
          <label htmlFor="staff-name" className="mt-6 block text-sm font-medium text-zinc-100">What’s your name?</label>
          <input id="staff-name" autoComplete="name" maxLength={32} required
            value={name} onChange={e => { setName(e.target.value); setError(""); }}
            aria-describedby="staff-notice" placeholder="Your first and last name"
            className="mt-3 w-full rounded-xl border border-white/20 bg-black/30 px-4 py-3.5 text-center text-base text-white outline-none placeholder:text-zinc-500 focus:border-[#f3dfa3]" />
          <p id="staff-notice" className="mx-auto mt-3 max-w-72 text-xs leading-5 text-zinc-400">We’ll use your name for your greeting and to fill in forms. It won’t be added to the staff directory.</p>
          {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
          <button disabled={!name.trim()} className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#f3dfa3] to-[#d9ac52] py-3.5 text-sm font-semibold text-[#241907] hover:brightness-110 disabled:cursor-default disabled:opacity-60">
            Continue <ArrowRight size={17} />
          </button>
        </form>
      )}
    </main>
  );
}
