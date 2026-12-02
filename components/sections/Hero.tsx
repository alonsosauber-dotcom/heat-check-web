import HeatState from "@/components/ui/HeatState";

export default function Hero() {
  return (
    <section id="hero" className="relative min-h-[100svh] overflow-hidden" aria-labelledby="hero-title">
      <div className="pointer-events-none absolute inset-x-0 top-[14vh] z-0 flex justify-center md:top-[12vh]" aria-hidden="true">
        <span className="giant">READY</span>
      </div>
      <div className="layer gutter shell flex min-h-[100svh] flex-col justify-end pb-10 pt-28 md:pb-14">
        <p className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-line bg-graphite/70 px-3 py-1 text-xs text-ice/80 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" /> Nuevo · Lanzamiento 9 de diciembre
        </p>
        <div className="grid items-end gap-10 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <h1 id="hero-title" data-split className="display text-[clamp(52px,7.4vw,124px)] !leading-[1.02]">
              <span className="reveal-line"><span>Si no está READY,</span></span>
              <span className="reveal-line"><span className="text-ice/45">no estás ready.</span></span>
            </h1>
            <p className="lead mt-6">La tira que se pega al músculo y se pone roja cuando has calentado de verdad. Para cualquier deporte.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#tienda" className="rounded-full bg-red px-6 py-3.5 font-semibold text-ice transition-transform duration-300 hover:scale-[1.03]">Comprar pack</a>
              <a href="#test" className="rounded-full border border-ice/30 px-6 py-3.5 font-semibold transition-colors hover:border-ice">Haz el test READY</a>
            </div>
          </div>
          <div className="w-full max-w-[300px]">
            <HeatState />
            <p className="mt-4 hidden text-sm text-mute md:block">Pasa el ratón por la tira para calentarla. Arrástrala para girarla.</p>
            <p className="fine mt-2">Indicador orientativo. No sustituye al calentamiento.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
