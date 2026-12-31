import { NextResponse } from "next/server";
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ methods: [] });
  const r = await fetch(`${url}/rest/v1/payment_methods?select=method,bank_name,account_title,account_number,iban,instructions&active=eq.true&order=created_at.asc`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store",
  });
  if (!r.ok) return NextResponse.json({ methods: [] });
  return NextResponse.json({ methods: await r.json().catch(() => []) });
}
