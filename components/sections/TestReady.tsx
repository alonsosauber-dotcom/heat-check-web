"use client";
import { useEffect, useRef, useState } from "react";
import { SPORTS, ZONES, SPORT_DATA, ZONE_DATA, type Routine, type Sport, type Zone } from "@/lib/routines";
import CountUp from "@/components/ui/CountUp";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Chips<T extends string>({ name, options, label, value, onChange }: {
  name: string; options: readonly T[]; label: (o: T) => string; value: T | null; onChange: (o: T) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={`${name}-l`} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className="rounded-full border border-line px-5 py-3 font-medium transition-all hover:border-ice/60 aria-checked:border-ice aria-checked:bg-ice aria-checked:text-ink">
          {label(o)}
        </button>
      ))}
    </div>
  );
}

export default function TestReady() {
  const [sport, setSport] = useState<Sport | null>(null);
  const [zone, setZone] = useState<Zone | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  async function submit() {
    if (!sport || !zone) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sport, zone }) });
      const data = await res.json();
      if (!res.ok) throw new Error(Object.values(data.errors ?? {}).join(" ") || "No hemos podido preparar tu rutina.");
      setRoutine(data.routine); setSaved(data.saved); stop(); setLeft(null);
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo ha fallado. Vuelve a intentarlo.");
    } finally { setBusy(false); }
  }
  function stop() { if (timer.current) clearInterval(timer.current); timer.current = null; }
  function start() {
    if (!routine) return;
    stop();
    setLeft(routine.totalSeconds);
    timer.current = window.setInterval(() => setLeft((l) => {
      if (l === null || l <= 1) { stop(); return 0; }
      return l - 1;
    }), 1000);
  }

  // bloque activo durante la cuenta atrás
  let active = -1;
  if (routine && left !== null) {
    let elapsed = routine.totalSeconds - left;
    active = routine.blocks.findIndex((b) => (elapsed -= b.seconds) < 0);
  }
  const progress = routine && left !== null ? 1 - left / routine.totalSeconds : 0;
  const stateIdx = progress >= 0.999 ? 3 : progress >= 0.66 ? 2 : progress >= 0.33 ? 1 : left === null ? -1 : 0;

  return (
    <section id="test" className="layer relative py-28 md:py-40" aria-labelledby="test-title">
      <div className="gutter shell">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <p className="display text-[clamp(110px,15vw,220px)] leading-[0.8]"><CountUp to={8} pad={1} suffix=":00" /></p>
            <h2 id="test-title" data-split className="h-section mt-4 text-[clamp(40px,5vw,84px)]">
              <span className="reveal-line"><span>¿Estás READY?</span></span>
            </h2>
            <p className="lead mt-6">Dinos tu deporte y la zona que más castigas. Te damos tu rutina de 8 minutos: 6 del deporte y 2 de la zona.</p>

            <div className="mt-10 grid gap-8">
              <div>
                <p id="sport-l" className="mb-3 text-sm text-mute">1 · Tu deporte</p>
                <Chips name="sport" options={SPORTS} value={sport} onChange={setSport} label={(s) => SPORT_DATA[s].label} />
              </div>
              <div>
                <p id="zone-l" className="mb-3 text-sm text-mute">2 · Tu zona</p>
                <Chips name="zone" options={ZONES} value={zone} onChange={setZone} label={(z) => ZONE_DATA[z].label} />
              </div>
              <div>
                <button type="button" onClick={submit} disabled={!sport || !zone || busy}
                  className="rounded-full bg-red px-7 py-4 font-semibold text-ice transition-all hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100">
                  {busy ? "Preparando…" : "Dame mi rutina"}
                </button>
                {!sport || !zone ? <p className="mt-3 text-sm text-mute">Elige deporte y zona para seguir.</p> : null}
                {error && <p role="alert" className="mt-3 text-sm text-heat">{error}</p>}
              </div>
            </div>
          </div>

          <div ref={resultRef} tabIndex={-1} aria-live="polite" className="rounded-3xl border border-line bg-graphite/80 p-6 backdrop-blur md:p-10">
            {!routine ? (
              <div className="flex h-full min-h-[360px] flex-col justify-center text-ice/60">
                <p className="display text-4xl text-ice/80">Tu rutina sale aquí.</p>
                <p className="mt-3 max-w-[34ch]">Ocho minutos, bloque a bloque, con cuenta atrás para que no hagas trampa.</p>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="display text-4xl">{routine.sportLabel} · {routine.zoneLabel}</p>
                  <p className="display text-5xl tabular-nums">{mmss(left ?? routine.totalSeconds)}</p>
                </div>
                <p className="mt-1 text-ice/70">{routine.tagline}</p>
                <div className="statebar mt-6" aria-hidden="true">
                  {[0, 1, 2].map((i) => <i key={i} className={i < stateIdx ? "on" : ""} />)}
                </div>
                <ol className="mt-6 grid gap-1">
                  {routine.blocks.map((b, i) => (
                    <li key={i} className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors ${i === active ? "bg-ice text-ink" : ""}`}>
                      <span className="flex items-center gap-3">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${b.part === "zona" ? "bg-heat" : "bg-ice/40"}`} aria-hidden="true" />
                        {b.name}
                      </span>
                      <span className="tabular-nums text-sm opacity-70">{mmss(b.seconds)}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {left === null || left === 0 ? (
                    <button type="button" onClick={start} className="rounded-full bg-ice px-6 py-3 font-semibold text-ink">{left === 0 ? "Repetir" : "Empezar los 8:00"}</button>
                  ) : (
                    <button type="button" onClick={() => { stop(); setLeft(null); }} className="rounded-full border border-ice/40 px-6 py-3 font-semibold">Parar</button>
                  )}
                  <span className="text-sm text-mute"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-heat" aria-hidden="true" /> bloque de zona</span>
                </div>
                {left === 0 && <p className="display mt-6 text-3xl text-red">Mira la tira. Si no está READY, no estás ready.</p>}
                {!saved && <p className="mt-4 text-sm text-mute">Tu rutina está lista, pero no hemos podido guardarla. No pasa nada.</p>}
                <p className="fine mt-6">Indicador orientativo. No sustituye al calentamiento.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
