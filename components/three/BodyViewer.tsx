"use client";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type ZoneId = "cuadriceps" | "isquios" | "gemelos" | "hombro";

// Cuerpo: malla base de MakeHuman (CC0) con objetivos de deportista joven aplicados.
// Coordenadas del modelo: ~17,5 unidades de alto, mira hacia +z, "l" = izquierda del deportista (+x).
type Anchor = { figure: "front" | "back"; origin: [number, number, number]; dir: [number, number, number] };
const ANCHORS: Record<ZoneId, Anchor> = {
  cuadriceps: { figure: "front", origin: [1.3, -1.0, 20], dir: [0, 0, -1] },
  isquios: { figure: "back", origin: [1.3, -0.9, -20], dir: [0, 0, 1] },
  gemelos: { figure: "back", origin: [1.66, -4.45, -20], dir: [0, 0, 1] },
  hombro: { figure: "front", origin: [20, 5.6, 0.2], dir: [-1, 0, 0] },
};
const FIG_X = { front: -6.4, back: 6.4 };
const FIG_RY = { front: 0, back: Math.PI };

let bodyPromise: Promise<THREE.BufferGeometry> | null = null;
function loadBody() {
  bodyPromise ??= fetch("/models/body.bin").then((r) => r.arrayBuffer()).then((buf) => {
    const dv = new DataView(buf);
    const nv = dv.getUint32(0, true), ni = dv.getUint32(4, true);
    const pos = new Float32Array(buf, 8, nv * 3);
    const idx = new Uint16Array(buf.slice(8 + nv * 12, 8 + nv * 12 + ni * 2));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  });
  return bodyPromise;
}

function stripTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d")!;
  const cols = ["#FFB01F", "#FF5A1F", "#E8112D"];
  cols.forEach((col, i) => { g.fillStyle = col; g.fillRect((i * c.width) / 3, 0, c.width / 3 + 1, c.height); });
  g.fillStyle = "rgba(242,242,238,.95)";
  g.font = "400 86px Anton, Impact, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  "READY".split("").forEach((l, i) => g.fillText(l, c.width * (0.13 + i * 0.185), c.height * 0.54));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function stripGeometry() {
  const geo = new THREE.PlaneGeometry(2.0, 0.48, 24, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -(x * x) / 2.6); }
  geo.computeVertexNormals();
  return geo;
}

function Strips({ body, figure, zone, onPick }: { body: THREE.BufferGeometry; figure: "front" | "back"; zone: ZoneId; onPick: (z: ZoneId) => void }) {
  const tex = useMemo(stripTexture, []);
  const geo = useMemo(stripGeometry, []);
  const mats = useRef<Record<string, THREE.MeshBasicMaterial>>({});
  // Busca el punto de la piel con un rayo y orienta la tira sobre la normal
  const placed = useMemo(() => {
    const ray = new THREE.Raycaster();
    const local = new THREE.Mesh(body);
    return (Object.keys(ANCHORS) as ZoneId[]).filter((id) => ANCHORS[id].figure === figure).map((id) => {
      const a = ANCHORS[id];
      ray.set(new THREE.Vector3(...a.origin), new THREE.Vector3(...a.dir));
      const hit = ray.intersectObject(local, false)[0];
      const point = hit ? hit.point.clone() : new THREE.Vector3(...a.origin);
      const n = hit?.face ? hit.face.normal.clone() : new THREE.Vector3(...a.dir).negate();
      point.addScaledVector(n, 0.06);
      const o = new THREE.Object3D();
      o.position.copy(point);
      o.lookAt(point.clone().add(n));
      return { id, figure: a.figure, position: o.position.clone(), quaternion: o.quaternion.clone() };
    });
  }, [body, figure]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (const p of placed) {
      const m = mats.current[p.id];
      if (!m) continue;
      const on = p.id === zone;
      const target = on ? 1.25 + Math.sin(t * 4) * 0.25 : 0.38;
      const v = m.color.r + (target - m.color.r) * 0.12;
      m.color.setScalar(v);
    }
  });

  return (
    <>
      {placed.map((p) => (
        <group key={p.id}>
          <mesh geometry={geo} position={p.position} quaternion={p.quaternion}
            onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onPick(p.id); }}
            onPointerOver={() => { document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { document.body.style.cursor = ""; }}>
            <meshBasicMaterial ref={(m) => { if (m) mats.current[p.id] = m; }} map={tex} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Rig({ zone, onPick, drag }: { zone: ZoneId; onPick: (z: ZoneId) => void; drag: React.MutableRefObject<number> }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const front = useRef<THREE.Group>(null!);
  const back = useRef<THREE.Group>(null!);
  const { camera, size } = useThree();
  const reduce = useMemo(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const spin = useRef(0);

  useEffect(() => { loadBody().then(setGeo); }, []);

  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#4a4a54", metalness: 0.82, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 1.25,
  }), []);

  const camTarget = useMemo(() => new THREE.Vector3(), []);
  const floor = useMemo(() => (typeof document === "undefined" ? null : floorTexture()), []);
  useFrame((state, dt) => {
    const t = state.clock.getElapsedTime();
    const k = 1 - Math.exp(-dt * 4);
    spin.current += (drag.current - spin.current) * k;
    const sway = reduce ? 0 : Math.sin(t * 0.5) * 0.12;
    if (front.current) front.current.rotation.y = FIG_RY.front + spin.current + sway;
    if (back.current) back.current.rotation.y = FIG_RY.back + spin.current + sway;
    // Enfoque suave hacia la figura y la altura de la zona elegida
    const a = ANCHORS[zone];
    const narrow = size.width / size.height < 0.9;
    // En móvil se enfoca una sola figura (frente o espalda) y la cámara viaja entre ellas
    if (narrow) camTarget.set(FIG_X[a.figure], -0.3, 27 / Math.max(0.5, size.width / size.height));
    else camTarget.set(FIG_X[a.figure] * 0.22, a.origin[1] * 0.12 + 0.2, 40);
    camera.position.lerp(camTarget, k * 0.6);
    camera.lookAt(camTarget.x, camTarget.y, 0);
  });

  if (!geo) return null;
  return (
    <>
      <group ref={front} position={[FIG_X.front, 0, 0]}>
        <mesh geometry={geo} material={mat} />
        <Strips body={geo} figure="front" zone={zone} onPick={onPick} />
      </group>
      <Html position={[FIG_X.front, -9.4, 0]} center className="pointer-events-none select-none text-xs tracking-[.2em] text-mute">FRENTE</Html>
      <Html position={[FIG_X.back, -9.4, 0]} center className="pointer-events-none select-none text-xs tracking-[.2em] text-mute">ESPALDA</Html>
      <group ref={back} position={[FIG_X.back, 0, 0]}>
        <mesh geometry={geo} material={mat} />
        <Strips body={geo} figure="back" zone={zone} onPick={onPick} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -8.25, 0]}>
        <circleGeometry args={[14, 48]} />
        <meshBasicMaterial transparent opacity={0.5} toneMapped={false} map={floor} depthWrite={false} />
      </mesh>
    </>
  );
}

function floorTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,90,31,.55)");
  r.addColorStop(0.35, "rgba(232,17,45,.18)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function BodyViewer({ zone, onPick }: { zone: ZoneId; onPick: (z: ZoneId) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const drag = useRef(0);
  useEffect(() => {
    const el = host.current!;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    let down = false, x0 = 0, base = 0;
    const onDown = (e: PointerEvent) => { down = true; x0 = e.clientX; base = drag.current; };
    const onMove = (e: PointerEvent) => { if (down) drag.current = base + (e.clientX - x0) * 0.008; };
    const onUp = () => { down = false; };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    return () => { io.disconnect(); el.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  }, []);
  return (
    <div ref={host} className="body-viewer relative h-full w-full touch-pan-y" data-cursor="drag">
      <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.75]} camera={{ position: [0, 0.4, 40], fov: 30 }} gl={{ antialias: true, alpha: true }}>
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} color="#FFB01F" position={[-8, 4, 6]} scale={[3, 14, 1]} />
          <Lightformer form="rect" intensity={4} color="#E8112D" position={[8, 2, 4]} scale={[3, 14, 1]} />
          <Lightformer form="rect" intensity={2.2} color="#FF5A1F" position={[0, 6, -8]} scale={[12, 3, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#F2F2EE" position={[0, 10, 6]} scale={[10, 2, 1]} />
          <Lightformer form="rect" intensity={0.9} color="#F2F2EE" position={[0, 2, 14]} scale={[16, 10, 1]} />
          <Lightformer form="rect" intensity={0.8} color="#3c5cff" position={[0, -6, 8]} scale={[10, 2, 1]} />
        </Environment>
        <Rig zone={zone} onPick={onPick} drag={drag} />
      </Canvas>
    </div>
  );
}
