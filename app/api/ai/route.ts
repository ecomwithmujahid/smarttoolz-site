import { NextResponse } from "next/server";
import { toolBySlug } from "@/lib/tools";

export async function POST(req: Request) {
  const { slug, input } = await req.json().catch(() => ({}));
  const tool = toolBySlug(slug);
  if (!tool || tool.kind !== "ai") return NextResponse.json({ error: "Unknown AI tool." }, { status: 400 });
  if (!input || typeof input !== "string" || !input.trim()) return NextResponse.json({ error: "Please enter something first." }, { status: 400 });
  if (input.length > 12000) return NextResponse.json({ error: "Input is too long (max 12,000 characters)." }, { status: 400 });
  const key = process.env.AI_API_KEY;
  if (!key) return NextResponse.json({ error: "AI is not configured yet on this site." }, { status: 503 });

  // Credits: logged-in users spend credits; guests must log in (free 200 credits on signup).
  const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  let userId: string | null = null;
  let creditsLeft: number | null = null;
  const cost = tool.credits || 5;
  if (supaUrl && serviceKey) {
    if (!token) return NextResponse.json({ error: "Please log in to use AI tools. You get 200 free credits when you sign up.", code: "login_required" }, { status: 401 });
    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
    const userRes = await fetch(`${supaUrl}/auth/v1/user`, { headers: { apikey: serviceKey, Authorization: `Bearer ${token}` } });
    if (!userRes.ok) return NextResponse.json({ error: "Your session has expired. Please log in again.", code: "login_required" }, { status: 401 });
    const user = await userRes.json().catch(() => ({}));
    userId = user.id;
    const profRes = await fetch(`${supaUrl}/rest/v1/profiles?id=eq.${userId}&select=ai_credits,plan,status`, { headers });
    const profiles = await profRes.json().catch(() => []);
    const profile = Array.isArray(profiles) ? profiles[0] : null;
    if (!profile) return NextResponse.json({ error: "Profile not found. Please log in again." }, { status: 404 });
    if (profile.status !== "active") return NextResponse.json({ error: "Your account is suspended. Please contact support." }, { status: 403 });
    if (profile.ai_credits < cost)
      return NextResponse.json({ error: `You are out of credits (${profile.ai_credits} left, this tool needs ${cost}). Get the Pro plan for 2,000 credits.`, code: "no_credits" }, { status: 402 });
    creditsLeft = profile.ai_credits - cost;
  }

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
    if (!r || !r.ok) {
      if (r) console.error("AI provider error", r.status, (await r.text().catch(() => "")).slice(0, 300));
      return NextResponse.json({ error: "AI provider error. No credits were deducted — please try again." }, { status: 502 });
    }
    const d = await r.json();
    const result = d.choices?.[0]?.message?.content;
    if (!result) return NextResponse.json({ error: "AI returned an empty result. No credits were deducted." }, { status: 502 });

    // Deduct credits + save activity/library only after a real result.
    if (supaUrl && serviceKey && userId && creditsLeft !== null) {
      const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
      await fetch(`${supaUrl}/rest/v1/profiles?id=eq.${userId}`, { method: "PATCH", headers, body: JSON.stringify({ ai_credits: creditsLeft }) });
      await fetch(`${supaUrl}/rest/v1/activity`, { method: "POST", headers, body: JSON.stringify({ user_id: userId, tool_slug: slug }) });
      await fetch(`${supaUrl}/rest/v1/ai_library`, { method: "POST", headers, body: JSON.stringify({ user_id: userId, tool_slug: slug, input: input.slice(0, 2000), output: result.slice(0, 8000) }) });
    }
    return NextResponse.json({ result, credits_left: creditsLeft, cost });
  } catch {
    return NextResponse.json({ error: "Could not reach the AI provider. No credits were deducted." }, { status: 502 });
  }
}
