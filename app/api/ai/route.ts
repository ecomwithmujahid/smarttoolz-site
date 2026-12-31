import { NextResponse } from "next/server";
import { toolBySlug } from "@/lib/tools";
export async function POST(req: Request) {
  const { slug, input } = await req.json().catch(() => ({}));
  const tool = toolBySlug(slug);
  if (!tool || tool.kind !== "ai") return NextResponse.json({ error: "Unknown AI tool." }, { status: 400 });
  if (!input || typeof input !== "string" || !input.trim()) return NextResponse.json({ error: "Please enter something first." }, { status: 400 });
  if (input.length > 12000) return NextResponse.json({ error: "Input is too long (max 12,000 characters)." }, { status: 400 });
  const key = process.env.AI_API_KEY;
  if (!key) return NextResponse.json({ error: "AI is not configured yet on this site. The owner needs to add an AI_API_KEY in Vercel environment variables. No fake result is shown." }, { status: 503 });
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen", model, "llama-3.3-70b-versatile"].filter((m, i, a) => a.indexOf(m) === i);
  try {
    let r: Response | null = null;
    for (const m of models) {
      r = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: m, messages: [{ role: "system", content: tool.prompt }, { role: "user", content: input }] }),
      });
      if (r.ok || r.status !== 404) break;
    }
    if (!r) return NextResponse.json({ error: "Could not reach the AI provider. Please try again later." }, { status: 502 });
    if (!r.ok) {
      const detail = (await r.text().catch(() => "")).slice(0, 300);
      console.error("AI provider error", r.status, detail);
      return NextResponse.json({ error: `The AI provider returned an error (${r.status}). Please try again later.` }, { status: 502 });
    }
    const d = await r.json();
    const result = d.choices?.[0]?.message?.content;
    if (!result) return NextResponse.json({ error: "The AI provider returned an empty result." }, { status: 502 });
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json({ error: "Could not reach the AI provider. Please try again later." }, { status: 502 });
  }
}
