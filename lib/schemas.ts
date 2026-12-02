import { z } from "zod";
import { SPORTS, ZONES } from "./routines";

export const testInput = z.object({
  sport: z.enum(SPORTS, { error: "Elige un deporte de la lista." }),
  zone: z.enum(ZONES, { error: "Elige una zona de la lista." }),
});

export const reservationInput = z.object({
  name: z.string().trim().min(2, "Pon tu nombre (mínimo 2 letras).").max(80, "Nombre demasiado largo."),
  email: z.string().trim().toLowerCase().email("Ese email no es válido. Revísalo."),
  pack: z.enum(["pack4", "temporada"], { error: "Elige un pack." }),
  version: z.enum(["indoor", "outdoor"], { error: "Elige INDOOR u OUTDOOR." }),
  qty: z.coerce.number().int("La cantidad es un número entero.").min(1, "Mínimo 1 pack.").max(10, "Máximo 10 packs por reserva."),
});

export type ReservationInput = z.infer<typeof reservationInput>;

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
