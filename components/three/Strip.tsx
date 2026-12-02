"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { stage } from "@/lib/stage";
import { bend, makeDots, makeMask, makeRoundMask, makeThermoMaterial, makeWeave } from "./thermoMaterial";

const BEND = 0.38;
const damp = THREE.MathUtils.damp;

const LAYERS = [
  { key: "film", label: "Film protector", note: "Fino, flexible y resistente al sudor." },
  { key: "ink", label: "Tinta termocrómica", note: "Reversible. Cambia de color con el calor de la zona." },
  { key: "base", label: "Base transpirable", note: "Tejido que deja respirar la piel." },
  { key: "glue", label: "Adhesivo suave", note: "Se pega en seco y se despega sin tirones." },
] as const;

type Props = { index?: number; showLabels?: boolean };

export default function Strip({ index = 0, showLabels = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const layers = useRef<(THREE.Object3D | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const badgeAnchors = useRef<THREE.Vector3[]>(LAYERS.map(() => new THREE.Vector3()));
  // Números de capa como DOM propio (proyectado cada frame), más fiable que <Html> con React 19
  useEffect(() => {
    if (!showLabels) return;
    const els = LAYERS.map((_, i) => {
      const d = document.createElement("div");
      d.className = "layer-badge";
      d.textContent = String(i + 1);
      d.setAttribute("aria-hidden", "true");
      d.style.cssText = "position:fixed;left:0;top:0;z-index:5;pointer-events:none;opacity:0;translate:-50% -50%";
      document.body.appendChild(d);
      return d;
    });
    labels.current = els;
    return () => { els.forEach((d) => d.remove()); labels.current = []; };
  }, [showLabels]);
  const { invalidate } = useThree();

  const { geo, thermo, film, base, glue, baseColor } = useMemo(() => {
    const geo = bend(new THREE.PlaneGeometry(6.4, 1.2, 128, 6), BEND);
    const thermo = makeThermoMaterial(makeMask());
    thermo.uniforms.uOffset.value = index * 3.7;
    const round = makeRoundMask(0);
    const film = new THREE.MeshPhysicalMaterial({
      color: "#ffffff", transparent: true, opacity: 0.07, roughness: 0.12, metalness: 0,
      clearcoat: 1, clearcoatRoughness: 0.08, alphaMap: round, depthWrite: false, side: THREE.DoubleSide,
    });
    const weave = makeWeave();
    const baseColor = new THREE.Color("#2b2b30");
    const base = new THREE.MeshStandardMaterial({
      color: baseColor, roughness: 0.92, bumpMap: weave, bumpScale: 1.4, alphaMap: round, transparent: true,
      side: THREE.DoubleSide,
    });
    const glue = new THREE.MeshStandardMaterial({
      color: "#f2f2ee", roughness: 0.6, transparent: true, opacity: 0.55, alphaMap: makeDots(), side: THREE.DoubleSide,
      depthWrite: false,
    });
    return { geo, thermo, film, base, glue, baseColor };
  }, [index]);

  useEffect(() => () => { geo.dispose(); thermo.dispose(); film.dispose(); base.dispose(); glue.dispose(); }, [geo, thermo, film, base, glue]);

  const indoor = useMemo(() => new THREE.Color("#2b2b30"), []);
  const outdoor = useMemo(() => new THREE.Color("#d8dad6"), []);
  const coldIn = useMemo(() => new THREE.Color("#26262a"), []);
  const coldOut = useMemo(() => new THREE.Color("#c9ccc8"), []);
  const letterIn = useMemo(() => new THREE.Color("#3a3a40"), []);
  const letterOut = useMemo(() => new THREE.Color("#b2b5b1"), []);

  useFrame((state, dt) => {
    const u = thermo.uniforms;
    u.uTime.value += dt;
    // cada copia del pack se calienta un poco desfasada
    const h = Math.max(0, Math.min(1, stage.heat - index * 0.06 * stage.fan));
    u.uHeat.value = h;
    u.uPointerHeat.value = index === 0 ? stage.pointerHeat : 0;
    u.uCold.value.lerpColors(coldIn, coldOut, stage.outdoor);
    u.uColdLetter.value.lerpColors(letterIn, letterOut, stage.outdoor);
    baseColor.lerpColors(indoor, outdoor, stage.outdoor);
    base.color.copy(baseColor);

    const e = stage.explode;
    const zs = [0.06 + e * 1.1, 0.03 + e * 0.35, 0, -0.03 - e * 0.8];
    layers.current.forEach((l, i) => {
      if (!l) return;
      l.position.z = damp(l.position.z, zs[i], 6, dt);
      l.position.y = damp(l.position.y, e * (1.5 - i) * 0.12, 6, dt);
      if (showLabels) { l.updateWorldMatrix(true, false); badgeAnchors.current[i].set(3.1, 0.45, 0).applyMatrix4(l.matrixWorld); }
    });
    labels.current.forEach((el, i) => {
      if (!el) return;
      const v = badgeAnchors.current[i].clone().project(state.camera);
      el.style.transform = `translate(${((v.x + 1) / 2) * state.size.width}px, ${((1 - v.y) / 2) * state.size.height}px)`;
      el.style.opacity = String(Math.max(0, (e - 0.55) / 0.45));
    });

    if (group.current && index > 0) {
      // abanico del pack: 4 tiras, una por zona
      const f = stage.fan;
      const g = group.current;
      g.position.set(0, -index * 1.45 * f, -index * 0.25 * f);
      g.rotation.set(0, 0, index * 0.04 * f);
      g.visible = f > 0.02;
      g.scale.setScalar(Math.max(0.001, f));
    }
    invalidate();
  });

  const mats = [film, thermo, base, glue];
  return (
    <group ref={group}>
      {mats.map((m, i) => (
        <mesh
          key={i}
          ref={(r) => { layers.current[i] = r; }}
          geometry={geo}
          material={m}
          renderOrder={4 - i}
          name={i === 1 ? "thermo" : undefined}
        >
        </mesh>
      ))}
    </group>
  );
}
