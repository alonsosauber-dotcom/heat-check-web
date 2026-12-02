import HeatState from "@/components/ui/HeatState";

const STEPS = [
  { frac: "1/3", name: "CALENTANDO", color: "text-amber", text: "Empiezas a moverte y el primer tramo se enciende en ámbar. Vas bien, pero todavía no." },
  { frac: "2/3", name: "CASI", color: "text-heat", text: "La zona coge temperatura y el segundo tramo pasa a naranja. Un par de series más." },
  { frac: "3/3", name: "READY", color: "text-red", text: "Rojo entero y READY a la vista. Ahora sí: sal a jugar." },
];

export default function HowItWorks() {
  return (
    <section id="como" className="relative h-[320vh]" aria-labelledby="como-title">
      <div id="como-pin" className="layer sticky top-0 flex h-[100svh] items-center">
        <div className="gutter shell grid w-full gap-8 md:grid-cols-[1fr_minmax(0,460px)]">
          <div className="hidden md:block" />
          <div className="mt-[38vh] md:mt-0">
            <h2 id="como-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
              <span className="reveal-line"><span>Tres tramos.</span></span>
              <span className="reveal-line"><span>Cero excusas.</span></span>
            </h2>
            <HeatState big className="mt-8" />
            <ol className="mt-8 grid gap-4">
              {STEPS.map((s) => (
                <li key={s.frac} data-step className="group border-l-2 border-line pl-4 opacity-40 transition-all duration-500 data-[active]:border-ice data-[active]:opacity-100">
                  <p className={`display text-2xl ${s.color}`}>{s.frac} {s.name}</p>
                  <p className="text-[15px] text-ice/75">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
