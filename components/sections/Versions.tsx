"use client";
import { useState } from "react";
import { gsap } from "@/components/motion/gsap";
import { stage } from "@/lib/stage";

const OPTIONS = [
  { id: "indoor", name: "INDOOR", sw: "bg-[#2b2b30]", text: "Pabellón, pista cubierta y gimnasio. Base grafito, discreta." },
  { id: "outdoor", name: "OUTDOOR", sw: "bg-[#d8dad6]", text: "Campo, pista exterior y el frío de las 9 de la mañana. Base clara, que se ve desde la grada." },
] as const;

export default function Versions() {
  const [v, setV] = useState<"indoor" | "outdoor">("indoor");
  const choose = (id: "indoor" | "outdoor") => {
    setV(id);
    const t = id === "outdoor" ? 1 : 0;
    gsap.to(stage, { outdoor: t, cold: t, duration: 0.9, ease: "power3.out" });
  };
  return (
    <section id="versiones" className="layer relative flex min-h-[120svh] items-center" aria-labelledby="ver-title"
      style={{ background: v === "outdoor" ? "radial-gradient(60% 50% at 70% 55%, rgba(60,110,255,.14), transparent 70%)" : undefined, transition: "background .8s" }}>
      <div className="gutter shell w-full pt-[46svh] md:pt-0">
        <div className="max-w-[500px]">
          <h2 id="ver-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>Dentro o fuera.</span></span>
            <span className="reveal-line"><span>Tú eliges.</span></span>
          </h2>
          <p className="lead mt-6">La misma tira en dos versiones. La tinta es igual de chivata en las dos.</p>
          <div role="radiogroup" aria-label="Versión" className="mt-10 grid grid-cols-2 gap-3">
            {OPTIONS.map((o) => (
              <button key={o.id} role="radio" aria-checked={v === o.id} onClick={() => choose(o.id)}
                className="group rounded-2xl border border-line p-4 text-left transition-colors aria-checked:border-ice aria-checked:bg-slate">
                <span className={`mb-4 block h-16 w-full rounded-lg ${o.sw} ring-1 ring-white/10`} aria-hidden="true" />
                <span className="display block text-2xl">{o.name}</span>
              </button>
            ))}
          </div>
          <p className="mt-5 min-h-[3em] text-ice/75" aria-live="polite">{OPTIONS.find((o) => o.id === v)!.text}</p>
        </div>
      </div>
    </section>
  );
}
