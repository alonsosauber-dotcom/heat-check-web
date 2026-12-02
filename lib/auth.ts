import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "hc_admin";
export const SESSION_TTL_S = 8 * 60 * 60;

const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-secret";
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a), bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const h = (s: string) => createHmac("sha256", "pw").update(s).digest();
  return timingSafeEqual(h(input), h(expected));
}

export function createSession(now = Date.now()) {
  const payload = `admin.${Math.floor(now / 1000) + SESSION_TTL_S}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySession(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i), sig = token.slice(i + 1);
  if (!safeEqual(sig, sign(payload))) return false;
  const exp = Number(payload.split(".")[1]);
  return Number.isFinite(exp) && exp * 1000 > now;
}
