"use client";

import { roleForName } from "@/data/team";
import Image from "next/image";
import { useRef, useState } from "react";
import { chapters } from "@/data/chapters";
import { Menu, X, Sparkles, Volume2, VolumeX, ChevronDown, Mail, CalendarDays, Images, ChartNoAxesColumn, Snowflake, TreePine, Trophy, Star, Camera, Gamepad2 } from "lucide-react";
import { createPortal } from "react-dom";
import { Celebration } from "./Celebration";
import { sound } from "@/lib/sound";

const icons = [Mail, CalendarDays, Images, ChartNoAxesColumn, Snowflake, TreePine, Trophy, Star, Camera, Gamepad2];
const primary = ["Company wish", "Party date", "Cards", "2026 review", "Snow globe", "Team tree"];

interface NavbarProps {
  active: number;
  muted: boolean;
  onToggleMute: () => void;
  memberName: string | null;
}

export function Navbar({ active, muted, onToggleMute, memberName }: NavbarProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const [celebration, setCelebration] = useState(0);
  const triggerCelebration = () => {
    setCelebration(current => current + 1);
    sound.playSnowChime();
  };

  return (
    <header className="sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-1 rounded-full border border-[#ecd69c]/20 bg-[#0b1417]/90 py-1.5 pr-2 pl-3 shadow-[inset_0_1px_0_#ffffff0d,0_12px_40px_#0005] backdrop-blur-2xl sm:gap-3 sm:py-2 sm:pr-3 sm:pl-5">
        <a href="#act-1" className="group flex min-w-0 items-center gap-3">
          <div className="relative h-10 w-[min(38vw,9rem)] shrink-0 overflow-hidden">
            <Image
              src="/vvh-logo.png"
              alt="VVH Solutions"
              fill
              className="object-contain object-left mix-blend-screen brightness-110 contrast-125 transition-opacity duration-300 group-hover:opacity-90 [mask-image:radial-gradient(ellipse_92%_85%_at_50%_50%,black_65%,transparent_100%)]"
              priority
            />
          </div>
          {memberName && (
            <span className="hidden min-w-0 max-w-36 border-l border-[#D4AF37]/30 pl-3 min-[860px]:block">
              <span className="block truncate text-xs font-semibold text-[#F3E5AB]">{memberName}</span>
              <span className="block truncate text-[10px] leading-tight text-zinc-300">{roleForName(memberName)}</span>
            </span>
          )}
        </a>

        <nav aria-label="Main" className="hidden items-center gap-0.5 whitespace-nowrap text-xs font-medium sm:flex">
          {primary.map((label, index) => (
            <a key={label} href={`#${chapters[index][0]}`} aria-current={active === index ? "location" : undefined}
              className={`${index > 2 ? "hidden xl:inline-flex" : "inline-flex"} items-center rounded-full border border-transparent px-3 py-2.5 text-zinc-300 transition hover:bg-white/5 hover:text-white aria-[current]:border-[#e2c478]/25 aria-[current]:bg-[#e2c478]/10 aria-[current]:text-[#ffe6a6]`}>
              {label}
              {chapters[index][0] === "party" && <span aria-hidden="true" className="poll-dot ml-2" />}
            </a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label="Celebrate"
            onClick={triggerCelebration}
            className="inline-flex size-11 items-center justify-center gap-1.5 rounded-full lg:w-auto lg:px-4 bg-gradient-to-br from-[#fff0bf] to-[#dcb160] text-xs font-semibold text-[#322508] transition hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Sparkles className="size-4" />
            <span className="hidden lg:inline">Celebrate</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/25 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button type="button" aria-label="Open menu" title="Explore all sections" aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
            className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-full border border-white/15 text-xs text-[#F3E5AB] hover:bg-white/10 xl:px-4">
            <Menu className="xl:hidden" size={20} />
            <span className="hidden xl:inline">{active >= primary.length ? chapters[active][1] : "Explore"}</span>
            <ChevronDown className="hidden xl:block" size={14} />
          </button>
        </div>
      </div>
      {celebration > 0 && createPortal(
        <Celebration key={celebration} memberName={memberName} onFinish={() => setCelebration(0)} />,
        document.body
      )}
      <dialog ref={menu} aria-label="Christmas menu"
        onClick={event => { if (event.target === event.currentTarget) menu.current?.close(); }}
        className="holiday-dialog m-auto max-h-[90dvh] w-[min(92vw,34rem)] max-w-none overflow-y-auto overscroll-contain rounded-3xl border border-[#d4af37]/35 bg-[#0b171a] text-white shadow-2xl backdrop:bg-black/75">
        <div className="px-4 pb-4">
          <div className="sticky top-0 z-10 mb-3 flex items-center justify-between gap-3 border-b border-white/10 bg-[#0b171a] pt-3 pb-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-2xl text-[#f3e5ab]">{memberName}</p>
              <p className="text-xs text-zinc-300">{memberName && roleForName(memberName)}</p>
            </div>
            <button type="button" aria-label="Close menu" onClick={() => menu.current?.close()}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15"><X size={18} /></button>
          </div>
          <nav aria-label="Sections" className="grid gap-1.5 min-[480px]:grid-cols-2">
            {chapters.map(([id, label], i) => {
              const Icon = icons[i];
              return (
                <a key={id} href={`#${id}`} aria-current={active === i ? "location" : undefined} onClick={() => menu.current?.close()}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-transparent bg-white/[0.035] px-4 text-sm hover:bg-white/10 aria-[current]:border-[#e2c478]/30 aria-[current]:bg-[#e2c478]/10 aria-[current]:text-[#ffe6a6]">
                  <Icon size={17} className="text-[#e7ca87]" />{label}
                  {id === "party" && <span aria-hidden="true" className="poll-dot ml-auto" />}
                </a>
              );
            })}
          </nav>
        </div>
      </dialog>
    </header>
  );
}
