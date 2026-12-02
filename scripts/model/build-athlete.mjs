// Construye el deportista 3D a partir de assets CC0 de MakeHuman:
// malla base + objetivos (hombre joven musculado) + pose por esqueleto + pelo, cejas, ojos, zapatillas
// + ropa deportiva generada (pantalón corto y camiseta de tirantes) a partir de la propia piel.
import fs from 'fs';
import * as THREE from '/home/user/heat-check-web/node_modules/three/build/three.module.js';
const D = '/tmp/claude-0/dl/mh/', P = '/tmp/claude-0/dl/mh2/';
const OUT = process.argv[2];
const POSE = {"shoulder01.L":[["z",-8]],"shoulder01.R":[["z",8]],"upperarm01.L":[["z",-28],["x",-4]],"upperarm01.R":[["z",28],["x",-4]],"lowerarm01.L":[["x",-16]],"lowerarm01.R":[["x",-10]],"upperleg01.L":[["x",-7],["z",2]],"lowerleg01.L":[["x",12]],"neck01":[["y",8]],"spine03":[["z",1.5]]};
for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const a = f === 1 ? 8 : (j === 1 ? 18 : 26); POSE[`finger${f}-${j}.L`] = [["z", a * 0.6]]; POSE[`finger${f}-${j}.R`] = [["z", -a * 0.6]]; }

function parseObj(txt, groupFilter) {
  const v = [], vt = [], faces = []; let g = '';
  for (const l of txt.split('\n')) {
    if (l.startsWith('v ')) { const p = l.trim().split(/\s+/); v.push([+p[1], +p[2], +p[3]]); }
    else if (l.startsWith('vt ')) { const p = l.trim().split(/\s+/); vt.push([+p[1], +p[2]]); }
    else if (l.startsWith('g ')) g = l.slice(2).trim();
    else if (l.startsWith('f ')) {
      if (groupFilter && !groupFilter(g)) continue;
      faces.push({ g, c: l.trim().split(/\s+/).slice(1).map((s) => { const [a, b] = s.split('/'); return [+a - 1, b ? +b - 1 : -1]; }) });
    }
  }
  return { v, vt, faces };
}

// --- base + objetivos
const base = parseObj(fs.readFileSync(D + 'base.obj', 'utf8'));
const V = base.v.map((p) => p.slice());
const apply = (file, w) => { for (const l of fs.readFileSync(D + file, 'utf8').split('\n')) { if (!l || l[0] === '#') continue; const p = l.trim().split(/\s+/); if (p.length < 4) continue; const i = +p[0]; V[i][0] += w * +p[1]; V[i][1] += w * +p[2]; V[i][2] += w * +p[3]; } };
apply('caucasian-male-young.target', 1);
apply('universal-male-young-maxmuscle-averageweight.target', 0.8);
apply('universal-male-young-maxmuscle-minweight.target', 0.2);

// --- esqueleto y pesos
const sk = JSON.parse(fs.readFileSync(D + 'default.mhskel', 'utf8'));
const W = JSON.parse(fs.readFileSync(D + 'default_weights.mhw', 'utf8')).weights;
const vw = V.map(() => []); // por vértice: [bone, w]
for (const [bn, list] of Object.entries(W)) for (const [i, w] of list) vw[i].push([bn, w]);
const jpos = (n) => { const ids = sk.joints[n]; const c = new THREE.Vector3(); ids.forEach((i) => c.add(new THREE.Vector3(...V[i]))); return c.divideScalar(ids.length); };
const G = {};
const visit = (n) => { if (G[n]) return; const b = sk.bones[n]; if (b.parent) visit(b.parent);
  const h = jpos(b.head); const R = new THREE.Matrix4();
  for (const [ax, a] of POSE[n] || []) R.premultiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...{ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[ax]), a * Math.PI / 180));
  const L = new THREE.Matrix4().makeTranslation(h.x, h.y, h.z).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z));
  G[n] = b.parent ? G[b.parent].clone().multiply(L) : L; };
Object.keys(sk.bones).forEach(visit);
const skin = (pos, weights) => { if (!weights.length) return pos; const acc = [0, 0, 0]; let ws = 0; const t = new THREE.Vector3();
  for (const [bn, w] of weights) { t.set(...pos).applyMatrix4(G[bn]); acc[0] += t.x * w; acc[1] += t.y * w; acc[2] += t.z * w; ws += w; }
  return acc.map((x) => x / ws); };
const blendW = (ids, ws) => { const m = new Map(); ids.forEach((i, k) => vw[i].forEach(([b, w]) => m.set(b, (m.get(b) || 0) + w * ws[k]))); return [...m.entries()]; };
const VP = V.map((p, i) => skin(p, vw[i]));
const dominant = (i) => { let best = '', bw = -1; for (const [b, w] of vw[i]) if (w > bw) { bw = w; best = b; } return best; };

// --- proxies (.mhclo)
function loadProxy(name) {
  const clo = fs.readFileSync(P + name + '.mhclo', 'utf8').split('\n');
  const obj = parseObj(fs.readFileSync(P + name + '.obj', 'utf8'));
  const sc = {}; const refs = []; const del = new Set(); let mode = '';
  for (const raw of clo) {
    const l = raw.trim(); if (!l || l[0] === '#') continue;
    const p = l.split(/\s+/);
    if (/_scale$/.test(p[0])) { sc[p[0][0]] = [+p[1], +p[2], +p[3]]; continue; }
    if (p[0] === 'verts') { mode = 'verts'; continue; }
    if (p[0] === 'delete_verts') { mode = 'del'; continue; }
    if (mode === 'verts' && /^\d/.test(p[0])) { refs.push(p.length >= 9 ? { ids: [+p[0], +p[1], +p[2]], w: [+p[3], +p[4], +p[5]], d: [+p[6], +p[7], +p[8]] } : { ids: [+p[0]], w: [1], d: [0, 0, 0] }); continue; }
    if (mode === 'del') { for (let k = 0; k < p.length; k++) { if (p[k + 1] === '-') { for (let x = +p[k]; x <= +p[k + 2]; x++) del.add(x); k += 2; } else if (/^\d+$/.test(p[k])) del.add(+p[k]); } continue; }
  }
  const s = ['x', 'y', 'z'].map((a, k) => sc[a] ? Math.abs(V[sc[a][0]][k] - V[sc[a][1]][k]) / sc[a][2] : 1);
  const pos = refs.map((r) => { const q = [0, 0, 0]; r.ids.forEach((id, k) => { for (let j = 0; j < 3; j++) q[j] += V[id][j] * r.w[k]; }); for (let j = 0; j < 3; j++) q[j] += r.d[j] * s[j]; return skin(q, blendW(r.ids, r.w)); });
  return { pos, obj, del };
}

// --- utilidades de salida
const meshes = [];
function addMesh(name, srcPos, uvs, faces, extra = null) {
  // faces: [[ [vi, ti], ... ]]  -> vértices separados por (vi,ti), normales soldadas por vi
  const nrm = srcPos.map(() => new THREE.Vector3());
  const tri = [];
  for (const f of faces) for (let k = 1; k < f.length - 1; k++) tri.push([f[0], f[k], f[k + 1]]);
  for (const t of tri) { const [a, b, c] = t.map(([vi]) => new THREE.Vector3(...srcPos[vi])); const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)); t.forEach(([vi]) => nrm[vi].add(n)); }
  nrm.forEach((n) => n.normalize());
  const key = new Map(); const P_ = [], N_ = [], U_ = [], I_ = [], E_ = [];
  const vid = ([vi, ti]) => { const k = vi * 100000 + (ti + 1); if (!key.has(k)) { key.set(k, P_.length / 3); P_.push(...srcPos[vi]); const n = nrm[vi]; N_.push(n.x, n.y, n.z); const uv = ti >= 0 && uvs ? uvs[ti] : [0, 0]; U_.push(uv[0], uv[1]); if (extra) E_.push(...extra[vi]); } return key.get(k); };
  for (const t of tri) I_.push(...t.map(vid));
  meshes.push({ name, P: P_, N: N_, U: U_, I: I_, E: extra ? E_ : null });
  console.log(name, 'verts', P_.length / 3, 'tris', I_.length / 3);
}

// zapatillas: quitan los pies de la malla
const shoes = loadProxy('shoes06');
const hidden = shoes.del;
const bodyFaces = base.faces.filter((f) => f.g === 'body' && !f.c.some(([vi]) => hidden.has(vi)));
addMesh('body', VP, base.vt, bodyFaces.map((f) => f.c));

// ropa generada: caras de la piel desplazadas hacia fuera
const centroidY = (f) => f.c.reduce((s, [vi]) => s + V[vi][1], 0) / f.c.length;
const armBone = (b) => /arm|wrist|finger|metacarpal|clavicle|shoulder|hand/.test(b);
const faceBone = (f) => { const m = new Map(); f.c.forEach(([vi]) => vw[vi].forEach(([b, w]) => m.set(b, (m.get(b) || 0) + w))); let best = '', bw = -1; for (const [b, w] of m) if (w > bw) { bw = w; best = b; } return { best, m }; };
const armW = (i) => vw[i].filter(([b]) => armBone(b)).reduce((s, [, w]) => s + w, 0);
function garment(name, pick, offset) {
  const faces = base.faces.filter((f) => f.g === 'body' && !f.c.some(([vi]) => hidden.has(vi)) && pick(f));
  const used = new Set(faces.flatMap((f) => f.c.map(([vi]) => vi)));
  // normales de la piel posada para desplazar
  const n = VP.map(() => new THREE.Vector3());
  for (const f of base.faces) { if (f.g !== 'body') continue; const [a, b, c] = f.c.slice(0, 3).map(([vi]) => new THREE.Vector3(...VP[vi])); const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)); f.c.forEach(([vi]) => n[vi].add(fn)); }
  const pos = VP.map((p, i) => used.has(i) ? (() => { const d = n[i].normalize(); return [p[0] + d.x * offset, p[1] + d.y * offset, p[2] + d.z * offset]; })() : p);
  addMesh(name, pos, base.vt, faces.map((f) => f.c), V.map((p, i) => [p[1], armW(i), p[2]]));
}
garment('shorts', (f) => { const ys = f.c.map(([vi]) => V[vi][1]); const { best } = faceBone(f); return Math.max(...ys) > -0.2 && Math.min(...ys) < 2.45 && !armBone(best) && !/hand|wrist|finger/.test(best); }, 0.09);
garment('top', (f) => { const ys = f.c.map(([vi]) => V[vi][1]); const { best } = faceBone(f); const aw = Math.min(...f.c.map(([vi]) => armW(vi))); return Math.max(...ys) > 1.95 && Math.min(...ys) < 6.6 && aw < 0.5 && !/head|jaw|hand|wrist|finger|lowerarm/.test(best); }, 0.05);

for (const [nm, file] of [['hair', 'short02'], ['brows', 'eyebrow001'], ['eyes', 'eyes'], ['shoes', 'shoes06']]) {
  const px = file === 'shoes06' ? shoes : loadProxy(file);
  addMesh(nm, px.pos, px.obj.vt, px.obj.faces.map((f) => f.c));
}

// --- binario: [u32 len][json][datos alineados]
const parts = []; let off = 0; const header = [];
for (const m of meshes) {
  const e = { name: m.name, nv: m.P.length / 3, ni: m.I.length };
  const pos = Float32Array.from(m.P), nrm = Int8Array.from(m.N.map((x) => Math.round(x * 127))), uv = Float32Array.from(m.U), idx = (e.nv > 65535 ? Uint32Array : Uint16Array).from(m.I);
  const ext = m.E ? Float32Array.from(m.E) : null;
  for (const [k, arr] of [['pos', pos], ['nrm', nrm], ['uv', uv], ['idx', idx], ...(ext ? [['ext', ext]] : [])]) { const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } e[k] = [off, arr.constructor.name]; parts.push(Buffer.from(arr.buffer)); off += arr.byteLength; }
  header.push(e);
}
let js = Buffer.from(JSON.stringify(header)); const jp = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(jp, 32)]);
const len = Buffer.alloc(4); len.writeUInt32LE(js.length);
fs.writeFileSync(OUT, Buffer.concat([len, js, ...parts]));
console.log('written', OUT, fs.statSync(OUT).size);
