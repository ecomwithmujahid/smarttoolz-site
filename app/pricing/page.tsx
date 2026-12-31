"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useMyUid } from "@/components/UserUid";
const plans = [
  { name: "Free", monthly: 0, credits: "200 AI credits/month", features: ["All free browser tools", "10 MB file limit", "Merge up to 5 PDFs", "Community support"] },
  { name: "Pro", monthly: 4.99, credits: "2,000 AI credits/month", features: ["Everything in Free", "100 MB file limit", "Merge up to 20 PDFs", "AI Library", "Priority support"], popular: true },
  { name: "Business", monthly: 14.99, credits: "10,000 AI credits/month", features: ["Everything in Pro", "200 MB file limit", "Merge up to 50 PDFs", "Larger AI inputs", "Priority support"] },
];
export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  useEffect(() => {
    const sb = getSupabase(); if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      const email = data.user?.email || null;
      setUserEmail(email);
      if (email) setProof(p => ({ ...p, email }));
    });
  }, []);
  const [methods, setMethods] = useState<any[]>([]);
  const [proof, setProof] = useState({ email: "", uid: "", account_name: "", tid: "", plan: "pro", amount: "", method: "jazzcash", screenshot: "" });
  const [proofMsg, setProofMsg] = useState("");
  const { uid: myUid } = useMyUid();
  useEffect(() => { if (myUid) setProof(p => ({ ...p, uid: myUid })); }, [myUid]);
  const onShot = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setProof(p => ({ ...p, screenshot: String(reader.result) }));
    reader.readAsDataURL(f);
  };
  const submitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proof.account_name.trim()) { setProofMsg("⚠️ Please enter the account holder name you paid from."); return; }
    if (!proof.tid.trim()) { setProofMsg("⚠️ Please enter the TID / Transaction ID."); return; }
    if (!proof.screenshot) { setProofMsg("⚠️ Please attach your payment screenshot (JPG/PNG)."); return; }
    setProofMsg("AI is checking your screenshot…");
    const r = await fetch("/api/payment-proof", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(proof) });
    const d = await r.json().catch(() => ({}));
    setProofMsg(r.ok ? "✅ " + d.message : "⚠️ " + (d.error || "Failed."));
  };
  useEffect(() => { fetch("/api/payment-methods").then(r => r.json()).then(d => setMethods(d.methods || [])).catch(() => {}); }, []);
  return <div className="max-w-6xl mx-auto px-4 py-16 text-center">
    <h1 className="text-4xl font-extrabold">Simple pricing</h1>
    <p className="muted mt-2">Start free. Upgrade when you need more AI credits.</p>
    <div className="mt-6 inline-flex rounded-full border p-1" style={{ borderColor: "var(--border)" }}>
      {[["Monthly", false], ["Yearly −20%", true]].map(([label, v]) => (
        <button key={label as string} onClick={() => setYearly(v as boolean)} className="px-4 py-1.5 rounded-full text-sm font-semibold"
          style={yearly === v ? { background: "#2563EB", color: "#fff" } : {}}>{label}</button>))}
    </div>
    <div className="grid gap-5 md:grid-cols-3 mt-10 text-left">
      {plans.map((p) => { const price = yearly ? p.monthly * 0.8 : p.monthly; return (
        <div key={p.name} className="card p-7 relative" style={p.popular ? { borderColor: "#7C3AED", borderWidth: 2 } : {}}>
          {p.popular && <span className="absolute -top-3 left-6 px-3 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: "#7C3AED" }}>POPULAR</span>}
          <h2 className="font-extrabold text-xl">{p.name}</h2>
          <p className="mt-3"><span className="text-4xl font-extrabold">${price.toFixed(2)}</span><span className="muted">/month{yearly && p.monthly ? ", billed yearly" : ""}</span></p>
          <p className="font-semibold mt-2" style={{ color: "#2563EB" }}>{p.credits}</p>
          <ul className="mt-4 space-y-2 text-sm muted">{p.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          {p.monthly === 0 ? (
            <Link href={userEmail ? "/dashboard" : "/signup"} className="btn-ghost w-full justify-center mt-6">{userEmail ? "Go to Dashboard" : "Start free"}</Link>
          ) : userEmail ? (
            <Link href={`/checkout?plan=${p.name.toLowerCase()}`} className={p.popular ? "btn w-full justify-center mt-6" : "btn-ghost w-full justify-center mt-6"}>💳 Pay Now — {p.name}</Link>
          ) : (
            <Link href={`/checkout?plan=${p.name.toLowerCase()}`} className={p.popular ? "btn w-full justify-center mt-6" : "btn-ghost w-full justify-center mt-6"}>💳 Pay Now — {p.name}</Link>
          )}
        </div>); })}
    </div>
    {methods.length > 0 ? (
      <div id="pay" className="card p-7 mt-10 text-left max-w-3xl mx-auto">
        <h2 className="font-extrabold text-xl mb-1">💳 Pay by JazzCash, Easypaisa or Bank</h2>
        <p className="muted text-sm mb-5">Send your payment to any account below, then submit your UID / account email and payment screenshot using the form or WhatsApp button below. Your plan activates after verification.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {methods.map((m: any, i: number) => (
            <div key={i} className="rounded-2xl p-5" style={{ background: "var(--bg)" }}>
              <p className="font-bold capitalize">{m.method === "bank" ? "🏦 " + (m.bank_name || "Bank Account") : "📱 " + m.method}</p>
              {m.account_title && <p className="text-sm mt-2"><span className="muted">Account Title:</span> <b>{m.account_title}</b></p>}
              <p className="text-sm"><span className="muted">Account Number:</span> <b>{m.account_number}</b></p>
              {m.iban && <p className="text-sm break-all"><span className="muted">IBAN:</span> <b>{m.iban}</b></p>}
              {m.instructions && <p className="text-sm muted mt-2">{m.instructions}</p>}
            </div>
          ))}
        </div>
        <form onSubmit={submitProof} className="mt-7 pt-6 border-t" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-extrabold mb-1">🧾 Submit Payment Proof</h3>
          <p className="muted text-sm mb-4">Enter the account holder name you paid from, the TID / Transaction ID, and attach your payment screenshot (JPG/PNG). The admin will check and approve within 30 minutes — your plan activates immediately after approval, and stays Pending in Transaction History until then.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="input" type="email" placeholder="Account email" required value={proof.email} onChange={e => setProof({ ...proof, email: e.target.value })} />
            <div>
              <input className="input" placeholder="UID (6-digit)" required inputMode="numeric" maxLength={6} readOnly={!!myUid} value={proof.uid} onChange={e => setProof({ ...proof, uid: e.target.value.replace(/\D/g, "") })} />
              {myUid && <p className="text-xs muted mt-1">🆔 Your account UID (auto-filled)</p>}
            </div>
            <input className="input" placeholder="Account holder name (paid from)" required value={proof.account_name} onChange={e => setProof({ ...proof, account_name: e.target.value })} />
            <input className="input" placeholder="TID / Transaction ID" required value={proof.tid} onChange={e => setProof({ ...proof, tid: e.target.value })} />
            <select className="input" value={proof.plan} onChange={e => setProof({ ...proof, plan: e.target.value })}>
              <option value="pro">💎 Pro Plan</option><option value="business">🏢 Business Plan</option>
            </select>
            <input className="input" type="number" placeholder="Amount paid (PKR)" required value={proof.amount} onChange={e => setProof({ ...proof, amount: e.target.value })} />
            <select className="input" value={proof.method} onChange={e => setProof({ ...proof, method: e.target.value })}>
              <option value="jazzcash">📱 JazzCash</option><option value="easypaisa">📱 Easypaisa</option><option value="bank">🏦 Bank</option>
            </select>
            <label className="input cursor-pointer text-sm muted">
              {proof.screenshot ? "✅ Screenshot attached" : "📸 Attach payment screenshot (JPG/PNG)"}
              <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" onChange={e => onShot(e.target.files?.[0])} />
              {proof.screenshot && <img src={proof.screenshot} alt="Payment screenshot preview" className="mt-3 rounded-xl max-h-48 border block" style={{ borderColor: "var(--border)" }} />}
            </label>
          </div>
          <button className="btn justify-center w-full mt-4">Submit</button>
          {proofMsg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{proofMsg}</p>}
        </form>
        <a href="https://wa.me/923098404808" target="_blank" rel="noopener noreferrer" className="btn-ghost justify-center w-full mt-3">📲 Or send the screenshot on WhatsApp</a>
      </div>
    ) : (
      <p className="muted text-sm mt-8">Paid checkout opens after payment setup is completed and verified. Plans are never activated without a verified payment.</p>
    )}
  <div className="card p-6 mt-10 max-w-3xl mx-auto">
      <h2 className="font-extrabold text-lg mb-3">🤖 How AI Credits Work</h2>
      <ul className="text-sm space-y-2 muted list-disc pl-5">
        <li>Every account gets <b>200 free AI credits every month</b> on the Free plan.</li>
        <li>Each AI generation costs <b>2–10 credits</b> depending on the tool (shown on the tool page).</li>
        <li>Credits are deducted <b>only when a result is generated successfully</b> — failed generations are free.</li>
        <li>Your remaining balance is always visible on your <a href="/dashboard" className="font-semibold" style={{ color: "#7C3AED" }}>Dashboard</a>.</li>
        <li>When credits run out, AI tools show a clear message with an upgrade option. Free browser tools always stay free.</li>
        <li>Paid plans activate for 30 days after payment verification and add their full monthly credits.</li>
      </ul>
    </div>
  </div>;
}
