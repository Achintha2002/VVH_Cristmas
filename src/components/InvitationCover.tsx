"use client";

import { roleForName } from "@/data/team";
import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Calendar, Compass, CheckCircle2, ArrowDown, Sparkles } from "lucide-react";
import { useCommunity, postCommunity } from "./Community";
import { sound } from "@/lib/sound";

interface InvitationCoverProps {
  memberName: string | null;
}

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

  const units = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Minutes", value: timeLeft.mins },
    { label: "Seconds", value: timeLeft.secs },
  ];

  return (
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
  );
}

export function InvitationCover({ memberName }: InvitationCoverProps) {
  const [rsvpChoice, setRsvpChoice] = useState<string | null>(null);
  const rsvpCount = useCommunity()?.rsvps.length ?? 0;

  const handleRsvp = async (choice: string) => {
    setRsvpChoice(choice);
    sound.playCatchGift();
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.7 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
    });
    try {
      await postCommunity({ type: "rsvp", name: memberName || `Team Member #${rsvpCount + 1}`, choice });
    } catch {
      setRsvpChoice(null);
    }
  };

  return (
    <section
      id="act-1"
      className="relative mx-auto flex min-h-[88svh] max-w-6xl flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-12"
    >
      <motion.div
        key="card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="luxury-card gold-hairline relative w-full max-w-4xl overflow-hidden rounded-3xl px-5 py-8 sm:p-8 lg:p-14"
      >
        <div className="pointer-events-none absolute inset-2.5 sm:inset-4 rounded-2xl border border-[#D4AF37]/15" />

        <div className="relative z-10 text-center">
          <div className="relative mx-auto mb-4 h-12 w-48 sm:h-14 sm:w-64">
            <Image
              src="/vvh-logo.png"
              alt="VVH Solutions"
              fill
              className="object-contain mix-blend-screen brightness-110 contrast-125 [mask-image:radial-gradient(ellipse_90%_82%_at_50%_50%,black_62%,transparent_100%)]"
              priority
            />
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.3em] text-[#D4AF37]">
            Christmas 2026 &amp; New Year 2027
          </p>

          <h1 className="mt-3 font-serif text-[clamp(1.7rem,8.5vw,2.75rem)] leading-tight font-semibold tracking-tight text-white sm:text-6xl">
            Merry Christmas &amp;{" "}
            <span className="gold-gradient-text italic block sm:inline">
              Happy New Year 2027
            </span>
          </h1>
          {memberName && (
            <p className="mt-4 text-sm font-medium text-[#f3dfa3] [overflow-wrap:anywhere]">
              {memberName} · {roleForName(memberName)}
            </p>
          )}

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {memberName ? (
              <>
                Dear <strong className="font-medium text-[#F3E5AB] [overflow-wrap:anywhere]">{memberName}</strong>, thank
                you for your craft, dedication, and brilliance throughout 2026 at VVH Solutions.
              </>
            ) : (
              <>
                To the engineers, designers, and visionaries of{" "}
                <strong className="font-medium text-white">VVH Solutions</strong> — thank you
                for an extraordinary 2026. Here is to building the remarkable in 2027.
              </>
            )}
          </p>

          <div className="my-6 sm:my-9">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
              Time Remaining Until 2027
            </p>
            <Countdown2027 />
          </div>

          {/* Clean Architectural Info Grid */}
          <div className="mt-6 grid gap-3 text-left md:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 lg:p-5">
              <div className="mb-2.5 flex items-center gap-2 text-[#D4AF37]">
                <Calendar className="h-4 w-4" />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                  Occasion
                </span>
              </div>
              <p className="text-sm font-medium text-white">Dec 25 — Jan 1, 2027</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Year-end retrospective, team honors, and New Year toast.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 lg:p-5">
              <div className="mb-2.5 flex items-center gap-2 text-[#D4AF37]">
                <Compass className="h-4 w-4" />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                  Attire &amp; Mood
                </span>
              </div>
              <p className="text-sm font-medium text-white">Evening Smart Casual</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Black, champagne gold, or your finest holiday comfort.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 lg:p-5">
              <div className="mb-2.5 flex items-center gap-2 text-[#D4AF37]">
                <Sparkles className="h-4 w-4" />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                  Confirmation
                </span>
              </div>
              {rsvpChoice ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#F3E5AB]">
                    <CheckCircle2 className="h-4 w-4 text-[#D4AF37]" />
                    <span>Confirmed: {rsvpChoice}</span>
                  </div>
                  {rsvpCount > 0 && (
                    <p className="font-mono text-[10px] text-zinc-500">
                      {rsvpCount} team {rsvpCount === 1 ? "member" : "members"} confirmed
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {["Attending", "Joining Remotely"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleRsvp(opt)}
                      className="rounded-full border border-white/15 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#D4AF37]/60 hover:text-[#F3E5AB] cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <a
              href="#party"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-2.5 text-xs font-medium tracking-wide text-zinc-200 transition hover:border-[#D4AF37]/50 hover:text-[#F3E5AB]"
            >
              <span>Pick a year-end party date</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </motion.div>

    </section>
  );
}
