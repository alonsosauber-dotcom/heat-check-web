"use client";
import { gsap, ScrollTrigger, useGSAP, prefersReduced } from "./gsap";
import { stage, POSE_DEFAULT, stateFromHeat, type Pose } from "@/lib/stage";

type Key = "hero" | "uso" | "como" | "capas" | "zonas" | "versiones" | "test" | "final";
type P = Partial<Omit<Pose, "outdoor" | "cold">>;

// La tira recorre la web: cada sección define su pose.
const POSES: Record<Key, P> = {
  hero: { ...POSE_DEFAULT },
  uso: { x: 1.2, y: 4.6, z: 0, rx: -0.2, ry: -0.6, rz: -0.18, scale: 0.6, heat: 0.08, explode: 0, fan: 0, glow: 0 },
  como: { x: -1.95, y: 0, z: 0, rx: 0, ry: 0.18, rz: 0, scale: 0.6, heat: 0.05, explode: 0, fan: 0, glow: 0.8 },
  capas: { x: 1.45, y: 0.1, z: 0, rx: -0.75, ry: 0.55, rz: 0.12, scale: 0.6, heat: 1, explode: 1, fan: 0, glow: 0.35 },
  versiones: { x: 1.75, y: 0, z: 0, rx: -0.25, ry: -0.35, rz: -0.06, scale: 0.6, heat: 0.62, explode: 0, fan: 0, glow: 0.7 },
  zonas: { x: 2.4, y: 6.5, z: 0, rx: -0.2, ry: -0.45, rz: -0.05, scale: 0.45, heat: 0.95, explode: 0, fan: 1, glow: 0.45 },
  test: { x: 2.2, y: -7, z: 0, rx: -0.6, ry: -0.8, rz: -0.2, scale: 0.5, heat: 0.95, explode: 0, fan: 0, glow: 0 },
  final: { x: 0, y: 0.6, z: 0, rx: -0.15, ry: -0.2, rz: -0.06, scale: 0.7, heat: 1, explode: 0, fan: 0, glow: 1 },
};
const ORDER: Key[] = ["hero", "uso", "como", "capas", "zonas", "versiones", "test", "final"];

function syncHeatUI() {
  const h = stage.heat;
  const root = document.documentElement.style;
  root.setProperty("--heat", h.toFixed(3));
  root.setProperty("--cold", stage.cold.toFixed(3));
  const s = stateFromHeat(h);
  root.setProperty("--state-color", ["#FFB01F", "#FFB01F", "#FF5A1F", "#E8112D"][s]);
  document.querySelectorAll<HTMLElement>("[data-heat-state]").forEach((el) => {
    if (el.dataset.s !== String(s)) {
      el.dataset.s = String(s);
      el.querySelectorAll("i").forEach((b, i) => b.classList.toggle("on", i < s));
      const f = el.querySelector("[data-frac]"), l = el.querySelector("[data-label]");
      if (f) f.textContent = ["0/3", "1/3", "2/3", "3/3"][s];
      if (l) l.textContent = ["EN FRÍO", "CALENTANDO", "CASI", "READY"][s];
    }
  });
}

const ease = (t: number) => t * t * (3 - 2 * t);
const KEYS = Object.keys(POSE_DEFAULT).filter((k) => k !== "outdoor" && k !== "cold") as (keyof P)[];

export default function Choreography() {
  useGSAP(() => {
    const reduce = prefersReduced();
    const intro = { heat: reduce ? 0.38 : 0 };
    if (!reduce) gsap.to(intro, { heat: 0.38, duration: 2.6, ease: "power2.inOut", delay: 0.4 });

    // anclas en píxeles de scroll, recalculadas en cada refresh
    let anchors: { from: Key; to: Key; a: number; b: number }[] = [];
    let pin = { a: 0, b: 1 };
    const measure = () => {
      const vh = window.innerHeight;
      const top = (id: string) => (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY;
      anchors = ORDER.slice(1).map((to, i) => ({ from: ORDER[i], to, a: top(to) - vh, b: top(to) - vh * 0.25 }));
      const como = document.getElementById("como");
      if (como) pin = { a: top("como"), b: top("como") + como.offsetHeight - vh };
    };

    const target: P = { ...POSES.hero };
    const compute = (y: number) => {
      let from: P = { ...POSES.hero, heat: intro.heat }, to: P = from, t = 0;
      for (const s of anchors) {
        if (y < s.a) break;
        from = { ...POSES[s.from], ...(s.from === "hero" ? { heat: intro.heat } : s.from === "como" ? { heat: 1 } : {}) };
        to = POSES[s.to];
        t = Math.min(1, (y - s.a) / Math.max(1, s.b - s.a));
      }
      const e = ease(t);
      for (const k of KEYS) (target as Record<string, number>)[k] = (from[k] ?? 0) + ((to[k] ?? 0) - (from[k] ?? 0)) * e;
      // dentro de la sección fijada, el calor sube con el scroll
      if (y >= pin.a && y <= pin.b) target.heat = 0.05 + 0.95 * Math.min(1, (y - pin.a) / Math.max(1, pin.b - pin.a));
      if (y > pin.b && anchors.find((a) => a.to === "capas" && y < a.a)) target.heat = 1;
    };

    const st = ScrollTrigger.create({ start: 0, end: "max", onRefresh: () => { measure(); compute(window.scrollY); } });
    measure();

    const steps = gsap.utils.toArray<HTMLElement>("[data-step]");
    const tick = (_t: number, dtMs: number) => {
      const y = st.scroll();
      compute(y);
      const k = reduce ? 1 : 1 - Math.exp(-(dtMs / 1000) * 5);
      for (const key of KEYS) (stage as Record<string, number>)[key] += (((target as Record<string, number>)[key] ?? 0) - (stage as Record<string, number>)[key]) * k;
      const idx = y < pin.a - window.innerHeight * 0.5 || y > pin.b + window.innerHeight ? -1 : stateFromHeat(stage.heat) - 1;
      steps.forEach((s, i) => s.toggleAttribute("data-active", i === idx));
      syncHeatUI();
    };
    gsap.ticker.add(tick);

    // titulares: entran línea a línea
    if (!reduce) {
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
        gsap.from(el.querySelectorAll(".reveal-line > span"), {
          yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.08,
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });
    }
    return () => { gsap.ticker.remove(tick); st.kill(); };
  });
  return null;
}
