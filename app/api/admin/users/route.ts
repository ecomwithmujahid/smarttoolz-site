import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validAdminCookie } from "@/lib/adminAuth";

// Admin-only user management. The Supabase service-role key is used ONLY here
// on the server (it bypasses RLS) and is never sent to the client.
// Passwords are forwarded to Supabase Auth and never logged or returned.

const PLAN_CREDITS: Record<string, number> = { free: 200, pro: 2000, business: 10000 };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function guard() {
  const c = await cookies();
  if (!validAdminCookie(c.get("st_admin")?.value))
    return { error: NextResponse.json({ error: "Admin login required." }, { status: 401 }) };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey)
    return { error: NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set in Vercel yet. Add it (Supabase → Settings → API → service_role key), redeploy, then try again." }, { status: 503 }) };
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  return { url, headers };
}

async function audit(url: string, headers: Record<string, string>, action: string, detail: string) {
  // Best-effort: never fail the main action because the audit insert failed.
  try {
    await fetch(`${url}/rest/v1/audit_logs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ actor_email: "admin", action, detail }),
    });
  } catch { /* ignore */ }
}

const PROFILE_SELECT = "id,email,plan,ai_credits,status,created_at";
// Includes the unique 6-digit UID. If supabase/user-uid.sql has not been run
// yet the uid column does not exist, so we fall back to the select without it
// (users then show uid: null) instead of breaking the whole Users section.
const PROFILE_SELECT_UID = "id,email,uid,plan,ai_credits,status,created_at";

async function fetchProfiles(url: string, headers: Record<string, string>, query: string) {
  let res = await fetch(`${url}/rest/v1/profiles?select=${PROFILE_SELECT_UID}&${query}`, { headers });
  if (!res.ok) {
    const text = await res.text();
    if (/PGRST204|42703|'uid' column|column .*uid.* does not exist/i.test(text)) {
      res = await fetch(`${url}/rest/v1/profiles?select=${PROFILE_SELECT}&${query}`, { headers });
    } else {
      return { ok: false, status: res.status, text, rows: [] as any[] };
    }
  }
  if (!res.ok) return { ok: false, status: res.status, text: await res.text(), rows: [] as any[] };
  const rows = await res.json().catch(() => []);
  return { ok: true, status: res.status, text: "", rows: Array.isArray(rows) ? rows : [] };
}

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const { ok, text, rows } = await fetchProfiles(g.url!, g.headers!, "order=created_at.desc&limit=500");
  if (!ok)
    return NextResponse.json({ error: "Could not load users: " + text.slice(0, 200) }, { status: 500 });
  return NextResponse.json({ users: rows.map(u => ({ uid: null, ...u })) });
}

export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const { url, headers } = g;
  const body = await req.json().catch(() => ({}));
  const { action, userId } = body;
  if (!action || !userId || !UUID_RE.test(String(userId)))
    return NextResponse.json({ error: "A valid action and user id are required." }, { status: 400 });

  // Load the profile first so every action can be audited with the email.
  const { rows: profiles } = await fetchProfiles(url, headers, `id=eq.${userId}`);
  const user = profiles[0] ? { uid: null, ...profiles[0] } : null;
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const patchProfile = async (patch: Record<string, unknown>) => {
    const r = await fetch(`${url}/rest/v1/profiles?id=eq.${userId}`, {
      method: "PATCH", headers, body: JSON.stringify(patch),
    });
    if (!r.ok) throw new Error((await r.text()).slice(0, 200));
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) && rows[0] ? rows[0] : { ...user, ...patch };
  };

  try {
    switch (action) {
      case "block": {
        const updated = await patchProfile({ status: "suspended" });
        await audit(url, headers, "user_blocked", `Blocked ${user.email}`);
        return NextResponse.json({ ok: true, user: updated, message: `${user.email} has been blocked. They can no longer use AI tools.` });
      }
      case "unblock": {
        const updated = await patchProfile({ status: "active" });
        await audit(url, headers, "user_unblocked", `Unblocked ${user.email}`);
        return NextResponse.json({ ok: true, user: updated, message: `${user.email} has been unblocked.` });
      }
      case "set_credits": {
        const credits = Number(body.credits);
        if (!Number.isInteger(credits) || credits < 0 || credits > 1000000)
          return NextResponse.json({ error: "Credits must be a whole number between 0 and 1,000,000." }, { status: 400 });
        const updated = await patchProfile({ ai_credits: credits });
        await audit(url, headers, "user_credits_set", `Set credits of ${user.email} from ${user.ai_credits} to ${credits}`);
        return NextResponse.json({ ok: true, user: updated, message: `${user.email} now has ${credits} AI credits.` });
      }
      case "set_plan": {
        const plan = String(body.plan || "");
        if (!PLAN_CREDITS.hasOwnProperty(plan))
          return NextResponse.json({ error: "Plan must be free, pro or business." }, { status: 400 });
        const patch: Record<string, unknown> = { plan };
        if (body.resetCredits) patch.ai_credits = PLAN_CREDITS[plan];
        const updated = await patchProfile(patch);
        await audit(url, headers, "user_plan_changed",
          `Changed plan of ${user.email} from ${user.plan} to ${plan}${body.resetCredits ? `, credits reset to ${PLAN_CREDITS[plan]}` : ""}`);
        return NextResponse.json({ ok: true, user: updated, message: `${user.email} is now on the ${plan} plan${body.resetCredits ? ` with ${PLAN_CREDITS[plan]} credits` : ""}.` });
      }
      case "set_password": {
        const password = String(body.password || "");
        if (password.length < 8)
          return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
        const r = await fetch(`${url}/auth/v1/admin/users/${userId}`, {
          method: "PUT", headers, body: JSON.stringify({ password }),
        });
        if (!r.ok)
          return NextResponse.json({ error: "Password could not be changed: " + (await r.text()).slice(0, 200) }, { status: 500 });
        await audit(url, headers, "user_password_changed", `Admin changed the password of ${user.email}`);
        return NextResponse.json({ ok: true, user, message: `Password changed for ${user.email}. Share the new password with them securely.` });
      }
      case "delete": {
        // Deleting the auth user cascades to the profile and related rows.
        const r = await fetch(`${url}/auth/v1/admin/users/${userId}`, { method: "DELETE", headers });
        if (!r.ok && r.status !== 404)
          return NextResponse.json({ error: "User could not be deleted: " + (await r.text()).slice(0, 200) }, { status: 500 });
        if (r.status === 404) {
          // Auth user already gone — remove the leftover profile row.
          await fetch(`${url}/rest/v1/profiles?id=eq.${userId}`, { method: "DELETE", headers });
        }
        await audit(url, headers, "user_deleted", `Deleted user ${user.email} (plan ${user.plan})`);
        return NextResponse.json({ ok: true, message: `${user.email} has been permanently deleted.` });
      }
      default:
        return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: "Action failed: " + String(e instanceof Error ? e.message : e).slice(0, 200) }, { status: 500 });
  }
}
