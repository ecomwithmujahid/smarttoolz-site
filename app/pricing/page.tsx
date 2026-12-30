"use client";
import { useState } from "react";
import Link from "next/link";
const plans = [
  { name: "Free", monthly: 0, credits: "200 AI credits/month", features: ["All free browser tools", "10 MB file limit", "Merge up to 5 PDFs", "Community support"] },
  { name: "Pro", monthly: 4.99, credits: "2,000 AI credits/month", features: ["Everything in Free", "100 MB file limit", "Merge up to 20 PDFs", "AI Library", "Priority support"], popular: true },
  { name: "Business", monthly: 14.99, credits: "10,000 AI credits/month", features: ["Everything in Pro", "200 MB file limit", "Merge up to 50 PDFs", "Larger AI inputs", "Priority support"] },
];
export default function Pricing() {
  const [yearly, setYearly] = useState(false);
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
    <p className="muted text-sm mt-8">Paid checkout opens after payment setup is completed and verified. Plans are never activated without a verified payment.</p>
  </div>;
}
