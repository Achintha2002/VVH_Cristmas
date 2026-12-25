"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Play, Terminal as TerminalIcon, Sparkles, ArrowDown, RotateCcw, CalendarHeart } from "lucide-react";
import { sound } from "@/lib/sound";

interface CompileTerminalProps {
  clientName: string | null;
  onCompiled: () => void;
  isCompiled: boolean;
}

const BUILD_LOGS = [
  { text: "> Initializing VVH Solutions Holiday Kernel v2027.0...", delay: 200, color: "text-slate-300" },
  { text: "> [✓] Loading 2026 achievements & 4,280+ coffee commits", delay: 480, color: "text-[#00E5A3]" },
  { text: "> [✓] Patching Grinch bugs... 0 critical issues remaining", delay: 780, color: "text-[#00F0FF]" },
  { text: "> [✓] Activating Christmas Snowstorm & 2027 Fireworks", delay: 1080, color: "text-[#FFB800]" },
  { text: "> 🎄🚀 DEPLOYED! Merry Christmas & Happy New Year 2027!", delay: 1380, color: "text-white font-semibold" },
];

function NewYearCountdown() {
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
    { label: "DAYS", value: timeLeft.days, color: "text-[#00F0FF]" },
    { label: "HRS", value: timeLeft.hours, color: "text-[#00E5A3]" },
    { label: "MIN", value: timeLeft.mins, color: "text-[#FFB800]" },
    { label: "SEC", value: timeLeft.secs, color: "text-[#FF4D00]" },
  ];

  return (
    <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
      {units.map((u) => (
        <div
          key={u.label}
          className="glass-panel flex min-w-[70px] flex-col items-center rounded-2xl border border-white/10 px-4 py-2.5"
        >
          <span className={`font-display text-2xl font-bold sm:text-3xl ${u.color}`}>
            {String(u.value).padStart(2, "0")}
          </span>
          <span className="font-mono text-[10px] tracking-widest text-slate-400">{u.label}</span>
        </div>
      ))}
    </div>
  );
}

export function CompileTerminal({ clientName, onCompiled, isCompiled }: CompileTerminalProps) {
  const [commandInput, setCommandInput] = useState("christmas_wish()");
  const [isCompiling, setIsCompiling] = useState(false);
  const [visibleLogs, setVisibleLogs] = useState<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const launchFireworks = () => {
    const colors = ["#00F0FF", "#00E5A3", "#FFB800", "#FF4D00", "#FF2E63", "#FFFFFF"];
    confetti({ particleCount: 100, spread: 90, origin: { y: 0.5 }, colors });
    window.setTimeout(() => {
      confetti({ particleCount: 70, angle: 60, spread: 65, origin: { x: 0.1, y: 0.6 }, colors });
      confetti({ particleCount: 70, angle: 120, spread: 65, origin: { x: 0.9, y: 0.6 }, colors });
    }, 260);
  };

  const handleRun = () => {
    if (isCompiling) return;
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];

    setIsCompiling(true);
    setVisibleLogs(0);
    sound.playKey();

    BUILD_LOGS.forEach((log, idx) => {
      const id = window.setTimeout(() => {
        setVisibleLogs(idx + 1);
        sound.playKey();
        if (idx === BUILD_LOGS.length - 1) {
          setIsCompiling(false);
          sound.playCompileSuccess();
          launchFireworks();
          onCompiled();
        }
      }, log.delay);
      timersRef.current.push(id);
    });
  };

  return (
    <section
      id="act-1"
      className="relative mx-auto flex min-h-[90vh] max-w-6xl flex-col items-center justify-center px-4 py-12 sm:px-6"
    >
      {/* Seamlessly Blended Hero Logo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative mb-3 h-16 w-72 sm:h-20 sm:w-88"
      >
        <Image
          src="/vvh-logo.png"
          alt="VVH Solutions — Innovate. Design. Inspire."
          fill
          className="object-contain mix-blend-screen brightness-110 contrast-125 [mask-image:radial-gradient(ellipse_90%_82%_at_50%_50%,black_62%,transparent_100%)]"
          priority
        />
      </motion.div>

      {/* Festive Day Badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FF2E63]/35 bg-gradient-to-r from-[#FF2E63]/15 via-[#FFB800]/15 to-[#00F0FF]/15 px-4 py-1.5 text-xs font-semibold tracking-wide text-white"
      >
        <CalendarHeart className="h-3.5 w-3.5 text-[#FF2E63]" />
        <span>🎄 CHRISTMAS EDITION • COUNTDOWN TO 2027</span>
      </motion.div>

      {/* Immediate Stunning Hero Headline */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="mb-6 text-center"
      >
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          <span className="text-white">Merry Christmas &amp; </span>
          <span className="vvh-gradient-text">Happy New Year 2027</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
          Wishing our incredible{" "}
          <strong className="text-white">VVH Solutions</strong> team — our developers, designers, and
          builders — a joyful Christmas and an unstoppable 2027 together!
        </p>
      </motion.div>

      {clientName && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-5 rounded-xl border border-[#FFB800]/40 bg-[#FFB800]/12 px-5 py-2 text-center text-sm font-medium text-[#FFB800]"
        >
          ✨ Special 2027 Team Edition for <strong className="text-white">{clientName}</strong>
        </motion.div>
      )}

      {/* Live Countdown to 2027 */}
      <NewYearCountdown />

      {/* Interactive Terminal Window */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="glass-panel vvh-border-glow w-full max-w-3xl overflow-hidden rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-black/45 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#FF5F56]" />
            <span className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
            <span className="h-3 w-3 rounded-full bg-[#27C93F]" />
            <span className="ml-3 flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <TerminalIcon className="h-3.5 w-3.5 text-[#00F0FF]" />
              compile-2027.ts
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#00E5A3]">● READY TO CELEBRATE</span>
        </div>

        <div className="space-y-4 p-5 font-mono text-xs sm:p-6 sm:text-sm">
          <div className="rounded-xl border border-white/5 bg-black/50 p-4 leading-relaxed text-slate-300">
            <div>
              <span className="text-[#FF4D00]">const</span>{" "}
              <span className="text-[#00F0FF]">holiday2027</span> ={" "}
              <span className="text-[#FFB800]">&quot;Merry Christmas &amp; Happy New Year 2027!&quot;</span>;
            </div>
            <div className="mt-1">
              <span className="text-[#FF4D00]">await</span>{" "}
              <span className="text-[#00E5A3]">vvhSolutions</span>.celebrate({"{"}{" "}
              snow: <span className="text-[#00F0FF]">true</span>, fireworks:{" "}
              <span className="text-[#00F0FF]">true</span>, year:{" "}
              <span className="text-[#FFB800]">2027</span> {"}"});
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/60 px-3.5 py-2.5 focus-within:border-[#00F0FF]/60">
              <span className="font-bold text-[#00E5A3]">$</span>
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRun();
                }}
                aria-label="Terminal command"
                className="w-full bg-transparent text-slate-100 outline-none placeholder:text-slate-600"
                placeholder="christmas_wish()"
              />
            </div>

            <button
              type="button"
              onClick={handleRun}
              disabled={isCompiling}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00F0FF] via-[#00E5A3] to-[#FFB800] px-5 py-2.5 font-sans text-sm font-bold text-slate-950 shadow-lg shadow-[#00F0FF]/25 transition hover:brightness-110 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isCompiling ? (
                <>
                  <RotateCcw className="h-4 w-4 animate-spin" />
                  Compiling 2027...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  {isCompiled ? "Launch Fireworks Again!" : "Run christmas_wish()"}
                </>
              )}
            </button>
          </div>

          <AnimatePresence>
            {visibleLogs > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-1.5 rounded-xl border border-white/5 bg-black/55 p-4 text-xs"
              >
                {BUILD_LOGS.slice(0, visibleLogs).map((log, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={log.color}
                  >
                    {log.text}
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="mt-7 flex justify-center">
        <a
          href="#act-2"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#00F0FF]/50 hover:text-[#00F0FF]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#FFB800]" />
          Explore VVH Wrapped, 3D Snow-Globe &amp; Arcade Game
          <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
        </a>
      </div>
    </section>
  );
}
