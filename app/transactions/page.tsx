"use client";
import Link from "next/link";
import { useMyTransactions, TransactionList, LoginRequired } from "@/components/MyTransactions";

export default function TransactionsPage() {
  const { loading, loggedIn, transactions, error } = useMyTransactions();
  if (loading) return <div className="p-16 text-center muted">Loading your transactions…</div>;
  if (!loggedIn) return <LoginRequired what="transaction history" />;
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold">🧾 Transaction History</h1>
      <p className="muted mt-2">Every payment you submit appears here. It stays <b>Pending</b> until the admin checks and approves it (within 30 minutes) — your plan activates immediately after approval.</p>
      {error && <p className="text-sm mt-4 rounded-xl p-3" style={{ background: "var(--bg)" }}>⚠️ {error}</p>}
      <div className="mt-6"><TransactionList transactions={transactions} /></div>
      <Link href="/funds" className="btn-ghost justify-center mt-6">💰 Go to Funds</Link>
    </div>
  );
}
