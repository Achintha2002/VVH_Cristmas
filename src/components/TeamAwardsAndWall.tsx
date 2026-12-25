"use client";

import { roleForName } from "@/data/team";
import { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Award, Send, Coffee, Flame, Compass, ShieldCheck } from "lucide-react";
import { useCommunity, postCommunity } from "./Community";
import { sound } from "@/lib/sound";

const TEAM_AWARDS = [
  {
    icon: <Coffee className="h-5 w-5 text-[#D4AF37]" />,
    title: "Espresso Architecture",
    winner: "Kavindu & Engineering",
    desc: "Sustained peak velocity across every sprint with unwavering precision.",
  },
  {
    icon: <Flame className="h-5 w-5 text-[#D4AF37]" />,
    title: "Midnight Responder",
    winner: "Tharindu & Achintha",
    desc: "Turned critical production moments into seamless, zero-downtime recoveries.",
  },
  {
    icon: <Compass className="h-5 w-5 text-[#D4AF37]" />,
    title: "Craft & Detail",
    winner: "Nethmi",
    desc: "Held every pixel, transition, and layout to an uncompromising standard.",
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />,
    title: "Quality Guardian",
    winner: "Dilini & Sahan",
    desc: "Identified subtle edge cases long before they reached production.",
  },
];

export function TeamAwardsAndWall({ memberName }: { memberName: string }) {
  const wishes = useCommunity()?.wishes ?? [];
  const [error, setError] = useState(false);
  const [nameInput, setNameInput] = useState(memberName);
  const [wishInput, setWishInput] = useState("");
  const [saving, setSaving] = useState(false);

  const celebrateAward = () => {
    sound.playSnowChime();
    confetti({
      particleCount: 40,
      spread: 55,
      origin: { y: 0.65 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
    });
  };

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !wishInput.trim() || saving) return;
    const author = nameInput.trim();
    const text = wishInput.trim();
    setSaving(true);
    setError(false);
    try {
      await postCommunity({ type: "wish", author, text });
      setNameInput(memberName);
      setWishInput("");
      sound.playCompileSuccess();
      confetti({ particleCount: 50, spread: 65, origin: { y: 0.7 } });
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="awards" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          2026 Recognition
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          Team <span className="gold-gradient-text italic">Honors &amp; Wishes</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          Celebrating the people behind VVH Solutions, and leaving a note for 2027.
        </p>
      </div>

      {/* Luxury Awards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TEAM_AWARDS.map((award, i) => (
          <motion.button
            key={award.title}
            type="button"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            onClick={celebrateAward}
            className="luxury-card rounded-2xl p-6 text-left transition hover:border-[#D4AF37]/40 cursor-pointer"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10">
              {award.icon}
            </div>
            <h3 className="font-serif text-xl font-semibold text-white">{award.title}</h3>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
              {award.winner}
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">{award.desc}</p>
          </motion.button>
        ))}
      </div>

      {/* Editorial Guestbook / Wish Wall */}
      <div className="luxury-card gold-hairline mt-12 rounded-3xl p-5 sm:p-10">
        <div className="mb-6 flex items-center gap-3">
          <Award className="h-5 w-5 text-[#D4AF37]" />
          <div>
            <h3 className="font-serif text-2xl font-semibold text-white">
              2027 Team Guestbook
            </h3>
            <p className="text-xs text-zinc-400">
              Share a wish with the team. The latest 9 wishes appear here.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddWish} className="mb-8 grid gap-3 md:grid-cols-12">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Your Name"
            maxLength={32}
            className="rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#D4AF37]/60 md:col-span-3"
          />
          <input
            type="text"
            value={wishInput}
            onChange={(e) => setWishInput(e.target.value)}
            placeholder="Write a 2027 wish for the team..."
            maxLength={140}
            className="rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#D4AF37]/60 md:col-span-7"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F3E5AB] transition hover:bg-[#D4AF37]/25 active:scale-95 md:col-span-2 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Post
          </button>
          {error && <p role="alert">Couldn’t post your wish. Please retry.</p>}
        </form>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wishes.map((w) => (
            <motion.div
              key={w.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 [overflow-wrap:anywhere]"
            >
              <p className="text-sm italic leading-relaxed text-zinc-300">&ldquo;{w.text}&rdquo;</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                — {w.author} · {roleForName(w.author)}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
