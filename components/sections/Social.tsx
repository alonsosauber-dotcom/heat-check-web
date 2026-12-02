import Image from "next/image";

const POSTS = [
  { src: "/ig/post-presentacion.webp", alt: "Post de presentación de HEAT CHECK: en todo vestuario hay uno que no calienta" },
  { src: "/ig/post-chat.webp", alt: "Post de la campaña La tira no miente con un chat del equipo" },
  { src: "/ig/post-como-funciona.webp", alt: "Post que explica los tres tramos de la tira" },
  { src: "/ig/post-navidad.webp", alt: "Post navideño Tres Reyes Magos, tres tramos, cero excusas" },
];

export default function Social() {
  return (
    <section id="ig" className="layer relative py-24 md:py-32" aria-labelledby="ig-title">
      <div className="gutter shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="ig-title" data-split className="h-section text-[clamp(40px,5vw,84px)]">
            <span className="reveal-line"><span>Esto se calienta</span></span>
            <span className="reveal-line"><span>en Instagram.</span></span>
          </h2>
          <a href="https://www.instagram.com/heatcheck.ready/" target="_blank" rel="noopener noreferrer" className="rounded-full border border-ice/30 px-6 py-3 font-semibold transition-colors hover:border-ice">Seguir a @heatcheck.ready</a>
        </div>
        <ul className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-4 md:overflow-visible">
          {POSTS.map((p) => (
            <li key={p.src} className="w-[72vw] shrink-0 snap-start md:w-auto">
              <a href="https://www.instagram.com/heatcheck.ready/" target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-2xl border border-line">
                <Image src={p.src} alt={p.alt} width={800} height={1000} sizes="(min-width: 768px) 25vw, 72vw" className="h-auto w-full transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
