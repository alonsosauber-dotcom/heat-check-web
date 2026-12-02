// Sección "Cómo se usa": la secuencia real de uso en 3 pasos (aquí la numeración sí es información).
function MiniStrip({ lit = 0, label = true }: { lit?: number; label?: boolean }) {
  const c = ["metal", "metal metal-heat", "metal metal-red"];
  return (
    <div className="relative flex h-10 w-full max-w-[220px] overflow-hidden rounded-[10px] ring-1 ring-white/15" aria-hidden="true">
      {[0, 1, 2].map((i) => <span key={i} className={`flex-1 ${i < lit ? `metal-bar ${c[i]}` : "bg-gradient-to-b from-[#3a3a40] to-[#1e1e22]"}`} />)}
      {label && <span className={`display absolute inset-0 grid place-items-center text-xl tracking-[0.5em] ${lit === 3 ? "text-ice" : "text-ice/25"}`}>READY</span>}
    </div>
  );
}

function FakeQr() {
  // patrón decorativo de QR (no enlaza a nada)
  const cells = Array.from({ length: 81 }, (_, i) => ((i * 37) % 7 < 3 || [0, 1, 2, 9, 11, 18, 19, 20].includes(i % 27)) ? 1 : 0);
  return (
    <div className="grid h-16 w-16 grid-cols-9 gap-px rounded-md bg-ice p-1.5" aria-hidden="true">
      {cells.map((v, i) => <span key={i} className={v ? "bg-ink" : ""} />)}
    </div>
  );
}

const STEPS = [
  { n: "1", tone: "metal", title: "Pégala en frío", text: "Antes de empezar, sobre la piel seca de la zona que vas a cargar. Ahí está gris: es lo normal, aún no te has movido.", art: <MiniStrip lit={0} /> },
  { n: "2", tone: "metal metal-heat", title: "Calienta 8 minutos", text: "Escanea el QR de la caja y sigue la rutina de tu deporte. Al trabajar, el músculo se calienta y la tinta lo nota.", art: <div className="flex items-center gap-4"><FakeQr /><span className="display text-5xl tabular-nums">8:00</span></div> },
  { n: "3", tone: "metal metal-red", title: "Mira la tira", text: "Tres tramos encendidos y READY a la vista: sal a jugar. ¿Te falta alguno? Un par de ejercicios más.", art: <MiniStrip lit={3} /> },
];

export default function HowToUse() {
  return (
    <section id="uso" className="layer relative py-28 md:py-36" aria-labelledby="uso-title">
      <div className="gutter shell">
        <div className="max-w-[640px]">
          <h2 id="uso-title" data-split className="h-section">
            <span className="reveal-line"><span>Cómo se usa.</span></span>
          </h2>
          <div className="metal-rule mt-6 w-40" aria-hidden="true" />
          <p className="lead mt-6 max-w-[44ch]">Tres pasos, ocho minutos. La tira no calienta por ti: te dice si lo has hecho.</p>
        </div>
        <ol className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className={`metal-card ${s.tone} flex flex-col gap-6 rounded-3xl p-7`}>
              <span className="display metal-text text-8xl leading-none">{s.n}</span>
              <div className="flex min-h-16 items-center">{s.art}</div>
              <div>
                <h3 className="display text-3xl">{s.title}</h3>
                <p className="mt-2 text-ice/75">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-mute">Indicador orientativo. No sustituye al calentamiento.</p>
      </div>
    </section>
  );
}
