"use client";
import { useState } from "react";
export default function ImageTool({ mode }: { mode: "compress" | "convert" | "resize" }) {
  const [out, setOut] = useState(""); const [info, setInfo] = useState(""); const [err, setErr] = useState("");
  const [quality, setQuality] = useState(0.7); const [format, setFormat] = useState("image/jpeg");
  const [w, setW] = useState(800); const [h, setH] = useState(600);
  const run = (file: File) => {
    setErr(""); setOut("");
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = mode === "resize" ? w : img.width;
      canvas.height = mode === "resize" ? h : img.height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const type = mode === "convert" ? format : (file.type === "image/png" && mode === "resize" ? "image/png" : "image/jpeg");
      const url = canvas.toDataURL(type, mode === "compress" ? quality : 0.92);
      setOut(url);
      setInfo(`Original ${(file.size / 1024).toFixed(0)} KB → New ${Math.round(url.length * 0.75 / 1024)} KB · ${canvas.width}×${canvas.height}`);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => setErr("That file could not be read as an image.");
    img.src = URL.createObjectURL(file);
  };
  return <div className="card p-4 sm:p-6 shadow-sm">
    {mode === "compress" && <label className="block text-sm font-medium mb-4">Quality: {Math.round(quality * 100)}%
      <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(+e.target.value)} className="w-full" /></label>}
    {mode === "convert" && <label className="block text-sm font-medium mb-4">Convert to
      <select className="input mt-1" value={format} onChange={(e) => setFormat(e.target.value)}>
        <option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>}
    {mode === "resize" && <div className="grid grid-cols-2 gap-3 mb-4">
      <label className="text-sm font-medium">Width (px)<input type="number" className="input mt-1" value={w} onChange={(e) => setW(+e.target.value)} /></label>
      <label className="text-sm font-medium">Height (px)<input type="number" className="input mt-1" value={h} onChange={(e) => setH(+e.target.value)} /></label></div>}
    <label className="block rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition hover:opacity-80" style={{ borderColor: "#7C3AED", background: "var(--bg)" }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) run(f); }}>
      <span className="text-4xl block mb-2">🖼️</span>
      <span className="font-bold block">Drop your image here, or click to choose from your gallery</span>
      <span className="text-sm muted block mt-1">JPG, PNG, WebP — your image never leaves your device</span>
      <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
    </label>
    {err && <p className="text-red-500 mt-3 text-sm">{err}</p>}
    {out && <div className="mt-6 text-center"><img src={out} alt="Result" className="mx-auto max-h-80 rounded-xl border" />
      <p className="text-sm muted mt-3">{info}</p>
      <a href={out} download={`smarttoolz-image.${format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg"}`} className="btn mt-3">Download Image</a></div>}
  </div>;
}
