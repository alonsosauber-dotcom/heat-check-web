"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReduced } from "@/components/motion/gsap";
import { comoCtl, stateFromHeat } from "@/lib/stage";

// "Tres tramos": el usuario mueve los minutos de calentamiento y la tira 3D responde al momento.
const TOTAL = 8;
const STEPS = [
  { s: 1, frac: "1/3", name: "CALENTANDO", min: 3, tone: "metal", color: "text-amber", text: "Primer tramo en ámbar. Vas bien, pero todavía no." },
  { s: 2, frac: "2/3", name: "CASI", min: 5.5, tone: "metal metal-heat", color: "text-heat", text: "Segundo tramo en naranja. Un par de series más." },
  { s: 3, frac: "3/3", name: "READY", min: 8, tone: "metal metal-red", color: "text-red", text: "Rojo entero y READY a la vista. Sal a jugar." },
];
const LABELS = ["EN FRÍO", "CALENTANDO", "CASI", "READY"];
const fmt = (m: number) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, "0")}`;

export default function HowItWorks() {
  const [min, setMin] = useState(0);
  const val = useRef({ m: 0 });
  const played = useRef(false);
  const root = useRef<HTMLElement>(null);

  const apply = (m: number) => { val.current.m = m; comoCtl.heat = m / TOTAL; setMin(m); };
  const animateTo = (m: number, duration = 0.9) => {
    gsap.killTweensOf(val.current);
    if (prefersReduced()) return apply(m);
    gsap.to(val.current, { m, duration, ease: "power2.inOut", onUpdate: () => apply(val.current.m) });
  };

  // Al entrar en pantalla, una demostración rápida: de 0 a READY en 2,5 s
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !played.current) { played.current = true; apply(0); setTimeout(() => animateTo(TOTAL, 2.5), 350); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const s = stateFromHeat(min / TOTAL);
  const pct = (min / TOTAL) * 100;

  return (
    <section ref={root} id="como" className="layer relative flex min-h-[100svh] items-center py-24" aria-labelledby="como-title">
      <div className="gutter shell grid w-full gap-8 md:grid-cols-[1fr_minmax(0,500px)]">
        <div className="hidden md:block" />
        <div className="pt-[36svh] md:pt-0">
          <h2 id="como-title" data-split className="h-section text-[clamp(36px,3.9vw,66px)]">
            <span className="reveal-line"><span>Tres tramos.</span></span>
            <span className="reveal-line"><span>Cero excusas.</span></span>
          </h2>
          <p className="mt-4 max-w-[44ch] text-[15px] text-ice/80">La tinta reacciona al calor de la piel. Mueve el calentamiento y mira cómo se enciende la tira, tramo a tramo. Si te enfrías, vuelve a gris.</p>

          <div className="mt-8 flex items-end justify-between gap-4" aria-live="polite">
            <div>
              <p className="text-sm text-mute">Calentando</p>
              <p className="display text-5xl tabular-nums leading-none">{fmt(min)}<span className="ml-1 text-2xl text-mute">min</span></p>
            </div>
            <p className="text-right">
              <span className="display mr-2 text-3xl text-mute">{["0/3", "1/3", "2/3", "3/3"][s]}</span>
              <span className={`display text-5xl ${["text-ice/60", "text-amber", "text-heat", "text-red"][s]}`}>{LABELS[s]}</span>
            </p>
          </div>

          <div className="relative mt-5">
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg,#FFB01F,#FF5A1F 55%,#E8112D)" }} />
            </div>
            {[0.3, 0.6, 0.9].map((t) => (
              <span key={t} aria-hidden="true" className="absolute top-[-4px] h-5 w-[2px] bg-ice/40" style={{ left: `${t * 100}%` }} />
            ))}
            <input type="range" min={0} max={TOTAL} step={0.05} value={min} aria-label="Minutos de calentamiento" aria-valuetext={`${fmt(min)} minutos, ${LABELS[s]}`}
              onPointerDown={() => gsap.killTweensOf(val.current)}
              onChange={(e) => { gsap.killTweensOf(val.current); apply(+e.target.value); }}
              className="heat-range absolute inset-x-0 top-1/2 h-10 w-full -translate-y-1/2 cursor-pointer" />
          </div>
          <div className="mt-2 flex justify-between text-xs text-mute" aria-hidden="true"><span>0:00</span><span>8:00</span></div>

          <ol className="mt-6 grid grid-cols-3 gap-2">
            {STEPS.map((st) => (
              <li key={st.s}>
                <button type="button" onClick={() => animateTo(st.min)} aria-pressed={s === st.s}
                  data-active={s === st.s ? "" : undefined}
                  className={`h-full w-full rounded-2xl p-3 text-left transition-opacity ${s === st.s ? `metal-card ${st.tone}` : "border border-line opacity-60 hover:opacity-100"}`}>
                  <span className={`display block text-[15px] sm:text-lg ${st.color}`}>{st.frac} {st.name}</span>
                  <span className="mt-1 hidden text-[13px] leading-snug text-ice/75 sm:block">{st.text}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex items-center gap-4">
            <button type="button" onClick={() => { apply(0); setTimeout(() => animateTo(TOTAL, 2.5), 60); }}
              className="rounded-full border border-ice/40 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-ice hover:text-ink">Ver de nuevo</button>
            <p className="text-xs text-mute">Indicador orientativo. No sustituye al calentamiento.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
