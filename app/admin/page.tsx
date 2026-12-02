import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { PACKS, VERSIONS, euros, type PackId, type VersionId } from "@/lib/catalog";
import { SPORT_DATA, ZONE_DATA, type Sport, type Zone } from "@/lib/routines";
import { Logo } from "@/components/sections/Header";

export const metadata: Metadata = { title: "Panel · HEAT CHECK", robots: { index: false, follow: false } };

const fmt = (d: Date) => new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" }).format(d);

function Login({ error }: { error: boolean }) {
  return (
    <main className="gutter grid min-h-svh place-items-center">
      <form action="/api/admin/login" method="post" className="w-full max-w-sm rounded-3xl border border-line bg-graphite p-8">
        <Logo />
        <h1 className="display mt-6 text-4xl">Panel</h1>
        <label htmlFor="password" className="mt-6 block text-sm text-mute">Contraseña</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" autoFocus
          aria-invalid={error} aria-describedby={error ? "pw-err" : undefined}
          className="mt-2 w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-ice aria-[invalid=true]:border-heat" />
        {error && <p id="pw-err" role="alert" className="mt-2 text-sm text-heat">Contraseña incorrecta. Prueba otra vez.</p>}
        <button className="mt-6 w-full rounded-full bg-ice px-6 py-3 font-semibold text-ink">Entrar</button>
      </form>
    </main>
  );
}

export default function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<main className="gutter grid min-h-svh place-items-center text-mute">Cargando panel…</main>}><Admin searchParams={searchParams} /></Suspense>;
}

async function Admin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const jar = await cookies();
  const sp = await searchParams;
  if (!verifySession(jar.get(SESSION_COOKIE)?.value)) return <Login error={sp.error === "1"} />;

  let tests: Awaited<ReturnType<typeof prisma.testResult.findMany>> = [];
  let res: Awaited<ReturnType<typeof prisma.reservation.findMany>> = [];
  let dbError = false;
  try {
    [tests, res] = await Promise.all([
      prisma.testResult.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
      prisma.reservation.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    ]);
  } catch { dbError = true; }

  const revenue = res.reduce((t, r) => t + r.totalCents, 0);
  const top = Object.entries(tests.reduce<Record<string, number>>((a, t) => ((a[t.sport] = (a[t.sport] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1])[0];

  return (
    <main className="gutter shell py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Logo />
        <form action="/api/admin/logout" method="post"><button className="rounded-full border border-line px-4 py-2 text-sm">Cerrar sesión</button></form>
      </div>
      <h1 className="display mt-10 text-6xl">Panel</h1>
      {dbError && <p role="alert" className="mt-4 text-heat">No hay conexión con la base de datos. Revisa las variables de Turso en Vercel.</p>}

      <dl className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Tests hechos", String(tests.length)], ["Reservas", String(res.length)], ["Importe simulado", euros(revenue)], ["Deporte top", top ? SPORT_DATA[top[0] as Sport]?.label ?? top[0] : "—"]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-graphite p-5"><dt className="text-sm text-mute">{k}</dt><dd className="display mt-2 text-4xl">{v}</dd></div>
        ))}
      </dl>

      <section className="mt-12" aria-labelledby="t-res">
        <div className="flex items-baseline justify-between gap-4"><h2 id="t-res" className="display text-3xl">Reservas</h2><a href="/api/admin/export?tipo=reservas" className="text-sm underline">Descargar CSV</a></div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-graphite text-mute"><tr>{["Fecha", "Código", "Nombre", "Email", "Pack", "Versión", "Uds.", "Total"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {res.length === 0 ? <tr><td colSpan={8} className="px-4 py-8 text-mute">Aún no hay reservas. Haz una desde la tienda para probar.</td></tr> :
                res.map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="px-4 py-3 tabular-nums">{fmt(r.createdAt)}</td><td className="px-4 py-3 font-semibold">{r.code}</td><td className="px-4 py-3">{r.name}</td><td className="px-4 py-3">{r.email}</td>
                    <td className="px-4 py-3">{PACKS[r.pack as PackId]?.name ?? r.pack}</td><td className="px-4 py-3">{VERSIONS[r.version as VersionId] ?? r.version}</td>
                    <td className="px-4 py-3 tabular-nums">{r.qty}</td><td className="px-4 py-3 tabular-nums">{euros(r.totalCents)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="t-test">
        <div className="flex items-baseline justify-between gap-4"><h2 id="t-test" className="display text-3xl">Tests «¿Estás READY?»</h2><a href="/api/admin/export?tipo=test" className="text-sm underline">Descargar CSV</a></div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-graphite text-mute"><tr>{["Fecha", "Deporte", "Zona", "Duración"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {tests.length === 0 ? <tr><td colSpan={4} className="px-4 py-8 text-mute">Aún no hay tests. Haz uno desde la web.</td></tr> :
                tests.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="px-4 py-3 tabular-nums">{fmt(t.createdAt)}</td><td className="px-4 py-3">{SPORT_DATA[t.sport as Sport]?.label ?? t.sport}</td>
                    <td className="px-4 py-3">{ZONE_DATA[t.zone as Zone]?.label ?? t.zone}</td><td className="px-4 py-3 tabular-nums">{Math.round(t.totalSeconds / 60)} min</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
