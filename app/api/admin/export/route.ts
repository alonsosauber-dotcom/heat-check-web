import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;

export async function GET(req: Request) {
  const jar = await cookies();
  if (!verifySession(jar.get(SESSION_COOKIE)?.value)) return new Response("No autorizado", { status: 401 });
  const kind = new URL(req.url).searchParams.get("tipo") === "test" ? "test" : "reservas";
  const rows: Record<string, unknown>[] =
    kind === "test"
      ? await prisma.testResult.findMany({ orderBy: { createdAt: "desc" } })
      : await prisma.reservation.findMany({ orderBy: { createdAt: "desc" } });
  const head = rows[0] ? Object.keys(rows[0]) : [];
  const csv = [head.map(esc).join(","), ...rows.map((r) => head.map((h) => esc(r[h] instanceof Date ? (r[h] as Date).toISOString() : r[h])).join(","))].join("\n");
  return new Response("﻿" + csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="heatcheck-${kind}.csv"` },
  });
}
