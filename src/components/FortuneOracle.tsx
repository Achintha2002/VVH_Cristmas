"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Sparkles, RefreshCw } from "lucide-react";
import { sound } from "@/lib/sound";

const FORTUNES_2027 = [
  {
    code: "ORACLE-01",
    headline: "First-Try Production Deploy",
    prediction:
      "In 2027, your pull requests will pass CI/CD and QA review on the very first run.",
  },
  {
    code: "ORACLE-02",
    headline: "Zero Merge Conflicts",
    prediction:
      "Git will favor you in 2027. Rebases will be effortless and main will stay forever green.",
  },
  {
    code: "ORACLE-03",
    headline: "Infinite Espresso Focus",
    prediction:
      "Your 2027 deep-work sessions will flow uninterrupted — zero surprise meetings before noon.",
  },
  {
    code: "ORACLE-04",
    headline: "Pixel & Architecture Harmony",
    prediction:
      "Every design handoff and API contract you touch in 2027 will align to the exact pixel.",
  },
  {
    code: "ORACLE-05",
    headline: "The 10x Breakthrough",
    prediction:
      "A side idea you prototype in Q1 2027 will become one of VVH Solutions' proudest launches.",
  },
];

export function FortuneOracle() {
  const [index, setIndex] = useState<number>(0);
  const [revealed, setRevealed] = useState(false);

  const drawFortune = () => {
    sound.playSnowChime();
    const next = (index + 1 + Math.floor(Math.random() * (FORTUNES_2027.length - 1))) % FORTUNES_2027.length;
    setIndex(next);
    setRevealed(true);
    confetti({
      particleCount: 35,
      spread: 55,
      origin: { y: 0.7 },
      colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
    });
  };

  const current = FORTUNES_2027[index];

  return (
    <section id="fortune" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="luxury-card gold-hairline mx-auto max-w-3xl rounded-3xl p-5 text-center sm:p-12">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          2027 Team Oracle
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
          Your 2027 <span className="gold-gradient-text italic">Engineering Fortune</span>
        </h2>

        <div className="mt-7 min-h-[120px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {revealed ? (
              <motion.div
                key={current.code}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-2xl border border-[#D4AF37]/25 bg-black/40 px-6 py-5"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                  {current.code}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-[#F3E5AB]">
                  {current.headline}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  {current.prediction}
                </p>
              </motion.div>
            ) : (
              <p className="text-sm text-zinc-400">
                Draw a curated 2027 prediction tailored for the VVH Solutions crew.
              </p>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={drawFortune}
          className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 max-w-full px-4 py-3 sm:px-7 text-xs font-semibold uppercase tracking-[0.18em] text-[#F3E5AB] transition hover:bg-[#D4AF37]/25 active:scale-95 cursor-pointer"
        >
          {revealed ? <RefreshCw className="h-3.5 w-3.5 text-[#D4AF37]" /> : <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />}
          {revealed ? "Draw Another Fortune" : "Reveal My 2027 Fortune"}
        </button>
      </div>
    </section>
  );
}
