"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

export type Txn = {
  id: number; date: string; plan: string; amount: number | null;
  method: string | null; account_name: string | null; tid: string | null; status: string;
};

export function useMyTransactions() {
  const [state, setState] = useState<{ loading: boolean; loggedIn: boolean; email: string; plan: string; credits: number | null; transactions: Txn[]; error: string }>(
    { loading: true, loggedIn: false, email: "", plan: "free", credits: null, transactions: [], error: "" });
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setState(s => ({ ...s, loading: false })); return; }
    sb.auth.getSession().then(async ({ data }) => {
      const token = data.session?.access_token;
      if (!token) { setState(s => ({ ...s, loading: false })); return; }
      const r = await fetch("/api/my-transactions", { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setState(s => ({ ...s, loading: false, loggedIn: true, error: d.error || "Could not load transactions." })); return; }
      setState({ loading: false, loggedIn: true, email: d.email || "", plan: d.plan || "free", credits: d.credits ?? null, transactions: d.transactions || [], error: "" });
    });
  }, []);
  return state;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    pending: ["⏳ Pending", "#D97706"],
    approved: ["✅ Approved", "#059669"],
    rejected: ["❌ Rejected", "#DC2626"],
  };
  const [label, color] = map[status] || [status, "#64748B"];
  return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-white whitespace-nowrap" style={{ background: color }}>{label}</span>;
}

export function TransactionList({ transactions }: { transactions: Txn[] }) {
  if (transactions.length === 0) return (
    <div className="card p-6 muted text-sm">No payments yet. When you pay for a plan and submit the proof, it will appear here as <b>Pending</b> until the admin approves it (within 30 minutes).</div>
  );
  return (
    <div className="space-y-3">
      {transactions.map(t => (
        <div key={t.id} className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <b className="capitalize">💎 {t.plan} Plan</b>
            <StatusBadge status={t.status} />
            <span className="ml-auto font-extrabold">{t.amount != null ? `${Number(t.amount).toLocaleString()} PKR` : "—"}</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm mt-3">
            <p><span className="muted">Date:</span> {t.date ? new Date(t.date).toLocaleString() : "—"}</p>
            <p><span className="muted">Method:</span> <span className="capitalize">{t.method || "—"}</span></p>
            <p><span className="muted">Account name:</span> {t.account_name || "—"}</p>
            <p className="break-all"><span className="muted">TID:</span> {t.tid || "—"}</p>
          </div>
          {t.status === "pending" && <p className="text-xs muted mt-2">⏳ Waiting for admin approval (within 30 minutes). Your plan activates immediately once approved.</p>}
        </div>
      ))}
    </div>
  );
}

export function LoginRequired({ what }: { what: string }) {
  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-extrabold">Please Log In</h1>
      <p className="muted mt-2 mb-6">Log in to see your {what}.</p>
      <div className="flex gap-3 justify-center">
        <Link href="/login" className="btn justify-center">Login</Link>
        <Link href="/signup" className="btn-ghost justify-center">Sign up free</Link>
      </div>
    </div>
  );
}
