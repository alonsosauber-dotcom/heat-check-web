"use client";
import { useState } from "react";
import { PACKS, VERSIONS, quote, euros, type PackId, type VersionId } from "@/lib/catalog";

const ROWS: { label: string; v: Record<PackId, string> }[] = [
  { label: "Tiras", v: { pack4: "12", temporada: "48" } },
  { label: "Sesiones por zona", v: { pack4: "3", temporada: "12" } },
  { label: "Zonas", v: { pack4: "Cuádriceps, isquios, gemelos, hombro", temporada: "Cuádriceps, isquios, gemelos, hombro" } },
  { label: "QR con rutina de 8 min", v: { pack4: "Sí", temporada: "Sí" } },
  { label: "Versiones", v: { pack4: "INDOOR u OUTDOOR", temporada: "INDOOR u OUTDOOR" } },
  { label: "Envío", v: { pack4: "3,95 € (gratis desde 25 €)", temporada: "Gratis" } },
];

type Errors = Partial<Record<"name" | "email" | "qty" | "pack" | "version" | "form", string>>;

export default function Shop() {
  const [pack, setPack] = useState<PackId>("pack4");
  const [version, setVersion] = useState<VersionId>("indoor");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ code: string; totalCents: number } | null>(null);
  const q = quote(pack, qty);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      const res = await fetch("/api/reservas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, email, pack, version, qty }) });
      const data = await res.json();
      if (!res.ok) { setErrors(data.errors ?? { form: "No hemos podido guardar la reserva." }); return; }
      setDone({ code: data.code, totalCents: data.totalCents });
    } catch { setErrors({ form: "Sin conexión. Revisa tu red y vuelve a intentarlo." }); }
    finally { setBusy(false); }
  }

  return (
    <section id="tienda" className="layer relative py-28 md:py-40" aria-labelledby="shop-title">
      <div className="gutter shell">
        <h2 id="shop-title" data-split className="h-section">
          <span className="reveal-line"><span>Elige tu pack.</span></span>
        </h2>
        <p className="lead mt-6">Ya a la venta. Envíos desde el 9 de diciembre.</p>

        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {/* comparativa */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <caption className="sr-only">Comparativa de packs</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-[34%]" />
                  {(Object.keys(PACKS) as PackId[]).map((id) => (
                    <th key={id} scope="col" className="pb-6 align-bottom">
                      <button type="button" onClick={() => setPack(id)} aria-pressed={pack === id}
                        className="w-full rounded-2xl border border-line p-5 text-left transition-colors aria-pressed:border-ice aria-pressed:bg-slate">
                        <span className="block text-sm font-normal text-mute">{PACKS[id].name}</span>
                        <span className="display mt-1 block text-5xl">{euros(PACKS[id].priceCents)}</span>
                        <span className="mt-1 block text-sm font-normal text-ice/70">{PACKS[id].detail}</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label} className="border-t border-line">
                    <th scope="row" className="py-4 pr-4 text-sm font-normal text-mute">{r.label}</th>
                    <td className="py-4 pr-4">{r.v.pack4}</td>
                    <td className="py-4">{r.v.temporada}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* reserva */}
          <div className="rounded-3xl border border-line bg-graphite/80 p-6 backdrop-blur md:p-8">
            {done ? (
              <div aria-live="polite">
                <p className="display text-5xl text-red">Reservado.</p>
                <p className="mt-4 text-lg">Tu código de reserva es <strong className="font-semibold">{done.code}</strong>. Total: {euros(done.totalCents)}.</p>
                <p className="mt-4 text-ice/70">No se ha cobrado nada: es una tienda simulada de un proyecto académico de la UFV.</p>
                <button type="button" onClick={() => { setDone(null); setName(""); setEmail(""); setQty(1); }} className="mt-8 rounded-full border border-ice/40 px-6 py-3 font-semibold">Hacer otra reserva</button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="grid gap-5">
                <p className="display text-3xl">{PACKS[pack].name}</p>
                <fieldset>
                  <legend className="mb-2 text-sm text-mute">Versión</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(VERSIONS) as VersionId[]).map((v) => (
                      <label key={v} className="cursor-pointer rounded-xl border border-line px-4 py-3 text-center font-medium transition-colors has-[:checked]:border-ice has-[:checked]:bg-ice has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber">
                        <input type="radio" name="version" value={v} checked={version === v} onChange={() => setVersion(v)} className="sr-only" />
                        {VERSIONS[v]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="qty" className="mb-2 block text-sm text-mute">Cantidad</label>
                  <div className="flex w-fit items-center rounded-xl border border-line">
                    <button type="button" aria-label="Quitar uno" onClick={() => setQty((n) => Math.max(1, n - 1))} className="px-4 py-3 text-xl">−</button>
                    <input id="qty" inputMode="numeric" value={qty} onChange={(e) => setQty(Math.min(10, Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)))} className="w-12 bg-transparent text-center tabular-nums" />
                    <button type="button" aria-label="Añadir uno" onClick={() => setQty((n) => Math.min(10, n + 1))} className="px-4 py-3 text-xl">+</button>
                  </div>
                </div>
                <div>
                  <label htmlFor="name" className="mb-2 block text-sm text-mute">Nombre</label>
                  <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined}
                    className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-ice aria-[invalid=true]:border-heat" />
                  {errors.name && <p id="name-err" className="mt-1.5 text-sm text-heat">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm text-mute">Email</label>
                  <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-err" : undefined}
                    className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-ice aria-[invalid=true]:border-heat" />
                  {errors.email && <p id="email-err" className="mt-1.5 text-sm text-heat">{errors.email}</p>}
                </div>
                <dl className="grid gap-1 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd className="tabular-nums">{euros(q.subtotalCents)}</dd></div>
                  <div className="flex justify-between"><dt className="text-mute">Envío</dt><dd className="tabular-nums">{q.shipCents ? euros(q.shipCents) : "Gratis"}</dd></div>
                  <div className="mt-2 flex items-baseline justify-between"><dt>Total</dt><dd className="display text-4xl tabular-nums">{euros(q.totalCents)}</dd></div>
                </dl>
                {errors.form && <p role="alert" className="text-sm text-heat">{errors.form}</p>}
                <button type="submit" disabled={busy} className="rounded-full bg-red px-7 py-4 font-semibold text-ice transition-transform hover:scale-[1.02] disabled:opacity-50">
                  {busy ? "Reservando…" : "Reservar pack"}
                </button>
                <p className="fine">Tienda simulada: no se cobra nada. Proyecto académico UFV.</p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
