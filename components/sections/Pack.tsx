import CountUp from "@/components/ui/CountUp";

const ZONES = ["Cuádriceps", "Isquios", "Gemelos", "Hombro"];

export default function Pack() {
  return (
    <section id="pack" className="layer relative flex min-h-[130svh] items-center" aria-labelledby="pack-title">
      <div className="gutter shell w-full pt-[46svh] md:pt-0">
        <div className="max-w-[520px]">
          <p className="display text-[clamp(110px,15vw,220px)] leading-[0.8]"><CountUp to={4} /><span className="ml-3 align-top text-[0.28em] text-mute">zonas</span></p>
          <h2 id="pack-title" data-split className="h-section mt-4 text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>Un pack.</span></span>
            <span className="reveal-line"><span>Todo el cuerpo.</span></span>
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3">
            {ZONES.map((z, i) => (
              <li key={z} className="flex items-center gap-3 border-t border-line pt-3">
                <span className="display text-mute">{String(i + 1).padStart(2, "0")}</span><span className="font-medium">{z}</span>
              </li>
            ))}
          </ul>
          <p className="lead mt-8">Y un QR en la caja con tu rutina de 8 minutos según tu deporte. Pruébala abajo.</p>
        </div>
      </div>
    </section>
  );
}
