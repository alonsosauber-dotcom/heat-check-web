"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { heatOut } from "./heatOut";

export type ZoneId = "cuadriceps" | "isquios" | "gemelos" | "hombro";

// Cuerpo: malla base de MakeHuman (CC0) con objetivos de deportista joven aplicados.
// Coordenadas del modelo: ~17,5 unidades de alto, mira hacia +z, "l" = izquierda del deportista (+x).
type Anchor = { figure: "front" | "back"; origin: [number, number, number]; dir: [number, number, number]; vertical?: boolean };
const ANCHORS: Record<ZoneId, Anchor> = {
  cuadriceps: { figure: "front", origin: [1.36, -0.85, 20], dir: [0, 0, -1] },
  isquios: { figure: "back", origin: [1.3, -0.75, -20], dir: [0, 0, 1] },
  gemelos: { figure: "back", origin: [1.82, -4.25, -20], dir: [0, 0, 1] },
  hombro: { figure: "front", origin: [20, 5.0, 0.25], dir: [-1, 0, 0], vertical: true },
};
const FIG_X = { front: -4.3, back: 4.3 };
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

// Tira de 1,5 x 0,42 (≈ 9 x 2,5 cm a escala) proyectada vértice a vértice sobre la piel
function conformStrip(body: THREE.Mesh, center: THREE.Vector3, n: THREE.Vector3, vertical = false) {
  const geo = new THREE.PlaneGeometry(vertical ? 1.4 : 1.2, 0.36, 20, 3);
  const frame = new THREE.Object3D();
  frame.position.copy(center);
  frame.lookAt(center.clone().add(n));
  if (vertical) frame.rotateZ(Math.PI / 2);
  frame.updateMatrixWorld(true);
  const p = geo.attributes.position;
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector3();
  const back = n.clone().negate();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), 0).applyMatrix4(frame.matrixWorld);
    ray.set(v.clone().addScaledVector(n, 1.2), back);
    ray.far = 3;
    const hit = ray.intersectObject(body, false)[0];
    if (hit) v.copy(hit.point).addScaledVector(hit.face ? hit.face.normal : n, 0.025);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Material de la tira: se "pega" de un extremo a otro (uReveal) y la tinta se enciende tramo a tramo (uHeat)
function makeStripMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex }, uReveal: { value: 0 }, uHeat: { value: 0 }, uTime: { value: 0 } },
    side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uReveal; uniform float uHeat; uniform float uTime;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vUv.x > uReveal) discard;
        vec3 hot = texture2D(uMap, vUv).rgb;
        float seg = floor(vUv.x * 3.0);
        float th = (seg + 1.0) / 3.0;
        float lit = smoothstep(th - 0.28, th - 0.02, uHeat + sin(vUv.y*9.0 + vUv.x*14.0)*0.02);
        float letter = smoothstep(0.75, 0.95, min(hot.r, min(hot.g, hot.b)));
        vec3 cold = mix(vec3(0.20,0.20,0.22), vec3(0.32,0.32,0.34), letter);
        vec3 col = mix(cold, hot, lit);
        float light = 0.62 + 0.38 * max(dot(normalize(vN), normalize(vec3(0.3,0.6,0.8))), 0.0);
        float rim = pow(1.0 - max(dot(normalize(vN), vV), 0.0), 3.0) * 0.25;
        float ready = smoothstep(0.95, 1.0, uHeat);
        col = col * light + rim + col * ready * (0.35 + 0.25 * sin(uTime * 4.0));
        // borde de la parte que se está pegando
        col += vec3(1.0) * smoothstep(0.03, 0.0, uReveal - vUv.x) * step(uReveal, 0.999) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

type Placed = { id: ZoneId; figure: "front" | "back"; geo: THREE.BufferGeometry; center: THREE.Vector3; normal: THREE.Vector3 };
function placeAll(body: THREE.BufferGeometry): Record<ZoneId, Placed> {
  const ray = new THREE.Raycaster();
  const local = new THREE.Mesh(body);
  const out = {} as Record<ZoneId, Placed>;
  (Object.keys(ANCHORS) as ZoneId[]).forEach((id) => {
    const a = ANCHORS[id];
    ray.set(new THREE.Vector3(...a.origin), new THREE.Vector3(...a.dir));
    const hit = ray.intersectObject(local, false)[0];
    const point = hit ? hit.point.clone() : new THREE.Vector3(...a.origin);
    const n = hit?.face ? hit.face.normal.clone() : new THREE.Vector3(...a.dir).negate();
    out[id] = { id, figure: a.figure, geo: conformStrip(local, point, n, a.vertical), center: point, normal: n };
  });
  return out;
}

function Rig({ zone, drag, visible }: { zone: ZoneId; drag: React.MutableRefObject<number>; visible: boolean }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const figs = { front: useRef<THREE.Group>(null!), back: useRef<THREE.Group>(null!) };
  const { camera, size } = useThree();
  const reduce = useMemo(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const spin = useRef(0);
  const focus = useRef(0);
  const changedAt = useRef(-10);
  const tex = useMemo(() => (typeof document === "undefined" ? null : stripTexture()), []);
  const stripMat = useMemo(() => (tex ? makeStripMaterial(tex) : null), [tex]);
  const placed = useMemo(() => (geo ? placeAll(geo) : null), [geo]);

  useEffect(() => { loadBody().then(setGeo); }, []);
  // Al cambiar de zona: la cámara se aleja un poco, vuelve a acercarse y la tira se pega y se calienta de nuevo
  useEffect(() => { changedAt.current = -1; drag.current = 0; heatOut.current = 0; focus.current = Math.min(focus.current, 0.35); }, [zone, drag, visible]);

  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#4a4a54", metalness: 0.82, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 1.25,
  }), []);

  const v = useMemo(() => ({ c: new THREE.Vector3(), n: new THREE.Vector3(), far: new THREE.Vector3(), near: new THREE.Vector3(), look: new THREE.Vector3(), lookFar: new THREE.Vector3(), cur: new THREE.Vector3() }), []);
  useFrame((state, dt) => {
    const t = state.clock.getElapsedTime();
    if (changedAt.current < 0) changedAt.current = t;
    const since = t - changedAt.current;
    const k = 1 - Math.exp(-dt * 3.2);
    spin.current += (drag.current - spin.current) * (1 - Math.exp(-dt * 5));
    const sway = reduce ? 0 : Math.sin(t * 0.5) * 0.04;
    (["front", "back"] as const).forEach((f) => { const g = figs[f].current; if (g) g.rotation.y = FIG_RY[f] + spin.current + sway; });

    const p = placed?.[zone];
    if (!p || !stripMat) return;
    const g = figs[p.figure].current;
    // cuerpo entero primero, luego primer plano del músculo
    const fTarget = reduce ? 1 : since < 0.55 ? 0 : 1;
    focus.current += (fTarget - focus.current) * k;
    const f = focus.current;
    const narrow = size.width / size.height < 0.9;
    v.c.copy(p.center).applyMatrix4(g.matrixWorld);
    v.n.copy(p.normal).transformDirection(g.matrixWorld);
    v.n.y = 0; v.n.normalize();
    const dist = narrow ? 15 : 13;
    v.near.copy(v.c).addScaledVector(v.n, dist).add(new THREE.Vector3(0, 0.8, 0));
    v.far.set(FIG_X[p.figure], 0.2, narrow ? 34 : 32);
    v.cur.copy(v.far).lerp(v.near, f);
    camera.position.lerp(v.cur, reduce ? 1 : k * 1.4);
    v.lookFar.set(FIG_X[p.figure], 0, 0);
    v.look.copy(v.lookFar).lerp(v.c, f);
    camera.lookAt(v.look);
    // en escritorio el músculo queda a la derecha para dejar sitio a la tarjeta
    const cam = camera as THREE.PerspectiveCamera;
    const off = narrow ? 0 : -size.width * 0.14;
    if (!cam.view || Math.abs(cam.view.offsetX - off) > 0.5) { cam.setViewOffset(size.width, size.height, off, 0, size.width, size.height); cam.updateProjectionMatrix(); }
    // la otra figura desaparece en el primer plano
    const other = figs[p.figure === "front" ? "back" : "front"].current;
    if (other) other.visible = f < 0.5;
    if (g) g.visible = true;
    // tira: se pega (0,6 s) y luego se calienta hasta READY (2,4 s)
    const u = stripMat.uniforms;
    const s2 = since - 0.9;
    u.uReveal.value = reduce ? 1 : THREE.MathUtils.clamp(s2 / 0.6, 0, 1);
    u.uHeat.value = reduce ? 1 : THREE.MathUtils.clamp((s2 - 0.8) / 2.4, 0, 1);
    u.uTime.value = t;
    heatOut.current = u.uHeat.value;
  });

  if (!geo || !placed || !stripMat) return null;
  return (
    <>
      {(["front", "back"] as const).map((f) => (
        <group key={f} ref={figs[f]} position={[FIG_X[f], 0, 0]}>
          <mesh geometry={geo} material={mat} />
          {placed[zone].figure === f && <mesh geometry={placed[zone].geo} material={stripMat} />}
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -8.25, 0]}>
        <circleGeometry args={[14, 48]} />
        <meshBasicMaterial transparent opacity={0.5} toneMapped={false} map={floor()} depthWrite={false} />
      </mesh>
    </>
  );
}

let floorTex: THREE.Texture | null = null;
const floor = () => (floorTex ??= floorTexture());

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

export default function BodyViewer({ zone }: { zone: ZoneId }) {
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
        <Rig zone={zone} drag={drag} visible={visible} />
      </Canvas>
    </div>
  );
}
