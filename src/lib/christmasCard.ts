export const frames = [
  { name: "Evergreen", edge: "#031c1b", sky: "#175447", jewel: "#bc263b" },
  { name: "Cranberry", edge: "#32091a", sky: "#882f43", jewel: "#176658" },
  { name: "Midnight", edge: "#080f2a", sky: "#264677", jewel: "#406cac" },
];

export type Card = {
  recipient: string;
  message: string;
  sender: string;
  frame: typeof frames[number];
};

type Context = CanvasRenderingContext2D;

// Wrap by words first. Split long words only at grapheme boundaries.
function wrap(ctx: Context, text: string, width: number) {
  const lines: string[] = [];
  const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  for (const paragraph of text.trim().split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const { segment } of graphemes.segment(word)) {
        if (line && ctx.measureText(line + segment).width > width) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function drawCard(ctx: Context, card: Card) {
  const { frame, sender, recipient, message } = card;
  const serif = getComputedStyle(document.documentElement).getPropertyValue("--font-serif").trim() || "Georgia";
  const gold = ctx.createLinearGradient(40, 0, 1040, 500);
  ["#d9a854", "#fff2bd", "#eab964", "#fff3bf", "#c99647"].forEach((c, i) => gold.addColorStop(i / 4, c));
  const sky = ctx.createRadialGradient(540, 320, 10, 540, 510, 820);
  sky.addColorStop(0, frame.sky);
  sky.addColorStop(1, frame.edge);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 2;

  function star(x: number, y: number, radius: number, points = 4) {
    ctx.beginPath();
    for (let j = 0; j < points * 2; j++) {
      const angle = Math.PI * j / points;
      const r = j % 2 ? radius * 0.28 : radius;
      ctx.lineTo(x + Math.sin(angle) * r, y - Math.cos(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Keep the winter sky and forest still while editing the message.
  let seed = 2026;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.fillStyle = gold;
  for (let i = 0; i < 380; i++) {
    const x = 60 + random() * 960, y = 62 + random() * 1210;
    if (x > 118 && x < 962 && y > 285 && y < 1070) continue;
    ctx.globalAlpha = 0.25 + random() * 0.7;
    star(x, y, i % 9 ? random() * 4 + 1 : 10);
  }
  ctx.globalAlpha = 1;
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = frame.edge;
    ctx.globalAlpha = 0.4 + layer * 0.3;
    for (let i = 0; i < 42; i++) {
      const x = i * 27;
      const height = 55 + random() * 115 + Math.pow(Math.abs(x - 540) / 540, 3) * 230;
      const base = 1210 + layer * 44;
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const y = base - height + height * j * 0.16;
        const half = height * (0.06 + j * 0.026);
        ctx.moveTo(x, y);
        ctx.lineTo(x - half, y + height * 0.36);
        ctx.lineTo(x + half, y + height * 0.36);
      }
      ctx.fill();
    }
    ctx.fillRect(0, 1210 + layer * 44, 1080, 150);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  for (const inset of [32, 49]) {
    ctx.lineWidth = inset === 32 ? 4 : 1.5;
    ctx.strokeRect(inset, inset, 1080 - inset * 2, 1350 - inset * 2);
  }
  for (const x of [49, 1031]) for (const y of [49, 1301]) star(x, y, 23);

  function ornament(x: number, y: number, radius: number, golden: boolean) {
    ctx.fillStyle = gold;
    ctx.fillRect(x - 1, 49, 2, y - radius - 49);
    ctx.fillRect(x - 12, y - radius - 12, 24, 18);
    const ball = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.48, 1, x, y, radius);
    ball.addColorStop(0, golden ? "#fff7d9" : "#ffd9aa");
    ball.addColorStop(0.34, golden ? "#e8be68" : frame.jewel);
    ball.addColorStop(0.92, golden ? "#8d5021" : frame.edge);
    ball.addColorStop(1, "#dfb66e");
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff1be";
    star(x, y, radius * 0.48, 8);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      star(x + Math.cos(a) * radius * 0.72, y + Math.sin(a) * radius * 0.72, 3);
    }
  }
  for (const side of [-1, 1]) {
    ornament(540 + side * 382, 244, 59, false);
    ornament(540 + side * 270, 157, 34, true);
  }
  ctx.fillStyle = gold;
  star(540, 146, 66, 8);
  star(460, 166, 12);
  star(620, 166, 12);
  ctx.font = `italic 600 128px ${serif}, serif`;
  ctx.fillText("Merry", 540, 304, 505);
  ctx.font = `600 168px ${serif}, serif`;
  ctx.fillText("Christmas", 540, 450, 850);
  ctx.fillRect(328, 557, 182, 2);
  ctx.fillRect(570, 557, 182, 2);
  star(540, 558, 16);
  const hasTo = !!recipient.trim();
  ctx.font = `italic 600 65px ${serif}, serif`;
  if (hasTo) ctx.fillText(recipient.trim(), 540, 646, 828);

  const top = hasTo ? 710 : 605;
  let size = 45;
  let lines: string[];
  do {
    ctx.font = `${size}px Georgia, serif`;
    lines = wrap(ctx, message, 812);
    if (lines.length * size * 1.42 <= 1000 - top) break;
    size -= 1;
  } while (size >= 26);
  const fits = size >= 26;
  ctx.fillStyle = "#fffaf0";
  if (fits) {
    lines.forEach((line, i) => ctx.fillText(line, 540, (top + 1000) / 2 + (i - (lines.length - 1) / 2) * size * 1.42));
  } else {
    ctx.font = "32px sans-serif";
    ctx.fillText("Please shorten your message", 540, 845);
  }
  ctx.fillStyle = gold;
  ctx.font = `italic 600 53px ${serif}, serif`;
  if (sender.trim()) ctx.fillText("— " + sender.trim(), 540, 1060, 735);
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.letterSpacing = "6px";
  ctx.fillText("VVH SOLUTIONS", 543, 1232);
  ctx.letterSpacing = "0px";
  ctx.fillRect(178, 1231, 118, 2);
  ctx.fillRect(784, 1231, 118, 2);
  star(316, 1232, 9);
  star(764, 1232, 9);
  return fits;
}
