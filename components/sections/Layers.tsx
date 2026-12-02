const LAYERS = [
  { name: "Film protector", note: "Fino, flexible y resistente al sudor." },
  { name: "Tinta termocrómica", note: "Reversible. Cambia de color con el calor de la zona." },
  { name: "Base transpirable", note: "Tejido que deja respirar la piel." },
  { name: "Adhesivo suave", note: "Se pega en seco y se despega sin tirones." },
];

export default function Layers() {
  return (
    <section id="capas" className="layer relative flex min-h-[130svh] items-center py-24" aria-labelledby="capas-title">
      <div className="gutter shell w-full pt-[46svh] md:pt-0">
        <div className="max-w-[480px]">
          <h2 id="capas-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>4 capas.</span></span>
            <span className="reveal-line"><span>Menos que una tirita.</span></span>
          </h2>
          <p className="mt-5 text-ice/80">Se pega en segundos y no te enteras de que la llevas.</p>
          <ol className="mt-8 grid gap-3">
            {LAYERS.map((l, i) => (
              <li key={l.name} className="flex items-start gap-4 rounded-2xl border border-line bg-ink/70 p-4 backdrop-blur-sm">
                <span className="display grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ice text-lg text-ink" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="display text-2xl leading-tight">{l.name}</h3>
                  <p className="text-[15px] text-ice/75">{l.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
