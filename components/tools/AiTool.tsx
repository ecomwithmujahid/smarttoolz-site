"use client";
import { useState } from "react";
import type { Tool } from "@/lib/tools";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
export default function AiTool({ tool }: { tool: Tool }) {
  const [input, setInput] = useState(""); const [out, setOut] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState(""); const [creditsLeft, setCreditsLeft] = useState<number | null>(null);
  const run = async () => {
    setErr(""); setOut(""); setCode("");
    if (!input.trim()) { setErr("Write something first, then click Generate."); return; }
    setLoading(true);
    try {
      const sb = getSupabase();
      const { data: sess } = sb ? await sb.auth.getSession() : { data: { session: null } };
      const token = sess.session?.access_token;
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ slug: tool.slug, input }) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || "Something went wrong. Please try again."); setCode(d.code || ""); }
      else { setOut(d.result); if (typeof d.credits_left === "number") setCreditsLeft(d.credits_left); }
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
    <textarea className="input min-h-40 mt-2" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Write here…" />
    <div className="flex flex-wrap items-center gap-3 mt-4">
      <button className="btn flex-1 sm:flex-none justify-center" onClick={run} disabled={loading}>
        {loading ? "⏳ AI is working…" : `✨ Generate · ${tool.credits} credits`}
      </button>
      {input && <button className="btn-ghost" onClick={() => { setInput(""); setOut(""); setErr(""); }}>Clear</button>}
    </div>
    {err && <div className="mt-4 rounded-xl p-4 text-sm" style={{ background: "#FEF3C7", color: "#92400E" }}>⚠️ {err}
      {code === "login_required" && <span className="flex gap-2 mt-3"><Link href="/login" className="btn !py-2">Log In</Link><Link href="/signup" className="btn-ghost !py-2">Create Free Account</Link></span>}
      {code === "no_credits" && <span className="flex gap-2 mt-3"><Link href="/checkout?plan=pro" className="btn !py-2">💎 Get Pro Plan</Link><Link href="/pricing" className="btn-ghost !py-2">View Pricing</Link></span>}
    </div>}
    {loading && <div className="mt-4 rounded-xl p-6 text-center muted text-sm animate-pulse" style={{ background: "var(--bg)" }}>🤖 AI is creating your result, please wait a few seconds…</div>}
    {out && <div className="mt-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-bold">✅ Result{creditsLeft !== null && <span className="muted font-normal"> · {creditsLeft} credits left</span>}</p>
        <div className="flex gap-2">
          <button className="btn-ghost !py-1.5 !px-3 text-sm" onClick={copy}>{copied ? "✓ Copied" : "📋 Copy"}</button>
          <button className="btn-ghost !py-1.5 !px-3 text-sm" onClick={download}>⬇️ Download</button>
        </div>
      </div>
      <div className="rounded-xl p-4 whitespace-pre-wrap text-sm leading-relaxed" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>{out}</div>
    </div>}
  </div>;
}
