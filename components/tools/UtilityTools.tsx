"use client";
import { useMemo, useState } from "react";

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button className="btn-ghost !py-2" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); }}>{done ? "✓ Copied" : "📋 Copy"}</button>;
}

export function PasswordGenerator() {
  const [len, setLen] = useState(16);
  const [pwd, setPwd] = useState("");
  const gen = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?";
    const arr = new Uint32Array(len); crypto.getRandomValues(arr);
    setPwd([...arr].map(n => chars[n % chars.length]).join(""));
  };
  return <div className="card p-4 sm:p-6 shadow-sm">
    <label className="block text-sm font-bold mb-4">Password Length: {len}
      <input type="range" min={8} max={32} value={len} onChange={e => setLen(+e.target.value)} className="w-full mt-2" /></label>
    <button className="btn w-full justify-center !py-3" onClick={gen}>🔐 Generate Strong Password</button>
    {pwd && <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl p-4" style={{ background: "var(--bg)" }}>
      <code className="font-bold break-all flex-1">{pwd}</code><CopyBtn text={pwd} /></div>}
    <p className="text-xs muted mt-3">Your password is generated in your browser and is never saved or sent anywhere.</p>
  </div>;
}

export function AgeCalculator() {
  const [dob, setDob] = useState("");
  const result = useMemo(() => {
    if (!dob) return null;
    const birth = new Date(dob), now = new Date();
    if (birth > now) return "That date is in the future — please enter a valid date.";
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();
    if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (months < 0) { years--; months += 12; }
    const totalDays = Math.floor((now.getTime() - birth.getTime()) / 86400000);
    const next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
    if (next < now) next.setFullYear(now.getFullYear() + 1);
    const toBirthday = Math.ceil((next.getTime() - now.getTime()) / 86400000);
    return { years, months, days, totalDays, toBirthday };
  }, [dob]);
  return <div className="card p-4 sm:p-6 shadow-sm">
    <label className="text-sm font-bold">Select your date of birth</label>
    <input type="date" className="input mt-2" value={dob} onChange={e => setDob(e.target.value)} />
    {result && typeof result === "object" && <div className="grid grid-cols-3 gap-3 mt-6 text-center">
      {[["Years", result.years], ["Months", result.months], ["Days", result.days]].map(([k, v]) => (
        <div key={k as string} className="rounded-2xl p-4" style={{ background: "var(--bg)" }}>
          <p className="text-3xl font-extrabold">{v}</p><p className="text-sm muted">{k}</p></div>
      ))}
      <p className="col-span-3 text-sm muted">Total {result.totalDays.toLocaleString()} days · {result.toBirthday} days until your next birthday 🎂</p>
    </div>}
    {typeof result === "string" && <p className="text-sm mt-4" style={{ color: "#DC2626" }}>{result}</p>}
  </div>;
}

export function CaseConverter() {
  const [text, setText] = useState("");
  const outs: [string, string][] = [
    ["UPPERCASE", text.toUpperCase()],
    ["lowercase", text.toLowerCase()],
    ["Title Case", text.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())],
    ["Sentence case", text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase())],
  ];
  return <div className="card p-4 sm:p-6 shadow-sm">
    <label className="text-sm font-bold">Write your text</label>
    <textarea className="input min-h-32 mt-2" value={text} onChange={e => setText(e.target.value)} placeholder="Write your text here…" />
    {text && <div className="space-y-3 mt-5">{outs.map(([k, v]) => (
      <div key={k} className="rounded-xl p-4" style={{ background: "var(--bg)" }}>
        <div className="flex items-center justify-between gap-3"><p className="text-sm font-bold">{k}</p><CopyBtn text={v} /></div>
        <p className="text-sm mt-2 whitespace-pre-wrap break-words">{v}</p>
      </div>))}</div>}
  </div>;
}

const UNITS: Record<string, Record<string, number>> = {
  Length: { Meter: 1, Kilometer: 1000, Centimeter: 0.01, Inch: 0.0254, Foot: 0.3048, Mile: 1609.34 },
  Weight: { Kilogram: 1, Gram: 0.001, Pound: 0.453592, Ton: 1000 },
  Temperature: { Celsius: 1, Fahrenheit: 1, Kelvin: 1 },
};
export function UnitConverter() {
  const [cat, setCat] = useState("Length");
  const [from, setFrom] = useState("Meter"); const [to, setTo] = useState("Kilometer");
  const [val, setVal] = useState("1");
  const result = useMemo(() => {
    const v = parseFloat(val); if (isNaN(v)) return "";
    if (cat === "Temperature") {
      const c = from === "Celsius" ? v : from === "Fahrenheit" ? (v - 32) * 5 / 9 : v - 273.15;
      const out = to === "Celsius" ? c : to === "Fahrenheit" ? c * 9 / 5 + 32 : c + 273.15;
      return out.toFixed(2);
    }
    return String(+(v * UNITS[cat][from] / UNITS[cat][to]).toFixed(6));
  }, [cat, from, to, val]);
  const units = Object.keys(UNITS[cat]);
  return <div className="card p-4 sm:p-6 shadow-sm">
    <div className="flex flex-wrap gap-2 mb-5">
      {Object.keys(UNITS).map(c => <button key={c} onClick={() => { setCat(c); const u = Object.keys(UNITS[c]); setFrom(u[0]); setTo(u[1]); }}
        className="px-4 py-2 rounded-full text-sm font-bold"
        style={cat === c ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff" } : { background: "var(--bg)" }}>{c}</button>)}
    </div>
    <div className="grid sm:grid-cols-3 gap-3 items-end">
      <label className="text-sm font-bold">Value<input type="number" className="input mt-1" value={val} onChange={e => setVal(e.target.value)} /></label>
      <label className="text-sm font-bold">From<select className="input mt-1" value={from} onChange={e => setFrom(e.target.value)}>{units.map(u => <option key={u}>{u}</option>)}</select></label>
      <label className="text-sm font-bold">To<select className="input mt-1" value={to} onChange={e => setTo(e.target.value)}>{units.map(u => <option key={u}>{u}</option>)}</select></label>
    </div>
    {result && <div className="mt-6 rounded-2xl p-5 text-center" style={{ background: "var(--bg)" }}>
      <p className="text-2xl font-extrabold">{val} {from} = {result} {to}</p></div>}
  </div>;
}

export function PercentageCalculator() {
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const x = parseFloat(a), y = parseFloat(b);
  const valid = !isNaN(x) && !isNaN(y) && y !== 0;
  return <div className="card p-4 sm:p-6 shadow-sm">
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="text-sm font-bold">Number<input type="number" className="input mt-1" value={a} onChange={e => setA(e.target.value)} placeholder="e.g. 450" /></label>
      <label className="text-sm font-bold">Total<input type="number" className="input mt-1" value={b} onChange={e => setB(e.target.value)} placeholder="e.g. 500" /></label>
    </div>
    {valid && <div className="mt-6 rounded-2xl p-5 text-center" style={{ background: "var(--bg)" }}>
      <p className="text-3xl font-extrabold">{((x / y) * 100).toFixed(2)}%</p>
      <p className="muted text-sm mt-1">{a} is {((x / y) * 100).toFixed(2)}% of {b}</p></div>}
  </div>;
}
