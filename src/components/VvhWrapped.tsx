"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { ChevronLeft, ChevronRight, Coffee, Bug, Rocket, HeartHandshake, Sparkles } from "lucide-react";
import { WRAPPED_STATS } from "@/data/wrapped";
import { sound } from "@/lib/sound";

const STAT_ICONS: Record<string, React.ReactNode> = {
  coffee: <Coffee className="h-5 w-5 text-[#D4AF37]" />,
  bugs: <Bug className="h-5 w-5 text-[#D4AF37]" />,
  friday: <Rocket className="h-5 w-5 text-[#D4AF37]" />,
  crew: <HeartHandshake className="h-5 w-5 text-[#D4AF37]" />,
};

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 650;
    const stepTime = 20;
    const steps = Math.max(1, Math.floor(duration / stepTime));
    const increment = target / steps;

    const timer = window.setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        window.clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, stepTime);

    return () => window.clearInterval(timer);
  }, [target]);

  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

export function VvhWrapped() {
  const [index, setIndex] = useState(0);
  const current = WRAPPED_STATS[index];

  const goTo = (nextIdx: number) => {
    const bounded = (nextIdx + WRAPPED_STATS.length) % WRAPPED_STATS.length;
    setIndex(bounded);
    sound.playKey();

    if (bounded === WRAPPED_STATS.length - 1) {
      sound.playSnowChime();
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.65 },
        colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
      });
    }
  };

  return (
    <section id="act-2" className="mx-auto max-w-6xl overflow-x-clip px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          2026 Retrospective
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          A Year in <span className="gold-gradient-text italic">Craft &amp; Velocity</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          The milestones that defined VVH Solutions throughout 2026.
        </p>
      </div>

      <div className="mx-auto max-w-xl">
        {/* Minimalist Progress Indicators */}
        <div className="mb-2 flex gap-2">
          {WRAPPED_STATS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`View milestone ${i + 1}`}
              className="flex h-8 flex-1 cursor-pointer items-center bg-[linear-gradient(#ffffff1a,#ffffff1a)] bg-[length:100%_4px] bg-center bg-no-repeat"
            >
              <div
                className="h-1 rounded-full transition-all duration-300"
                style={{
                  width: i <= index ? "100%" : "0%",
                  backgroundColor: i <= index ? "#D4AF37" : "transparent",
                }}
              />
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.28 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) goTo(index + 1);
              if (info.offset.x > 50) goTo(index - 1);
            }}
            className="luxury-card gold-hairline relative overflow-hidden rounded-3xl p-5 sm:p-11 select-none cursor-grab active:cursor-grabbing"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                {current.badge}
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10">
                {STAT_ICONS[current.id] ?? <Sparkles className="h-5 w-5 text-[#D4AF37]" />}
              </div>
            </div>

            <div className="my-10">
              <div className="font-serif text-[clamp(2.75rem,13vw,3.75rem)] font-semibold tracking-tight gold-gradient-text sm:text-7xl">
                <AnimatedCounter target={current.value} suffix={current.suffix} />
              </div>
              <h3 className="mt-3 font-serif text-2xl font-medium text-white">
                {current.label}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">{current.subtext}</p>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] pt-5">
              <span className="font-mono text-[11px] text-zinc-500">
                0{index + 1} / 0{WRAPPED_STATS.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  aria-label="Previous milestone"
                  className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-[#D4AF37]/50 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  aria-label="Next milestone"
                  className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-[#D4AF37]/50 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
