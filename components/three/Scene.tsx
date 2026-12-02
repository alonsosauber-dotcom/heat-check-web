"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { isLowPower } from "@/lib/device";
import { stage } from "@/lib/stage";
import Strip from "./Strip";

const damp = THREE.MathUtils.damp;

function Rig() {
  const root = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const { camera, size, scene, raycaster, invalidate } = useThree();
  const pointer = useRef({ x: 0, y: 0, inside: false });
  const drag = useRef({ active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0 });
  const reduce = useMemo(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const glowMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uWarm: { value: new THREE.Color("#FF5A1F") }, uRed: { value: new THREE.Color("#E8112D") }, uCold: { value: new THREE.Color("#2F6BFF") }, uHeat: { value: 0 }, uColdMix: { value: 0 }, uAmt: { value: 0.45 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform vec3 uWarm; uniform vec3 uRed; uniform vec3 uCold; uniform float uHeat; uniform float uColdMix; uniform float uAmt; varying vec2 vUv;
        void main(){ float d=length((vUv-0.5)*vec2(1.0,1.5)); float a=smoothstep(0.5,0.0,d); a*=a;
          vec3 warm=mix(uWarm*0.6,uRed,smoothstep(0.5,1.0,uHeat)); vec3 c=mix(warm,uCold,uColdMix);
          gl_FragColor=vec4(c, clamp(a*uAmt*(0.35+uHeat*0.9+uColdMix*0.6),0.0,1.0));} `,
    });
  }, []);

  useEffect(() => {
    const ndc = new THREE.Vector2();
    const hitThermo = (e: PointerEvent) => {
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const target = scene.getObjectByName("thermo");
      return target ? raycaster.intersectObject(target, false)[0] : undefined;
    };
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      const hit = hitThermo(e);
      const mat = (scene.getObjectByName("thermo") as THREE.Mesh | undefined)?.material as THREE.ShaderMaterial | undefined;
      if (hit?.uv && mat) { mat.uniforms.uPointer.value.copy(hit.uv); pointer.current.inside = true; }
      else pointer.current.inside = false;
      document.documentElement.dataset.overStrip = pointer.current.inside ? "1" : "0";
      if (drag.current.active) {
        drag.current.yaw += (e.clientX - drag.current.lastX) * 0.008;
        drag.current.pitch += (e.clientY - drag.current.lastY) * 0.006;
        drag.current.lastX = e.clientX; drag.current.lastY = e.clientY;
      }
      invalidate();
    };
    const down = (e: PointerEvent) => {
      if (!hitThermo(e)) return;
      const t = e.target as HTMLElement;
      if (t.closest("a,button,input,select,textarea,label")) return;
      drag.current.active = true; drag.current.lastX = e.clientX; drag.current.lastY = e.clientY;
      document.documentElement.dataset.dragging = "1";
    };
    const up = () => { drag.current.active = false; document.documentElement.dataset.dragging = "0"; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [camera, raycaster, scene, invalidate]);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const k = reduce ? 100 : 4;
    const mobile = size.width < 768;
    // móvil: la tira vive en la mitad de arriba y el texto debajo
    const s = mobile ? stage.scale * 0.5 * Math.min(1, size.width / 390) : stage.scale;
    const ty = mobile ? (Math.abs(stage.y) > 3 ? stage.y : 1.35 + stage.fan * 0.35) : stage.y;
    // al soltar, la tira vuelve sola a su sitio
    if (!drag.current.active) { drag.current.yaw = damp(drag.current.yaw, 0, 2.5, dt); drag.current.pitch = damp(drag.current.pitch, 0, 2.5, dt); }
    const px = reduce ? 0 : pointer.current.x * 0.12, py = reduce ? 0 : pointer.current.y * 0.08;
    g.position.x = damp(g.position.x, mobile ? 0 : stage.x, k, dt);
    g.position.y = damp(g.position.y, ty, k, dt);
    g.position.z = damp(g.position.z, stage.z, k, dt);
    g.rotation.x = damp(g.rotation.x, stage.rx + py + drag.current.pitch, k, dt);
    g.rotation.y = damp(g.rotation.y, stage.ry + px + drag.current.yaw, k, dt);
    g.rotation.z = damp(g.rotation.z, stage.rz, k, dt);
    g.scale.setScalar(damp(g.scale.x, s, k, dt));
    stage.pointerHeat = damp(stage.pointerHeat, pointer.current.inside || drag.current.active ? 1 : 0, 5, dt);
    if (!reduce) g.position.y += Math.sin(performance.now() / 1400) * 0.0015;

    glowMat.uniforms.uHeat.value = stage.heat;
    glowMat.uniforms.uColdMix.value = stage.cold;
    glowMat.uniforms.uAmt.value = stage.glow * 0.75;
    if (glow.current) { glow.current.position.x = g.position.x; glow.current.position.y = g.position.y - 0.4; glow.current.scale.setScalar(mobile ? 0.45 : 1); }
  });

  return (
    <>
      <mesh ref={glow} position={[0, 0, -3]} material={glowMat}>
        <planeGeometry args={[16, 9]} />
      </mesh>
      <group ref={root}>
        <Strip index={0} showLabels />
        <Strip index={1} />
        <Strip index={2} />
        <Strip index={3} />
      </group>
    </>
  );
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const low = isLowPower();
  const dprRef = useRef<[number, number]>(low ? [1, 1.5] : [1, 1.75]);
  return (
    <Canvas
      className="hc-canvas"
      dpr={dprRef.current}
      camera={{ position: [0, 0, 9], fov: 32 }}
      gl={{ antialias: !low, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => onReady?.()}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => { dprRef.current = [1, 1]; }} />
      <ambientLight intensity={0.25} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#FF5A1F" position={[-6, 0, 2]} scale={[2, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[6, 1, 1]} scale={[2, 5, 1]} />
      </Environment>
      <directionalLight position={[2, 4, 5]} intensity={1.4} />
      <Rig />
      {!low && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.92} luminanceSmoothing={0.1} intensity={1.1} radius={0.7} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
