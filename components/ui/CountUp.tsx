"use client";
import { useRef } from "react";
import { gsap, useGSAP, prefersReduced } from "@/components/motion/gsap";

type Props = { to: number; from?: number; pad?: number; suffix?: string; className?: string; format?: (n: number) => string };

export default function CountUp({ to, from = 0, pad = 0, suffix = "", className, format }: Props) {
  const el = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => (format ? format(n) : String(Math.round(n)).padStart(pad, "0")) + suffix;
  useGSAP(() => {
    if (prefersReduced() || !el.current) return;
    const o = { v: from };
    el.current.textContent = fmt(from);
    gsap.to(o, {
      v: to, duration: 1.6, ease: "expo.out",
      scrollTrigger: { trigger: el.current, start: "top 85%" },
      onUpdate: () => { if (el.current) el.current.textContent = fmt(o.v); },
    });
  });
  return <span ref={el} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(to)}</span>;
}
