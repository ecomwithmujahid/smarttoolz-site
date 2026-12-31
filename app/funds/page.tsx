"use client";
import Link from "next/link";
import { useMyTransactions, TransactionList, LoginRequired } from "@/components/MyTransactions";
import { UidLine } from "@/components/UserUid";

const PLAN_LABEL: Record<string, string> = { free: "Free", pro: "Pro", business: "Business" };

export default function FundsPage() {
  const { loading, loggedIn, email, plan, credits, transactions, error } = useMyTransactions();
  if (loading) return <div className="p-16 text-center muted">Loading your funds…</div>;
  if (!loggedIn) return <LoginRequired what="funds" />;
  const pending = transactions.filter(t => t.status === "pending").length;
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold">💰 Funds</h1>
      <p className="muted mt-2">{email}</p>
      <UidLine />
      {error && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>⚠️ {error}</p>}
      <div className="grid sm:grid-cols-3 gap-4 mt-6">
        <div className="card p-5">
          <p className="text-sm muted">💎 Current Plan</p>
          <p className="text-2xl font-extrabold mt-1">{PLAN_LABEL[plan] || plan}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm muted">🤖 AI Credits</p>
          <p className="text-2xl font-extrabold mt-1">{credits != null ? credits.toLocaleString() : "—"}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm muted">⏳ Pending Payments</p>
          <p className="text-2xl font-extrabold mt-1">{pending}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 mt-6">
        <Link href="/checkout?plan=pro" className="btn justify-center !py-3">➕ Add Funds / Upgrade</Link>
        <Link href="/pricing" className="btn-ghost justify-center !py-3">💎 View Plans</Link>
        <Link href="/transactions" className="btn-ghost justify-center !py-3">🧾 Transaction History</Link>
      </div>
      <p className="text-sm muted mt-4">After you pay and submit the proof (account name, TID and screenshot), the admin approves within 30 minutes and your plan activates immediately. Until then the payment stays Pending below.</p>
      <h2 className="text-xl font-extrabold mt-10 mb-4">Recent Transactions</h2>
      <TransactionList transactions={transactions.slice(0, 5)} />
    </div>
  );
}
