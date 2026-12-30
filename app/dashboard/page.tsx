"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import SetupRequired from "@/components/SetupRequired";
export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [plan, setPlan] = useState("free");
  useEffect(() => {
    const sb = getSupabase(); if (!sb) return;
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email || null);
      const { data: p } = await sb.from("profiles").select("plan, ai_credits").eq("id", data.user.id).single();
      if (p) { setPlan(p.plan); setCredits(p.ai_credits); }
    });
  }, []);
  return <div className="max-w-6xl mx-auto px-4 py-14">
    <h1 className="text-4xl font-extrabold mb-8">Dashboard</h1>
    {!supabaseConfigured ? <SetupRequired what="Your dashboard" /> :
     !email ? <div className="card p-8 text-center"><p className="muted mb-4">Log in to see your credits, favorites and activity.</p>
       <Link href="/login" className="btn">Login</Link></div> :
     <div className="grid gap-4 sm:grid-cols-3">
       <div className="card p-6"><p className="text-sm muted">Account</p><p className="font-bold mt-1 break-all">{email}</p></div>
       <div className="card p-6"><p className="text-sm muted">Plan</p><p className="font-extrabold text-2xl mt-1 capitalize">{plan}</p></div>
       <div className="card p-6"><p className="text-sm muted">AI credits</p><p className="font-extrabold text-2xl mt-1">{credits ?? "—"}</p></div>
       <Link href="/tools" className="btn justify-center sm:col-span-3">Open tools →</Link>
     </div>}
  </div>;
}
