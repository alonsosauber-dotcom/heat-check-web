export default function Final() {
  return (
    <section id="final" className="relative flex min-h-[110svh] flex-col items-center justify-end overflow-hidden pb-20 text-center" aria-labelledby="final-title">
      <div className="pointer-events-none absolute inset-x-0 top-[10vh] z-0 flex justify-center" aria-hidden="true">
        <span className="giant" style={{ ["--heat" as string]: 1 }}>READY</span>
      </div>
      <div className="layer gutter">
        <h2 id="final-title" data-split className="h-section">
          <span className="reveal-line"><span>¿Y tú? ¿Estás ready?</span></span>
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="#tienda" className="rounded-full bg-red px-7 py-4 font-semibold text-ice transition-transform hover:scale-[1.03]">Comprar pack · desde 14,90 €</a>
          <a href="#test" className="rounded-full border border-ice/30 px-7 py-4 font-semibold transition-colors hover:border-ice">Haz el test</a>
        </div>
      </div>
    </section>
  );
}
