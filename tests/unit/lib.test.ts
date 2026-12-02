import { describe, expect, it, beforeEach } from "vitest";
import { composeRoutine, SPORTS, ZONES } from "@/lib/routines";
import { quote } from "@/lib/catalog";
import { reservationInput, testInput } from "@/lib/schemas";
import { createSession, verifySession, checkPassword, SESSION_TTL_S } from "@/lib/auth";

describe("composeRoutine", () => {
  it("suma exactamente 8:00 en las 20 combinaciones", () => {
    for (const s of SPORTS) for (const z of ZONES) expect(composeRoutine(s, z).totalSeconds).toBe(480);
  });
  it("el bloque de deporte dura 6:00 y el de zona 2:00", () => {
    const r = composeRoutine("padel", "hombro");
    const sum = (p: string) => r.blocks.filter((b) => b.part === p).reduce((t, b) => t + b.seconds, 0);
    expect(sum("deporte")).toBe(360);
    expect(sum("zona")).toBe(120);
  });
});

describe("quote", () => {
  it("Pack 4 zonas x1 paga envío 3,95 €", () => expect(quote("pack4", 1)).toEqual({ subtotalCents: 1490, shipCents: 395, totalCents: 1885 }));
  it("Pack 4 zonas x2 tiene envío gratis (29,80 €)", () => expect(quote("pack4", 2).shipCents).toBe(0));
  it("Pack Temporada siempre envío gratis", () => expect(quote("temporada", 1).totalCents).toBe(3990));
});

describe("schemas", () => {
  const ok = { name: "Alonso", email: "Test@Example.com ", pack: "pack4", version: "indoor", qty: 1 };
  it("acepta y normaliza el email", () => expect(reservationInput.parse(ok).email).toBe("test@example.com"));
  it("rechaza email inválido", () => expect(reservationInput.safeParse({ ...ok, email: "no-es-email" }).success).toBe(false));
  it("rechaza qty 0 y 11", () => {
    expect(reservationInput.safeParse({ ...ok, qty: 0 }).success).toBe(false);
    expect(reservationInput.safeParse({ ...ok, qty: 11 }).success).toBe(false);
  });
  it("rechaza deporte desconocido", () => expect(testInput.safeParse({ sport: "golf", zone: "hombro" }).success).toBe(false));
});

describe("auth", () => {
  beforeEach(() => { process.env.ADMIN_PASSWORD = "clave-test"; process.env.SESSION_SECRET = "s3cr3t"; });
  it("valida una sesión recién creada", () => expect(verifySession(createSession())).toBe(true));
  it("rechaza firma alterada", () => expect(verifySession(createSession().slice(0, -2) + "xx")).toBe(false));
  it("rechaza sesión caducada", () => {
    const t = createSession(0);
    expect(verifySession(t, (SESSION_TTL_S + 1) * 1000)).toBe(false);
  });
  it("comprueba la contraseña", () => {
    expect(checkPassword("clave-test")).toBe(true);
    expect(checkPassword("otra")).toBe(false);
  });
});
