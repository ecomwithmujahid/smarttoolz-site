"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

// Fetches (and, server-side, assigns if needed) the logged-in user's unique
// 6-digit UID from /api/my-uid. Result is cached for the page session so
// several components on one page share a single request.
let uidPromise: Promise<string | null> | null = null;

export function fetchMyUid(): Promise<string | null> {
  if (!uidPromise) {
    uidPromise = (async () => {
      const sb = getSupabase();
      if (!sb) return null;
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return null;
      try {
        const r = await fetch("/api/my-uid", { headers: { Authorization: `Bearer ${token}` } });
        const d = await r.json().catch(() => ({}));
        return r.ok && d.uid ? String(d.uid) : null;
      } catch {
        return null;
      }
    })();
  }
  return uidPromise;
}

export function useMyUid() {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    fetchMyUid().then(u => { if (alive) { setUid(u); setLoading(false); } });
    return () => { alive = false; };
  }, []);
  return { uid, loading };
}

export function CopyUidButton({ uid, small }: { uid: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable: user can still read the UID */ }
  };
  return (
    <button onClick={copy} className={small ? "btn-ghost !py-1 !px-2.5 text-xs" : "btn-ghost !py-2 !px-4"}>
      {copied ? "✅ Copied" : "📋 Copy"}
    </button>
  );
}

// Big UID card for the Profile page.
export function UidCard() {
  const { uid, loading } = useMyUid();
  return (
    <div className="card p-6 shadow-sm mt-4">
      <p className="text-sm muted">🆔 Your UID</p>
      {uid ? (
        <div className="flex flex-wrap items-center gap-3 mt-1">
          <p className="font-extrabold text-4xl tracking-widest">{uid}</p>
          <CopyUidButton uid={uid} />
        </div>
      ) : (
        <p className="font-extrabold text-2xl mt-1">{loading ? "Loading…" : "—"}</p>
      )}
      <p className="text-xs muted mt-2">
        {uid
          ? "This 6-digit UID is unique to your account. Use it when you submit a payment so we can identify you."
          : loading
            ? "Getting your unique 6-digit UID…"
            : "Your UID could not be loaded right now. Please reload the page."}
      </p>
    </div>
  );
}

// Small inline UID line for Dashboard / Funds.
export function UidLine() {
  const { uid, loading } = useMyUid();
  if (!uid && !loading) return null;
  return (
    <p className="muted text-sm mt-1 flex items-center gap-2">
      <span>🆔 UID: <b className="tracking-widest">{uid || "…"}</b></span>
      {uid && <CopyUidButton uid={uid} small />}
    </p>
  );
}
