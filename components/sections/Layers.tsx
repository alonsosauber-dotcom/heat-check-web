import CountUp from "@/components/ui/CountUp";

export default function Layers() {
  return (
    <section id="capas" className="layer relative flex min-h-[130svh] items-center" aria-labelledby="capas-title">
      <div className="gutter shell w-full pt-[46svh] md:pt-0">
        <div className="max-w-[520px]">
          <p className="display text-[clamp(110px,15vw,220px)] leading-[0.8] text-ice/90"><CountUp to={4} /></p>
          <h2 id="capas-title" data-split className="h-section mt-4 text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>Capas. Menos</span></span>
            <span className="reveal-line"><span>que una tirita.</span></span>
          </h2>
          <p className="lead mt-6">Film protector, tinta termocrómica reversible, base transpirable y un adhesivo suave. Se pega en segundos y no te enteras de que la llevas.</p>
        </div>
      </div>
    </section>
  );
}
