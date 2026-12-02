// Móviles y tablets: menos resolución y sin posproceso para no agotar la memoria de la GPU
export const isLowPower = () =>
  typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
