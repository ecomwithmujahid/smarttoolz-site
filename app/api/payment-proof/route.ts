import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Payment system is not configured yet." }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  if (!b.email || !b.screenshot) return NextResponse.json({ error: "Account email and payment screenshot are required." }, { status: 400 });
  if (!b.uid || !String(b.uid).trim()) return NextResponse.json({ error: "Please enter your UID." }, { status: 400 });
  if (!b.amount || Number(b.amount) <= 0) return NextResponse.json({ error: "Please enter the amount paid." }, { status: 400 });
  if (!b.account_name || !String(b.account_name).trim()) return NextResponse.json({ error: "Please enter the account holder name you paid from." }, { status: 400 });
  if (!b.tid || !String(b.tid).trim()) return NextResponse.json({ error: "Please enter the TID / Transaction ID." }, { status: 400 });
  if (!/^data:image\/(jpeg|jpg|png);/.test(String(b.screenshot))) return NextResponse.json({ error: "Screenshot must be a JPG or PNG image." }, { status: 400 });
  if (String(b.screenshot).length > 3_000_000) return NextResponse.json({ error: "Screenshot is too large. Please upload a smaller image." }, { status: 400 });

  // AI check of the screenshot (Gemini vision) — advisory only, admin gives final approval.
  let verdict = "needs_review";
  let detail = "AI check unavailable. Admin will review manually.";
  const aiKey = process.env.AI_API_KEY;
  if (aiKey) {
    try {
      const base64 = String(b.screenshot).split(",")[1] || "";
      const mime = String(b.screenshot).match(/^data:(image\/[a-z]+);/)?.[1] || "image/jpeg";
      const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen"];
      for (const model of models) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": aiKey },
          body: JSON.stringify({ contents: [{ parts: [
            { text: `This is a payment screenshot a user submitted for a SmartToolz AI subscription (plan: ${b.plan}, amount claimed: ${b.amount} PKR, method: ${b.method}). Read the screenshot carefully. Reply ONLY as JSON: {"looks_like_payment": true/false, "amount_seen": "...", "receiver_seen": "...", "transaction_id": "...", "date_seen": "...", "notes": "short"}. If it is not a payment receipt/screenshot, looks_like_payment=false.` },
            { inline_data: { mime_type: mime, data: base64 } },
          ] }] }),
        });
        if (r.status === 404) continue;
        const d = await r.json().catch(() => ({}));
        const text = d?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") || "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          verdict = parsed.looks_like_payment ? "ai_looks_valid" : "ai_suspicious";
          detail = `Amount seen: ${parsed.amount_seen || "?"} · Receiver: ${parsed.receiver_seen || "?"} · Txn: ${parsed.transaction_id || "?"} · Date: ${parsed.date_seen || "?"} · ${parsed.notes || ""}`;
        }
        break;
      }
    } catch { /* keep needs_review */ }
  }

  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
  const accountName = String(b.account_name).trim();
  const tid = String(b.tid).trim();
  const base = {
    email: String(b.email).toLowerCase(), uid: b.uid || null, plan: b.plan || "pro",
    amount: b.amount ? Number(b.amount) : null, method: b.method || null,
    screenshot: b.screenshot, ai_verdict: verdict, status: "pending",
  };
  // Prefer dedicated columns; if they don't exist yet, keep the values in ai_detail.
  let r = await fetch(`${url}/rest/v1/payment_proofs`, { method: "POST", headers,
    body: JSON.stringify({ ...base, account_name: accountName, tid, ai_detail: detail }) });
  if (!r.ok) {
    r = await fetch(`${url}/rest/v1/payment_proofs`, { method: "POST", headers,
      body: JSON.stringify({ ...base, ai_detail: `Account name: ${accountName} · TID: ${tid} · ${detail}` }) });
  }
  if (!r.ok) return NextResponse.json({ error: "Could not submit. Please try again or WhatsApp us." }, { status: 500 });
  return NextResponse.json({ ok: true, message: "Payment submitted successfully. The admin will check and approve it within 30 minutes. Your plan will stay inactive until approval — as soon as the admin approves, your plan activates immediately. You can track it in Transaction History (status: Pending)." });
}
