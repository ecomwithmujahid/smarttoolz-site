import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validAdminCookie } from "@/lib/adminAuth";

function ctx() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url, headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" } };
}
async function guard() {
  const c = await cookies();
  return validAdminCookie(c.get("st_admin")?.value);
}
export async function GET() {
  if (!(await guard())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const s = ctx(); if (!s) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not set." }, { status: 503 });
  const r = await fetch(`${s.url}/rest/v1/payment_methods?select=*&order=created_at.asc`, { headers: s.headers });
  const data = await r.json().catch(() => []);
  if (!r.ok) return NextResponse.json({ error: "payment_methods table missing. Run the SQL given by Marley in Supabase SQL Editor first." }, { status: 500 });
  return NextResponse.json({ methods: data });
}
export async function POST(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const s = ctx(); if (!s) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not set." }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  if (!b.method || !b.account_number) return NextResponse.json({ error: "Method and account number are required." }, { status: 400 });
  const r = await fetch(`${s.url}/rest/v1/payment_methods`, { method: "POST", headers: s.headers, body: JSON.stringify({
    method: b.method, bank_name: b.bank_name || null, account_title: b.account_title || null,
    account_number: b.account_number, iban: b.iban || null, instructions: b.instructions || null, active: true,
  }) });
  if (!r.ok) return NextResponse.json({ error: "Could not save: " + (await r.text()).slice(0, 200) }, { status: 500 });
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const s = ctx(); if (!s) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not set." }, { status: 503 });
  const { id } = await req.json().catch(() => ({}));
  const r = await fetch(`${s.url}/rest/v1/payment_methods?id=eq.${Number(id)}`, { method: "DELETE", headers: s.headers });
  if (!r.ok) return NextResponse.json({ error: "Could not delete." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
