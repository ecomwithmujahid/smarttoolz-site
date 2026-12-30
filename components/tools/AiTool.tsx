"use client";
import { useState } from "react";
import type { Tool } from "@/lib/tools";
export default function AiTool({ tool }: { tool: Tool }) {
  const [input, setInput] = useState(""); const [out, setOut] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  const run = async () => {
    setErr(""); setOut("");
    if (!input.trim()) { setErr("Please enter something first."); return; }
    setLoading(true);
    try {
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: tool.slug, input }) });
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Something went wrong. Please try again.");
      else setOut(d.result);
    } catch { setErr("Network error. Please try again."); }
    setLoading(false);
  };
  return <div className="card p-6">
    <label className="text-sm font-medium">{tool.inputLabel}</label>
    <textarea className="input min-h-40 mt-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type here…" />
    <div className="flex items-center gap-3 mt-4">
      <button className="btn" onClick={run} disabled={loading}>{loading ? "Working…" : `Generate · ${tool.credits} credits`}</button>
      {out && <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(out)}>Copy result</button>}
    </div>
    {err && <div className="mt-4 rounded-xl p-4 text-sm" style={{ background: "#FEF3C7", color: "#92400E" }}>{err}</div>}
    {out && <div className="mt-4 rounded-xl p-4 whitespace-pre-wrap text-sm" style={{ background: "var(--bg)" }}>{out}</div>}
  </div>;
}
