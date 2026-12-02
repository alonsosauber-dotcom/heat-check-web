"use client";
import { useState } from "react";
import { gsap } from "@/components/motion/gsap";
import { stage } from "@/lib/stage";

const OPTIONS = [
  { id: "indoor", name: "INDOOR", tone: "metal metal-heat", sw: "bg-gradient-to-b from-[#3a3a40] to-[#1c1c20]", text: "Pabellón, pista cubierta y gimnasio. Base grafito, discreta." },
  { id: "outdoor", name: "OUTDOOR", tone: "metal metal-navy", sw: "bg-gradient-to-b from-[#eef0ec] to-[#b9bcb6]", text: "Campo, pista exterior y el frío de las 9 de la mañana. Base clara, que se ve desde la grada." },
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
      >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ opacity: v === "outdoor" ? 1 : 0, background: "radial-gradient(55% 45% at 72% 50%, rgba(39,71,184,.32), transparent 70%), linear-gradient(115deg, transparent 30%, rgba(185,200,255,.06) 45%, transparent 60%), radial-gradient(40% 35% at 15% 85%, rgba(5,13,43,.9), transparent 70%)" }} />
      <div className="gutter shell relative w-full pt-[46svh] md:pt-0">
        <div className="max-w-[500px]">
          <h2 id="ver-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>Dentro o fuera.</span></span>
            <span className="reveal-line"><span>Tú eliges.</span></span>
          </h2>
          <p className="lead mt-6">La misma tira en dos versiones. La tinta es igual de chivata en las dos.</p>
          <div role="radiogroup" aria-label="Versión" className="mt-10 grid grid-cols-2 gap-3">
            {OPTIONS.map((o) => (
              <button key={o.id} role="radio" aria-checked={v === o.id} onClick={() => choose(o.id)}
                data-active={v === o.id ? "" : undefined}
                className={`group rounded-2xl p-4 text-left transition-[opacity,transform] duration-300 ${v === o.id ? `metal-card ${o.tone}` : "border border-line opacity-70 hover:opacity-100"}`}>
                <span className={`mb-4 block h-16 w-full rounded-lg ${o.sw} ring-1 ring-white/10`} aria-hidden="true" />
                <span className={`display block text-2xl ${v === o.id ? "metal-text" : ""}`}>{o.name}</span>
              </button>
            ))}
          </div>
          <p className="mt-5 min-h-[3em] text-ice/75" aria-live="polite">{OPTIONS.find((o) => o.id === v)!.text}</p>
        </div>
      </div>
    </section>
  );
}
