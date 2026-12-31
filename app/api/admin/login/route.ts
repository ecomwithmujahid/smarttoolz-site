import { NextResponse } from "next/server";
import { adminToken, checkAdmin } from "@/lib/adminAuth";
export async function POST(req: Request) {
  const { username, password } = await req.json().catch(() => ({}));
  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD)
    return NextResponse.json({ error: "Admin username/password are not set yet. The owner needs to add ADMIN_USERNAME and ADMIN_PASSWORD in Vercel environment variables." }, { status: 503 });
  if (!checkAdmin(String(username || ""), String(password || "")))
    return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("st_admin", adminToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  return res;
}
