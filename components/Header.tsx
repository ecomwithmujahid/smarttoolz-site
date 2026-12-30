"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export default function Header() {
  const [dark, setDark] = useState(false);
  useEffect(() => { const d = localStorage.getItem("theme") === "dark"; setDark(d); document.documentElement.classList.toggle("dark", d); }, []);
  const toggle = () => { const d = !dark; setDark(d); localStorage.setItem("theme", d ? "dark" : "light"); document.documentElement.classList.toggle("dark", d); };
  return (
    <header className="sticky top-0 z-40 backdrop-blur border-b" style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 85%, transparent)" }}>
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-lg">
          <span className="w-9 h-9 rounded-xl grid place-items-center text-white" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>⚡</span>
          SmartToolz <span style={{ color: "#7C3AED" }}>AI</span>
        </Link>
        <nav className="hidden md:flex gap-5 text-sm font-medium muted">
          <Link href="/tools">All Tools</Link><Link href="/tools?cat=AI%20Tools">AI Tools</Link>
          <Link href="/tools?cat=PDF%20Tools">PDF Tools</Link><Link href="/tools?cat=Image%20Tools">Image Tools</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={toggle} aria-label="Toggle dark mode" className="btn-ghost !px-3 !py-2">{dark ? "☀️" : "🌙"}</button>
          <Link href="/login" className="btn-ghost !py-2 hidden sm:inline-flex">Login</Link>
          <Link href="/signup" className="btn !py-2">Sign Up</Link>
        </div>
      </div>
    </header>
  );
}
