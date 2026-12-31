"use client";
import { useState } from "react";
import type { Tool } from "@/lib/tools";
export default function AiTool({ tool }: { tool: Tool }) {
  const [input, setInput] = useState(""); const [out, setOut] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const run = async () => {
    setErr(""); setOut("");
    if (!input.trim()) { setErr("Pehle kuch likho, phir Generate dabao."); return; }
    setLoading(true);
    try {
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: tool.slug, input }) });
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Something went wrong. Please try again.");
      else setOut(d.result);
    } catch { setErr("Network error. Please try again."); }
    setLoading(false);
  };
  const copy = async () => { await navigator.clipboard.writeText(out); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([out], { type: "text/plain" }));
    a.download = `smarttoolz-${tool.slug}.txt`; a.click();
  };
  return <div className="card p-4 sm:p-6 shadow-sm">
    <div className="flex items-center justify-between">
      <label className="text-sm font-bold">{tool.inputLabel}</label>
      <span className="text-xs muted">{input.length} characters</span>
    </div>
    <textarea className="input min-h-40 mt-2" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Yahan likho…" />
    <div className="flex flex-wrap items-center gap-3 mt-4">
      <button className="btn flex-1 sm:flex-none justify-center" onClick={run} disabled={loading}>
        {loading ? "⏳ AI kaam kar raha hai…" : `✨ Generate · ${tool.credits} credits`}
      </button>
      {input && <button className="btn-ghost" onClick={() => { setInput(""); setOut(""); setErr(""); }}>Clear</button>}
    </div>
    {err && <div className="mt-4 rounded-xl p-4 text-sm" style={{ background: "#FEF3C7", color: "#92400E" }}>⚠️ {err}</div>}
    {loading && <div className="mt-4 rounded-xl p-6 text-center muted text-sm animate-pulse" style={{ background: "var(--bg)" }}>🤖 AI result bana raha hai, kuch seconds ruko…</div>}
    {out && <div className="mt-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-bold">✅ Result</p>
        <div className="flex gap-2">
          <button className="btn-ghost !py-1.5 !px-3 text-sm" onClick={copy}>{copied ? "✓ Copied" : "📋 Copy"}</button>
          <button className="btn-ghost !py-1.5 !px-3 text-sm" onClick={download}>⬇️ Download</button>
        </div>
      </div>
      <div className="rounded-xl p-4 whitespace-pre-wrap text-sm leading-relaxed" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>{out}</div>
    </div>}
  </div>;
}
