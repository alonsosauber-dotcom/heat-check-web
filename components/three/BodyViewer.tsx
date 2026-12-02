"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { heatOut } from "./heatOut";
import { isLowPower } from "@/lib/device";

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

// Deportista: malla de MakeHuman (CC0) ya posada, con pelo, cejas, ojos, zapatillas y ropa (ver README)
type Athlete = { body: THREE.BufferGeometry; parts: { name: string; geo: THREE.BufferGeometry }[] };
let athletePromise: Promise<Athlete> | null = null;
const ARR = { Float32Array, Int8Array, Uint16Array, Uint32Array } as const;
function loadAthlete() {
  athletePromise ??= fetch("/models/athlete.bin").then((r) => r.arrayBuffer()).then((buf) => {
    const len = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as {
      name: string; nv: number; ni: number; pos: [number, keyof typeof ARR]; nrm: [number, keyof typeof ARR]; uv: [number, keyof typeof ARR]; idx: [number, keyof typeof ARR]; ext?: [number, keyof typeof ARR];
    }[];
    const base = 4 + len;
    const parts = head.map((m) => {
      const view = (e: [number, keyof typeof ARR], n: number) => new ARR[e[1]](buf.slice(base + e[0], base + e[0] + n * ARR[e[1]].BYTES_PER_ELEMENT));
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(view(m.pos, m.nv * 3), 3));
      g.setAttribute("normal", new THREE.BufferAttribute(view(m.nrm, m.nv * 3), 3, true));
      g.setAttribute("uv", new THREE.BufferAttribute(view(m.uv, m.nv * 2), 2));
      g.setIndex(new THREE.BufferAttribute(view(m.idx, m.ni), 1));
      // ropa: altura y peso de brazo en reposo, para recortar dobladillos limpios en el shader
      if (m.ext) g.setAttribute("rest", new THREE.BufferAttribute(view(m.ext, m.nv * 3), 3));
      g.computeBoundingSphere();
      return { name: m.name, geo: g };
    });
    return { body: parts.find((p) => p.name === "body")!.geo, parts };
  });
  return athletePromise;
}

function useMaterials() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const tl = new THREE.TextureLoader();
    const tex = (f: string) => { const t = tl.load(`/models/${f}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const fabric = (color: string, cut: string) => {
      const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.78, sheen: 1, sheenColor: new THREE.Color("#5a5a64"), sheenRoughness: 0.45, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 rest; varying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (${cut}) discard;`);
      };
      m.customProgramCacheKey = () => cut;
      return m;
    };
    return {
      body: new THREE.MeshPhysicalMaterial({ map: tex(isLowPower() ? "skin-1k.webp" : "skin.webp"), roughness: 0.52, sheen: 0.35, sheenColor: new THREE.Color("#ff8a6a"), sheenRoughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.45, envMapIntensity: 0.95 }),
      shorts: fabric("#121215", "vRest.x < -0.05 || vRest.x > 2.3"),
      top: fabric("#1d1d22", "vRest.x < 2.05 || vRest.x > (vRest.z > 0.3 ? 5.95 : 6.4) || vRest.y > 0.22"),
      hair: new THREE.MeshStandardMaterial({ map: tex(isLowPower() ? "hair-512.webp" : "hair.webp"), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.62, color: "#8a7a70" }),
      brows: new THREE.MeshStandardMaterial({ map: tex("brows.webp"), transparent: true, alphaTest: 0.2, depthWrite: false, roughness: 0.8, color: "#6a5a50" }),
      eyes: new THREE.MeshPhysicalMaterial({ map: tex("eye.webp"), roughness: 0.08, clearcoat: 1 }),
      shoes: new THREE.MeshStandardMaterial({ map: tex("shoes.webp"), roughness: 0.6 }),
    } as Record<string, THREE.Material>;
  }, []);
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
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const geo = athlete?.body ?? null;
  const mats = useMaterials();
  const figs = { front: useRef<THREE.Group>(null!), back: useRef<THREE.Group>(null!) };
  const { camera, size } = useThree();
  const reduce = useMemo(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const spin = useRef(0);
  const focus = useRef(0);
  const changedAt = useRef(-10);
  const tex = useMemo(() => (typeof document === "undefined" ? null : stripTexture()), []);
  const stripMat = useMemo(() => (tex ? makeStripMaterial(tex) : null), [tex]);
  const placed = useMemo(() => (geo ? placeAll(geo) : null), [geo]);

  useEffect(() => { loadAthlete().then(setAthlete); }, []);
  // Al cambiar de zona: la cámara se aleja un poco, vuelve a acercarse y la tira se pega y se calienta de nuevo
  useEffect(() => { changedAt.current = -1; drag.current = 0; heatOut.current = 0; focus.current = Math.min(focus.current, 0.35); }, [zone, drag, visible]);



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

  if (!geo || !athlete || !mats || !placed || !stripMat) return null;
  return (
    <>
      {(["front", "back"] as const).map((f) => (
        <group key={f} ref={figs[f]} position={[FIG_X[f], 0, 0]}>
          {athlete!.parts.map((pt) => <mesh key={pt.name} geometry={pt.geo} material={mats![pt.name]} renderOrder={pt.name === "brows" ? 2 : 0} />)}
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
      <Canvas frameloop={visible ? "always" : "never"} dpr={isLowPower() ? [1, 1.25] : [1, 1.75]} camera={{ position: [0, 0.4, 40], fov: 30 }} gl={{ antialias: true, alpha: true }}>
        <Environment resolution={isLowPower() ? 128 : 256} frames={1}>
          {/* luz de estudio neutra para la piel + contraluces de marca */}
          <Lightformer form="rect" intensity={2.6} color="#fff4ea" position={[-6, 6, 10]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={1.1} color="#f2f2ee" position={[7, 2, 9]} scale={[8, 12, 1]} />
          <Lightformer form="rect" intensity={1.4} color="#f2f2ee" position={[0, 12, 2]} scale={[12, 3, 1]} />
          <Lightformer form="rect" intensity={2.2} color="#FF5A1F" position={[-9, 3, -6]} scale={[3, 14, 1]} />
          <Lightformer form="rect" intensity={2.6} color="#E8112D" position={[9, 3, -5]} scale={[3, 14, 1]} />
          <Lightformer form="rect" intensity={0.5} color="#FFB01F" position={[0, -8, 6]} scale={[12, 2, 1]} />
        </Environment>
        <Rig zone={zone} drag={drag} visible={visible} />
      </Canvas>
    </div>
  );
}
