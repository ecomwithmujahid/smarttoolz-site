import { createHash, timingSafeEqual } from "crypto";
export function adminToken() {
  const u = process.env.ADMIN_USERNAME || "";
  const p = process.env.ADMIN_PASSWORD || "";
  if (!u || !p) return "";
  return createHash("sha256").update(`smarttoolz-admin:${u}:${p}`).digest("hex");
}
export function checkAdmin(username: string, password: string) {
  const u = process.env.ADMIN_USERNAME || "";
  const p = process.env.ADMIN_PASSWORD || "";
  if (!u || !p) return false;
  const a = Buffer.from(`${username}:${password}`);
  const b = Buffer.from(`${u}:${p}`);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function validAdminCookie(value: string | undefined) {
  const t = adminToken();
  if (!t || !value) return false;
  const a = Buffer.from(value); const b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}
