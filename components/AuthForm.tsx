"use client";
import { useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
export function strongPassword(p: string) {
  return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
}
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    if (mode === "signup" && !strongPassword(password)) { setMsg("Password must be at least 8 characters with uppercase, lowercase, a number and a special character."); return; }
    const sb = getSupabase();
    if (!sb) { setMsg("Accounts are not configured yet. The owner needs to add Supabase environment variables in Vercel."); return; }
    setBusy(true);
    const { error } = mode === "signup"
      ? await sb.auth.signUp({ email, password })
      : await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === "signup") setMsg("Account created. Check your email to confirm, then log in.");
    else window.location.href = "/dashboard";
  };
  const oauth = async (provider: "google" | "facebook") => {
    setMsg("");
    const sb = getSupabase();
    if (!sb) { setMsg("Accounts are not configured yet. The owner needs to add Supabase environment variables in Vercel."); return; }
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) setMsg(error.message);
  };
  return <div className="max-w-md mx-auto px-4 py-16">
    <div className="card p-8">
      <h1 className="text-3xl font-extrabold text-center">{mode === "signup" ? "Create account" : "Welcome back"}</h1>
      <p className="muted text-center text-sm mt-2">{mode === "signup" ? "200 free AI credits every month." : "Log in to your SmartToolz AI account."}</p>
      {!supabaseConfigured && <div className="mt-5 rounded-xl p-4 text-sm" style={{ background: "#FEF3C7", color: "#92400E" }}>
        ⚙️ Setup required: accounts activate once Supabase is connected (see README). Free browser tools already work without an account.</div>}
      <form onSubmit={submit} className="mt-6 space-y-3">
        <input type="email" required className="input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required className="input" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {mode === "signup" && <p className="text-xs muted">Min 8 characters with uppercase, lowercase, number & special character.
          {password && (strongPassword(password) ? " ✅ Strong" : " ⚠️ Not strong yet")}</p>}
        <button className="btn w-full justify-center" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Sign Up" : "Login"}</button>
      </form>
      {msg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{msg}</p>}
      <div className="grid grid-cols-2 gap-3 mt-5">
        <button className="btn-ghost justify-center" onClick={() => oauth("google")}>Google</button>
        <button className="btn-ghost justify-center" onClick={() => oauth("facebook")}>Facebook</button>
      </div>
      <p className="text-center text-sm muted mt-6">
        {mode === "signup" ? <>Already have an account? <Link href="/login" className="font-bold" style={{ color: "#2563EB" }}>Login</Link></>
          : <>New here? <Link href="/signup" className="font-bold" style={{ color: "#2563EB" }}>Sign up free</Link></>}
      </p>
    </div>
  </div>;
}
