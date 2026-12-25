"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Gamepad2, Gift, Trophy, Copy, Check, RotateCcw, Sparkles, X, Heart, Flame, Download, Shield } from "lucide-react";
import { SECRET_GIFT_CONFIG } from "@/data/gift";
import { sound } from "@/lib/sound";

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  rot: number;
  vRot: number;
  type: "gift" | "star2027" | "coffee" | "grinch";
  points: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const TARGET_SCORE = 80;
const BOSS_SCORE = 55;
const BOSS_HP = 4;

export function DebugGrinchGame({ memberName = null }: { memberName?: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paddleXRef = useRef(300);
  const prevPaddleXRef = useRef(300);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const livesRef = useRef(3);
  const shieldRef = useRef(false);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [hasShield, setHasShield] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const saved = Number(localStorage.getItem("vvh_2027_best_score")) || 0;
        setBestScore(previous => Math.max(previous, saved));
      } catch {
        // Storage may be disabled.
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!bestScore) return;
    try {
      localStorage.setItem("vvh_2027_best_score", String(bestScore));
    } catch {
      // Keep the session high score.
    }
  }, [bestScore]);

  const [gameOver, setGameOver] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [boxOpened, setBoxOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        paddleXRef.current = Math.max(52, paddleXRef.current - 32);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        paddleXRef.current = Math.min(548, paddleXRef.current + 32);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playing]);

  const triggerUnlock = () => {
    setPlaying(false);
    setGameOver(false);
    setUnlocked(true);
    setShowModal(true);
    sound.playUnlockVictory();
    confetti({
      particleCount: 130,
      spread: 95,
      origin: { y: 0.55 },
      colors: ["#00F0FF", "#00E5A3", "#FFB800", "#FF4D00", "#FF2E63", "#FFFFFF"],
    });
  };

  useEffect(() => {
    if (!playing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let items: FallingItem[] = [];
    let particles: Particle[] = [];
    let floatTexts: FloatingText[] = [];
    let frame = 0;
    let shakeFrames = 0;
    let bossStart = -1;
    let hp = BOSS_HP;
    let attackX = 0;
    let lastTick = 0;

    const W = canvas.width;
    const H = canvas.height;
    const paddleW = 104;
    const paddleH = 22;

    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random() * W,
      y: Math.random() * (H * 0.68),
      r: Math.random() * 1.6 + 0.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const spawnBurst = (x: number, y: number, color: string, count = 14) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 3.8;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1,
          life: 1,
          color,
          size: 2.5 + Math.random() * 3,
        });
      }
    };

    const spawnItem = () => {
      const roll = Math.random();
      let type: FallingItem["type"] = "gift";
      let points = 10;

      if (roll < 0.36) {
        type = "gift";
        points = 10;
      } else if (roll < 0.56) {
        type = "star2027";
        points = 15;
      } else if (roll < 0.72) {
        type = "coffee";
        points = 5;
      } else {
        type = "grinch";
        points = -15;
      }

      const speedScale = 1 + Math.min(0.65, scoreRef.current / 120);
      items.push({
        x: 32 + Math.random() * (W - 64),
        y: -28,
        vy: (2.4 + Math.random() * 1.9) * speedScale,
        rot: Math.random() * 0.4 - 0.2,
        vRot: (Math.random() - 0.5) * 0.04,
        type,
        points,
      });
    };

    const drawGiftSprite = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = "#FF2E63";
      ctx.shadowBlur = 12;
      // Box
      ctx.fillStyle = "#E11D48";
      ctx.beginPath();
      ctx.roundRect(-15, -13, 30, 26, 5);
      ctx.fill();
      // Gold ribbon vertical & horizontal
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(-3, -13, 6, 26);
      ctx.fillRect(-15, -3, 30, 6);
      // Bow
      ctx.beginPath();
      ctx.arc(-5, -15, 4.5, 0, Math.PI * 2);
      ctx.arc(5, -15, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawStar2027Sprite = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = "#FFB800";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const r = 16;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("27", 0, 1);
      ctx.restore();
    };

    const drawCoffeeSprite = (x: number, y: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = "#00F0FF";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#F8FAFC";
      ctx.beginPath();
      ctx.roundRect(-11, -10, 22, 22, [3, 3, 8, 8]);
      ctx.fill();
      ctx.fillStyle = "#78350F";
      ctx.fillRect(-9, -8, 18, 5);
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(11, 0, 5, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawGrinchSprite = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = "#22C55E";
      ctx.shadowBlur = 14;
      // Spiky green bug body
      ctx.fillStyle = "#16A34A";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      // Angry eyes
      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.arc(-5, -3, 3.2, 0, Math.PI * 2);
      ctx.arc(5, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#DC2626";
      ctx.beginPath();
      ctx.arc(-5, -3, 1.5, 0, Math.PI * 2);
      ctx.arc(5, -3, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Grinch smirk
      ctx.strokeStyle = "#052E16";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 3, 7, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
    };

    const drawSleighPaddle = (px: number, py: number, tilt: number) => {
      ctx.save();
      ctx.translate(px + paddleW / 2, py + paddleH / 2);
      ctx.rotate(tilt);

      // Thruster glow under sleigh
      const thrustGrad = ctx.createRadialGradient(0, 10, 2, 0, 14, 38);
      thrustGrad.addColorStop(0, "rgba(0, 240, 255, 0.7)");
      thrustGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
      ctx.fillStyle = thrustGrad;
      ctx.fillRect(-45, 4, 90, 22);

      // Sleigh runners (Gold)
      ctx.strokeStyle = "#FBBF24";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-paddleW / 2 + 4, 10);
      ctx.lineTo(paddleW / 2 - 4, 10);
      ctx.stroke();

      // Main Cyber-Sleigh hull
      const hullGrad = ctx.createLinearGradient(-paddleW / 2, 0, paddleW / 2, 0);
      hullGrad.addColorStop(0, "#00F0FF");
      hullGrad.addColorStop(0.5, "#E11D48");
      hullGrad.addColorStop(1, "#FFB800");
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.roundRect(-paddleW / 2, -paddleH / 2, paddleW, paddleH - 2, 10);
      ctx.fill();

      // VVH Badge on Sleigh
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("VVH SLEIGH", 0, -1);

      ctx.restore();
    };

    const loop = (now: number) => {
      // Keep the same attack cadence on high-refresh displays.
      const tick = 1000 / 60;
      if (now - lastTick < tick - 0.5) {
        animId = requestAnimationFrame(loop);
        return;
      }
      lastTick = Math.max(lastTick + tick, now - tick);
      frame++;
      const isBossWave = bossStart >= 0 && hp > 0;
      const age = frame - bossStart;
      const bossX = W / 2 + Math.sin(age * 0.035) * W * 0.34;
      const phase = age % 96;
      if (frame % 25 === 0) spawnItem();
      if (isBossWave && phase === 36) attackX = paddleXRef.current;
      if (isBossWave && phase === 76) {
        items.push({ x: attackX, y: 58, vy: 4.8, rot: 0, vRot: 0.08, type: "grinch", points: -15 });
      }

      ctx.save();
      if (shakeFrames > 0) {
        shakeFrames--;
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // 1. Night Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#050814");
      sky.addColorStop(0.65, "#0B132B");
      sky.addColorStop(1, "#111D38");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (isBossWave) {
        ctx.save();
        if (phase >= 36 && phase < 76) {
          ctx.fillStyle = `rgba(255,46,99,${0.09 + (phase - 36) / 210})`;
          ctx.fillRect(attackX - 18, 54, 36, H - 54);
          ctx.strokeStyle = "#ff6588";
          ctx.beginPath();
          ctx.moveTo(bossX, 54);
          ctx.lineTo(attackX, 54);
          ctx.lineTo(attackX, H);
          ctx.stroke();
        }
        ctx.fillStyle = "#b5f4ff";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText("FROST CORE  ·  CATCH TO BREAK", W / 2, 16);
        for (let i = 0; i < BOSS_HP; i++) {
          ctx.fillStyle = i < hp ? "#64edff" : "#32405a";
          ctx.fillRect(W / 2 - 64 + i * 32, 21, 29, 4);
        }
        ctx.translate(bossX, 60 + Math.sin(age * 0.08) * 4);
        ctx.shadowBlur = 16;
        ctx.shadowColor = "#00ceff";
        ctx.fillStyle = "#99eeff";
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8 + age * 0.014;
          const r = i % 2 ? 16 : 30;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#091934";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = phase >= 36 && phase < 76 ? "#ff426d" : "#71edff";
        ctx.fillRect(-9, -3, 18, 6);
        ctx.restore();
      }

      // 2. Aurora Borealis Ribbon
      const aurora = ctx.createLinearGradient(0, 20, W, 130);
      aurora.addColorStop(0, "rgba(0, 240, 255, 0.08)");
      aurora.addColorStop(0.5, "rgba(0, 229, 163, 0.14)");
      aurora.addColorStop(1, "rgba(255, 184, 0, 0.07)");
      ctx.fillStyle = aurora;
      ctx.beginPath();
      ctx.moveTo(0, 90);
      ctx.quadraticCurveTo(W * 0.35, 30 + Math.sin(frame * 0.02) * 18, W * 0.7, 85);
      ctx.quadraticCurveTo(W * 0.88, 110, W, 55);
      ctx.lineTo(W, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      // 3. Twinkling Stars
      for (const s of stars) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + Math.sin(frame * 0.05 + s.phase) * 0.45})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Snowy Ground Hills
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H - 36);
      ctx.quadraticCurveTo(W * 0.25, H - 56, W * 0.55, H - 34);
      ctx.quadraticCurveTo(W * 0.8, H - 18, W, H - 42);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Paddle movement & tilt
      const px = Math.max(4, Math.min(W - paddleW - 4, paddleXRef.current - paddleW / 2));
      const py = H - 34;
      const vx = paddleXRef.current - prevPaddleXRef.current;
      prevPaddleXRef.current = paddleXRef.current;
      const tilt = Math.max(-0.18, Math.min(0.18, vx * 0.012));
      drawSleighPaddle(px, py, tilt);

      // Update & draw falling items
      const nextItems: FallingItem[] = [];
      for (const item of items) {
        item.y += item.vy;
        item.rot += item.vRot;

        if (item.type === "gift") drawGiftSprite(item.x, item.y, item.rot);
        else if (item.type === "star2027") drawStar2027Sprite(item.x, item.y, item.rot);
        else if (item.type === "coffee") drawCoffeeSprite(item.x, item.y);
        else drawGrinchSprite(item.x, item.y, item.rot);

        const hitY = item.y >= py - 14 && item.y <= py + paddleH + 6;
        const hitX = item.x >= px - 12 && item.x <= px + paddleW + 12;

        if (hitY && hitX) {
          if (item.points > 0) {
            comboRef.current += 1;
            setCombo(comboRef.current);
            if (comboRef.current % 3 === 0) sound.playSnowChime();
            else sound.playCatchGift();
            const bonus = comboRef.current >= 3 ? 5 : 0;
            const gained = item.points + bonus;
            const updated = scoreRef.current + gained;
            scoreRef.current = updated;
            setScore(updated);
            setBestScore(previous => Math.max(previous, updated));

            // Grant Shield every 30 points!
            if (updated >= 30 && !shieldRef.current && comboRef.current % 4 === 0) {
              shieldRef.current = true;
              setHasShield(true);
            }

            spawnBurst(item.x, item.y, item.type === "star2027" ? "#FACC15" : "#00F0FF", 16);
            floatTexts.push({
              x: item.x,
              y: item.y - 12,
              text: bonus > 0 ? `+${gained} 🔥` : `+${gained}`,
              color: "#00F0FF",
              life: 1,
            });

            if (bossStart < 0 && updated >= BOSS_SCORE) {
              bossStart = frame;
              // Start the wave with a clear field so every new catch counts.
              nextItems.length = 0;
              break;
            } else if (isBossWave && hp > 0) {
              hp--;
              spawnBurst(bossX, 60, "#99eeff", hp ? 10 : 45);
            }
            if (updated >= TARGET_SCORE && hp === 0) {
              ctx.restore();
              triggerUnlock();
              return;
            }
          } else if (shieldRef.current) {
            // Shield absorbs the Grinch hit!
            sound.playSnowChime();
            shieldRef.current = false;
            setHasShield(false);
            spawnBurst(item.x, item.y, "#F3E5AB", 18);
            floatTexts.push({
              x: item.x,
              y: item.y - 12,
              text: "SHIELD BLOCKED!",
              color: "#F3E5AB",
              life: 1,
            });
          } else {
            sound.playBugHit();
            shakeFrames = 10;
            comboRef.current = 0;
            setCombo(0);
            livesRef.current -= 1;
            setLives(livesRef.current);

            const updated = Math.max(0, scoreRef.current + item.points);
            scoreRef.current = updated;
            setScore(updated);

            spawnBurst(item.x, item.y, "#EF4444", 18);
            floatTexts.push({
              x: item.x,
              y: item.y - 12,
              text: "BUG! -1 ❤️",
              color: "#FF2E63",
              life: 1,
            });

            if (livesRef.current <= 0) {
              ctx.restore();
              setPlaying(false);
              setGameOver(true);
              return;
            }
          }
          continue;
        }

        if (item.y < H + 30) nextItems.push(item);
      }
      items = nextItems;

      // Update & draw particles
      particles = particles.filter((p) => p.life > 0.05);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life *= 0.92;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      floatTexts = floatTexts.filter((ft) => ft.life > 0.05);
      for (const ft of floatTexts) {
        ft.y -= 1.1;
        ft.life *= 0.94;
        ctx.globalAlpha = ft.life;
        ctx.fillStyle = ft.color;
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [playing]);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    paddleXRef.current = (clientX - rect.left) * scaleX;
  };

  const startGame = () => {
    scoreRef.current = 0;
    comboRef.current = 0;
    livesRef.current = 3;
    shieldRef.current = false;
    setScore(0);
    setCombo(0);
    setLives(3);
    setHasShield(false);
    setGameOver(false);
    setPlaying(true);
    if (window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches) {
      requestAnimationFrame(() => canvasRef.current?.scrollIntoView({ block: "center", behavior: "instant" }));
    }
    sound.playKey();
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(SECRET_GIFT_CONFIG.voucherCode);
    setCopied(true);
    sound.playKey();
    window.setTimeout(() => setCopied(false), 2000);
  };

  const downloadKeepsakePass = () => {
    sound.playSnowChime();
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 540;
    const g = c.getContext("2d");
    if (!g) return;

    // Obsidian luxury background
    g.fillStyle = "#08090C";
    g.fillRect(0, 0, c.width, c.height);

    const rad = g.createRadialGradient(480, 120, 20, 480, 270, 500);
    rad.addColorStop(0, "rgba(212, 175, 55, 0.22)");
    rad.addColorStop(1, "rgba(8, 9, 12, 0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, c.width, c.height);

    // Gold hairline frame
    g.strokeStyle = "rgba(212, 175, 55, 0.65)";
    g.lineWidth = 2;
    g.strokeRect(28, 28, c.width - 56, c.height - 56);

    g.fillStyle = "#D4AF37";
    g.font = "600 18px monospace";
    g.textAlign = "center";
    g.fillText("VVH SOLUTIONS • OFFICIAL 2027 KEEPSAKE PASS", 480, 105);

    g.fillStyle = "#F3E5AB";
    g.font = "700 46px Georgia, serif";
    g.fillText(memberName ? `Honoring ${memberName}` : "VVH Solutions Crew", 480, 205);

    g.fillStyle = "#E4E4E7";
    g.font = "400 22px sans-serif";
    g.fillText("Merry Christmas & Happy New Year 2027", 480, 260);

    g.fillStyle = "rgba(212, 175, 55, 0.12)";
    g.fillRect(300, 315, 360, 64);
    g.strokeStyle = "#D4AF37";
    g.strokeRect(300, 315, 360, 64);
    g.fillStyle = "#F3E5AB";
    g.font = "700 26px monospace";
    g.fillText(SECRET_GIFT_CONFIG.voucherCode, 480, 356);

    g.fillStyle = "#71717A";
    g.font = "500 15px monospace";
    g.fillText("INNOVATE. DESIGN. INSPIRE.", 480, 455);

    const link = document.createElement("a");
    link.download = "vvh-2027-keepsake-pass.png";
    link.href = c.toDataURL("image/png");
    link.click();
  };

  return (
    <section id="act-4" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Interactive Challenge
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          Unlock the <span className="gold-gradient-text italic">2027 Team Vault</span>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          Steer the sleigh to collect <strong className="text-[#F3E5AB]">{TARGET_SCORE} points</strong> and defeat Frost Core to reveal the year-end reward.
        </p>
      </div>

      <div className="luxury-card gold-hairline mx-auto max-w-2xl overflow-hidden rounded-3xl p-3 sm:p-7">
        {/* Arcade HUD */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/55 px-3 py-1.5">
              <Trophy className="h-4 w-4 text-[#D4AF37]" />
              <span className="font-mono text-sm font-bold text-white">
                {score} / {TARGET_SCORE}
              </span>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#F3E5AB]">
              LVL {score >= BOSS_SCORE ? 3 : score >= 30 ? 2 : 1}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/55 px-2.5 py-1.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition ${
                    i < lives ? "fill-[#E11D48] text-[#E11D48]" : "text-zinc-700"
                  }`}
                />
              ))}
            </div>

            {hasShield && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#F3E5AB]/50 bg-[#F3E5AB]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#F3E5AB]">
                <Shield className="h-3.5 w-3.5" />
                SHIELD
              </div>
            )}

            {combo >= 2 && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#F3E5AB]">
                <Flame className="h-3.5 w-3.5" />
                {combo}x
              </div>
            )}

            <span className="font-mono text-[11px] text-zinc-500">
              Best: {bestScore}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {unlocked && (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5A3]/40 bg-[#00E5A3]/15 px-3 py-2 text-xs font-semibold text-[#00E5A3] hover:bg-[#00E5A3]/25 cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5" />
                Open Gift
              </button>
            )}
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {playing ? "Restart" : "Play Arcade"}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00F0FF] via-[#00E5A3] to-[#FFB800] transition-all duration-200"
            style={{ width: `${Math.min(100, (score / TARGET_SCORE) * 100)}%` }}
          />
        </div>

        {/* Game Canvas */}
        <div className="arcade-board relative mx-auto overflow-hidden rounded-2xl border border-white/15 bg-[#050814]">
          <canvas
            ref={canvasRef}
            width={600}
            height={360}
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handlePointerMove(e.clientX);
            }}
            onPointerMove={e => handlePointerMove(e.clientX)}
            className={playing ? "block aspect-[5/3] h-auto w-full touch-none" : "absolute inset-0 h-full w-full"}
          />

          {playing && (
            <div aria-hidden="true" className="touch-none select-none border-t border-white/10 bg-white/5 py-4 text-center text-xs text-zinc-300 [@media(pointer:fine)]:hidden [@media(max-height:500px)]:hidden"
              onPointerDown={e => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handlePointerMove(e.clientX);
              }}
              onPointerMove={e => handlePointerMove(e.clientX)}>
              ← Drag here to steer →
            </div>
          )}
          {!playing && (
            <div className="relative flex min-h-[20rem] flex-col items-center justify-center bg-[#08090C]/85 p-4 sm:min-h-[360px] sm:p-6 text-center backdrop-blur-md">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10">
                {unlocked ? (
                  <Trophy className="h-5 w-5 text-[#F3E5AB]" />
                ) : (
                  <Gamepad2 className="h-5 w-5 text-[#D4AF37]" />
                )}
              </div>
              <h3 className="font-serif text-2xl font-semibold text-white">
                {unlocked
                  ? "Vault Unlocked"
                  : gameOver
                    ? "Challenge Ended"
                    : "The 2027 Vault Challenge"}
              </h3>
              <p className="mt-1.5 max-w-sm text-xs text-zinc-400">
                Catch gifts, stars and coffee. Avoid green bugs. At 55 points, dodge the red beam and catch four more items to break Frost Core.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F3E5AB] transition hover:bg-[#D4AF37]/30 cursor-pointer"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  {gameOver || unlocked ? "Play Again" : "Begin Challenge"}
                </button>
                {!unlocked && (
                  <button
                    type="button"
                    onClick={triggerUnlock}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-5 py-2.5 text-xs font-medium text-zinc-300 hover:border-[#D4AF37]/40 hover:text-[#F3E5AB] cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Direct Unlock
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Secret 2027 Gift Box Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog" aria-modal="true" aria-label="Team reward"
            className="vault-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              className="luxury-card gold-hairline relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl p-5 text-center sm:p-8"
            >
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="absolute right-2 top-2 grid size-11 place-items-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              {!boxOpened ? (
                <div className="py-6">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.95 }}
                    aria-label="Open reward"
                    onClick={() => {
                      setBoxOpened(true);
                      sound.playCompileSuccess();
                      confetti({
                        particleCount: 80,
                        spread: 75,
                        origin: { y: 0.5 },
                        colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
                      });
                    }}
                    className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/15 shadow-[0_0_40px_rgba(212,175,55,0.25)] cursor-pointer"
                  >
                    <Gift className="h-10 w-10 text-[#F3E5AB]" />
                  </motion.button>
                  <h3 className="mt-6 font-serif text-3xl font-semibold text-white">
                    {SECRET_GIFT_CONFIG.title}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-400">Tap the seal to open your 2027 reward.</p>
                </div>
              ) : (
                <div>
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10">
                    <Trophy className="h-6 w-6 text-[#F3E5AB]" />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-white">
                    {SECRET_GIFT_CONFIG.subtitle}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                    {SECRET_GIFT_CONFIG.teamMessage}
                  </p>

                  <div className="mt-6 rounded-2xl border border-[#D4AF37]/30 bg-black/50 p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                      2027 Team Appreciation Pass
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-300">{SECRET_GIFT_CONFIG.voucherPerk}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <code className="max-w-full [overflow-wrap:anywhere] rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-sm font-bold text-[#F3E5AB]">
                        {SECRET_GIFT_CONFIG.voucherCode}
                      </code>
                      <button
                        type="button"
                        onClick={copyCode}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-semibold text-[#F3E5AB] hover:bg-[#D4AF37]/25 cursor-pointer"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={downloadKeepsakePass}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F3E5AB] transition hover:bg-[#D4AF37]/25 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Download 2027 Keepsake Pass (PNG)
                    </button>

                    <p className="mt-3 text-[11px] text-zinc-500">
                      {SECRET_GIFT_CONFIG.validUntil}
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
