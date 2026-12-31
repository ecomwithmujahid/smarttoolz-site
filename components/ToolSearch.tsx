"use client";
import { useEffect, useMemo, useState } from "react";
import { tools, categories } from "@/lib/tools";
import ToolCard from "./ToolCard";
export default function ToolSearch({ initialCat = "All", limit }: { initialCat?: string; limit?: number }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(initialCat);
  useEffect(() => { setCat(initialCat); }, [initialCat]);
  const results = useMemo(() => {
    let r = tools.filter((t) => (cat === "All" || t.category === cat) && (t.name + t.desc).toLowerCase().includes(q.toLowerCase()));
    return limit ? r.slice(0, limit) : r;
  }, [q, cat, limit]);
  return (
    <div>
      <input className="input max-w-xl mx-auto block text-center" placeholder={`Search ${tools.length} tools… e.g. PDF, QR, caption`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex flex-wrap gap-2 justify-center mt-4">
        {["All", ...categories].map((c) => (
          <button key={c} onClick={() => setCat(c)} className="px-3 py-1.5 rounded-full text-sm font-medium border"
            style={cat === c ? { background: "#2563EB", color: "#fff", borderColor: "#2563EB" } : { borderColor: "var(--border)" }}>{c}</button>
        ))}
      </div>
      {results.length === 0
        ? <p className="text-center muted mt-10">No tools match “{q}”. Try another word.</p>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-8">{results.map((t) => <ToolCard key={t.slug} tool={t} />)}</div>}
    </div>
  );
}
