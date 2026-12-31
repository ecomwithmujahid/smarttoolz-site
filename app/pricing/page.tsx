"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
const plans = [
  { name: "Free", monthly: 0, credits: "200 AI credits/month", features: ["All free browser tools", "10 MB file limit", "Merge up to 5 PDFs", "Community support"] },
  { name: "Pro", monthly: 4.99, credits: "2,000 AI credits/month", features: ["Everything in Free", "100 MB file limit", "Merge up to 20 PDFs", "AI Library", "Priority support"], popular: true },
  { name: "Business", monthly: 14.99, credits: "10,000 AI credits/month", features: ["Everything in Pro", "200 MB file limit", "Merge up to 50 PDFs", "Larger AI inputs", "Priority support"] },
];
export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const [methods, setMethods] = useState<any[]>([]);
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
          <Link href="/signup" className={p.popular ? "btn w-full justify-center mt-6" : "btn-ghost w-full justify-center mt-6"}>
            {p.monthly === 0 ? "Start free" : `Choose ${p.name}`}</Link>
        </div>); })}
    </div>
    {methods.length > 0 ? (
      <div className="card p-7 mt-10 text-left max-w-3xl mx-auto">
        <h2 className="font-extrabold text-xl mb-1">💳 Pay by JazzCash, Easypaisa or Bank</h2>
        <p className="muted text-sm mb-5">Send your payment to any account below. Phir neeche WhatsApp button par apni UID / account email aur payment ka screenshot (SS) lagana hai. Verification ke baad aap ka plan activate ho jaye ga.</p>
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
        <a href="https://wa.me/923098404808" target="_blank" rel="noopener noreferrer" className="btn justify-center w-full mt-6">📲 Send Payment Screenshot on WhatsApp</a>
      </div>
    ) : (
      <p className="muted text-sm mt-8">Paid checkout opens after payment setup is completed and verified. Plans are never activated without a verified payment.</p>
    )}
  </div>;
}
