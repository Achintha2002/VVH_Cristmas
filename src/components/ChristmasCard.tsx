"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Share2 } from "lucide-react";
import { drawCard, frames, type Card } from "@/lib/christmasCard";

const greetings = [
  ["Warm wishes", "May your Christmas be filled with long conversations, familiar laughter and the joy of being together."],
  ["Thank you", "You made this year brighter. Thank you for the kindness you shared and the little things you did that meant so much."],
  ["සිංහල", "ආදරයත් සතුටත් පිරුණු සුබ නත්තලක් වේවා! ඔබේ හැම සිහිනයක්ම සැබෑ වන සුන්දර නව වසරක් වේවා!"],
];
const input = "mt-2 w-full rounded-xl border border-white/15 bg-black/25 px-4 py-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-[#e8cb79] sm:text-sm";
const action = "flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-xs sm:px-4 sm:text-sm font-semibold disabled:cursor-default disabled:opacity-50";

function download(file: File) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function ChristmasCard({ memberName }: { memberName: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [card, setCard] = useState<Card>({
    sender: memberName, recipient: "", message: greetings[0][1], frame: frames[0],
  });
  const [rendered, setRendered] = useState<{ card: Card; file?: File; error?: string }>();
  const [fallback, setFallback] = useState(false);
  const [sharing, setSharing] = useState(false);
  const file = rendered?.card === card ? rendered.file : undefined;
  const error = rendered?.card === card ? rendered.error : "";
  const caption = [card.recipient.trim(), "Merry Christmas!", card.message.trim(), card.sender.trim(), "VVH Solutions"].filter(Boolean).join("\n");

  function edit(change: Partial<Card>) {
    setFallback(false);
    setCard(current => ({ ...current, ...change }));
  }

  useEffect(() => {
    let cancelled = false;
    const preview = canvas.current!;
    async function render() {
      const serif = getComputedStyle(document.documentElement).getPropertyValue("--font-serif").trim();
      if (serif) {
        await Promise.allSettled([document.fonts.load(`italic 600 128px ${serif}`), document.fonts.load(`600 168px ${serif}`)]);
      }
      if (cancelled) return;
      const ctx = preview.getContext("2d");
      if (!ctx) throw new Error();
      if (!drawCard(ctx, card)) {
        setRendered({ card, error: "Shorten the message or remove some line breaks to fit the frame." });
        return;
      }
      if (!card.message.trim()) {
        setRendered({ card, error: "Write a message or choose a greeting." });
        return;
      }
      preview.toBlob(blob => {
        if (cancelled) return;
        if (!blob) return setRendered({ card, error: "Couldn’t export this card. Try another frame." });
        setRendered({ card, file: new File([blob], "VVH-Christmas.png", { type: "image/png" }) });
      }, "image/png");
    }
    render().catch(() => {
      if (!cancelled) setRendered({ card, error: "Couldn’t create the card. Try another browser." });
    });
    return () => { cancelled = true; };
  }, [card]);

  async function share() {
    if (!file || sharing) return;
    setSharing(true);
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Merry Christmas · VVH Solutions" });
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
    } finally {
      setSharing(false);
    }
    setFallback(true);
  }

  return (
    <section id="cards" aria-labelledby="card-title" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-10 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#d4af37]">VVH Solutions · Holiday post</p>
        <h2 id="card-title" className="mt-3 font-serif text-4xl font-semibold text-white sm:text-6xl">
          Send a <span className="gold-gradient-text italic">Christmas Card</span>
        </h2>
        <p className="mt-3 text-sm text-zinc-400">Write a wish for anyone. Your card stays on this device until you share it.</p>
      </div>
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <div className="luxury-card gold-hairline min-w-0 space-y-6 rounded-3xl p-5 text-sm text-zinc-200 sm:p-8">
          <div className="grid gap-3 min-[440px]:grid-cols-2">
            <label>To<input className={input} value={card.recipient} maxLength={42} placeholder="Recipient’s name" onChange={e => edit({ recipient: e.target.value })} /></label>
            <label>From<input className={input} value={card.sender} maxLength={42} placeholder="Your name" onChange={e => edit({ sender: e.target.value })} /></label>
          </div>
          <div>
            <div className="flex justify-between">
              <label htmlFor="card-message">Your message</label>
              <span className="font-mono text-xs text-zinc-400">{card.message.length} / 220</span>
            </div>
            <textarea id="card-message" className={input} rows={5} maxLength={220} value={card.message} onChange={e => edit({ message: e.target.value })} />
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Suggested messages">
              {greetings.map(([title, message]) => (
                <button key={title} onClick={() => edit({ message })} aria-pressed={card.message === message}
                  className="cursor-pointer rounded-full border border-white/15 px-3 py-2 text-xs hover:border-[#e8cb79] aria-pressed:border-[#d4af37]/60 aria-pressed:text-[#f3e5ab]">{title}</button>
              ))}
            </div>
          </div>
          <fieldset>
            <legend className="mb-3">Frame colour</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {frames.map(frame => (
                <button key={frame.name} onClick={() => edit({ frame })} aria-pressed={card.frame === frame}
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-white/10 py-3 text-[11px] sm:text-xs hover:border-white/40 aria-pressed:border-[#e8cb79] aria-pressed:bg-[#d4af37]/10">
                  <span className="grid size-8 place-items-center rounded-full border border-[#f3e5ab]/60" style={{ background: frame.sky }}>
                    {card.frame === frame && <Check size={16} />}
                  </span>
                  {frame.name}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mx-auto w-full max-w-[430px]">
          <canvas ref={canvas} width={1080} height={1350} role="img" aria-label={caption} className="block h-auto w-full rounded-lg shadow-2xl" />
          <div className="mt-5 grid gap-3 min-[440px]:grid-cols-2">
            <button className={action + " bg-[#f3dfa3] text-[#23190e] hover:brightness-110"} disabled={!file} onClick={() => file && download(file)}>
              <Download size={17} /> Download PNG
            </button>
            <button className={action + " border border-emerald-300/40 bg-emerald-300/10 text-emerald-100 hover:bg-emerald-300/20"} disabled={!file || sharing} onClick={share}>
              <Share2 size={17} /> Share card
            </button>
          </div>
          <div role="status" className="mt-3 text-center text-xs leading-5 text-zinc-400">
            {error ? <p className="text-rose-200">{error}</p> : fallback ? (
              <p>This browser can’t share image files directly. Download the PNG, then attach it in WhatsApp.{" "}
                <a className="text-emerald-200 underline" href={`https://wa.me/?text=${encodeURIComponent(caption)}`} target="_blank" rel="noopener noreferrer">Open WhatsApp with message only</a>
              </p>
            ) : "1080 × 1350 px · Choose WhatsApp or another app from the share menu."}
          </div>
        </div>
      </div>
    </section>
  );
}
