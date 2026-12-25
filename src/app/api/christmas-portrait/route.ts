import { NextResponse } from "next/server";

const STYLE_PROMPTS: Record<string, string> = {
  editorial:
    "Transform this person into a luxury editorial Christmas & New Year 2027 portrait. Keep their exact face and identity, dress them in an elegant winter velvet blazer or festive evening attire with subtle champagne gold bokeh lights, soft falling snow, and warm cinematic studio lighting.",
  snowglobe:
    "Transform this person's photo into a magical winter wonderland Christmas portrait. Keep their exact face and identity, add cozy luxury winter knitwear or a stylish festive scarf, soft glowing frost, twinkling golden holiday lights, and gentle snowfall.",
  crimson:
    "Transform this person's photo into a rich, warm fireside Christmas celebration portrait. Keep their exact face and identity, add festive deep crimson and gold holiday accents, warm candlelight bokeh, subtle Christmas tree lights in the background, and ultra-crisp photography.",
};

export async function POST(req: Request) {
  try {
    const { imageBase64, mimeType, style } = await req.json();

    if (!imageBase64 || !mimeType) {
      return NextResponse.json({ error: "Missing image data." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Gracefully fall back to the client-side Luxury Portrait Studio renderer
      return NextResponse.json({ mode: "studio" });
    }

    const prompt = STYLE_PROMPTS[style] || STYLE_PROMPTS.editorial;
    const base64Clean = String(imageBase64).replace(/^data:[^;]+;base64,/, "");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: base64Clean,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
          },
        }),
      }
    );

    if (!response.ok) {
      return NextResponse.json({ mode: "studio" });
    }

    const result = await response.json();
    const parts = result?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(
      (p: { inlineData?: { data?: string; mimeType?: string } }) => p.inlineData?.data
    );

    if (!imagePart?.inlineData?.data) {
      return NextResponse.json({ mode: "studio" });
    }

    const outMime = imagePart.inlineData.mimeType || "image/png";
    return NextResponse.json({
      mode: "ai",
      imageUrl: `data:${outMime};base64,${imagePart.inlineData.data}`,
    });
  } catch {
    return NextResponse.json({ mode: "studio" });
  }
}
