import { NextResponse } from "next/server";
import { checkPassword, createSession, SESSION_COOKIE, SESSION_TTL_S } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");
  const url = new URL("/admin", req.url);
  if (!checkPassword(password)) {
    url.searchParams.set("error", "1");
    return NextResponse.redirect(url, 303);
  }
  const res = NextResponse.redirect(url, 303);
  res.cookies.set(SESSION_COOKIE, createSession(), {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_S,
  });
  return res;
}
