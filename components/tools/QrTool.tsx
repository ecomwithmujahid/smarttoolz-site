"use client";
import { useState } from "react";
import QRCode from "qrcode";
export default function QrTool() {
  const [text, setText] = useState("https://smarttoolz.site");
  const [img, setImg] = useState("");
  const [err, setErr] = useState("");
  const gen = async () => {
    setErr("");
    if (!text.trim()) { setErr("Enter a link or text first."); return; }
    try { setImg(await QRCode.toDataURL(text, { width: 512, margin: 2 })); }
    catch { setErr("Could not generate QR code for this input."); }
  };
  return <div className="card p-6 text-center">
    <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="https://example.com" />
    <button className="btn mt-4" onClick={gen}>Generate QR Code</button>
    {err && <p className="text-red-500 mt-3 text-sm">{err}</p>}
    {img && <div className="mt-6"><img src={img} alt="QR code" className="mx-auto w-64 h-64 rounded-xl border" />
      <a href={img} download="smarttoolz-qr.png" className="btn-ghost mt-4">Download PNG</a></div>}
  </div>;
}
