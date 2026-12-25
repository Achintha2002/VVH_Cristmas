"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Upload,
  Sparkles,
  Download,
  RefreshCw,
  Image as ImageIcon,
  Wand2,
  SlidersHorizontal,
  Move,
} from "lucide-react";
import { sound } from "@/lib/sound";

type TemplateKey = "magazine" | "snowglobe" | "polaroid" | "cinema";
type PropKey = "none" | "santa-hat" | "antlers" | "glasses";

const TEMPLATES: { id: TemplateKey; label: string; desc: string }[] = [
  { id: "magazine", label: "VVH 2027 Cover", desc: "Editorial magazine masthead & gold foil" },
  { id: "snowglobe", label: "Glass Snow-Globe", desc: "Portrait sealed inside a 3D crystal dome" },
  { id: "polaroid", label: "Velvet Polaroid", desc: "Tilted keepsake print with fairy lights" },
  { id: "cinema", label: "Cinema Gala", desc: "Anamorphic lens flare & champagne snow" },
];

const PROPS: { id: PropKey; label: string }[] = [
  { id: "none", label: "No Accessory" },
  { id: "santa-hat", label: "Velvet Santa Hat" },
  { id: "antlers", label: "Gold Antlers" },
  { id: "glasses", label: "2027 Gala Shades" },
];

export function ChristmasPhotoStudio({ memberName = null }: { memberName?: string | null }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  const [sourcePreview, setSourcePreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [template, setTemplate] = useState<TemplateKey>("magazine");
  const [prop, setProp] = useState<PropKey>("santa-hat");

  // Real-time studio adjustments
  const [warmth, setWarmth] = useState(25);
  const [snowDensity, setSnowDensity] = useState(55);
  const [glowLevel, setGlowLevel] = useState(50);

  // Accessory transform controls (normalized % of frame)
  const [propX, setPropX] = useState(50);
  const [propY, setPropY] = useState(22);
  const [propScale, setPropScale] = useState(100);

  const [generatingAI, setGeneratingAI] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [usedMode, setUsedMode] = useState<"ai" | "studio">("studio");
  const [splitPos, setSplitPos] = useState(100); // 100 = full after, 50 = half/half

  const drawProp = (
    ctx: CanvasRenderingContext2D,
    activeProp: PropKey,
    cx: number,
    cy: number,
    scalePct: number
  ) => {
    if (activeProp === "none") return;
    ctx.save();
    ctx.translate(cx, cy);
    const s = scalePct / 100;
    ctx.scale(s, s);

    if (activeProp === "santa-hat") {
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 18;
      // Hat cone
      const hatGrad = ctx.createLinearGradient(-70, -110, 60, 10);
      hatGrad.addColorStop(0, "#E11D48");
      hatGrad.addColorStop(0.6, "#9F1239");
      hatGrad.addColorStop(1, "#6B0F2B");
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.moveTo(-78, 10);
      ctx.quadraticCurveTo(-20, -135, 78, -75);
      ctx.quadraticCurveTo(45, -20, 76, 10);
      ctx.closePath();
      ctx.fill();

      // Fluffy white trim
      ctx.fillStyle = "#F8FAFC";
      ctx.beginPath();
      ctx.roundRect(-86, -4, 172, 34, 17);
      ctx.fill();

      // Pom-pom
      ctx.beginPath();
      ctx.arc(82, -72, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeProp === "antlers") {
      ctx.strokeStyle = "#D4AF37";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(212,175,55,0.5)";
      ctx.shadowBlur = 14;
      // Left antler
      ctx.beginPath();
      ctx.moveTo(-36, 10);
      ctx.quadraticCurveTo(-68, -45, -82, -95);
      ctx.moveTo(-58, -42);
      ctx.lineTo(-96, -54);
      ctx.moveTo(-70, -68);
      ctx.lineTo(-42, -92);
      ctx.stroke();
      // Right antler
      ctx.beginPath();
      ctx.moveTo(36, 10);
      ctx.quadraticCurveTo(68, -45, 82, -95);
      ctx.moveTo(58, -42);
      ctx.lineTo(96, -54);
      ctx.moveTo(70, -68);
      ctx.lineTo(42, -92);
      ctx.stroke();
    } else if (activeProp === "glasses") {
      ctx.strokeStyle = "#F3E5AB";
      ctx.lineWidth = 5;
      ctx.fillStyle = "rgba(8, 9, 12, 0.72)";
      ctx.beginPath();
      ctx.roundRect(-84, -22, 72, 44, 12);
      ctx.roundRect(12, -22, 72, 44, 12);
      ctx.fill();
      ctx.stroke();
      // Bridge
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(12, -4);
      ctx.stroke();
      // 2027 gold glint
      ctx.fillStyle = "#D4AF37";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("20", -48, 5);
      ctx.fillText("27", 48, 5);
    }

    ctx.restore();
  };

  const renderComposite = useCallback(() => {
    const img = loadedImgRef.current;
    if (!img) return;

    const W = 900;
    const H = 1120;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    // 1. Luxury Obsidian Canvas
    ctx.fillStyle = "#08090C";
    ctx.fillRect(0, 0, W, H);

    // Subtle radial ambient glow
    const bgGlow = ctx.createRadialGradient(W / 2, H * 0.38, 40, W / 2, H * 0.45, 560);
    bgGlow.addColorStop(0, `rgba(212, 175, 55, ${0.18 * (glowLevel / 50)})`);
    bgGlow.addColorStop(1, "rgba(8, 9, 12, 0)");
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);

    const drawCroppedPhoto = (fx: number, fy: number, fw: number, fh: number) => {
      const imgAspect = img.width / img.height;
      const boxAspect = fw / fh;
      let dw = fw;
      let dh = fh;
      let dx = fx;
      let dy = fy;
      if (imgAspect > boxAspect) {
        dh = fh;
        dw = fh * imgAspect;
        dx = fx - (dw - fw) / 2;
      } else {
        dw = fw;
        dh = fw / imgAspect;
        dy = fy - (dh - fh) / 2;
      }
      ctx.filter = `contrast(1.08) saturate(${1 + warmth / 180}) sepia(${warmth / 260})`;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.filter = "none";
    };

    if (template === "snowglobe") {
      // Draw photo clipped inside a giant crystal sphere
      const cx = W / 2;
      const cy = 470;
      const r = 340;

      // Pedestal Base
      ctx.fillStyle = "#161210";
      ctx.beginPath();
      ctx.roundRect(cx - 210, cy + r - 35, 420, 125, 22);
      ctx.fill();
      ctx.strokeStyle = "#D4AF37";
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 190, cy + r - 18, 380, 88);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      drawCroppedPhoto(cx - r, cy - r, r * 2, r * 2);

      // Snow mound at bottom of globe
      ctx.fillStyle = "rgba(241, 245, 249, 0.88)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + r - 10, r * 0.95, 75, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Draw accessory
      drawProp(ctx, prop, cx - r + (propX / 100) * (r * 2), cy - r + (propY / 100) * (r * 2), propScale);

      // Snowflakes inside globe
      const flakes = Math.floor(snowDensity * 1.1);
      for (let i = 0; i < flakes; i++) {
        const sx = cx - r + ((i * 97) % (r * 2));
        const sy = cy - r + ((i * 151) % (r * 2));
        ctx.fillStyle = i % 3 === 0 ? "rgba(243,229,171,0.8)" : "rgba(255,255,255,0.75)";
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 4) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glass reflection arc
      const glassGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      glassGrad.addColorStop(0, "rgba(255,255,255,0.28)");
      glassGrad.addColorStop(0.35, "rgba(255,255,255,0.03)");
      glassGrad.addColorStop(1, "rgba(212,175,55,0.16)");
      ctx.fillStyle = glassGrad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();

      // Outer crystal rim
      ctx.strokeStyle = "rgba(243, 229, 171, 0.65)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (template === "polaroid") {
      // Tilted Luxury Polaroid on dark velvet
      ctx.save();
      ctx.translate(W / 2, H / 2 - 40);
      ctx.rotate(-0.035);
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 45;
      ctx.fillStyle = "#FAF7F2";
      ctx.beginPath();
      ctx.roundRect(-340, -420, 680, 820, 14);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.save();
      ctx.beginPath();
      ctx.rect(-305, -385, 610, 620);
      ctx.clip();
      drawCroppedPhoto(-305, -385, 610, 620);
      drawProp(ctx, prop, -305 + (propX / 100) * 610, -385 + (propY / 100) * 620, propScale);
      ctx.restore();

      ctx.fillStyle = "#18181B";
      ctx.font = "italic 600 34px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(
        memberName ? `${memberName} • Christmas '26` : "VVH Solutions • Christmas '26",
        0,
        305
      );
      ctx.fillStyle = "#A16207";
      ctx.font = "600 14px monospace";
      ctx.fillText("ROAD TO 2027", 0, 345);
      ctx.restore();
    } else {
      // Magazine Cover or Cinema Gala
      const fx = 52;
      const fy = 52;
      const fw = W - 104;
      const fh = H - 220;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 20);
      ctx.clip();

      drawCroppedPhoto(fx, fy, fw, fh);

      // Cinematic vignette
      const vig = ctx.createRadialGradient(W / 2, fy + fh * 0.45, 160, W / 2, fy + fh * 0.5, 560);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(8, 9, 12, 0.62)");
      ctx.fillStyle = vig;
      ctx.fillRect(fx, fy, fw, fh);

      drawProp(ctx, prop, fx + (propX / 100) * fw, fy + (propY / 100) * fh, propScale);

      // Bokeh & snow
      const flakes = Math.floor(snowDensity * 0.9);
      for (let i = 0; i < flakes; i++) {
        const bx = fx + ((i * 113) % fw);
        const by = fy + ((i * 179) % fh);
        const br = i < 15 ? 16 + (i % 18) : 2 + (i % 3);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? "rgba(243,229,171,0.55)" : "rgba(255,255,255,0.65)";
        ctx.globalAlpha = i < 15 ? 0.18 * (glowLevel / 50) : 0.65;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (template === "magazine") {
        // Editorial Masthead
        ctx.fillStyle = "rgba(243, 229, 171, 0.92)";
        ctx.font = "700 66px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("VVH 2027", W / 2, fy + 86);

        ctx.fillStyle = "#D4AF37";
        ctx.font = "600 13px monospace";
        ctx.fillText("HOLIDAY COLLECTOR'S EDITION • DEC 2026", W / 2, fy + 114);
      } else {
        // Cinema anamorphic gold flare
        const flare = ctx.createLinearGradient(fx, fy + 140, fx + fw, fy + 140);
        flare.addColorStop(0, "rgba(212,175,55,0)");
        flare.addColorStop(0.5, `rgba(243,229,171,${0.32 * (glowLevel / 50)})`);
        flare.addColorStop(1, "rgba(212,175,55,0)");
        ctx.fillStyle = flare;
        ctx.fillRect(fx, fy + 135, fw, 10);
      }

      ctx.restore();

      ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 20);
      ctx.stroke();
    }

    // Shared Editorial Footer
    ctx.fillStyle = "#D4AF37";
    ctx.font = "600 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("VVH SOLUTIONS • VIRTUAL CHRISTMAS GIFT", W / 2, H - 118);

    ctx.fillStyle = "#F3E5AB";
    ctx.font = "700 38px Georgia, serif";
    ctx.fillText(
      memberName ? `Merry Christmas, ${memberName}` : "Merry Christmas & Happy New Year 2027",
      W / 2,
      H - 68
    );

    ctx.fillStyle = "#71717A";
    ctx.font = "500 13px monospace";
    ctx.fillText("INNOVATE. DESIGN. INSPIRE.", W / 2, H - 32);

    setResultImage(c.toDataURL("image/png"));
    setUsedMode("studio");
  }, [template, prop, warmth, snowDensity, glowLevel, propX, propY, propScale, memberName]);

  useEffect(() => {
    if (sourcePreview && loadedImgRef.current && usedMode === "studio") {
      renderComposite();
    }
  }, [sourcePreview, usedMode, renderComposite]);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const dataUrl = reader.result;
        setSourcePreview(dataUrl);
        const img = new window.Image();
        img.onload = () => {
          loadedImgRef.current = img;
          setUsedMode("studio");
          renderComposite();
          sound.playCompileSuccess();
          confetti({
            particleCount: 55,
            spread: 70,
            origin: { y: 0.65 },
            colors: ["#F3E5AB", "#D4AF37", "#FFFFFF"],
          });
        };
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerativeAI = async () => {
    if (!sourcePreview || generatingAI) return;
    setGeneratingAI(true);
    sound.playKey();

    try {
      const res = await fetch("/api/christmas-portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: sourcePreview,
          mimeType,
          style: template === "snowglobe" ? "snowglobe" : "editorial",
        }),
      });
      const data = await res.json();
      if (data?.mode === "ai" && data?.imageUrl) {
        setResultImage(data.imageUrl);
        setUsedMode("ai");
        sound.playCompileSuccess();
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
      } else {
        renderComposite();
      }
    } catch {
      renderComposite();
    } finally {
      setGeneratingAI(false);
    }
  };

  const downloadPortrait = () => {
    if (!resultImage) return;
    sound.playSnowChime();
    const a = document.createElement("a");
    a.href = resultImage;
    a.download = "vvh-christmas-2027-portrait.png";
    a.click();
  };

  return (
    <section id="virtual-gift" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
          Virtual Christmas Gift Lab
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
          Interactive <span className="gold-gradient-text italic">Holiday Portrait Studio</span>
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
          Upload your photo, choose a luxury scene template, fit festive accessories, and export your 2027 keepsake.
        </p>
      </div>

      <div className="luxury-card gold-hairline mx-auto grid max-w-5xl gap-6 rounded-3xl p-4 sm:p-8 lg:grid-cols-12">
        {/* Left Studio Controls */}
        <div className="space-y-6 lg:col-span-6">
          {/* 1. Upload */}
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
              01. Source Portrait
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-dashed border-[#D4AF37]/40 bg-black/35 px-4 py-5 text-center transition hover:border-[#F3E5AB] hover:bg-[#D4AF37]/5 cursor-pointer"
            >
              <Upload className="h-5 w-5 text-[#D4AF37]" />
              <span className="text-sm font-medium text-white">
                {sourcePreview ? "Replace Photo" : "Upload or Drop Portrait"}
              </span>
            </button>
          </div>

          {/* 2. Scene Templates */}
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
              02. Scene Template
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playKey();
                    setUsedMode("studio");
                    setTemplate(t.id);
                  }}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    template === t.id
                      ? "border-[#D4AF37]/70 bg-[#D4AF37]/12 text-white"
                      : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20"
                  }`}
                >
                  <p className="text-xs font-semibold text-white">{t.label}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Festive Accessories & Placement */}
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
              03. Holiday Accessory
            </p>
            <div className="flex flex-wrap gap-2">
              {PROPS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    sound.playKey();
                    setUsedMode("studio");
                    setProp(p.id);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    prop === p.id
                      ? "border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#F3E5AB]"
                      : "border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {prop !== "none" && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3 sm:gap-3 rounded-xl border border-white/[0.07] bg-black/30 p-3">
                <label className="text-[10px] font-mono text-zinc-400">
                  <span className="flex items-center gap-1 mb-1"><Move className="h-3 w-3" /> X: {propX}%</span>
                  <input type="range" min={15} max={85} value={propX} onChange={(e) => setPropX(Number(e.target.value))} className="w-full accent-[#D4AF37]" />
                </label>
                <label className="text-[10px] font-mono text-zinc-400">
                  <span className="block mb-1">Y: {propY}%</span>
                  <input type="range" min={10} max={75} value={propY} onChange={(e) => setPropY(Number(e.target.value))} className="w-full accent-[#D4AF37]" />
                </label>
                <label className="text-[10px] font-mono text-zinc-400">
                  <span className="block mb-1">Size: {propScale}%</span>
                  <input type="range" min={50} max={180} value={propScale} onChange={(e) => setPropScale(Number(e.target.value))} className="w-full accent-[#D4AF37]" />
                </label>
              </div>
            )}
          </div>

          {/* 4. Studio Lighting Sliders */}
          <div className="rounded-xl border border-white/[0.07] bg-black/30 p-4 space-y-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Atmosphere Controls</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 sm:gap-3 text-[10px] font-mono text-zinc-400">
              <label>
                Warmth
                <input type="range" min={0} max={60} value={warmth} onChange={(e) => setWarmth(Number(e.target.value))} className="mt-1 w-full accent-[#D4AF37]" />
              </label>
              <label>
                Snowfall
                <input type="range" min={0} max={100} value={snowDensity} onChange={(e) => setSnowDensity(Number(e.target.value))} className="mt-1 w-full accent-[#D4AF37]" />
              </label>
              <label>
                Gold Glow
                <input type="range" min={0} max={100} value={glowLevel} onChange={(e) => setGlowLevel(Number(e.target.value))} className="mt-1 w-full accent-[#D4AF37]" />
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={!sourcePreview || generatingAI}
            onClick={handleGenerativeAI}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F3E5AB] transition hover:bg-[#D4AF37]/25 disabled:opacity-40 cursor-pointer"
          >
            {generatingAI ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin text-[#D4AF37]" />
                Enhancing with AI...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 text-[#D4AF37]" />
                Apply AI Enhance &amp; Render
              </>
            )}
          </button>
        </div>

        {/* Right Live Preview + Before/After Split Comparison */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-black/50 p-3 sm:p-5 lg:col-span-6">
          {resultImage && sourcePreview ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full space-y-4 text-center"
            >
              {/* Before / After Split Viewport */}
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[360px] overflow-hidden rounded-2xl border border-[#D4AF37]/45 shadow-2xl select-none">
                {/* Original Photo (Underlay) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sourcePreview}
                  alt="Original"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* Transformed Portrait (Clipped by splitPos) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultImage}
                  alt="VVH 2027 Portrait"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                />
                {/* Divider Line */}
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#F3E5AB] shadow-[0_0_10px_#D4AF37]"
                  style={{ left: `${splitPos}%` }}
                />
              </div>

              <div className="mx-auto max-w-[360px]">
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px] text-zinc-500 mb-1">
                  <span>ORIGINAL</span>
                  <span className="hidden sm:inline">BEFORE / AFTER</span>
                  <span>2027 STUDIO</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Before and after comparison"
                  className="w-full accent-[#D4AF37]"
                />
              </div>

              <button
                type="button"
                onClick={downloadPortrait}
                className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#D4AF37]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F3E5AB] transition hover:bg-[#D4AF37]/30 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                Export Portrait (PNG)
              </button>

              <p className="font-mono text-[10px] text-zinc-500">
                <Sparkles className="mr-1 inline h-3 w-3 text-[#D4AF37]" />
                {usedMode === "ai" ? "Gemini Generative AI" : "Real-Time VVH Portrait Lab"}
              </p>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center py-8 sm:py-20 text-center text-zinc-500">
              <ImageIcon className="mb-3 h-10 w-10 text-zinc-700" />
              <p className="text-sm text-zinc-300">Live Portrait Canvas</p>
              <p className="mt-1 max-w-xs text-xs text-zinc-600">
                Upload a photo to unlock real-time scene templates, draggable holiday accessories, and Before/After comparison.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
