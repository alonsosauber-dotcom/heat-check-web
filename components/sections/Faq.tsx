const QA = [
  ["¿Mide mi temperatura exacta?", "No. Es un indicador orientativo: la tinta cambia de color con el calor de la zona para recordarte si has calentado o no."],
  ["¿Sustituye al calentamiento?", "Nunca. La tira te dice si te has movido lo suficiente; el calentamiento lo haces tú. Por eso cada pack trae la rutina de 8 minutos."],
  ["¿Cuánto tarda en ponerse READY?", "Depende de ti y del frío que haga. La rutina del QR dura 8 minutos y está pensada para que te dé tiempo; si al acabar falta un tramo, haz un par de ejercicios más."],
  ["¿Vuelve a gris si paro?", "Sí. La tinta es reversible: si te enfrías en el banquillo o en un descanso largo, la tira vuelve a gris y te avisa de que toca volver a moverte."],
  ["¿Cuántas veces se usa cada tira?", "Una sesión. La tinta es reversible y cambia durante el entreno, pero el adhesivo es de un solo uso."],
  ["¿INDOOR u OUTDOOR?", "INDOOR para pabellón, pista cubierta y gimnasio. OUTDOOR para campo y pistas exteriores, con base clara que se ve de lejos."],
  ["¿Cuándo llega mi pedido?", "Los envíos empiezan el 9 de diciembre de 2026. Ojo: esta tienda es simulada y no cobra nada."],
];

export default function Faq() {
  return (
    <section id="faq" className="layer relative py-24 md:py-32" aria-labelledby="faq-title">
      <div className="gutter shell grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <h2 id="faq-title" className="h-section text-[clamp(40px,5vw,84px)]">Lo que te preguntas en el vestuario.</h2>
        <div className="divide-y divide-line border-y border-line">
          {QA.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium">
                {q}<span className="text-2xl transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-[60ch] text-ice/75">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
