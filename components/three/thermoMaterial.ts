import * as THREE from "three";

// Máscara: READY en Anton (canal rojo) + muescas entre tramos (canal verde)
export function makeMask() {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 384;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#f00"; g.textBaseline = "middle"; g.textAlign = "center";
  g.font = "400 260px Anton, 'Anton Fallback', Impact, sans-serif";
  "READY".split("").forEach((l, i) => g.fillText(l, c.width * (0.16 + i * 0.17), c.height * 0.53));
  g.fillStyle = "#0f0";
  [1 / 3, 2 / 3].forEach((x) => { g.fillRect(c.width * x - 3, 0, 6, 48); g.fillRect(c.width * x - 3, c.height - 48, 6, 48); });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export function makeThermoMaterial(mask: THREE.Texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uHeat: { value: 0 }, uTime: { value: 0 }, uMask: { value: mask },
      uPointer: { value: new THREE.Vector2(-9, -9) }, uPointerHeat: { value: 0 },
      uCold: { value: new THREE.Color("#26262a") }, uColdLetter: { value: new THREE.Color("#3a3a40") },
      uOffset: { value: 0 },
      cA: { value: new THREE.Color("#FFB01F") }, cH: { value: new THREE.Color("#FF5A1F") },
      cR: { value: new THREE.Color("#E8112D") }, cIce: { value: new THREE.Color("#F2F2EE") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position,1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uHeat; uniform float uTime; uniform sampler2D uMask; uniform float uOffset;
      uniform vec2 uPointer; uniform float uPointerHeat;
      uniform vec3 uCold; uniform vec3 uColdLetter; uniform vec3 cA; uniform vec3 cH; uniform vec3 cR; uniform vec3 cIce;
      varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
      float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(6.4, 1.2);
        float d = rbox(p, vec2(3.2, 0.6), 0.24);
        if (d > 0.0) discard;
        float seg = floor(clamp(vUv.x,0.0,0.999) * 3.0);
        float n = fbm(vec2(vUv.x*7.0, vUv.y*3.0) + uTime*0.22 + uOffset);
        float ph = uPointerHeat * smoothstep(0.6, 0.0, distance(vUv*vec2(6.4,1.2), uPointer*vec2(6.4,1.2)));
        float th = (seg + 1.0) / 3.0 * 0.9;
        float local = uHeat + ph*0.4 + (n-0.5)*0.16;
        float lit = smoothstep(th - 0.22, th - 0.02, local);
        vec3 hot = seg < 0.5 ? cA : (seg < 1.5 ? cH : cR);
        vec3 col = mix(uCold + (n-0.5)*0.025, hot, lit);
        vec4 m = texture2D(uMask, vUv);
        col = mix(col, mix(uColdLetter, cIce, lit), m.r);
        col = mix(col, col*0.55, m.g*0.9);
        // brillo especular suave del film y fresnel para que no parezca plano
        float fres = pow(1.0 - max(dot(normalize(vN), normalize(vView)), 0.0), 3.0);
        col += fres * 0.07;
        float ready = smoothstep(0.9, 1.0, uHeat);
        col += cR * ready * 1.25 * step(1.5, seg) * (1.0 - m.r);
        
        float edge = smoothstep(0.0, -0.025, d);
        gl_FragColor = vec4(col, edge);
      }`,
  });
}

// Máscara de esquinas redondeadas para el resto de capas
export function makeRoundMask(inset = 0) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  const r = 38, i = inset;
  g.beginPath();
  g.roundRect(i, i, c.width - i * 2, c.height - i * 2, r);
  g.fill();
  return new THREE.CanvasTexture(c);
}

// Textura de tejido transpirable (relieve) y de puntos de adhesivo
export function makeWeave() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 128);
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 512; x += 4) {
    const v = ((x / 4 + y / 4) % 2 ? 150 : 100) + Math.random() * 20;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  return t;
}

export function makeDots() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  for (let y = 16; y < 192; y += 22) for (let x = 16 + ((y / 22) % 2) * 11; x < 1024; x += 22) {
    g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

// Curva la geometría como si estuviera pegada a un músculo
export function bend(geo: THREE.BufferGeometry, amount: number) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 3.2;
    pos.setZ(i, pos.getZ(i) - amount * x * x);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
