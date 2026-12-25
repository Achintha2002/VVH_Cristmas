"use client";

import { useEffect, useRef } from "react";

interface SnowOverlayProps {
  intense: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  opacity: number;
  color: string;
}

// Delicate ivory & champagne micro-snow particles
const FLAKE_COLORS = ["#FFFFFF", "#F8FAFC", "#F3E5AB"];

export function SnowOverlay({ intense }: SnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const count = intense ? 75 : 28;
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * (intense ? 2.1 : 1.5) + 0.6,
      speedY: Math.random() * (intense ? 1.15 : 0.6) + 0.35,
      speedX: (Math.random() - 0.5) * 0.4,
      opacity: Math.random() * 0.38 + 0.12,
      color: FLAKE_COLORS[Math.floor(Math.random() * FLAKE_COLORS.length)],
    }));

    // Reuse the snowfall canvas and animation loop for a short mouse trail.
    const trail: { x: number; y: number; born: number; drift: number; radius: number }[] = [];
    let previous: { x: number; y: number; time: number } | undefined;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { clientX: x, clientY: y } = event;
      const time = performance.now();
      const start = previous && time - previous.time < 120 ? previous : { x, y };
      const distance = Math.hypot(x - start.x, y - start.y);
      if (start === previous && distance < 8) return;
      const steps = Math.min(6, Math.max(1, Math.ceil(distance / 13)));
      for (let i = 1; i <= steps; i++) {
        trail.push({
          x: start.x + (x - start.x) * i / steps,
          y: start.y + (y - start.y) * i / steps,
          born: time,
          drift: Math.random() * 2 - 1,
          radius: Math.random() < 0.28 ? 5 + Math.random() * 3 : 1 + Math.random() * 1.6,
        });
      }
      if (trail.length > 60) trail.splice(0, trail.length - 60);
      previous = { x, y, time };
    };
    window.addEventListener("pointermove", move, { passive: true });

    const crystal = new Path2D();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const x = Math.cos(angle), y = Math.sin(angle);
      crystal.moveTo(0, 0);
      crystal.lineTo(x, y);
      for (const side of [-0.24, 0.24]) {
        crystal.moveTo(x * 0.55, y * 0.55);
        crystal.lineTo(x * 0.78 - y * side, y * 0.78 + x * side);
      }
    }

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.y * 0.008) * 0.2;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.color;
        ctx.globalAlpha = f.opacity;
        ctx.fill();
      }
      while (trail.length && now - trail[0].born >= 850) trail.shift();
      for (const particle of trail) {
        const age = Math.max(0, (now - particle.born) / 850);
        const size = particle.radius * (1 - age * 0.55);
        ctx.save();
        ctx.translate(particle.x + particle.drift * 30 * age, particle.y + age * (14 + 48 * age));
        ctx.globalAlpha = 0.9 * (1 - age);
        if (particle.radius > 4) {
          ctx.rotate(particle.drift * (1 + 3 * age));
          ctx.scale(size, size);
          ctx.lineWidth = 1.1 / size;
          ctx.lineCap = "round";
          ctx.strokeStyle = "#def5ff";
          ctx.stroke(crystal);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fillStyle = particle.drift > 0.65 ? "#ffdfa0" : "#ffffff";
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", move);
    };
  }, [intense]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-1000"
    />
  );
}
