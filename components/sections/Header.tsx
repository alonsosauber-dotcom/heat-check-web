import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="flex gap-[2px]" aria-hidden="true">
        <i className="block h-[6px] w-[10px] bg-amber" /><i className="block h-[6px] w-[10px] bg-heat" /><i className="block h-[6px] w-[10px] bg-red" />
      </span>
      <span className="display text-[22px] leading-none">HEAT CHECK</span>
    </span>
  );
}

const NAV = [["Cómo funciona", "#como"], ["Por dentro", "#capas"], ["Test", "#test"], ["Tienda", "#tienda"]] as const;

export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] bg-ink/55 backdrop-blur-md border-b border-white/5">
      <div className="gutter shell flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="HEAT CHECK, inicio"><Logo /></Link>
        <nav aria-label="Principal" className="flex items-center gap-7 text-sm">
          {NAV.map(([t, h]) => <a key={h} href={h} className="hidden text-ice/70 transition-colors hover:text-ice md:inline">{t}</a>)}
          <a href="#tienda" className="rounded-full bg-ice px-4 py-2 font-semibold text-ink transition-colors hover:bg-amber">Comprar · 14,90 €</a>
        </nav>
      </div>
    </header>
  );
}
