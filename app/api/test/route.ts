import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { composeRoutine } from "@/lib/routines";
import { fieldErrors, testInput } from "@/lib/schemas";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = testInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });

  const routine = composeRoutine(parsed.data.sport, parsed.data.zone);
  let saved = true;
  try {
    await prisma.testResult.create({ data: { sport: routine.sport, zone: routine.zone, totalSeconds: routine.totalSeconds } });
  } catch (err) {
    // La rutina se devuelve igual: el guardado no debe bloquear al usuario.
    console.error("[api/test] no se pudo guardar", err);
    saved = false;
  }
  return NextResponse.json({ routine, saved });
}
