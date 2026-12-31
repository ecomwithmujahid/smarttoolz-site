"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { tools } from "@/lib/tools";
import SetupRequired from "@/components/SetupRequired";

const sections = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "users", label: "Users", icon: "👥" },
  { id: "subscriptions", label: "Subscriptions", icon: "💎" },
  { id: "approvals", label: "Payment Approvals", icon: "✅" },
  { id: "payments", label: "Payments", icon: "💳" },
  { id: "tools", label: "Tools & Pricing", icon: "🧰" },
  { id: "ads", label: "Ads (AdSense)", icon: "📢" },
  { id: "analytics", label: "Analytics", icon: "📈" },
  { id: "seo", label: "SEO & Settings", icon: "⚙️" },
  { id: "system", label: "System & Launch", icon: "🚀" },
];

export default function Admin() {
  const [section, setSection] = useState("overview");
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [rowsNote, setRowsNote] = useState("");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [username, setUsername] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [pay, setPay] = useState({ email: "", amount: "", currency: "PKR", method: "jazzcash", plan: "pro", note: "" });
  const [payMsg, setPayMsg] = useState("");
  const [methods, setMethods] = useState<any[]>([]);
  const [pm, setPm] = useState({ method: "jazzcash", bank_name: "", account_title: "", account_number: "", iban: "", instructions: "" });
  const [pmMsg, setPmMsg] = useState("");
  const loadMethods = async () => {
    const r = await fetch("/api/admin/payment-methods");
    const d = await r.json().catch(() => ({}));
    if (r.ok) setMethods(d.methods || []); else setPmMsg("⚠️ " + (d.error || "Could not load payment methods."));
  };
  const addMethod = async (e: React.FormEvent) => {
    e.preventDefault(); setPmMsg("Saving…");
    const r = await fetch("/api/admin/payment-methods", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pm) });
    const d = await r.json().catch(() => ({}));
    setPmMsg(r.ok ? "✅ Payment method saved. It is now visible to users on the Pricing page." : "⚠️ " + (d.error || "Failed."));
    if (r.ok) { setPm({ method: "jazzcash", bank_name: "", account_title: "", account_title2: "", account_number: "", iban: "", instructions: "" } as any); loadMethods(); }
  };
  const deleteMethod = async (id: number) => {
    await fetch("/api/admin/payment-methods", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    loadMethods();
  };
  const [users, setUsers] = useState<any[]>([]);
  const [usersNote, setUsersNote] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userMsg, setUserMsg] = useState("");
  const [manage, setManage] = useState<any | null>(null);
  const [mCredits, setMCredits] = useState("");
  const [mPlan, setMPlan] = useState("free");
  const [mResetCredits, setMResetCredits] = useState(true);
  const [mPassword, setMPassword] = useState("");
  const [mPassword2, setMPassword2] = useState("");
  const [mDeleteText, setMDeleteText] = useState("");
  const [userBusy, setUserBusy] = useState(false);
  const loadUsers = async () => {
    setUsersNote("Loading users…");
    const r = await fetch("/api/admin/users");
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setUsersNote("⚠️ " + (d.error || "Could not load users.")); return; }
    setUsers(d.users || []);
    setUsersNote("");
    setCounts(prev => ({ ...(prev || {}), profiles: (d.users || []).length }));
  };
  const openManage = (u: any) => {
    setManage(u); setMCredits(String(u.ai_credits ?? 0)); setMPlan(u.plan || "free");
    setMResetCredits(true); setMPassword(""); setMPassword2(""); setMDeleteText(""); setUserMsg("");
  };
  const userAction = async (action: string, extra: Record<string, unknown> = {}, target?: any) => {
    const u = target || manage;
    if (!u) return;
    setUserBusy(true); setUserMsg("");
    const r = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, userId: u.id, ...extra }) });
    const d = await r.json().catch(() => ({}));
    setUserBusy(false);
    if (!r.ok) { setUserMsg("⚠️ " + (d.error || "Action failed.")); return; }
    setUserMsg("✅ " + d.message);
    if (action === "delete") setManage(null);
    else if (d.user) { setManage(d.user); setMCredits(String(d.user.ai_credits ?? 0)); setMPlan(d.user.plan || "free"); }
    loadUsers(); loadCounts();
  };
  const [proofs, setProofs] = useState<any[]>([]);
  const [proofMsg2, setProofMsg2] = useState("");
  const loadProofs = async () => {
    const r = await fetch("/api/admin/payment-proofs");
    const d = await r.json().catch(() => ({}));
    if (r.ok) setProofs(d.proofs || []);
  };
  const actProof = async (id: number, action: string) => {
    const r = await fetch("/api/admin/payment-proofs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
    const d = await r.json().catch(() => ({}));
    setProofMsg2(r.ok ? "✅ " + d.message : "⚠️ " + (d.error || "Failed."));
    loadProofs(); loadCounts();
  };
  const addPayment = async (e: React.FormEvent) => {
    e.preventDefault(); setPayMsg("Saving…");
    const r = await fetch("/api/admin/manual-payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pay) });
    const d = await r.json().catch(() => ({}));
    setPayMsg(r.ok ? "✅ " + d.message : "⚠️ " + (d.error || "Failed."));
    if (r.ok) { loadRows("payments"); loadCounts(); }
  };

  const loadCounts = async () => {
    const sb = getSupabase(); if (!sb) return;
    const out: Record<string, number> = {};
    for (const t of ["profiles", "subscriptions", "payments", "activity"]) {
      const { count } = await sb.from(t).select("*", { count: "exact", head: true });
      out[t] = count ?? 0;
    }
    setCounts(out);
  };
  const loadRows = async (table: string) => {
    const sb = getSupabase(); if (!sb) return;
    setRows([]); setRowsNote("Loading…");
    const { data, error } = await sb.from(table).select("*").order("created_at", { ascending: false }).limit(50);
    if (error) { setRowsNote("Could not load: " + error.message); return; }
    setRows(data || []);
    setRowsNote(data && data.length ? "" : "No records yet. Real data will appear here as users join.");
  };
  useEffect(() => {
    fetch("/api/admin/session").then(r => r.json()).then(d => {
      setIsAdmin(!!d.admin);
      if (d.admin) { loadCounts(); loadUsers(); loadProofs(); }
    }).catch(() => setIsAdmin(false));
  }, []);
  useEffect(() => {
    if (!isAdmin) return;
    if (section === "users") loadUsers();
    if (section === "subscriptions") loadRows("subscriptions");
    if (section === "approvals") loadProofs();
    if (section === "payments") { loadRows("payments"); loadMethods(); }
  }, [section, isAdmin]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.error || "Login failed."); return; }
    setIsAdmin(true); loadCounts(); loadUsers(); loadProofs();
  };
  const logout = async () => { await fetch("/api/admin/session", { method: "DELETE" }); setIsAdmin(false); };
  const current = sections.find(s => s.id === section);

  if (isAdmin === null) return <div className="p-10 text-center muted">Loading…</div>;
  if (!isAdmin) return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="card p-8">
        <div className="text-4xl mb-3 text-center">🔒</div>
        <h1 className="font-extrabold text-xl text-center">Admin Login</h1>
        <p className="muted text-sm mt-2 text-center">Separate admin access. Enter the admin username and password.</p>
        <form onSubmit={login} className="mt-6 space-y-3">
          <input className="input" placeholder="Admin username" value={username} onChange={e => setUsername(e.target.value)} required />
          <input type="password" className="input" placeholder="Admin password" value={password} onChange={e => setPassword(e.target.value)} required />
          <button className="btn w-full justify-center">Login to Admin</button>
        </form>
        {msg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{msg}</p>}
      </div>
    </div>
  );


  const pendingProofs = proofs.filter((pr: any) => pr.status === "pending");
  const proofCard = (pr: any) => (
    <div key={pr.id} className="rounded-2xl p-4" style={{ background: "var(--bg)" }}>
      <div className="flex flex-wrap gap-2 items-center text-sm">
        <b>{pr.email}</b>{pr.uid && <span className="muted">UID: {pr.uid}</span>}
        <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: pr.status === "approved" ? "#059669" : pr.status === "rejected" ? "#DC2626" : "#D97706" }}>{pr.status}</span>
        <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: pr.ai_verdict === "ai_looks_valid" ? "#2563EB" : "#64748B" }}>🤖 {pr.ai_verdict}</span>
        {pr.created_at && <span className="muted text-xs ml-auto">{new Date(pr.created_at).toLocaleString()}</span>}
      </div>
      <p className="text-sm mt-2"><span className="capitalize font-semibold">{pr.plan}</span> plan · {pr.amount} PKR · <span className="capitalize">{pr.method}</span></p>
      <p className="text-sm mt-1"><span className="muted">Account name:</span> <b>{pr.account_name || (String(pr.ai_detail || "").match(/Account name:\s*([^·]+)/)?.[1]?.trim()) || "—"}</b> · <span className="muted">TID:</span> <b>{pr.tid || (String(pr.ai_detail || "").match(/TID:\s*([^·]+)/)?.[1]?.trim()) || "—"}</b></p>
      <p className="text-sm muted mt-1">{pr.ai_detail}</p>
      {pr.screenshot ? (
        <a href={pr.screenshot} target="_blank" rel="noopener noreferrer" className="block mt-3 w-fit" title="Click to open full screenshot">
          <img src={pr.screenshot} alt="Payment screenshot" className="rounded-xl max-h-80 border shadow-sm" style={{ borderColor: "var(--border)" }} />
          <span className="text-xs font-semibold mt-1 block" style={{ color: "#7C3AED" }}>🖼️ Screenshot — click to open full size</span>
        </a>
      ) : <p className="text-sm muted mt-3">🖼️ No screenshot attached</p>}
      {pr.status === "pending" && <div className="flex gap-2 mt-3">
        <button onClick={() => actProof(pr.id, "approve")} className="btn !py-2">✅ Approve & Activate</button>
        <button onClick={() => { if (confirm(`Reject payment proof from ${pr.email}?`)) actProof(pr.id, "reject"); }} className="btn-ghost !py-2" style={{ color: "#DC2626" }}>❌ Reject</button>
      </div>}
    </div>
  );
  const statCards = [["Total users", counts?.profiles, "users"], ["Subscriptions", counts?.subscriptions, "subscriptions"], ["Payments", counts?.payments, "payments"], ["Tool activity", counts?.activity, "overview"]];
  const tableFor = (cols: string[]) => (
    <div className="card overflow-x-auto">
      {rowsNote && <p className="p-6 muted text-sm">{rowsNote}</p>}
      {rows.length > 0 && <table className="w-full text-sm">
        <thead><tr className="text-left muted border-b" style={{ borderColor: "var(--border)" }}>{cols.map(c => <th key={c} className="p-3 font-semibold">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b" style={{ borderColor: "var(--border)" }}>{cols.map(c => <td key={c} className="p-3">{String(r[c.toLowerCase().replace(/ /g, "_")] ?? "—")}</td>)}</tr>)}</tbody>
      </table>}
    </div>
  );

  return <div className="flex min-h-[80vh]">
    <aside className="w-60 shrink-0 p-5 hidden md:flex md:flex-col text-white" style={{ background: "#0F172A" }}>
      <p className="font-extrabold">⚡ SmartToolz AI</p>
      <p className="text-xs mt-1" style={{ color: "#94A3B8" }}>ADMIN CONSOLE · <span style={{ color: "#34D399" }}>● LIVE</span></p>
      <nav className="mt-8 space-y-1 text-sm">
        {sections.map(s => (
          <button key={s.id} onClick={() => setSection(s.id)} className="w-full text-left px-3 py-2.5 rounded-lg transition hover:opacity-90"
            style={section === s.id ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff", fontWeight: 700 } : { color: "#CBD5E1" }}>
            <span className="mr-2">{s.icon}</span>{s.label}
            {s.id === "approvals" && pendingProofs.length > 0 && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-extrabold text-white" style={{ background: "#DC2626" }}>{pendingProofs.length}</span>}
          </button>
        ))}
      </nav>
      <div className="mt-auto pt-8">
        <Link href="/" className="block text-xs px-3 py-2 rounded-lg mb-2" style={{ background: "#1E293B", color: "#CBD5E1" }}>🌐 View Website</Link>
        <button onClick={logout} className="w-full text-left text-xs px-3 py-2 rounded-lg" style={{ background: "#1E293B", color: "#CBD5E1" }}>🚪 Log out</button>
      </div>
    </aside>
    <div className="flex-1 p-3 sm:p-5 md:p-10 min-w-0">
      <div className="flex gap-2 overflow-x-auto pb-3 md:hidden">
        {sections.map(s => (
          <button key={s.id} onClick={() => setSection(s.id)} className="shrink-0 px-3 py-2 rounded-lg text-sm font-medium"
            style={section === s.id ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff" } : { background: "var(--card)", border: "1px solid var(--border)" }}>
            {s.icon} {s.label}{s.id === "approvals" && pendingProofs.length > 0 && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-extrabold text-white" style={{ background: "#DC2626" }}>{pendingProofs.length}</span>}
          </button>
        ))}
      </div>
      <p className="text-sm muted">Admin / {current?.label}</p>
      <h1 className="text-3xl font-extrabold mb-8">{current?.icon} {current?.label}</h1>
      {!supabaseConfigured && section !== "tools" ? <SetupRequired what="The admin panel" /> : <>
        {section === "overview" && <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map(([k, v, go]) => (
              <button key={k as string} onClick={() => setSection(go as string)} className="card p-6 text-left transition hover:shadow-md">
                <p className="text-sm muted">{k} →</p>
                <p className="text-3xl font-extrabold mt-1">{v ?? "…"}</p>
              </button>
            ))}
          </div>
          <p className="muted text-sm mt-6">Real numbers from your Supabase database. Click any card or menu item to open that section — nothing here is faked.</p>
        </>}
        {section === "users" && <>
          <div className="flex flex-wrap gap-3 items-center mb-4">
            <input className="input max-w-sm" placeholder="🔍 Search users by email or UID…" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
            <button onClick={loadUsers} className="btn-ghost !py-2">↻ Refresh</button>
            <span className="muted text-sm">{users.length} user{users.length === 1 ? "" : "s"} total</span>
          </div>
          {userMsg && !manage && <p className="text-sm mb-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{userMsg}</p>}
          <div className="card overflow-x-auto">
            {usersNote && <p className="p-6 muted text-sm">{usersNote}</p>}
            {!usersNote && users.length === 0 && <p className="p-6 muted text-sm">No users yet. Real users will appear here as they sign up.</p>}
            {users.length > 0 && <table className="w-full text-sm">
              <thead><tr className="text-left muted border-b" style={{ borderColor: "var(--border)" }}>
                <th className="p-3 font-semibold">Email</th><th className="p-3 font-semibold">UID</th><th className="p-3 font-semibold">Plan</th>
                <th className="p-3 font-semibold">Credits</th><th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">Joined</th><th className="p-3 font-semibold">Actions</th>
              </tr></thead>
              <tbody>
                {users.filter(u => !userSearch || String(u.email).toLowerCase().includes(userSearch.toLowerCase()) || String(u.uid || "").includes(userSearch.trim())).map(u => (
                  <tr key={u.id} className="border-b" style={{ borderColor: "var(--border)" }}>
                    <td className="p-3 font-medium">{u.email}</td>
                    <td className="p-3 font-bold tracking-widest">{u.uid || "—"}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-bold text-white capitalize" style={{ background: u.plan === "business" ? "#7C3AED" : u.plan === "pro" ? "#2563EB" : "#64748B" }}>{u.plan}</span></td>
                    <td className="p-3">{u.ai_credits}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-bold text-white capitalize" style={{ background: u.status === "active" ? "#059669" : "#DC2626" }}>{u.status === "active" ? "Active" : "Blocked"}</span></td>
                    <td className="p-3 muted">{u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}</td>
                    <td className="p-3"><div className="flex gap-2">
                      <button onClick={() => openManage(u)} className="btn !py-1.5 !px-3 text-xs">⚙️ Manage</button>
                      {u.status === "active"
                        ? <button disabled={userBusy} onClick={() => { if (confirm(`Block ${u.email}? They will no longer be able to use AI tools.`)) userAction("block", {}, u); }} className="btn-ghost !py-1.5 !px-3 text-xs" style={{ color: "#DC2626" }}>🚫 Block</button>
                        : <button disabled={userBusy} onClick={() => userAction("unblock", {}, u)} className="btn-ghost !py-1.5 !px-3 text-xs" style={{ color: "#059669" }}>✅ Unblock</button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>}
          </div>
          {manage && <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(15,23,42,0.6)" }} onClick={() => setManage(null)}>
            <div className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-start gap-3">
                <div>
                  <h2 className="font-extrabold text-lg break-all">{manage.email}</h2>
                  <p className="muted text-sm">🆔 UID: <b className="tracking-widest">{manage.uid || "—"}</b></p>
                  <p className="muted text-sm capitalize">{manage.plan} plan · {manage.ai_credits} credits · {manage.status === "active" ? "Active" : "Blocked"}{manage.created_at ? " · Joined " + new Date(manage.created_at).toLocaleDateString() : ""}</p>
                </div>
                <button onClick={() => setManage(null)} className="btn-ghost !px-3 !py-1.5 ml-auto" aria-label="Close">✕</button>
              </div>
              {userMsg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{userMsg}</p>}

              <h3 className="font-bold mt-6 mb-2">Account Status</h3>
              {manage.status === "active"
                ? <button disabled={userBusy} onClick={() => { if (confirm(`Block ${manage.email}? They will no longer be able to use AI tools.`)) userAction("block"); }} className="btn-ghost justify-center w-full" style={{ color: "#DC2626" }}>🚫 Block this user</button>
                : <button disabled={userBusy} onClick={() => userAction("unblock")} className="btn-ghost justify-center w-full" style={{ color: "#059669" }}>✅ Unblock this user</button>}

              <h3 className="font-bold mt-6 mb-2">Plan &amp; Credits</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <select className="input" value={mPlan} onChange={e => setMPlan(e.target.value)}>
                  <option value="free">Free — 200 credits</option>
                  <option value="pro">💎 Pro — 2,000 credits</option>
                  <option value="business">🏢 Business — 10,000 credits</option>
                </select>
                <button disabled={userBusy} onClick={() => userAction("set_plan", { plan: mPlan, resetCredits: mResetCredits })} className="btn justify-center">Change Plan</button>
              </div>
              <label className="flex items-center gap-2 text-sm muted mt-2">
                <input type="checkbox" checked={mResetCredits} onChange={e => setMResetCredits(e.target.checked)} />
                Also reset credits to the plan amount
              </label>
              <div className="grid sm:grid-cols-2 gap-3 mt-3">
                <input className="input" type="number" min="0" max="1000000" placeholder="AI credits" value={mCredits} onChange={e => setMCredits(e.target.value)} />
                <button disabled={userBusy} onClick={() => userAction("set_credits", { credits: Number(mCredits) })} className="btn justify-center">Set Credits</button>
              </div>

              <h3 className="font-bold mt-6 mb-2">Reset Password</h3>
              <p className="muted text-sm mb-3">Set a new password for this user. You will need to share it with them securely — it is not stored or shown again.</p>
              <div className="space-y-3">
                <input type="password" className="input" placeholder="New password (min 8 characters)" value={mPassword} onChange={e => setMPassword(e.target.value)} autoComplete="new-password" />
                <input type="password" className="input" placeholder="Confirm new password" value={mPassword2} onChange={e => setMPassword2(e.target.value)} autoComplete="new-password" />
                <button disabled={userBusy} onClick={() => {
                  if (mPassword.length < 8) { setUserMsg("⚠️ New password must be at least 8 characters."); return; }
                  if (mPassword !== mPassword2) { setUserMsg("⚠️ Passwords do not match."); return; }
                  userAction("set_password", { password: mPassword }).then(() => { setMPassword(""); setMPassword2(""); });
                }} className="btn justify-center w-full">🔑 Change Password</button>
              </div>

              <h3 className="font-bold mt-6 mb-2" style={{ color: "#DC2626" }}>Danger Zone</h3>
              <p className="muted text-sm mb-3">Deleting permanently removes this account, its profile, favorites and AI library. This cannot be undone. Type <b>DELETE</b> to confirm.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className="input" placeholder="Type DELETE" value={mDeleteText} onChange={e => setMDeleteText(e.target.value)} />
                <button disabled={userBusy || mDeleteText !== "DELETE"} onClick={() => { if (confirm(`Permanently delete ${manage.email}? This cannot be undone.`)) userAction("delete"); }}
                  className="btn justify-center" style={{ background: mDeleteText === "DELETE" ? "#DC2626" : undefined, opacity: mDeleteText === "DELETE" ? 1 : 0.5 }}>🗑️ Delete User</button>
              </div>
            </div>
          </div>}
        </>}
        {section === "subscriptions" && tableFor(["Plan", "Status", "Created At"])}
        {section === "approvals" && <>
          <div className="card p-4 sm:p-6 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h2 className="font-bold text-lg">✅ Pending Payment Approvals</h2>
              {pendingProofs.length > 0 && <span className="px-2 py-0.5 rounded-full text-xs font-extrabold text-white" style={{ background: "#DC2626" }}>{pendingProofs.length} pending</span>}
              <button onClick={loadProofs} className="btn-ghost !py-1.5 !px-3 text-xs ml-auto">↻ Refresh</button>
            </div>
            <p className="muted text-sm mb-4">Payment proofs submitted by users, checked by AI. Verify the amount in your JazzCash / Easypaisa / bank account, then approve — the user's plan activates immediately. Rejected proofs do not activate any plan.</p>
            {proofMsg2 && <p className="text-sm mb-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{proofMsg2}</p>}
            {pendingProofs.length === 0
              ? <p className="muted text-sm">🎉 No pending payments. New payment proofs will appear here for approval.</p>
              : <div className="space-y-4">{pendingProofs.map(proofCard)}</div>}
          </div>
        </>}
        {section === "payments" && <>
          <div className="card p-4 sm:p-6 max-w-2xl mb-6">
            <h2 className="font-bold text-lg mb-1">➕ Add Manual Payment</h2>
            <p className="muted text-sm mb-4">When a payment arrives via JazzCash, Easypaisa or bank transfer, add it here — the user's plan activates immediately.</p>
            <form onSubmit={addPayment} className="grid sm:grid-cols-2 gap-3">
              <input className="input" type="email" placeholder="User email (used at signup)" value={pay.email} onChange={e => setPay({ ...pay, email: e.target.value })} required />
              <input className="input" type="number" min="1" placeholder="Amount (e.g. 1500)" value={pay.amount} onChange={e => setPay({ ...pay, amount: e.target.value })} required />
              <select className="input" value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value })}>
                <option value="jazzcash">📱 JazzCash</option>
                <option value="easypaisa">📱 Easypaisa</option>
                <option value="bank">🏦 Bank Account</option>
                <option value="cash">💵 Cash</option>
              </select>
              <select className="input" value={pay.currency} onChange={e => setPay({ ...pay, currency: e.target.value })}>
                <option value="PKR">PKR</option><option value="USD">USD</option>
              </select>
              <select className="input" value={pay.plan} onChange={e => setPay({ ...pay, plan: e.target.value })}>
                <option value="pro">💎 Pro — 2,000 credits / 30 days</option>
                <option value="business">🏢 Business — 10,000 credits / 30 days</option>
                <option value="free">Free — 200 credits</option>
              </select>
              <input className="input" placeholder="Note (optional, e.g. transaction ID)" value={pay.note} onChange={e => setPay({ ...pay, note: e.target.value })} />
              <button className="btn justify-center sm:col-span-2">Save Payment & Activate Plan</button>
            </form>
            {payMsg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{payMsg}</p>}
          </div>
          <div className="card p-4 sm:p-6 max-w-2xl mb-6">
            <h2 className="font-bold text-lg mb-1">🏦 My Payment Methods (Receiving Accounts)</h2>
            <p className="muted text-sm mb-4">Add your JazzCash, Easypaisa or bank account details — users will see them on the Pricing page so they can send payment.</p>
            <form onSubmit={addMethod} className="grid sm:grid-cols-2 gap-3">
              <select className="input" value={pm.method} onChange={e => setPm({ ...pm, method: e.target.value })}>
                <option value="jazzcash">📱 JazzCash</option>
                <option value="easypaisa">📱 Easypaisa</option>
                <option value="bank">🏦 Bank Account</option>
              </select>
              <input className="input" placeholder="Bank name (e.g. Meezan Bank)" value={pm.bank_name} onChange={e => setPm({ ...pm, bank_name: e.target.value })} />
              <input className="input" placeholder="Account title (name)" value={pm.account_title} onChange={e => setPm({ ...pm, account_title: e.target.value })} />
              <input className="input" placeholder="Account / mobile number" value={pm.account_number} onChange={e => setPm({ ...pm, account_number: e.target.value })} required />
              <input className="input sm:col-span-2" placeholder="IBAN (optional, e.g. PK36MEZN...)" value={pm.iban} onChange={e => setPm({ ...pm, iban: e.target.value })} />
              <input className="input sm:col-span-2" placeholder="Instructions (e.g. Attach your UID and payment screenshot here)" value={pm.instructions} onChange={e => setPm({ ...pm, instructions: e.target.value })} />
              <button className="btn justify-center sm:col-span-2">Save Payment Method</button>
            </form>
            {pmMsg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{pmMsg}</p>}
            {methods.length > 0 && <div className="mt-5 space-y-2">
              {methods.map((m: any) => <div key={m.id} className="flex items-center gap-3 rounded-xl p-3 text-sm" style={{ background: "var(--bg)" }}>
                <span className="font-bold capitalize">{m.method === "bank" ? "🏦 " + (m.bank_name || "Bank") : "📱 " + m.method}</span>
                <span className="muted">{m.account_title} · {m.account_number}{m.iban ? " · " + m.iban : ""}</span>
                <button onClick={() => deleteMethod(m.id)} className="ml-auto font-semibold" style={{ color: "#DC2626" }}>Delete</button>
              </div>)}
            </div>}
          </div>
          <h2 className="font-bold mb-3">Payment History</h2>
          {tableFor(["Amount", "Currency", "Method", "Status", "Created At"])}
        </>}
        {section === "tools" && <div className="card overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-left muted border-b" style={{ borderColor: "var(--border)" }}><th className="p-3">Tool</th><th className="p-3">Category</th><th className="p-3">Type</th><th className="p-3">Credits</th><th className="p-3">Open</th></tr></thead>
          <tbody>{tools.map(t => <tr key={t.slug} className="border-b" style={{ borderColor: "var(--border)" }}>
            <td className="p-3 font-medium">{t.icon} {t.name}</td><td className="p-3">{t.category}</td>
            <td className="p-3">{t.kind === "ai" ? "AI" : "Browser"}</td><td className="p-3">{t.credits ?? "Free"}</td>
            <td className="p-3"><Link href={`/tools/${t.slug}`} className="font-semibold" style={{ color: "#7C3AED" }}>Open →</Link></td>
          </tr>)}</tbody></table>
          <p className="p-4 muted text-sm">Plans: Free (200 credits) · Pro $4.99/mo (2,000 credits) · Business $14.99/mo (10,000 credits). See <Link href="/pricing" className="font-semibold" style={{ color: "#7C3AED" }}>Pricing page</Link>.</p>
        </div>}
        {section === "ads" && <div className="card p-6 max-w-2xl"><h2 className="font-bold mb-2">Google AdSense</h2>
          <p className="muted text-sm">Ads are not active yet. After AdSense approval, add your real publisher ID and ad slot IDs — ad spaces then appear for Free-plan users only. No fake ads are shown before approval.</p></div>}
        {section === "analytics" && <div className="card p-6 max-w-2xl"><h2 className="font-bold mb-2">Analytics</h2>
          <p className="muted text-sm">Tool activity recorded so far: <b>{counts?.activity ?? "…"}</b>. Connect Google Analytics (GA4) for visitor reports — it will be added with your real Measurement ID, never fake numbers.</p></div>}
        {section === "seo" && <div className="card p-6 max-w-2xl space-y-3 text-sm"><h2 className="font-bold">SEO &amp; Settings</h2>
          <p className="muted">Canonical domain: https://smarttoolz.site</p>
          <p><Link href="/sitemap.xml" className="font-semibold" style={{ color: "#7C3AED" }}>Sitemap →</Link></p>
          <p><Link href="/robots.txt" className="font-semibold" style={{ color: "#7C3AED" }}>Robots.txt →</Link></p>
          <p className="muted">Admin username/password are changed in Vercel → Settings → Environment Variables (ADMIN_USERNAME / ADMIN_PASSWORD), then redeploy.</p></div>}
        {section === "system" && <div className="card p-6 max-w-2xl space-y-2 text-sm"><h2 className="font-bold mb-2">System Status</h2>
          <p>🌐 Website: <b>Live</b> at smarttoolz.site</p>
          <p>🤖 AI tools: <b>Connected</b> (Google Gemini free tier)</p>
          <p>🗄️ Database &amp; login: <b>Supabase connected</b> (email + Google)</p>
          <p>🔵 Facebook login: <b>Not configured yet</b></p>
          <p>💳 Card payments (Paddle): <b>Not configured yet</b></p>
          <p>📢 AdSense: <b>Not configured yet</b></p></div>}
      </>}
    </div>
  </div>;
}
