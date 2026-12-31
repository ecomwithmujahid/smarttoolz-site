"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import SetupRequired from "@/components/SetupRequired";
import { strongPassword } from "@/components/AuthForm";
import { UidCard } from "@/components/UserUid";

const PLAN_MAX: Record<string, number> = { free: 200, pro: 2000, business: 10000 };

export default function Profile() {
  const [email, setEmail] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [plan, setPlan] = useState("free");
  const [memberSince, setMemberSince] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const sb = getSupabase(); if (!sb) { setLoading(false); return; }
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setEmail(data.user.email || null);
      setMemberSince(data.user.created_at || null);
      const uid = data.user.id;
      const [{ data: p }, { data: subs }] = await Promise.all([
        sb.from("profiles").select("plan, ai_credits, created_at").eq("id", uid).single(),
        sb.from("subscriptions").select("plan, status, current_period_end").eq("user_id", uid).order("created_at", { ascending: false }).limit(1),
      ]);
      if (p) { setPlan(p.plan); setCredits(p.ai_credits); if (!data.user.created_at && p.created_at) setMemberSince(p.created_at); }
      if (subs && subs[0]?.current_period_end) setExpiry(subs[0].current_period_end);
      setLoading(false);
    });
  }, []);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!strongPassword(pw)) { setMsg("⚠️ Password must be at least 8 characters with uppercase, lowercase, a number and a special character."); return; }
    if (pw !== pw2) { setMsg("⚠️ Passwords do not match."); return; }
    const sb = getSupabase(); if (!sb) return;
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setMsg("⚠️ " + error.message);
    else { setMsg("✅ Password changed successfully."); setPw(""); setPw2(""); }
  };

  if (!supabaseConfigured) return <div className="max-w-6xl mx-auto px-4 py-14"><SetupRequired what="Your profile" /></div>;
  if (loading) return <div className="p-16 text-center muted">Loading your profile…</div>;
  if (!email) return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <div className="text-5xl mb-4">🔐</div>
      <h1 className="text-2xl font-extrabold">Please Log In</h1>
      <p className="muted mt-2 mb-6">Log in to view your profile.</p>
      <Link href="/login" className="btn justify-center w-full">Login</Link>
      <Link href="/signup" className="btn-ghost justify-center w-full mt-3">Create Account — Free</Link>
    </div>
  );

  const max = PLAN_MAX[plan] || 200;
  const pct = credits !== null ? Math.min(100, Math.round((credits / max) * 100)) : 0;

  return <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
    <div className="flex flex-wrap items-center gap-4 mb-8">
      <span className="w-16 h-16 rounded-2xl grid place-items-center text-3xl text-white font-extrabold" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>{email[0].toUpperCase()}</span>
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold">My Profile</h1>
        <p className="muted text-sm break-all">{email}</p>
        {memberSince && <p className="muted text-xs mt-1">Member since {new Date(memberSince).toLocaleDateString()}</p>}
      </div>
    </div>

    <UidCard />

    <div className="grid gap-4 sm:grid-cols-2 mt-4">
      <div className="card p-6 shadow-sm">
        <p className="text-sm muted">💎 Current Plan</p>
        <p className="font-extrabold text-3xl mt-1 capitalize">{plan}</p>
        {expiry ? <p className="text-xs muted mt-1">Valid till {new Date(expiry).toLocaleDateString()}</p>
          : <p className="text-xs muted mt-1">{plan === "free" ? "Free forever — upgrade anytime." : "No expiry date on record."}</p>}
        {plan !== "business" && <Link href={`/checkout?plan=${plan === "free" ? "pro" : "business"}`} className="btn w-full justify-center mt-4 !py-2.5">⬆️ Upgrade Now</Link>}
      </div>
      <div className="card p-6 shadow-sm">
        <p className="text-sm muted">🤖 AI Credits</p>
        <p className="font-extrabold text-3xl mt-1">{credits ?? "—"} <span className="text-base muted font-medium">/ {max}</span></p>
        <div className="h-3 rounded-full mt-3 overflow-hidden" style={{ background: "var(--bg)" }}>
          <div className="h-full rounded-full transition-all" style={{ width: pct + "%", background: pct < 20 ? "#DC2626" : "linear-gradient(90deg,#2563EB,#7C3AED)" }} />
        </div>
        <p className="text-xs muted mt-2">{pct}% remaining{pct < 20 ? " — your credits are running low!" : ""}</p>
      </div>
    </div>

    <div className="grid gap-3 sm:grid-cols-3 mt-6">
      <Link href="/dashboard" className="btn-ghost justify-center !py-3">📊 Dashboard</Link>
      <Link href="/funds" className="btn-ghost justify-center !py-3">💰 Funds</Link>
      <Link href="/transactions" className="btn-ghost justify-center !py-3">🧾 Transaction History</Link>
    </div>

    <div className="card p-6 shadow-sm mt-6 max-w-lg">
      <h2 className="text-lg font-extrabold mb-1">🔑 Change Password</h2>
      <p className="muted text-sm mb-4">Min 8 characters with uppercase, lowercase, number &amp; special character.</p>
      <form onSubmit={changePassword} className="space-y-3">
        <input type="password" required className="input" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {pw && <p className="text-xs muted">{strongPassword(pw) ? "✅ Strong password" : "⚠️ Not strong yet"}</p>}
        <input type="password" required className="input" placeholder="Confirm new password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        <button className="btn w-full justify-center" disabled={busy}>{busy ? "Please wait…" : "Change Password"}</button>
      </form>
      {msg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{msg}</p>}
    </div>
  </div>;
}
