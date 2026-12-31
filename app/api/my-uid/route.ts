import { NextResponse } from "next/server";

// Returns the logged-in user's unique 6-digit UID, assigning one first if the
// profile does not have one yet (e.g. users who signed up before UIDs existed).
// Uniqueness is guaranteed by the unique index on profiles.uid
// (see supabase/user-uid.sql); on a collision we simply retry with a new
// candidate. The service-role key is used ONLY here on the server.

const SQL_NOTE =
  "UID column is not set up yet. Run supabase/user-uid.sql once in the Supabase SQL Editor, then reload.";

function isMissingUidColumn(status: number, body: string) {
  // PostgREST: 400 + PGRST204 ("Could not find the 'uid' column ...") or
  // Postgres 42703 (undefined_column) surfaced in the error body.
  return (
    (status === 400 || status === 404) &&
    (/PGRST204/.test(body) || /42703/.test(body) || /'uid' column/.test(body) || /column .*uid.* does not exist/i.test(body))
  );
}

function randomUid() {
  // 100000-999999: always exactly 6 digits, never a leading zero.
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
  return String(100000 + n);
}

export async function GET(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    return NextResponse.json(
      { error: "UID system is not configured yet.", code: "uid_not_configured", sql: SQL_NOTE },
      { status: 503 }
    );
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token)
    return NextResponse.json(
      { error: "Please log in to see your UID.", code: "login_required" },
      { status: 401 }
    );

  const userRes = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok)
    return NextResponse.json(
      { error: "Your session has expired. Please log in again.", code: "login_required" },
      { status: 401 }
    );
  const user = await userRes.json().catch(() => ({}));
  if (!user.id)
    return NextResponse.json({ error: "Account not found. Please log in again." }, { status: 400 });

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };

  const loadProfile = async () => {
    const r = await fetch(`${url}/rest/v1/profiles?id=eq.${user.id}&select=id,email,uid`, { headers });
    const text = await r.text();
    let rows: any = null;
    try { rows = JSON.parse(text); } catch { /* keep null */ }
    return { ok: r.ok, status: r.status, text, profile: Array.isArray(rows) ? rows[0] : null };
  };

  let { ok, status, text, profile } = await loadProfile();
  if (!ok) {
    if (isMissingUidColumn(status, text))
      return NextResponse.json({ error: SQL_NOTE, code: "uid_column_missing", sql: SQL_NOTE }, { status: 503 });
    return NextResponse.json({ error: "Could not load your profile. Please try again." }, { status: 500 });
  }

  // Profile row missing (trigger did not run for some reason): create it.
  if (!profile) {
    const r = await fetch(`${url}/rest/v1/profiles`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: user.id, email: String(user.email || "").toLowerCase() }),
    });
    if (!r.ok && r.status !== 409)
      return NextResponse.json({ error: "Could not create your profile. Please try again." }, { status: 500 });
    ({ ok, status, text, profile } = await loadProfile());
    if (!ok || !profile)
      return NextResponse.json({ error: "Could not load your profile. Please try again." }, { status: 500 });
  }

  if (profile.uid) return NextResponse.json({ uid: String(profile.uid) });

  // No UID yet: generate a unique one. The `uid=is.null` filter means we can
  // never overwrite a UID assigned by a parallel request, and the unique
  // index rejects collisions with other users — we retry with a new candidate.
  const MAX_ATTEMPTS = 20;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const candidate = randomUid();
    const r = await fetch(`${url}/rest/v1/profiles?id=eq.${user.id}&uid=is.null`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ uid: candidate }),
    });
    const body = await r.text();
    if (r.ok) {
      let rows: any = null;
      try { rows = JSON.parse(body); } catch { /* keep null */ }
      if (Array.isArray(rows) && rows[0]?.uid)
        return NextResponse.json({ uid: String(rows[0].uid) });
      // No row updated: a parallel request assigned a UID first — return that one.
      const again = await loadProfile();
      if (again.profile?.uid) return NextResponse.json({ uid: String(again.profile.uid) });
      continue;
    }
    if (isMissingUidColumn(r.status, body))
      return NextResponse.json({ error: SQL_NOTE, code: "uid_column_missing", sql: SQL_NOTE }, { status: 503 });
    if (r.status === 409 || /duplicate key|unique/i.test(body)) continue; // collision: new candidate
    return NextResponse.json({ error: "Could not assign your UID. Please try again." }, { status: 500 });
  }

  return NextResponse.json(
    { error: "Could not assign a unique UID right now. Please reload and try again." },
    { status: 500 }
  );
}
