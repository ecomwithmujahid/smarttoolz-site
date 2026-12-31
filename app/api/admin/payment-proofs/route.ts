import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validAdminCookie } from "@/lib/adminAuth";

function ctx() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url, headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" } };
}
async function guard() { const c = await cookies(); return validAdminCookie(c.get("st_admin")?.value); }
const PLAN_CREDITS: Record<string, number> = { free: 200, pro: 2000, business: 10000 };

export async function GET() {
  if (!(await guard())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const s = ctx(); if (!s) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const r = await fetch(`${s.url}/rest/v1/payment_proofs?select=*&order=created_at.desc&limit=30`, { headers: s.headers });
  if (!r.ok) return NextResponse.json({ proofs: [] });
  return NextResponse.json({ proofs: await r.json().catch(() => []) });
}

export async function POST(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const s = ctx(); if (!s) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const { id, action } = await req.json().catch(() => ({}));
  const pr = await fetch(`${s.url}/rest/v1/payment_proofs?id=eq.${Number(id)}&select=*`, { headers: s.headers });
  const proofs = await pr.json().catch(() => []);
  if (!Array.isArray(proofs) || !proofs.length) return NextResponse.json({ error: "Proof not found." }, { status: 404 });
  const proof = proofs[0];
  if (action === "reject") {
    await fetch(`${s.url}/rest/v1/payment_proofs?id=eq.${proof.id}`, { method: "PATCH", headers: s.headers, body: JSON.stringify({ status: "rejected" }) });
    return NextResponse.json({ ok: true, message: "Rejected." });
  }
  // approve: activate plan
  const profRes = await fetch(`${s.url}/rest/v1/profiles?email=eq.${encodeURIComponent(proof.email)}&select=id,email`, { headers: s.headers });
  const profiles = await profRes.json().catch(() => []);
  if (!Array.isArray(profiles) || !profiles.length)
    return NextResponse.json({ error: "No user account with email " + proof.email + ". User must sign up first." }, { status: 404 });
  const user = profiles[0];
  const plan = proof.plan || "pro";
  await fetch(`${s.url}/rest/v1/payments`, { method: "POST", headers: s.headers, body: JSON.stringify({ user_id: user.id, amount: proof.amount || 0, currency: "PKR", method: proof.method || "manual", status: "verified", note: "Approved from payment proof #" + proof.id }) });
  await fetch(`${s.url}/rest/v1/profiles?id=eq.${user.id}`, { method: "PATCH", headers: s.headers, body: JSON.stringify({ plan, ai_credits: PLAN_CREDITS[plan] ?? 200 }) });
  const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await fetch(`${s.url}/rest/v1/subscriptions`, { method: "POST", headers: s.headers, body: JSON.stringify({ user_id: user.id, plan, status: "active", provider: proof.method || "manual", current_period_end: end }) });
  await fetch(`${s.url}/rest/v1/payment_proofs?id=eq.${proof.id}`, { method: "PATCH", headers: s.headers, body: JSON.stringify({ status: "approved" }) });
  await fetch(`${s.url}/rest/v1/audit_logs`, { method: "POST", headers: s.headers, body: JSON.stringify({ actor_email: "admin", action: "payment_proof_approved", detail: `Proof #${proof.id} ${proof.email} plan ${plan}` }) });
  return NextResponse.json({ ok: true, message: `Approved. ${plan} plan activated for ${proof.email}.` });
}
