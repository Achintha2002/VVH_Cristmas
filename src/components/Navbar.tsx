"use client";

import { roleForName } from "@/data/team";
import Image from "next/image";
import { useRef } from "react";
import { chapters } from "@/data/chapters";
import { Menu, X, Sparkles, Volume2, VolumeX } from "lucide-react";
import confetti from "canvas-confetti";
import { sound } from "@/lib/sound";

interface NavbarProps {
  muted: boolean;
  onToggleMute: () => void;
  memberName: string | null;
}

export function Navbar({ muted, onToggleMute, memberName }: NavbarProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const triggerCelebration = () => {
    sound.playSnowChime();
    confetti({
      particleCount: 55,
      spread: 75,
      origin: { y: 0.15 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF", "#94A3B8"],
    });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#08090C]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 xl:py-3">
        <a href="#act-1" className="flex items-center gap-3 group">
          <div className="relative h-10 w-32 sm:w-44 xl:w-36 overflow-hidden">
            <Image
              src="/vvh-logo.png"
              alt="VVH Solutions"
              fill
              className="object-contain object-left mix-blend-screen brightness-110 contrast-125 transition-opacity duration-300 group-hover:opacity-90 [mask-image:radial-gradient(ellipse_92%_85%_at_50%_50%,black_65%,transparent_100%)]"
              priority
            />
          </div>
          {memberName && (
            <span className="hidden max-w-36 border-l border-[#D4AF37]/30 pl-3 md:block">
              <span className="block truncate text-xs font-semibold text-[#F3E5AB]">{memberName}</span>
              <span className="block text-[10px] leading-tight text-zinc-300">{roleForName(memberName)}</span>
            </span>
          )}
        </a>

        <nav className="hidden xl:flex items-center gap-2.5 whitespace-nowrap text-xs font-medium tracking-wide text-zinc-400">
          <a href="#act-1" className="transition hover:text-[#F3E5AB]">
            Invitation
          </a>
          <a href="#party" className="text-[#F3E5AB] hover:text-white">Party date</a>
          <a href="#cards" className="text-[#F3E5AB] hover:text-white">Cards</a>
          <a href="#act-2" className="transition hover:text-[#F3E5AB]">
            2026 Review
          </a>
          <a href="#act-3" className="transition hover:text-[#F3E5AB]">
            Snow-Globe
          </a>
          <a href="#team-tree" className="transition hover:text-[#F3E5AB]">
            Team Tree
          </a>
          <a href="#awards" className="transition hover:text-[#F3E5AB]">
            Honors
          </a>
          <a href="#virtual-gift" className="transition hover:text-[#F3E5AB]">
            Virtual Gift
          </a>
          <a href="#act-4" className="transition hover:text-[#F3E5AB]">
            Challenge
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <a href="#party" className="hidden text-xs text-[#F3E5AB] sm:block xl:hidden">Party date</a>
          <a href="#cards" className="hidden text-xs text-[#F3E5AB] sm:block xl:hidden">Cards</a>
          <button
            type="button"
            aria-label="Celebrate"
            onClick={triggerCelebration}
            className="inline-flex size-11 items-center justify-center gap-1.5 rounded-full sm:w-auto sm:px-3 xl:h-9 border border-[#D4AF37]/35 bg-[#D4AF37]/10 py-1.5 text-xs font-medium text-[#F3E5AB] transition hover:bg-[#D4AF37]/20 active:scale-95 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">Celebrate</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="flex size-11 xl:size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/25 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button type="button" aria-label="Open menu" aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
            className="grid size-11 place-items-center rounded-full border border-white/15 text-[#F3E5AB] xl:hidden">
            <Menu size={20} />
          </button>
        </div>
      </div>
      <dialog ref={menu} aria-label="Christmas menu"
        onClick={event => { if (event.target === event.currentTarget) menu.current?.close(); }}
        className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] max-w-none overflow-y-auto overscroll-contain rounded-3xl border border-[#d4af37]/35 bg-[#101319] text-white shadow-2xl backdrop:bg-black/75">
        <div className="px-4 pb-4">
          <div className="sticky top-0 z-10 mb-3 flex items-center justify-between gap-3 border-b border-white/10 bg-[#101319] pt-3 pb-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-2xl text-[#f3e5ab]">{memberName}</p>
              <p className="text-xs text-zinc-300">{memberName && roleForName(memberName)}</p>
            </div>
            <button type="button" aria-label="Close menu" onClick={() => menu.current?.close()}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15"><X size={18} /></button>
          </div>
          <nav aria-label="Sections" className="grid gap-1.5 min-[480px]:grid-cols-2">
            {chapters.map(([id, label], i) => (
              <a key={id} href={`#${id}`} onClick={() => menu.current?.close()}
                className="flex min-h-11 items-center gap-3 rounded-xl bg-white/[0.035] px-4 text-sm active:bg-white/10">
                <span className="font-mono text-xs text-[#d4af37]">{String(i + 1).padStart(2, "0")}</span>{label}
              </a>
            ))}
          </nav>
        </div>
      </dialog>
    </header>
  );
}
