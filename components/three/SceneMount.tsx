"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export default function SceneMount() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    // Cargamos el 3D después del primer pintado para que el texto salga al instante
    const id = requestIdleCallback?.(() => setOk(hasWebGL()), { timeout: 600 }) ?? window.setTimeout(() => setOk(hasWebGL()), 200);
    return () => { if (typeof id === "number") { cancelIdleCallback?.(id); clearTimeout(id); } };
  }, []);
  if (ok === null) return null;
  if (!ok) return <div className="hc-fallback" aria-hidden="true" />;
  return <Scene />;
}
