// Crea las tablas si no existen. Se ejecuta antes de `next build` (Vercel) y de `next dev`.
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";

const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:./dev.db";
const authToken = process.env.TURSO_AUTH_TOKEN;
const sql = readFileSync(new URL("../prisma/init.sql", import.meta.url), "utf8");

try {
  const db = createClient({ url, authToken });
  await db.executeMultiple(sql);
  console.log(`[migrate] tablas listas en ${url.startsWith("file:") ? url : "Turso"}`);
} catch (err) {
  console.warn("[migrate] no se pudo preparar la base de datos:", err.message);
}
