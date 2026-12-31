"use client";
import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import SetupRequired from "@/components/SetupRequired";
const sections = ["Overview", "Users", "Subscriptions", "Tools & Pricing", "Content", "Ads", "Analytics", "SEO & Settings", "Audit & Errors", "System & Launch"];
export default function Admin() {
  const [email, setEmail] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [username, setUsername] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const loadCounts = async () => {
    const sb = getSupabase(); if (!sb) return;
    const tables = ["profiles", "subscriptions", "payments", "activity"];
    const out: Record<string, number> = {};
    for (const t of tables) {
      const { count } = await sb.from(t).select("*", { count: "exact", head: true });
      out[t] = count ?? 0;
    }
    setCounts(out);
  };
  useEffect(() => {
    fetch("/api/admin/session").then(r => r.json()).then(d => {
      setIsOwner(!!d.admin);
      if (d.admin) { setEmail("Admin"); loadCounts(); }
    }).catch(() => setIsOwner(false));
  }, []);
  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.error || "Login failed."); return; }
    setIsOwner(true); setEmail(username); loadCounts();
  };
  const logout = async () => { await fetch("/api/admin/session", { method: "DELETE" }); setIsOwner(false); setEmail(null); };
  return <div className="flex min-h-[80vh]">
    <aside className="w-60 shrink-0 p-5 hidden md:block text-white" style={{ background: "#0F172A" }}>
      <p className="font-extrabold">⚡ SmartToolz AI</p>
      <p className="text-xs mt-1" style={{ color: "#94A3B8" }}>ADMIN CONSOLE · <span style={{ color: "#34D399" }}>● LIVE</span></p>
      <nav className="mt-8 space-y-1 text-sm">
        {sections.map((s, i) => <p key={s} className="px-3 py-2 rounded-lg" style={i === 0 ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)" } : { color: "#CBD5E1" }}>{s}</p>)}
      </nav>
      <p className="text-xs mt-10 break-all" style={{ color: "#94A3B8" }}>{email || "Not signed in"}</p>
      {isOwner && <button onClick={logout} className="text-xs mt-3 px-3 py-2 rounded-lg" style={{ background: "#1E293B", color: "#CBD5E1" }}>Log out</button>}
    </aside>
    <div className="flex-1 p-6 md:p-10">
      <p className="text-sm muted">Admin / Overview</p>
      <h1 className="text-3xl font-extrabold mb-8">Overview</h1>
      {!supabaseConfigured ? <SetupRequired what="The admin panel" /> :
       !isOwner ? <div className="card p-8 max-w-md mx-auto">
         <div className="text-4xl mb-3 text-center">🔒</div><h2 className="font-extrabold text-xl text-center">Admin Login</h2>
         <p className="muted text-sm mt-2 text-center">Separate admin access. Enter the admin username and password.</p>
         <form onSubmit={login} className="mt-6 space-y-3">
           <input className="input" placeholder="Admin username" value={username} onChange={e => setUsername(e.target.value)} required />
           <input type="password" className="input" placeholder="Admin password" value={password} onChange={e => setPassword(e.target.value)} required />
           <button className="btn w-full justify-center">Login to Admin</button>
         </form>
         {msg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{msg}</p>}
       </div> :
       <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
         {[["Total users", counts?.profiles], ["Subscriptions", counts?.subscriptions], ["Payments", counts?.payments], ["Tool activity", counts?.activity]].map(([k, v]) => (
           <div key={k as string} className="card p-6"><p className="text-sm muted">{k}</p>
             <p className="text-3xl font-extrabold mt-1">{v ?? "…"}</p></div>))}
         <p className="muted text-sm sm:col-span-2 lg:col-span-4">Real numbers from your Supabase database. Revenue, user management and settings activate as data flows in — nothing here is faked.</p>
       </div>}
    </div>
  </div>;
}
