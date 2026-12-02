"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { ZoneId } from "@/components/three/BodyViewer";

const BodyViewer = dynamic(() => import("@/components/three/BodyViewer"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-3xl bg-white/[.03]" /> });

const ZONES: { id: ZoneId; name: string; where: string; sports: string; view: "front" | "back" }[] = [
  { id: "cuadriceps", name: "Cuádriceps", where: "Por delante del muslo, a media altura y en horizontal.", sports: "Fútbol, running, baloncesto", view: "front" },
  { id: "isquios", name: "Isquios", where: "Detrás del muslo, a media altura.", sports: "Fútbol, running, pádel", view: "back" },
  { id: "gemelos", name: "Gemelos", where: "En la parte más ancha de la pantorrilla.", sports: "Running, baloncesto, pádel", view: "back" },
  { id: "hombro", name: "Hombro", where: "En la cara externa del hombro, sobre el deltoides.", sports: "Pádel, baloncesto", view: "front" },
];

export default function Zones() {
  const [z, setZ] = useState<ZoneId>("cuadriceps");
  const cur = ZONES.find((o) => o.id === z)!;
  return (
    <section id="zonas" className="layer relative flex min-h-[110svh] items-center py-24" aria-labelledby="zonas-title">
      <div className="gutter shell w-full">
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] md:gap-12">
          <div>
            <h2 id="zonas-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
              <span className="reveal-line"><span>Dónde se pega.</span></span>
            </h2>
            <p className="lead mt-6">Cuatro tiras por sesión, una por zona. Elige una o toca la tira sobre el cuerpo.</p>
            <div role="radiogroup" aria-label="Zona" className="mt-8 flex flex-wrap gap-2">
              {ZONES.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={z === o.id} onClick={() => setZ(o.id)}
                  className="rounded-full border border-line px-4 py-2.5 text-[15px] font-medium transition-colors hover:border-ice/60 aria-checked:border-red aria-checked:bg-red">
                  {o.name}
                </button>
              ))}
            </div>
            <dl className="mt-8 grid gap-4" aria-live="polite">
              <div><dt className="text-sm text-mute">Dónde · {cur.view === "front" ? "de frente" : "de espalda"}</dt><dd className="text-lg">{cur.where}</dd></div>
              <div><dt className="text-sm text-mute">Muy útil en</dt><dd className="text-lg">{cur.sports}</dd></div>
            </dl>
          </div>
          <div className="relative h-[62svh] min-h-[420px] md:h-[86svh] md:max-h-[860px]" role="img" aria-label={`Cuerpo en 3D de frente y de espalda con la tira de ${cur.name} marcada`}>
            <BodyViewer zone={z} onPick={setZ} />
            <p className="pointer-events-none absolute right-0 top-0 text-xs text-mute" aria-hidden="true">Arrastra para girar</p>
          </div>
        </div>
      </div>
    </section>
  );
}
