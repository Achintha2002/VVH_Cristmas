"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { Sparkles } from "lucide-react";

const gold = "#ffcf68";
const mint = "#65efc0";
const rose = "#ff8496";
const ivory = "#fff4d2";

// Launch time, horizontal position, burst height and colour.
const shells: [number, number, number, string][] = [
  [0, .22, .26, gold], [.18, .78, .24, mint],
  [.65, .49, .16, rose], [1.12, .13, .58, mint], [1.34, .87, .58, gold],
  [1.95, .3, .23, rose], [2.08, .7, .2, gold], [2.3, .5, .74, mint],
];

function fireworks(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = "lighter";
  };
  resize();
  window.addEventListener("resize", resize);
  const sparks = shells.map(() => Array.from({ length: innerWidth < 640 ? 70 : 125 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = i % 3 ? .8 + Math.random() * .25 : Math.random() * .75;
    return { dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: .7 + Math.random() * .65 };
  }));
  const start = performance.now();
  let frame = 0;
  function render(now: number) {
    if (!ctx) return;
    const elapsed = (now - start) / 1000;
    const radius = Math.min(innerWidth * .28, innerHeight * .25, 245);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    shells.forEach(([delay, x, y, color], index) => {
      const age = elapsed - delay - .52;
      if (age < -.52 || age > 1.35) return;
      ctx.save();
      ctx.translate(innerWidth * x, innerHeight * y);
      if (age < 0) {
        const tip = innerHeight * (1 - y) * (age / .52) ** 2;
        const trail = ctx.createLinearGradient(0, tip, 0, tip + 85);
        trail.addColorStop(0, ivory);
        trail.addColorStop(1, color + "00");
        ctx.fillStyle = trail;
        ctx.fillRect(-1, tip, 2, 85);
      } else {
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        halo.addColorStop(0, color + "80");
        halo.addColorStop(1, color + "00");
        ctx.globalAlpha = Math.exp(-age * 4);
        ctx.fillStyle = halo;
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
        // Drag slows the sparks while gravity pulls their trails down.
        const distance = radius * (1 - Math.exp(-3 * age));
        const tailAge = Math.max(0, age - .055);
        const tail = radius * (1 - Math.exp(-3 * tailAge));
        const fall = radius * .33;
        ctx.strokeStyle = color;
        ctx.fillStyle = ivory;
        ctx.lineWidth = 1.4;
        sparks[index].forEach(({ dx, dy, life }, i) => {
          if (age >= life) return;
          const px = dx * distance;
          const py = dy * distance + fall * age * age;
          ctx.globalAlpha = (1 - age / life) * (.78 + .22 * Math.cos(i + age * 22));
          ctx.beginPath();
          ctx.moveTo(dx * tail, dy * tail + fall * tailAge * tailAge);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillRect(px - 1, py - 1, 2, 2);
        });
      }
      ctx.restore();
    });
    if (elapsed < 4.2) frame = requestAnimationFrame(render);
  }
  frame = requestAnimationFrame(render);
  return () => {
    window.removeEventListener("resize", resize);
    cancelAnimationFrame(frame);
  };
}

export function Celebration({ memberName, onFinish }: { memberName: string | null; onFinish: () => void }) {
  const sky = useRef<HTMLCanvasElement>(null);
  const foil = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const finish = useEffectEvent(onFinish);

  useEffect(() => {
    const end = window.setTimeout(() => finish(), reduced ? 2200 : 4400);
    const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") finish(); };
    window.addEventListener("keydown", dismiss);
    const stop = !reduced && sky.current ? fireworks(sky.current) : undefined;
    const burst = !reduced && foil.current ? confetti.create(foil.current, { resize: true }) : undefined;
    const timers = [0, 2150].map(delay => window.setTimeout(() => {
      if (!burst) return;
      if (delay === 0) {
        burst({
          particleCount: 55, spread: 75, origin: { y: .15 },
          colors: ["#F3E5AB", "#D4AF37", "#FFFFFF", "#94A3B8"],
        });
      }
      for (const x of [0, 1]) {
        burst({
          origin: { x, y: .78 }, angle: x ? 125 : 55, spread: 58,
          particleCount: innerWidth < 640 ? 32 : 65, startVelocity: Math.min(64, innerHeight / 14),
          gravity: .92, ticks: 130, scalar: .9, shapes: ["star", "square", "circle"],
          colors: [gold, ivory, mint, rose],
        });
      }
    }, delay));
    return () => {
      clearTimeout(end);
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", dismiss);
      stop?.();
      burst?.reset();
    };
  }, [reduced]);

  return (
    <motion.div role="status" className="pointer-events-none fixed inset-0 z-[80] grid place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#041a1cf7,#040a14ce)]"
      initial={reduced ? false : { opacity: 0 }} animate={reduced ? {} : { opacity: [0, 1, 1, 0] }}
      transition={{ duration: 4.35, times: [0, .08, .83, 1] }}>
      {!reduced && <canvas ref={sky} aria-hidden className="absolute inset-0 size-full" />}
      {!reduced && <canvas ref={foil} aria-hidden className="absolute inset-0 size-full" />}
      <motion.div className="relative max-w-[96vw] bg-[radial-gradient(ellipse_at_center,#041a1cf2,transparent_72%)] px-4 py-6 text-center text-[#fff5d6] [text-shadow:0_2px_22px_#041112]"
        initial={reduced ? false : { opacity: 0, scale: .76, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: .35, duration: .55, ease: "easeOut" }}>
        <div className="flex items-center justify-center gap-3 font-mono text-xs uppercase tracking-[.25em] text-[#ffdf90]">
          <Sparkles size={16} /> VVH Solutions <Sparkles size={16} />
        </div>
        <p className="my-4 font-serif text-[clamp(2.6rem,10vw,8rem)] leading-none">Cheers to <i className="text-[#ffda82]">2027!</i></p>
        <p className="text-base font-medium [overflow-wrap:anywhere] sm:text-xl">Merry Christmas{memberName && `, ${memberName}`}!</p>
      </motion.div>
    </motion.div>
  );
}
