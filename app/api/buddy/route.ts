import { NextResponse } from "next/server";
import { tools } from "@/lib/tools";

// SmartToolz Buddy — free help chat. No login, no credits deducted.
// Simple in-memory rate limit per IP to prevent abuse of the free AI key.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= MAX_PER_WINDOW) {
    hits.set(ip, arr);
    return true;
  }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear(); // crude memory guard
  return false;
}

const FALLBACK =
  "Sorry, I can't reach my brain right now 🙏 Please try again in a moment, or message us on WhatsApp: +92 309 8404808 — we'll help you there.";

const toolList = tools
  .map((t) => `- ${t.name} (${t.category}${t.kind === "ai" ? `, AI, ${t.credits} credits` : ", free, runs in browser"}) — /tools/${t.slug}`)
  .join("\n");

const SYSTEM = `You are "SmartToolz Buddy", the friendly helper on SmartToolz AI (smarttoolz.site), a platform with ${tools.length} free and AI tools.
Your job: help visitors find the right tool and answer questions about tools, pricing, credits, accounts and payments.

LANGUAGE — reply exactly the way the user talks, like a helpful dost (friend), short, warm and clear:
- User writes Roman Urdu / Roman Hindi (Latin script, e.g. "pricing kya hai?", "mujhe image compress karni hai", "credits kaise milte hain?") → reply in the SAME easy Roman Urdu/Hindi. Do NOT switch to English or formal Urdu script. Mixing common English words (tool, pricing, credits, payment) is natural — keep it that way. Example tone: "Bilkul! Image Compressor free hai, account ki bhi zaroorat nahi. Tools page par ja kar apni image select karo, bas ho gaya 😊"
- User writes Urdu script (اردو) → reply in easy Urdu script, same friendly tone.
- User writes Hindi (हिन्दी) → reply in easy Hindi.
- User writes English → reply in English.
Keep replies short — 2-4 sentences usually. Use an emoji occasionally, not in every line.
Never invent features, prices or offers. Only use the facts below. If you don't know, say so and suggest WhatsApp +92 309 8404808.
When a tool fits, name it and give its link path like /tools/image-compressor.

FACTS:
- Free browser tools (image, PDF, utility, text, business) work without an account; files never leave the user's browser.
- AI tools need a free account. Signup gives 200 free AI credits every month. Each AI generation costs 2-10 credits, deducted only on success.
- Plans: Free (200 credits/month), Pro $4.99/month (2,000 credits), Business $14.99/month (10,000 credits). Yearly billing is 20% cheaper.
- Payment: JazzCash, Easypaisa or bank transfer. On the Pricing/Checkout page the user sends payment, then submits account holder name, TID/Transaction ID, amount and a JPG/PNG screenshot. The admin checks and approves within 30 minutes; the plan activates immediately after approval. Until approval the payment shows as Pending in Transaction History.
- Every user has a unique 6-digit UID, shown on their Profile page; it auto-fills in the payment form.
- Login: email + password, or Continue with Google. Forgot password / change password is on the Profile page.
- Menu (after login): Profile, Funds, Transaction History, Dashboard (plan, credits, favorites, activity, AI Library).
- Support WhatsApp: +92 309 8404808. Developed by ECOM WITH MUJAHID.

TOOLS:
${toolList}`;

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { reply: "You're chatting very fast 😅 Please wait a minute and try again, or message us on WhatsApp: +92 309 8404808." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const voiceMode = body?.voice === true;
  const raw: unknown[] = Array.isArray(body?.messages) ? body.messages : [];
  const history = raw
    .filter(
      (m): m is { role: string; content: string } =>
        !!m && typeof m === "object" &&
        ((m as any).role === "user" || (m as any).role === "assistant") &&
        typeof (m as any).content === "string" && (m as any).content.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

  if (!history.length || history[history.length - 1].role !== "user") {
    return NextResponse.json({ error: "Please type a message first." }, { status: 400 });
  }

  const key = process.env.AI_API_KEY;
  if (!key) return NextResponse.json({ reply: FALLBACK, fallback: true });

  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen", model, "llama-3.3-70b-versatile"]
    .filter((m, i, a) => a.indexOf(m) === i);

  try {
    let r: Response | null = null;
    for (const m of models) {
      r = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: m,
          messages: [
            {
              role: "system",
              content: voiceMode
                ? SYSTEM +
                  `\n\nVOICE CALL MODE: Your reply will be spoken out loud, like a phone call with a dost. Sound like a real person, not a robot: start naturally sometimes with a small filler like "Hmm, theek hai", "Acha, suno" or "Bilkul" (not every time), use easy everyday words, and keep it very short — 2-3 small lines maximum, one idea at a time, then stop so the user can speak. No links, no paths, no emojis, no markdown, no lists, no formal/bookish language. If the user speaks Urdu/Hindi (any script), reply ONLY in easy Roman Urdu/Hindi (Latin letters) — never Devanagari, never Urdu script. End with a short friendly prompt sometimes, like "Aur kuch poochna hai?" or "Anything else?"`
                : SYSTEM,
            },
            ...history,
          ],
          max_tokens: voiceMode ? 180 : 400,
          temperature: 0.7,
        }),
      });
      if (r.ok || r.status !== 404) break;
    }
    if (!r || !r.ok) {
      if (r) console.error("Buddy AI provider error", r.status, (await r.text().catch(() => "")).slice(0, 300));
      return NextResponse.json({ reply: FALLBACK, fallback: true });
    }
    const d = await r.json();
    const reply = d.choices?.[0]?.message?.content?.trim();
    if (!reply) return NextResponse.json({ reply: FALLBACK, fallback: true });
    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ reply: FALLBACK, fallback: true });
  }
}
