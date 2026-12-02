export const SPORTS = ["futbol", "padel", "running", "baloncesto", "otro"] as const;
export const ZONES = ["cuadriceps", "isquios", "gemelos", "hombro"] as const;
export type Sport = (typeof SPORTS)[number];
export type Zone = (typeof ZONES)[number];

export type Block = { name: string; seconds: number; part: "deporte" | "zona" };
export type Routine = {
  sport: Sport;
  zone: Zone;
  sportLabel: string;
  zoneLabel: string;
  tagline: string;
  blocks: Block[];
  totalSeconds: number;
};

type SportData = { label: string; tagline: string; blocks: [string, number][] };

export const SPORT_DATA: Record<Sport, SportData> = {
  futbol: {
    label: "Fútbol",
    tagline: "Nadie sale al campo en frío.",
    blocks: [
      ["Trote suave con cambios de ritmo", 90],
      ["Skipping + talones al glúteo", 60],
      ["Abrir y cerrar cadera caminando", 60],
      ["Zancadas con giro de tronco", 60],
      ["Desplazamientos laterales + arrancadas cortas", 90],
    ],
  },
  padel: {
    label: "Pádel",
    tagline: "Antes del primer globo, calor.",
    blocks: [
      ["Trote suave y desplazamientos laterales", 90],
      ["Giros de tronco con brazos sueltos", 60],
      ["Círculos de brazos, hacia delante y atrás", 60],
      ["Zancadas laterales", 60],
      ["Split-step y salida a la bola imaginaria", 90],
    ],
  },
  running: {
    label: "Running",
    tagline: "El primer kilómetro no es el calentamiento.",
    blocks: [
      ["Trote muy suave", 120],
      ["Skipping bajo y alto", 60],
      ["Talones al glúteo", 60],
      ["Balanceos de pierna, frontal y lateral", 60],
      ["3 progresivos cortos", 60],
    ],
  },
  baloncesto: {
    label: "Baloncesto",
    tagline: "El salto inicial se gana antes.",
    blocks: [
      ["Trote por la pista", 60],
      ["Desplazamiento defensivo lateral", 60],
      ["Carioca", 60],
      ["Saltitos de tobillo", 60],
      ["Rotaciones de hombros y tronco", 60],
      ["Saltos suaves con aterrizaje controlado", 60],
    ],
  },
  otro: {
    label: "Otro deporte",
    tagline: "Da igual el deporte. El frío es el mismo.",
    blocks: [
      ["Movilidad articular de pies a cabeza", 90],
      ["Trote suave o comba", 90],
      ["Sentadillas sin peso", 60],
      ["Zancadas alternas", 60],
      ["Aceleraciones progresivas", 60],
    ],
  },
};

export const ZONE_DATA: Record<Zone, { label: string; blocks: string[] }> = {
  cuadriceps: { label: "Cuádriceps", blocks: ["Talón al glúteo dinámico", "Sentadillas con pausa", "Zancadas hacia atrás"] },
  isquios: { label: "Isquios", blocks: ["Patada de soldado", "«Buenos días» sin peso", "Balanceo de pierna adelante y atrás"] },
  gemelos: { label: "Gemelos", blocks: ["Elevaciones de talones", "Saltitos en el sitio", "Paseo de puntillas"] },
  hombro: { label: "Hombro", blocks: ["Círculos grandes de brazos", "Rotaciones con el brazo a 90°", "Aperturas cruzadas"] },
};

export function composeRoutine(sport: Sport, zone: Zone): Routine {
  const s = SPORT_DATA[sport];
  const z = ZONE_DATA[zone];
  const blocks: Block[] = [
    ...s.blocks.map(([name, seconds]) => ({ name, seconds, part: "deporte" as const })),
    ...z.blocks.map((name) => ({ name, seconds: 40, part: "zona" as const })),
  ];
  return {
    sport,
    zone,
    sportLabel: s.label,
    zoneLabel: z.label,
    tagline: s.tagline,
    blocks,
    totalSeconds: blocks.reduce((t, b) => t + b.seconds, 0),
  };
}
