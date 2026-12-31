import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validAdminCookie } from "@/lib/adminAuth";

const PLAN_CREDITS: Record<string, number> = { free: 200, pro: 2000, business: 10000 };

export async function POST(req: Request) {
  const c = await cookies();
  if (!validAdminCookie(c.get("st_admin")?.value))
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey)
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set in Vercel yet. Add it (Supabase → Settings → API → service_role key), redeploy, then try again." }, { status: 503 });
  const { email, amount, currency, method, plan, note } = await req.json().catch(() => ({}));
  if (!email || !amount || !method || !plan)
    return NextResponse.json({ error: "Email, amount, method and plan are required." }, { status: 400 });
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=representation" };
  const profRes = await fetch(`${url}/rest/v1/profiles?email=eq.${encodeURIComponent(String(email).toLowerCase())}&select=id,email,plan`, { headers });
  const profiles = await profRes.json().catch(() => []);
  if (!Array.isArray(profiles) || !profiles.length)
    return NextResponse.json({ error: "No user found with this email. The user must sign up first, then add the payment." }, { status: 404 });
  const user = profiles[0];
  const payRes = await fetch(`${url}/rest/v1/payments`, { method: "POST", headers, body: JSON.stringify({ user_id: user.id, amount: Number(amount), currency: currency || "PKR", method, status: "verified", note: note || `Manual ${method} payment added by admin` }) });
  if (!payRes.ok) return NextResponse.json({ error: "Payment could not be saved: " + (await payRes.text()).slice(0, 200) }, { status: 500 });
  const credits = PLAN_CREDITS[plan] ?? 200;
  await fetch(`${url}/rest/v1/profiles?id=eq.${user.id}`, { method: "PATCH", headers, body: JSON.stringify({ plan, ai_credits: credits }) });
  const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await fetch(`${url}/rest/v1/subscriptions`, { method: "POST", headers, body: JSON.stringify({ user_id: user.id, plan, status: "active", provider: method, current_period_end: end }) });
  await fetch(`${url}/rest/v1/audit_logs`, { method: "POST", headers, body: JSON.stringify({ actor_email: "admin", action: "manual_payment", detail: `${method} ${amount} ${currency || "PKR"} for ${email}, plan ${plan} activated` }) });
  return NextResponse.json({ ok: true, message: `Payment saved and ${plan} plan activated for ${email} with ${credits} credits (30 days).` });
}
