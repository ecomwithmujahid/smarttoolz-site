"use client";
import Link from "next/link";
import { tools } from "@/lib/tools";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const nav = [
  { label: "Home", href: "/", icon: "🏠" },
  { label: "All Tools", href: "/tools", icon: "🧰" },
  { label: "AI Tools", href: "/tools?cat=AI%20Tools", icon: "🤖" },
  { label: "PDF Tools", href: "/tools?cat=PDF%20Tools", icon: "📄" },
  { label: "Image Tools", href: "/tools?cat=Image%20Tools", icon: "🖼️" },
  { label: "Pricing", href: "/pricing", icon: "💎" },
  { label: "Blog", href: "/blog", icon: "📰" },
];

export default function Header() {
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const pathname = usePathname();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  useEffect(() => {
    const sb = getSupabase(); if (!sb) return;
    sb.auth.getUser().then(({ data }) => setUserEmail(data.user?.email || null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUserEmail(session?.user?.email || null));
    return () => sub.subscription.unsubscribe();
  }, []);
  const signOut = async () => { const sb = getSupabase(); if (sb) await sb.auth.signOut(); setUserEmail(null); };
  useEffect(() => { const d = localStorage.getItem("theme") === "dark"; setDark(d); document.documentElement.classList.toggle("dark", d); }, []);
  const toggle = () => { const d = !dark; setDark(d); localStorage.setItem("theme", d ? "dark" : "light"); document.documentElement.classList.toggle("dark", d); };
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href.split("?")[0]) && !href.includes("?");
  return (
    <>
      <div className="text-center text-xs sm:text-sm font-medium text-white px-4 py-2" style={{ background: "linear-gradient(90deg,#2563EB,#7C3AED)" }}>
        ⚡ {tools.length} free tools in one place — AI, PDF, Image &amp; more. No installation needed.
      </div>
      <header className="sticky top-0 z-40 backdrop-blur border-b shadow-sm" style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 88%, transparent)" }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-4 h-[60px] sm:h-[72px] flex items-center gap-2 sm:gap-6">
          <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="SmartToolz AI home">
            <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl grid place-items-center text-white text-xl shadow-md" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>⚡</span>
            <span className="leading-tight">
              <span className="block font-extrabold text-base sm:text-lg whitespace-nowrap">SmartToolz <span style={{ color: "#7C3AED" }}>AI</span></span>
              <span className="hidden xl:block text-[11px] muted whitespace-nowrap">Every Tool You Need. One Smart Platform.</span>
            </span>
          </Link>
          <nav className="hidden lg:flex gap-0.5 xl:gap-1 text-[13px] xl:text-sm font-medium ml-2 whitespace-nowrap" aria-label="Main">
            {nav.map((n) => (
              <Link key={n.label} href={n.href}
                className="px-2 xl:px-3 py-2 rounded-lg transition hover:opacity-80 whitespace-nowrap"
                style={isActive(n.href) ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff" } : { color: "var(--muted)" }}>
                <span className="mr-1">{n.icon}</span>{n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 shrink-0 whitespace-nowrap">
            <button onClick={toggle} aria-label="Toggle dark mode" title={dark ? "Light mode" : "Dark mode"} className="btn-ghost !px-3 !py-2">{dark ? "☀️" : "🌙"}</button>
            {userEmail ? <>
              <span className="relative">
                <Link href="/dashboard" className="btn !py-2 !px-3 shadow-md lg:!hidden" title="Dashboard">👤</Link>
                <button onClick={() => setProfileOpen(!profileOpen)} className="btn !py-2 !px-3 shadow-md hidden lg:inline-flex" title="Profile menu" aria-label="Profile menu">👤</button>
                {profileOpen && <>
                  <span className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                  <span className="absolute right-0 top-full mt-2 z-50 card p-2 grid gap-1 text-sm font-medium w-56 shadow-lg text-left">
                    <Link href="/dashboard" onClick={() => setProfileOpen(false)} className="px-3 py-2.5 rounded-lg hover:opacity-80">👤 Dashboard</Link>
                    <Link href="/funds" onClick={() => setProfileOpen(false)} className="px-3 py-2.5 rounded-lg hover:opacity-80">💰 Funds</Link>
                    <Link href="/transactions" onClick={() => setProfileOpen(false)} className="px-3 py-2.5 rounded-lg hover:opacity-80">🧾 Transaction History</Link>
                  </span>
                </>}
              </span>
              <button onClick={signOut} className="btn-ghost !py-2 hidden lg:inline-flex">Logout</button>
            </> : <>
              <Link href="/login" className="btn-ghost !py-2 !px-3 inline-flex">Login</Link>
              <Link href="/signup" className="btn !py-2 shadow-md hidden min-[400px]:inline-flex"><span className="sm:hidden">Start</span><span className="hidden sm:inline">Get Started Free</span></Link>
            </>}
            {userEmail && <button onClick={() => setOpen(!open)} aria-label="Menu" className="btn-ghost !px-3 !py-2 lg:!hidden">{open ? "✕" : "☰"}</button>}
          </div>
        </div>
        {open && (
          <nav className="lg:hidden border-t px-4 py-3 grid gap-1 text-sm font-medium" style={{ borderColor: "var(--border)" }} aria-label="Mobile">
            {nav.map((n) => (
              <Link key={n.label} href={n.href} onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg"
                style={isActive(n.href) ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff" } : { color: "var(--text)" }}>
                <span className="mr-2">{n.icon}</span>{n.label}
              </Link>
            ))}
            {userEmail ? <><Link href="/dashboard" onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg">👤 Dashboard</Link><Link href="/funds" onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg">💰 Funds</Link><Link href="/transactions" onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg">🧾 Transaction History</Link><button onClick={() => { setOpen(false); signOut(); }} className="px-3 py-2.5 rounded-lg text-left">🚪 Logout</button></> : <Link href="/login" onClick={() => setOpen(false)} className="px-3 py-2.5 rounded-lg md:hidden">🔑 Login</Link>}
          </nav>
        )}
      </header>
    </>
  );
}
