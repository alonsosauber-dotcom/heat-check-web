"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/components/motion/gsap";

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.documentElement.classList.add("has-cursor");
    const xd = gsap.quickTo(dot.current, "x", { duration: 0.08 }), yd = gsap.quickTo(dot.current, "y", { duration: 0.08 });
    const xr = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3" }), yr = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3" });
    const move = (e: PointerEvent) => { xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY); };
    const over = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest("a,button,[role=radio],label,input,select,textarea");
      ring.current?.classList.toggle("is-link", !!t);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerover", over); document.documentElement.classList.remove("has-cursor"); };
  }, []);
  return (
    <>
      <div className="cursor" aria-hidden="true"><div ref={dot} className="cursor-dot" /></div>
      <div ref={ring} className="cursor-ring" aria-hidden="true" />
    </>
  );
}
