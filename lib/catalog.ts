// Datos comerciales del lanzamiento (inventados para el proyecto académico, aprobados por Alonso el 2-dic-2026).
export const PACKS = {
  pack4: { name: "Pack 4 zonas", strips: 12, detail: "3 sesiones por zona + QR de rutina", priceCents: 1490 },
  temporada: { name: "Pack Temporada", strips: 48, detail: "12 sesiones por zona + QR de rutina", priceCents: 3990 },
} as const;
export type PackId = keyof typeof PACKS;
export const VERSIONS = { indoor: "INDOOR", outdoor: "OUTDOOR" } as const;
export type VersionId = keyof typeof VERSIONS;

export const FREE_SHIPPING_FROM_CENTS = 2500;
export const SHIPPING_CENTS = 395;
export const LAUNCH_DATE = "2026-12-09";

export function quote(pack: PackId, qty: number) {
  const subtotalCents = PACKS[pack].priceCents * qty;
  const shipCents = subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
  return { subtotalCents, shipCents, totalCents: subtotalCents + shipCents };
}

export const euros = (cents: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100);
