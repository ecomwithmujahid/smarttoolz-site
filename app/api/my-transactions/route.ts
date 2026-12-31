import { NextResponse } from "next/server";

// Logged-in user's own payment history (payment_proofs matched by account email)
// plus current plan/credits for the Funds page. Token verified with Supabase.
export async function GET(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Payment system is not configured yet." }, { status: 503 });
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return NextResponse.json({ error: "Please log in to see your transactions.", code: "login_required" }, { status: 401 });

  const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
  if (!userRes.ok) return NextResponse.json({ error: "Your session has expired. Please log in again.", code: "login_required" }, { status: 401 });
  const user = await userRes.json().catch(() => ({}));
  const email = String(user.email || "").toLowerCase();
  if (!email) return NextResponse.json({ error: "Account email not found. Please log in again." }, { status: 400 });

  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const [proofRes, profRes] = await Promise.all([
    fetch(`${url}/rest/v1/payment_proofs?email=eq.${encodeURIComponent(email)}&select=*&order=created_at.desc&limit=50`, { headers }),
    fetch(`${url}/rest/v1/profiles?id=eq.${user.id}&select=plan,ai_credits`, { headers }),
  ]);
  const proofs = proofRes.ok ? await proofRes.json().catch(() => []) : [];
  const profiles = profRes.ok ? await profRes.json().catch(() => []) : [];
  const profile = Array.isArray(profiles) ? profiles[0] : null;

  const transactions = (Array.isArray(proofs) ? proofs : []).map((pr: any) => {
    // account_name/tid may live in dedicated columns or, for older rows, inside ai_detail.
    const detail = String(pr.ai_detail || "");
    const nameMatch = detail.match(/Account name:\s*([^·]+)/);
    const tidMatch = detail.match(/TID:\s*([^·]+)/);
    return {
      id: pr.id,
      date: pr.created_at,
      plan: pr.plan,
      amount: pr.amount,
      method: pr.method,
      account_name: pr.account_name || (nameMatch ? nameMatch[1].trim() : null),
      tid: pr.tid || (tidMatch ? tidMatch[1].trim() : null),
      status: pr.status || "pending",
    };
  });

  return NextResponse.json({
    email,
    plan: profile?.plan || "free",
    credits: profile?.ai_credits ?? null,
    transactions,
  });
}
