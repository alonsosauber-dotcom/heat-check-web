import { Logo } from "./Header";

export default function Footer() {
  return (
    <footer className="layer relative border-t border-line py-10">
      <div className="gutter shell grid gap-6 text-sm md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-3">
          <Logo />
          <p className="display text-2xl">Si no está READY, no estás ready.</p>
          <p className="text-mute">Indicador orientativo. No sustituye al calentamiento.</p>
        </div>
        <div className="grid gap-1 text-mute md:text-right">
          <a href="https://www.instagram.com/heatcheck.ready/" target="_blank" rel="noopener noreferrer" className="text-ice hover:text-amber">@heatcheck.ready</a>
          <p>Proyecto académico · Universidad Francisco de Vitoria</p>
          <p>Tienda simulada: no se realiza ningún cobro.</p>
        </div>
      </div>
    </footer>
  );
}
