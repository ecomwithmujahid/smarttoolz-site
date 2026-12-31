import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validAdminCookie } from "@/lib/adminAuth";
export async function GET() {
  const c = await cookies();
  return NextResponse.json({ admin: validAdminCookie(c.get("st_admin")?.value) });
}
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("st_admin", "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
