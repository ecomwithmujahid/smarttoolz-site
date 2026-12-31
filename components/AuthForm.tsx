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
      <div className="flex items-center gap-3 mt-6"><span className="flex-1 border-t" style={{ borderColor: "var(--border)" }} /><span className="text-xs muted">OR</span><span className="flex-1 border-t" style={{ borderColor: "var(--border)" }} /></div>
      <button className="btn-ghost w-full justify-center mt-4 !py-3" onClick={() => oauth("google")}>
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        Continue with Google
      </button>
      <p className="text-center text-sm muted mt-6">
        {mode === "signup" ? <>Already have an account? <Link href="/login" className="font-bold" style={{ color: "#2563EB" }}>Login</Link></>
          : <>New here? <Link href="/signup" className="font-bold" style={{ color: "#2563EB" }}>Sign up free</Link></>}
      </p>
    </div>
  </div>;
}
