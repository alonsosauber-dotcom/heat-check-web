"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import SafeCanvas from "./SafeCanvas";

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
    // Safari (iPhone) no tiene requestIdleCallback: usamos un temporizador en su lugar
    const w = window as Window & { requestIdleCallback?: Window["requestIdleCallback"]; cancelIdleCallback?: Window["cancelIdleCallback"] };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setOk(hasWebGL()), { timeout: 600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(() => setOk(hasWebGL()), 200);
    return () => clearTimeout(t);
  }, []);
  if (ok === null) return null;
  if (!ok) return <div className="hc-fallback" aria-hidden="true" />;
  return <SafeCanvas fallback={<div className="hc-fallback" aria-hidden="true" />}><Scene /></SafeCanvas>;
}
