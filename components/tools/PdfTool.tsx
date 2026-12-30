"use client";
import { useState } from "react";
import { PDFDocument } from "pdf-lib";
export default function PdfTool({ mode }: { mode: "merge" | "split" }) {
  const [err, setErr] = useState(""); const [done, setDone] = useState("");
  const [from, setFrom] = useState(1); const [to, setTo] = useState(1);
  const save = (bytes: Uint8Array, name: string) => {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
    const a = document.createElement("a"); a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url); setDone(name + " downloaded.");
  };
  const merge = async (files: FileList) => {
    setErr(""); setDone("");
    try {
      const out = await PDFDocument.create();
      for (const f of Array.from(files)) {
        const src = await PDFDocument.load(await f.arrayBuffer());
        (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
      }
      save(await out.save(), "smarttoolz-merged.pdf");
    } catch { setErr("One of those files could not be read as a PDF."); }
  };
  const split = async (file: File) => {
    setErr(""); setDone("");
    try {
      const src = await PDFDocument.load(await file.arrayBuffer());
      const total = src.getPageCount();
      const start = Math.max(1, Math.min(from, total)), end = Math.max(start, Math.min(to, total));
      const out = await PDFDocument.create();
      const idx = Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
      (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      save(await out.save(), `smarttoolz-pages-${start}-${end}.pdf`);
    } catch { setErr("That file could not be read as a PDF."); }
  };
  return <div className="card p-6">
    {mode === "split" && <div className="grid grid-cols-2 gap-3 mb-4">
      <label className="text-sm font-medium">From page<input type="number" min={1} className="input mt-1" value={from} onChange={(e) => setFrom(+e.target.value)} /></label>
      <label className="text-sm font-medium">To page<input type="number" min={1} className="input mt-1" value={to} onChange={(e) => setTo(+e.target.value)} /></label></div>}
    <input type="file" accept="application/pdf" multiple={mode === "merge"} className="input"
      onChange={(e) => { if (!e.target.files?.length) return; mode === "merge" ? merge(e.target.files) : split(e.target.files[0]); }} />
    <p className="text-xs muted mt-2">{mode === "merge" ? "Select 2 or more PDFs. " : ""}Files are processed in your browser and never uploaded.</p>
    {err && <p className="text-red-500 mt-3 text-sm">{err}</p>}
    {done && <p className="text-green-600 mt-3 text-sm font-medium">✅ {done}</p>}
  </div>;
}
