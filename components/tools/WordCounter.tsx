"use client";
import { useMemo, useState } from "react";
export default function WordCounter() {
  const [text, setText] = useState("");
  const s = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return { words, chars: text.length, noSpace: text.replace(/\s/g, "").length,
      sentences: (text.match(/[.!?]+/g) || []).length, paragraphs: text.trim() ? text.trim().split(/\n\s*\n/).length : 0,
      read: Math.max(0, Math.ceil(words / 200)) };
  }, [text]);
  return <div className="card p-6">
    <textarea className="input min-h-48" placeholder="Paste or type your text here…" value={text} onChange={(e) => setText(e.target.value)} />
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-center">
      {[["Words", s.words], ["Characters", s.chars], ["No spaces", s.noSpace], ["Sentences", s.sentences], ["Paragraphs", s.paragraphs], ["Reading time", s.read + " min"]].map(([k, v]) => (
        <div key={k as string} className="rounded-xl p-3" style={{ background: "var(--bg)" }}><p className="text-2xl font-extrabold">{v}</p><p className="text-xs muted">{k}</p></div>
      ))}
    </div>
  </div>;
}
