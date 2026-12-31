"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { tools, toolBySlug } from "@/lib/tools";
import ToolCard from "@/components/ToolCard";
import SetupRequired from "@/components/SetupRequired";

const PLAN_MAX: Record<string, number> = { free: 200, pro: 2000, business: 10000 };

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [plan, setPlan] = useState("free");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [library, setLibrary] = useState<any[]>([]);
  const [sub, setSub] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase(); if (!sb) { setLoading(false); return; }
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setEmail(data.user.email || null);
      const uid = data.user.id;
      const [{ data: p }, { data: fav }, { data: act }, { data: lib }, { data: subs }] = await Promise.all([
        sb.from("profiles").select("plan, ai_credits").eq("id", uid).single(),
        sb.from("favorites").select("tool_slug").eq("user_id", uid),
        sb.from("activity").select("tool_slug, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(10),
        sb.from("ai_library").select("tool_slug, output, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(5),
        sb.from("subscriptions").select("plan, status, current_period_end").eq("user_id", uid).order("created_at", { ascending: false }).limit(1),
      ]);
      if (p) { setPlan(p.plan); setCredits(p.ai_credits); }
      setFavorites((fav || []).map((f: any) => f.tool_slug));
      setActivity(act || []); setLibrary(lib || []);
      setSub(subs && subs[0] ? subs[0] : null);
      setLoading(false);
    });
  }, []);

  const toggleFav = async (slug: string) => {
    const sb = getSupabase(); if (!sb) return;
    const { data } = await sb.auth.getUser(); if (!data.user) return;
    if (favorites.includes(slug)) {
      await sb.from("favorites").delete().eq("user_id", data.user.id).eq("tool_slug", slug);
      setFavorites(favorites.filter(f => f !== slug));
    } else {
      await sb.from("favorites").insert({ user_id: data.user.id, tool_slug: slug });
      setFavorites([...favorites, slug]);
    }
  };
  const signOut = async () => { const sb = getSupabase(); if (sb) await sb.auth.signOut(); window.location.href = "/"; };

  if (!supabaseConfigured) return <div className="max-w-6xl mx-auto px-4 py-14"><SetupRequired what="Your dashboard" /></div>;
  if (loading) return <div className="p-16 text-center muted">Dashboard load ho raha hai…</div>;
  if (!email) return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <div className="text-5xl mb-4">🔐</div>
      <h1 className="text-2xl font-extrabold">Login Karo</h1>
      <p className="muted mt-2 mb-6">Dashboard dekhne ke liye pehle login karo — credits, favorites aur history yahan mile gi.</p>
      <Link href="/login" className="btn justify-center w-full">Login</Link>
      <Link href="/signup" className="btn-ghost justify-center w-full mt-3">Account Banao — Free</Link>
    </div>
  );

  const max = PLAN_MAX[plan] || 200;
  const pct = credits !== null ? Math.min(100, Math.round((credits / max) * 100)) : 0;
  const favTools = favorites.map(toolBySlug).filter(Boolean) as typeof tools;

  return <div className="max-w-6xl mx-auto px-4 py-10 sm:py-14">
    <div className="flex flex-wrap items-center gap-3 mb-8">
      <span className="w-14 h-14 rounded-2xl grid place-items-center text-2xl text-white font-extrabold" style={{ background: "linear-gradient(135deg,#2563EB,#7C3AED)" }}>{email[0].toUpperCase()}</span>
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Assalam-o-Alaikum 👋</h1>
        <p className="muted text-sm break-all">{email}</p>
      </div>
      <button onClick={signOut} className="btn-ghost ml-auto !py-2">Logout</button>
    </div>

    <div className="grid gap-4 sm:grid-cols-3">
      <div className="card p-6 shadow-sm">
        <p className="text-sm muted">💎 Current Plan</p>
        <p className="font-extrabold text-3xl mt-1 capitalize">{plan}</p>
        {sub?.current_period_end && <p className="text-xs muted mt-1">Valid till {new Date(sub.current_period_end).toLocaleDateString()}</p>}
        {plan !== "business" && <Link href={`/checkout?plan=${plan === "free" ? "pro" : "business"}`} className="btn w-full justify-center mt-4 !py-2.5">⬆️ Upgrade Karo</Link>}
      </div>
      <div className="card p-6 shadow-sm">
        <p className="text-sm muted">🤖 AI Credits</p>
        <p className="font-extrabold text-3xl mt-1">{credits ?? "—"} <span className="text-base muted font-medium">/ {max}</span></p>
        <div className="h-3 rounded-full mt-3 overflow-hidden" style={{ background: "var(--bg)" }}>
          <div className="h-full rounded-full transition-all" style={{ width: pct + "%", background: pct < 20 ? "#DC2626" : "linear-gradient(90deg,#2563EB,#7C3AED)" }} />
        </div>
        <p className="text-xs muted mt-2">{pct}% bache hain{pct < 20 ? " — credits khatam honay walay hain!" : ""}</p>
      </div>
      <div className="card p-6 shadow-sm">
        <p className="text-sm muted">📊 Activity</p>
        <p className="font-extrabold text-3xl mt-1">{activity.length}</p>
        <p className="text-xs muted mt-1">recent tool uses · {favorites.length} favorites</p>
        <Link href="/tools" className="btn-ghost w-full justify-center mt-4 !py-2.5">🧰 Tools Kholo</Link>
      </div>
    </div>

    <h2 className="text-xl font-extrabold mt-12 mb-4">⭐ Favorite Tools</h2>
    {favTools.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{favTools.map(t => <ToolCard key={t.slug} tool={t} />)}</div>
      : <div className="card p-6 muted text-sm">Abhi koi favorite nahi. Neeche kisi tool par ⭐ dabao, wo yahan aa jaye ga.</div>}
    <div className="flex flex-wrap gap-2 mt-4">
      {tools.slice(0, 12).map(t => (
        <button key={t.slug} onClick={() => toggleFav(t.slug)} className="px-3 py-1.5 rounded-full text-sm font-medium border transition"
          style={favorites.includes(t.slug) ? { background: "linear-gradient(135deg,#2563EB,#7C3AED)", color: "#fff", borderColor: "transparent" } : { borderColor: "var(--border)", background: "var(--card)" }}>
          {favorites.includes(t.slug) ? "⭐" : "☆"} {t.name}
        </button>
      ))}
    </div>

    <div className="grid lg:grid-cols-2 gap-6 mt-12 items-start">
      <div>
        <h2 className="text-xl font-extrabold mb-4">🕐 Recent Activity</h2>
        <div className="card divide-y" style={{ borderColor: "var(--border)" }}>
          {activity.length ? activity.map((a, i) => {
            const t = toolBySlug(a.tool_slug);
            return <Link key={i} href={`/tools/${a.tool_slug}`} className="flex items-center gap-3 p-4 hover:opacity-80">
              <span className="text-xl">{t?.icon || "🧰"}</span>
              <span className="font-medium text-sm">{t?.name || a.tool_slug}</span>
              <span className="ml-auto text-xs muted">{new Date(a.created_at).toLocaleDateString()}</span>
            </Link>;
          }) : <p className="p-6 muted text-sm">Abhi koi activity nahi. Koi tool use karo, yahan nazar aaye ga.</p>}
        </div>
      </div>
      <div>
        <h2 className="text-xl font-extrabold mb-4">📚 AI Library</h2>
        <div className="space-y-3">
          {library.length ? library.map((l, i) => (
            <div key={i} className="card p-4">
              <p className="text-sm font-bold">{toolBySlug(l.tool_slug)?.name || l.tool_slug} <span className="muted font-normal text-xs">· {new Date(l.created_at).toLocaleDateString()}</span></p>
              <p className="text-sm muted mt-1 line-clamp-3 whitespace-pre-wrap">{l.output}</p>
            </div>
          )) : <div className="card p-6 muted text-sm">AI tools ke results yahan save hon ge.</div>}
        </div>
      </div>
    </div>
  </div>;
}
