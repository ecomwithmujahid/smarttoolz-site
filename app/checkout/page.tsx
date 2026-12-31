"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const PLANS: Record<string, { name: string; price: string; credits: string; features: string[] }> = {
  pro: { name: "Pro", price: "$4.99/month", credits: "2,000 AI credits/month", features: ["All browser tools", "100 MB file limit", "AI Library", "Priority support"] },
  business: { name: "Business", price: "$14.99/month", credits: "10,000 AI credits/month", features: ["Everything in Pro", "200 MB file limit", "Larger AI inputs", "Priority support"] },
};

function Checkout() {
  const params = useSearchParams();
  const planKey = params.get("plan") === "business" ? "business" : "pro";
  const plan = PLANS[planKey];
  const [methods, setMethods] = useState<any[]>([]);
  const [selected, setSelected] = useState(0);
  const [email, setEmail] = useState("");
  const [proof, setProof] = useState({ uid: "", amount: "", screenshot: "" });
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch("/api/payment-methods").then(r => r.json()).then(d => setMethods(d.methods || [])).catch(() => {});
    const sb = getSupabase();
    if (sb) sb.auth.getUser().then(({ data }) => { if (data.user?.email) setEmail(data.user.email); });
  }, []);

  const onShot = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setProof(p => ({ ...p, screenshot: String(reader.result) }));
    reader.readAsDataURL(f);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proof.screenshot) { setMsg("⚠️ Payment ka screenshot (SS) lagana hai."); return; }
    setMsg("🤖 AI screenshot check kar raha hai…");
    const r = await fetch("/api/payment-proof", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, uid: proof.uid, plan: planKey, amount: proof.amount, method: methods[selected]?.method || "jazzcash", screenshot: proof.screenshot }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setDone(true); setMsg(""); } else setMsg("⚠️ " + (d.error || "Failed. Dobara try karo."));
  };

  if (done) return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="text-6xl mb-4">🎉</div>
      <h1 className="text-3xl font-extrabold">Payment Proof Mil Gaya!</h1>
      <p className="muted mt-3">AI ne screenshot check kar liya hai. Admin approval ke baad aap ka <b>{plan.name}</b> plan activate ho jaye ga. Aam tor par kuch ghanton mein ho jata hai.</p>
      <Link href="/dashboard" className="btn mt-8 justify-center">Go to Dashboard</Link>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-14">
      <p className="text-sm muted mb-6"><Link href="/pricing" className="hover:underline">Pricing</Link> / <span className="font-semibold" style={{ color: "#7C3AED" }}>Checkout</span></p>
      <h1 className="text-3xl sm:text-4xl font-extrabold">💳 Pay Now — {plan.name} Plan</h1>
      <div className="flex flex-wrap gap-2 mt-5 text-sm font-semibold">
        {["1. Payment bhejo", "2. Screenshot lagao", "3. Plan activate"].map((s, i) => (
          <span key={s} className="px-3 py-1.5 rounded-full text-white" style={{ background: i === 0 ? "linear-gradient(135deg,#2563EB,#7C3AED)" : "#94A3B8" }}>{s}</span>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6 mt-8 items-start">
        <div className="lg:col-span-3 space-y-6">
          <div className="card p-5 sm:p-6 shadow-sm">
            <h2 className="font-extrabold text-lg mb-4">Step 1 — Payment Method Choose Karo</h2>
            {methods.length === 0 ? (
              <p className="muted text-sm">Payment accounts abhi setup ho rahe hain. Filhal WhatsApp par rabta karo: <a className="font-bold" style={{ color: "#7C3AED" }} href="https://wa.me/923098404808" target="_blank" rel="noopener noreferrer">+92 309 8404808</a></p>
            ) : (
              <div className="space-y-3">
                {methods.map((m: any, i: number) => (
                  <button key={i} onClick={() => setSelected(i)} className="w-full text-left rounded-2xl p-4 border-2 transition"
                    style={{ borderColor: selected === i ? "#7C3AED" : "var(--border)", background: selected === i ? "var(--bg)" : "var(--card)" }}>
                    <span className="flex items-center justify-between">
                      <b className="capitalize">{m.method === "bank" ? "🏦 " + (m.bank_name || "Bank Account") : "📱 " + m.method}</b>
                      <span>{selected === i ? "🔘" : "⚪"}</span>
                    </span>
                    {m.account_title && <span className="block text-sm mt-2"><span className="muted">Account Title:</span> <b>{m.account_title}</b></span>}
                    <span className="block text-sm"><span className="muted">Account Number:</span> <b>{m.account_number}</b></span>
                    {m.iban && <span className="block text-sm break-all"><span className="muted">IBAN:</span> <b>{m.iban}</b></span>}
                    {m.instructions && <span className="block text-sm muted mt-1">{m.instructions}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={submit} className="card p-5 sm:p-6 shadow-sm">
            <h2 className="font-extrabold text-lg mb-1">Step 2 — UID aur Payment Screenshot Lagao</h2>
            <p className="muted text-sm mb-4">Yahan apni UID / account email aur payment ka screenshot (SS) lagana hai. AI screenshot check kare ga, phir approval ke baad plan activate ho ga.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <input className="input" type="email" placeholder="Account email" value={email} onChange={e => setEmail(e.target.value)} required />
              <input className="input" placeholder="UID (optional)" value={proof.uid} onChange={e => setProof({ ...proof, uid: e.target.value })} />
              <input className="input" type="number" placeholder="Amount paid (PKR)" value={proof.amount} onChange={e => setProof({ ...proof, amount: e.target.value })} required />
              <label className="input cursor-pointer text-sm muted flex items-center">
                {proof.screenshot ? "✅ Screenshot lag gaya" : "📸 Gallery se payment SS lagao"}
                <input type="file" accept="image/*" className="hidden" onChange={e => onShot(e.target.files?.[0])} />
              </label>
            </div>
            {proof.screenshot && <img src={proof.screenshot} alt="Payment screenshot preview" className="mt-4 rounded-xl max-h-64 border" style={{ borderColor: "var(--border)" }} />}
            <button className="btn justify-center w-full mt-5 !py-3.5 text-base">✅ Submit Payment Proof</button>
            {msg && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>{msg}</p>}
            <a href="https://wa.me/923098404808" target="_blank" rel="noopener noreferrer" className="btn-ghost justify-center w-full mt-3">📲 Ya WhatsApp par screenshot bhejo</a>
          </form>
        </div>

        <aside className="lg:col-span-2 card p-6 shadow-sm lg:sticky lg:top-24" style={{ borderColor: "#7C3AED", borderWidth: 2 }}>
          <p className="text-xs font-bold tracking-wide" style={{ color: "#7C3AED" }}>ORDER SUMMARY</p>
          <h2 className="text-2xl font-extrabold mt-2">💎 {plan.name} Plan</h2>
          <p className="mt-2"><span className="text-3xl font-extrabold">{plan.price.split("/")[0]}</span><span className="muted">/month</span></p>
          <p className="font-semibold mt-1" style={{ color: "#2563EB" }}>{plan.credits}</p>
          <ul className="mt-4 space-y-2 text-sm muted">{plan.features.map(f => <li key={f}>✓ {f}</li>)}</ul>
          <div className="border-t mt-5 pt-4 text-sm space-y-1" style={{ borderColor: "var(--border)" }}>
            <p className="flex justify-between"><span className="muted">Duration</span><b>30 days</b></p>
            <p className="flex justify-between"><span className="muted">Activation</span><b>After verification</b></p>
            <p className="flex justify-between"><span className="muted">Auto-renew</span><b>No</b></p>
          </div>
          <p className="text-xs muted mt-4">🔒 Plan sirf verified payment ke baad activate hota hai. Koi hidden charges nahi.</p>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense fallback={<div className="p-16 text-center muted">Loading checkout…</div>}><Checkout /></Suspense>;
}
