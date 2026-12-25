"use client";

import { roleForName } from "@/data/team";
import Image from "next/image";
import { Sparkles, Volume2, VolumeX } from "lucide-react";
import confetti from "canvas-confetti";
import { sound } from "@/lib/sound";

interface NavbarProps {
  muted: boolean;
  onToggleMute: () => void;
  memberName: string | null;
}

export function Navbar({ muted, onToggleMute, memberName }: NavbarProps) {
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
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <a href="#act-1" className="flex items-center gap-3 group">
          <div className="relative h-8 w-24 min-[400px]:w-32 sm:h-9 sm:w-44 overflow-hidden">
            <Image
              src="/vvh-logo.png"
              alt="VVH Solutions"
              fill
              className="object-contain object-left mix-blend-screen brightness-110 contrast-125 transition-opacity duration-300 group-hover:opacity-90 [mask-image:radial-gradient(ellipse_92%_85%_at_50%_50%,black_65%,transparent_100%)]"
              priority
            />
          </div>
          {memberName && (
            <span className="hidden max-w-40 border-l border-[#D4AF37]/30 pl-3 md:block">
              <span className="block truncate text-xs font-semibold text-[#F3E5AB]">{memberName}</span>
              <span className="block text-[10px] leading-tight text-zinc-300">{roleForName(memberName)}</span>
            </span>
          )}
        </a>

        <nav className="hidden xl:flex items-center gap-3 whitespace-nowrap text-xs font-medium tracking-wide text-zinc-400">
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

        <div className="flex items-center gap-2.5">
          <a href="#party" className="text-xs text-[#F3E5AB] xl:hidden">Party date</a>
          <a href="#cards" className="text-xs text-[#F3E5AB] xl:hidden">Cards</a>
          <button
            type="button"
            onClick={triggerCelebration}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-medium text-[#F3E5AB] transition hover:bg-[#D4AF37]/20 active:scale-95 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">Celebrate</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/25 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
