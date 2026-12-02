"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { stateFromHeat } from "@/lib/stage";
import { heatOut } from "@/components/three/heatOut";
import SafeCanvas from "@/components/three/SafeCanvas";
import type { ZoneId } from "@/components/three/BodyViewer";

const BodyViewer = dynamic(() => import("@/components/three/BodyViewer"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-3xl bg-white/[.03]" /> });

const ZONES: { id: ZoneId; name: string; where: string; sports: string; view: "front" | "back" }[] = [
  { id: "cuadriceps", name: "Cuádriceps", where: "Por delante del muslo, a media altura y en horizontal.", sports: "Fútbol, running, baloncesto", view: "front" },
  { id: "isquios", name: "Isquios", where: "Detrás del muslo, a media altura.", sports: "Fútbol, running, pádel", view: "back" },
  { id: "gemelos", name: "Gemelos", where: "En la parte más ancha de la pantorrilla.", sports: "Running, baloncesto, pádel", view: "back" },
  { id: "hombro", name: "Hombro", where: "En la cara externa del hombro, sobre el deltoides.", sports: "Pádel, baloncesto", view: "front" },
];

function LiveState() {
  // Lee el calor de la tira 3D y muestra el estado (sin re-render por frame)
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0, last = -1;
    const loop = () => {
      const s = stateFromHeat(heatOut.current);
      if (s !== last && ref.current) {
        last = s;
        ref.current.textContent = ["0/3 EN FRÍO", "1/3 CALENTANDO", "2/3 CASI", "3/3 READY"][s];
        ref.current.style.color = ["#8E8E96", "#FFB01F", "#FF5A1F", "#E8112D"][s];
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref} className="display text-xl">0/3 EN FRÍO</span>;
}

export default function Zones() {
  const [z, setZ] = useState<ZoneId>("cuadriceps");
  const cur = ZONES.find((o) => o.id === z)!;
  return (
    <section id="zonas" className="layer relative py-24 md:py-28" aria-labelledby="zonas-title">
      <div className="gutter shell w-full">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="zonas-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
              <span className="reveal-line"><span>Dónde se pega.</span></span>
            </h2>
            <p className="lead mt-4">Cuatro tiras por sesión, una por zona. Elige un músculo.</p>
          </div>
          <div role="radiogroup" aria-label="Zona" className="flex flex-wrap gap-2">
            {ZONES.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={z === o.id} onClick={() => setZ(o.id)}
                className="rounded-full border border-line px-5 py-3 font-medium transition-colors hover:border-ice/60 aria-checked:border-red aria-checked:bg-red">
                {o.name}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-8 overflow-hidden rounded-[28px] border border-line bg-gradient-to-b from-white/[.03] to-transparent">
          <div className="h-[56svh] min-h-[380px] md:h-[78svh] md:max-h-[780px]" role="img" aria-label={`Primer plano en 3D del ${cur.name.toLowerCase()} con la tira pegada`}>
            <SafeCanvas fallback={<div className="grid h-full place-items-center p-8 text-center text-mute">Vista 3D no disponible en este dispositivo.</div>}><BodyViewer zone={z} /></SafeCanvas>
          </div>
          <div className="metal metal-red metal-card m-3 rounded-3xl p-5 md:absolute md:bottom-6 md:left-6 md:m-0 md:w-[400px] md:p-7" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <p className="display text-[clamp(40px,4vw,56px)] leading-[1.05] text-ice">{cur.name}</p>
              <LiveState />
            </div>
            <p className="mt-1 text-sm text-mute">{cur.view === "front" ? "Vista de frente" : "Vista de espalda"}</p>
            <h3 className="mt-5 text-xs font-semibold uppercase tracking-[.18em] text-amber">Dónde se pone</h3>
            <p className="mt-1 text-xl leading-snug">{cur.where}</p>
            <h3 className="mt-5 text-xs font-semibold uppercase tracking-[.18em] text-amber">Dónde es más útil</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {cur.sports.split(", ").map((sp) => sp[0].toUpperCase() + sp.slice(1)).map((sp) => (
                <li key={sp} className="rounded-full bg-ice px-3 py-1.5 text-sm font-semibold text-ink">{sp}</li>
              ))}
            </ul>
          </div>
          <p className="pointer-events-none absolute right-5 top-4 hidden text-xs text-mute md:block" aria-hidden="true">Arrastra para girar</p>
        </div>
      </div>
    </section>
  );
}
