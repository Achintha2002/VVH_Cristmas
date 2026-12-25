"use client";

import { useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

const chapters = [
  ["act-1", "Invitation"], ["party", "Party date"], ["cards", "Christmas cards"], ["act-2", "Year in review"], ["act-3", "Snow globe"],
  ["team-tree", "Team tree"], ["awards", "Awards & wishes"], ["fortune", "Fortune"],
  ["virtual-gift", "Photo studio"], ["act-4", "Vault"],
];

export function ScrollProgress() {
  const { scrollYProgress, scrollY } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
  const y = useTransform(progress, [0, 1], ["-30vh", "30vh"]);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollY, "change", () => {
    const index = chapters.findLastIndex(([id]) =>
      (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= innerHeight * 0.42
    );
    setActive(Math.max(0, index));
  });

  return (
    <>
      <motion.div aria-hidden style={{ y: reduced ? 0 : y }}
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_12%_38%,#14b8a615,transparent_48%),radial-gradient(ellipse_at_90%_65%,#e7ac4517,transparent_40%)]" />
      <motion.div aria-hidden style={{ scaleX: reduced ? scrollYProgress : progress }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37]" />
      <nav aria-label="Christmas chapters" className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 rounded-full border border-white/10 bg-black/45 p-1 backdrop-blur-md xl:block">
        {chapters.map(([id, label], i) => (
          <a key={id} href={`#${id}`} aria-label={label} aria-current={active === i ? "location" : undefined}
            className="group relative grid size-8 place-items-center rounded-full">
            <span className="absolute right-11 hidden whitespace-nowrap rounded-full bg-zinc-950 px-3 py-1 text-xs text-[#F3E5AB] group-hover:block group-focus-visible:block">{label}</span>
            <span className={`size-1.5 rounded-full transition-all ${active === i ? "scale-125 bg-[#F3E5AB] shadow-[0_0_12px_#D4AF37]" : "bg-white/30 group-hover:bg-white"}`} />
          </a>
        ))}
      </nav>
      <a href={`#${chapters[(active + 1) % chapters.length][0]}`} aria-label="Go to next chapter"
        className="fixed bottom-3 right-3 z-20 rounded-full border border-white/10 bg-black/70 px-3 py-1 font-mono text-[10px] text-[#F3E5AB] xl:hidden">
        {String(active + 1).padStart(2, "0")} / {chapters.length}
      </a>
    </>
  );
}
