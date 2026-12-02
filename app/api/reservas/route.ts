import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { quote } from "@/lib/catalog";
import { fieldErrors, reservationInput } from "@/lib/schemas";

const code = () => "HC-" + randomBytes(3).toString("hex").toUpperCase();

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = reservationInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });
  const d = parsed.data;

  try {
    const dup = await prisma.reservation.findFirst({
      where: { email: d.email, pack: d.pack, version: d.version, createdAt: { gte: new Date(Date.now() - 60_000) } },
    });
    if (dup) {
      return NextResponse.json(
        { errors: { form: `Ya tienes esta reserva (${dup.code}). Espera un minuto si quieres hacer otra igual.` } },
        { status: 409 },
      );
    }
    const q = quote(d.pack, d.qty);
    const r = await prisma.reservation.create({
      data: { ...d, code: code(), totalCents: q.totalCents, shipCents: q.shipCents },
    });
    return NextResponse.json({ code: r.code, ...q }, { status: 201 });
  } catch (err) {
    console.error("[api/reservas]", err);
    return NextResponse.json({ errors: { form: "No hemos podido guardar la reserva. Inténtalo otra vez en un momento." } }, { status: 503 });
  }
}
