// Estado compartido de la escena 3D. GSAP lo escribe con el scroll; la escena lo lee en cada frame.
// Es un objeto mutable (no estado de React) para no re-renderizar nada al hacer scroll.
export type Pose = {
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number;
  scale: number;
  heat: number;      // 0 frío → 1 READY
  explode: number;   // 0 montada → 1 despiezada
  fan: number;       // 0 una tira → 1 cuatro tiras (pack)
  outdoor: number;   // 0 INDOOR → 1 OUTDOOR
  cold: number;      // 0 luz cálida → 1 luz fría (azul)
  glow: number;      // intensidad del halo de suelo
};

export const POSE_DEFAULT: Pose = {
  x: 0.35, y: 0.75, z: 0, rx: -0.3, ry: -0.5, rz: -0.1, scale: 0.72,
  heat: 0.18, explode: 0, fan: 0, outdoor: 0, cold: 0, glow: 0.6,
};

export const stage: Pose & { pointerHeat: number } = { ...POSE_DEFAULT, pointerHeat: 0 };

export const stateFromHeat = (h: number) => (h >= 0.9 ? 3 : h >= 0.6 ? 2 : h >= 0.3 ? 1 : 0);
export const STATES = [
  { frac: "0/3", label: "EN FRÍO" },
  { frac: "1/3", label: "CALENTANDO" },
  { frac: "2/3", label: "CASI" },
  { frac: "3/3", label: "READY" },
] as const;

// Control de la sección "Tres tramos": el usuario fija el calor con el deslizador.
export const comoCtl = { heat: 0 };
