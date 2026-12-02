"use client";
import { useState } from "react";

type ZoneId = "cuadriceps" | "isquios" | "gemelos" | "hombro";
const ZONES: { id: ZoneId; name: string; where: string; sports: string; view: "front" | "back"; x: number; y: number }[] = [
  { id: "cuadriceps", name: "Cuádriceps", where: "Por delante del muslo, a media altura y en horizontal.", sports: "Fútbol, running, baloncesto", view: "front", x: 78, y: 222 },
  { id: "isquios", name: "Isquios", where: "Detrás del muslo, a media altura.", sports: "Fútbol, running, pádel", view: "back", x: 222, y: 228 },
  { id: "gemelos", name: "Gemelos", where: "En la parte más ancha de la pantorrilla.", sports: "Running, baloncesto, pádel", view: "back", x: 223, y: 312 },
  { id: "hombro", name: "Hombro", where: "En la cara externa del hombro, sobre el deltoides.", sports: "Pádel, baloncesto", view: "front", x: 52, y: 96 },
];

// Pictograma deportivo hecho con cápsulas (frente y espalda)
function Figure({ cx }: { cx: number }) {
  const limb = (x1: number, y1: number, x2: number, y2: number, w: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={w} strokeLinecap="round" />
  );
  return (
    <g stroke="#3a3a42" fill="none">
      <circle cx={cx} cy={46} r={20} fill="#3a3a42" stroke="none" />
      {limb(cx, 86, cx, 170, 44)}
      {limb(cx - 26, 90, cx - 40, 160, 15)}{limb(cx - 40, 160, cx - 44, 214, 13)}
      {limb(cx + 26, 90, cx + 40, 160, 15)}{limb(cx + 40, 160, cx + 44, 214, 13)}
      {limb(cx - 12, 186, cx - 16, 262, 22)}{limb(cx - 16, 262, cx - 18, 344, 17)}
      {limb(cx + 12, 186, cx + 16, 262, 22)}{limb(cx + 16, 262, cx + 18, 344, 17)}
    </g>
  );
}

export default function Zones() {
  const [z, setZ] = useState<ZoneId>("cuadriceps");
  const cur = ZONES.find((o) => o.id === z)!;
  return (
    <section id="zonas" className="layer relative flex min-h-[120svh] items-center md:py-24" aria-labelledby="zonas-title">
      <div className="gutter shell w-full pt-[46svh] md:pt-0">
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,600px)_minmax(0,1fr)]">
          <div>
            <h2 id="zonas-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
              <span className="reveal-line"><span>Dónde se pega.</span></span>
            </h2>
            <p className="lead mt-6">Cuatro tiras por sesión, una por zona. Toca una para ver dónde va.</p>
            <div className="mt-8 grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
              <svg viewBox="0 0 300 364" className="h-[300px] w-auto md:h-[min(46svh,380px)]" role="img" aria-label={`Silueta de frente y de espalda con la zona ${cur.name} marcada`}>
                <Figure cx={75} /><Figure cx={225} />
                <text x={75} y={360} textAnchor="middle" fontSize="12" fill="#8E8E96">FRENTE</text>
                <text x={225} y={360} textAnchor="middle" fontSize="12" fill="#8E8E96">ESPALDA</text>
                {ZONES.map((o) => (
                  <g key={o.id} opacity={o.id === z ? 1 : 0.35} style={{ transition: "opacity .3s" }}>
                    <rect x={o.x - 14} y={o.y - 4} width={28} height={8} rx={3} fill={o.id === z ? "#E8112D" : "#FF5A1F"} />
                    {o.id === z && <circle cx={o.x} cy={o.y} r={16} fill="none" stroke="#E8112D" strokeWidth="2" className="zone-pulse" />}
                  </g>
                ))}
              </svg>
              <div>
                <div role="radiogroup" aria-label="Zona" className="flex flex-wrap gap-2">
                  {ZONES.map((o) => (
                    <button key={o.id} type="button" role="radio" aria-checked={z === o.id} onClick={() => setZ(o.id)}
                      className="rounded-full border border-line px-4 py-2.5 text-[15px] font-medium transition-colors hover:border-ice/60 aria-checked:border-red aria-checked:bg-red">
                      {o.name}
                    </button>
                  ))}
                </div>
                <dl className="mt-6 grid gap-4" aria-live="polite">
                  <div><dt className="text-sm text-mute">Dónde</dt><dd className="text-lg">{cur.where}</dd></div>
                  <div><dt className="text-sm text-mute">Muy útil en</dt><dd className="text-lg">{cur.sports}</dd></div>
                </dl>
              </div>
            </div>
          </div>
          <div className="hidden md:block" />
        </div>
      </div>
    </section>
  );
}
