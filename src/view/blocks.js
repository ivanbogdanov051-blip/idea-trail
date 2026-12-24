// Draws the whole destructible map with a handful of instanced meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from './textures.js';
import { rng } from '../sim/util.js';
export const shared = { uTime: { value: 0 }, uSnow: { value: 1 } };

function bevelBox(jag) {
  const P = [], N = [], S = [], I = [], r = rng(4); const ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]; const jit = Array.from({ length: 8 }, () => [r.r(0.72, 1), r.r(0.72, 1), r.r(0.72, 1)]);
  for (const [a, b, c] of ax) for (const s of [-1, 1]) { const base = P.length / 3, st = [[-1, 1], [-1, 0], [1, 0], [1, 1]]; for (const [sv, ov] of st) for (const [su, ou] of st) { const d = [0, 0, 0], g = [0, 0, 0]; d[a] = s; d[b] = su * ou; d[c] = sv * ov; g[a] = s; g[b] = su; g[c] = sv; const L = Math.hypot(...d); P.push(d[0] / L, d[1] / L, d[2] / L); N.push(d[0] / L, d[1] / L, d[2] / L); const q = jag ? jit[(g[0] > 0 ? 1 : 0) + (g[1] > 0 ? 2 : 0) + (g[2] > 0 ? 4 : 0)] : [1, 1, 1]; S.push(g[0] * q[0], g[1] * q[1], g[2] * q[2]); } for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const i = base + v * 4 + u; s > 0 ? I.push(i, i + 1, i + 5, i, i + 5, i + 4) : I.push(i, i + 5, i + 1, i, i + 4, i + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I); return g;
}
export function paint(g, hex, f) { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = f ? f(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : 1; a.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const Cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z), Sp = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
function skirt(r, h, seg, y, droop) { // one ragged layer of a fir tree
  const g = new THREE.ConeGeometry(r, h, seg, 3, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x), k = d / r; const w = 1 + Math.sin(a * seg / 2) * 0.13 * k; p.setXYZ(i, x * w, p.getY(i) - k * k * droop * (1 + Math.cos(a * seg) * 0.4), z * w); } g.computeVertexNormals(); g.translate(0, y, 0); return g;
}
function star(n = 5, r = 0.5, q = 0.22, d = 0.16) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, k = i % 2 ? q : r; i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(Math.cos(a) * k, Math.sin(a) * k); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }
export const starGeo = star;
const GEO = {
  box: () => bevelBox(false), jag: () => bevelBox(true), cyl: () => Cy(0.5, 0.5, 1, 28), ball: () => Sp(0.5, 24), hex: () => Cy(0.5, 0.47, 1, 6), star: () => star(),
  crystal: () => mergeGeometries([[0, 0, 0.5, 1, 0, 0], [0.24, 0.05, 0.3, 0.7, 0.35, 0], [-0.22, 0.1, 0.32, 0.6, -0.35, 0.3], [0.05, -0.24, 0.28, 0.55, 0.1, -0.4]].map(([x, z, r, h, tz, tx]) => { const g = new THREE.CylinderGeometry(0.02, r * 0.55, h, 6, 1).toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return at(g, x, h / 2 - 0.5, z, tx, 0, -tz); })),
};
const SN = 0xeef5fc, PROP = {
  pine: () => { const L = [paint(at(Cy(0.05, 0.08, 0.3, 7), 0, -0.36), 0x4a2f1e)]; [[0.5, 0.42, -0.1, 0.07], [0.41, 0.38, 0.09, 0.06], [0.31, 0.34, 0.26, 0.05], [0.19, 0.28, 0.4, 0.03]].forEach(([r, h, y, d], i) => L.push(paint(skirt(r, h, 11 + i, y, d), 0x1e4a34, (x, yy, z) => 0.55 + Math.hypot(x, z) / r * 0.75))); return L; },
  tier: () => [paint(skirt(0.5, 1, 22, 0, 0.12), 0x1d5238, (x, y, z) => 0.45 + Math.hypot(x, z) * 1.5)],
  lamp: () => [paint(at(Cy(0.9, 1.3, 0.1, 8), 0, -0.45), 0x23282e), paint(at(Cy(0.28, 0.36, 0.8, 8), 0, -0.05), 0x2b3138), paint(at(Cy(1, 0.7, 0.03, 8), 0, 0.35), 0x23282e), paint(at(Cy(0.1, 1.15, 0.07, 8), 0, 0.475), 0x23282e), paint(at(Cy(0.85, 0.6, 0.085, 8), 0, 0.4), 0xffc070, () => 9)],
  gift: () => [paint(Bx(0.96, 0.8, 0.96).translate(0, -0.08, 0), 0xffffff), paint(at(Bx(1, 0.16, 1), 0, 0.36), 0xffffff, () => 0.86), paint(Bx(1.02, 0.9, 0.16).translate(0, 0, 0), 0xfff2cf, () => 1.2), paint(Bx(0.16, 0.9, 1.02), 0xfff2cf, () => 1.2), paint(at(new THREE.TorusGeometry(0.13, 0.045, 6, 12), 0.13, 0.52, 0, 0, 0.5), 0xfff2cf, () => 1.2), paint(at(new THREE.TorusGeometry(0.13, 0.045, 6, 12), -0.13, 0.52, 0, 0, -0.5), 0xfff2cf, () => 1.2)],
  snowman: () => [paint(at(Sp(0.5, 16), 0, -0.3).scale(1, 0.62, 1).translate(0, -0.06, 0), SN), paint(at(Sp(0.36, 14).scale(1, 0.55, 1), 0, 0.03), SN), paint(at(Sp(0.27, 14).scale(1, 0.55, 1), 0, 0.27), SN), paint(at(new THREE.ConeGeometry(0.05, 0.32, 7), 0, 0.27, 0.36, Math.PI / 2), 0xf07a22), ...[-0.1, 0.1].map((x) => paint(at(Sp(0.035, 6), x, 0.31, 0.24), 0x14161a)), ...[0, 0.07].map((y) => paint(at(Sp(0.04, 6), 0, y, 0.36), 0x14161a)), paint(at(Cy(0.34, 0.34, 0.025, 12), 0, 0.39), 0x22252b), paint(at(Cy(0.21, 0.22, 0.14, 12), 0, 0.46), 0x22252b), paint(at(new THREE.TorusGeometry(0.28, 0.06, 6, 14).scale(1, 1, 0.8), 0, 0.17, 0, Math.PI / 2), 0xc8372d), paint(at(Cy(0.015, 0.02, 0.55, 5), 0.52, 0.12, 0, 0, 0, -1.1), 0x4a2f1e), paint(at(Cy(0.015, 0.02, 0.55, 5), -0.52, 0.12, 0, 0, 0, 1.1), 0x4a2f1e)],
  barrel: () => { const p = [[0.4, -0.5], [0.46, -0.3], [0.5, 0], [0.46, 0.3], [0.4, 0.5], [0.34, 0.5], [0.33, 0.44], [0, 0.44]].map((q) => new THREE.Vector2(...q)); return [paint(new THREE.LatheGeometry(p, 16), 0x7a4f2c, (x, y, z) => 0.8 + 0.25 * Math.sin(Math.atan2(z, x) * 16)), ...[-0.3, 0.3].map((y) => paint(at(new THREE.TorusGeometry(0.47, 0.025, 5, 20).scale(1, 1, 2), 0, y, 0, Math.PI / 2), 0x33383f)), paint(at(Cy(0.4, 0.4, 0.02, 14), 0, -0.49), 0x3a2517)]; },
  clock: () => [paint(at(Cy(0.5, 0.5, 0.8, 32), 0, 0, 0, Math.PI / 2), 0x8a5b1e), paint(at(Cy(0.43, 0.43, 0.84, 32), 0, 0, 0, Math.PI / 2), 0xfff1cc, () => 2.4), ...Array.from({ length: 12 }, (_, i) => paint(Bx(0.025, i % 3 ? 0.06 : 0.1, 0.88).translate(0, 0.36, 0).rotateZ(i * Math.PI / 6), 0x20222a)), paint(Bx(0.035, 0.27, 0.9).translate(0, 0.12, 0).rotateZ(0.12), 0x20222a), paint(Bx(0.025, 0.36, 0.92).translate(0, 0.15, 0).rotateZ(-0.03), 0xb3261e)],
  flag: () => { const f = new THREE.PlaneGeometry(6, 0.26, 12, 3).translate(3.1, 0.34, 0), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.4) * 0.45 * p.getX(i) / 6); f.computeVertexNormals(); const b = f.clone(); b.index.array.reverse(); b.computeVertexNormals(); return [paint(Cy(0.25, 0.3, 1, 8), 0x5a3c26, () => 0.9), paint(at(Sp(0.5, 8).scale(1, 0.06, 1), 0, 0.5), 0xffc83a), paint(f, 0xffffff), paint(b, 0xffffff)]; },
};
const VS = `attribute vec3 iSize; attribute vec4 iInfo; attribute vec3 iTint; varying vec3 vLP; varying vec3 vLN; varying vec4 vInfo; varying vec3 vTint; varying vec3 vAX; varying vec3 vAY; varying vec3 vAZ; varying float vWY; varying vec3 vWP2; uniform float uTime;
#ifdef BOXY
attribute vec3 aS;
#endif
`;
const SHAPE = `
#ifdef BOXY
 vec3 hs = iSize * 0.5; float rd = min(BEVEL, min(hs.x, min(hs.y, hs.z)) * 0.6); vec3 transformed = aS * (hs - rd) + position * rd;
#else
 vec3 transformed = position * iSize;
#endif
`;
const FS = `varying vec3 vLP; varying vec3 vLN; varying vec4 vInfo; varying vec3 vTint; varying vec3 vAX; varying vec3 vAY; varying vec3 vAZ; varying float vWY; varying vec3 vWP2; uniform float uTime; uniform sampler2D tNR; uniform sampler2D tSnow; uniform float uSnow;
vec2 gUV; vec3 gT; vec3 gB; float gSnow; vec4 gNR; float gCrack;
float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float hh3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
float cells(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 o=vec2(float(x),float(y)); vec2 r=o+vec2(hh(i+o),hh(i+o+7.3))-f; float d=dot(r,r); if(d<a){b=a;a=d;} else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
`;
const mats = new Map();
export function blockMaterial(kind, boxy, bevel = 0.055, q = 256) {
  const key = kind + boxy + bevel; if (mats.has(key)) return mats.get(key);
  const prop = kind === 'prop', s = prop ? null : surface(kind, q), sn = surface('snow', q); const ice = kind === 'ice' || kind === 'glass';
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: kind === 'metal' ? 0.75 : kind === 'gold' ? 0.95 : 0, vertexColors: prop, envMapIntensity: ice ? 1.5 : 1 }); if (kind === 'glass') { m.transparent = true; m.opacity = 0.72; }
  m.defines = { ...(boxy ? { BOXY: 1 } : {}), BEVEL: bevel.toFixed(3), ...(ice ? { ICE: 1 } : {}), ...(prop ? { PROP: 1 } : {}), ...(kind === 'snow' ? { SNOWY: 1 } : {}) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime; sh.uniforms.uSnow = shared.uSnow; sh.uniforms.tNR = { value: prop ? sn.nr : s.nr }; sh.uniforms.tSnow = { value: sn.map }; sh.uniforms.tMap = { value: prop ? sn.map : s.map };
    sh.vertexShader = VS + sh.vertexShader.replace('#include <beginnormal_vertex>', boxy ? 'vec3 objectNormal = position;' : 'vec3 objectNormal = normalize(normal / iSize);').replace('#include <begin_vertex>', SHAPE + ' vLP = transformed; vLN = objectNormal; vInfo = iInfo; vTint = iTint; mat3 iMt = mat3(instanceMatrix); vAX = normalMatrix * iMt[0]; vAY = normalMatrix * iMt[1]; vAZ = normalMatrix * iMt[2]; vWY = (im * objectNormal).y; vWP2 = (instanceMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'uniform sampler2D tMap;\n' + FS + sh.fragmentShader.replace('#include <map_fragment>', `
 vec3 an = abs(vLN); vec3 sg = sign(vLN); vec3 off = vec3(hh(vInfo.zz), hh(vInfo.zz+3.1), 0.) * 7.;
 if (an.y > an.x && an.y > an.z) { gUV = vLP.xz * 0.5 + off.xy; gT = vec3(1,0,0); gB = vec3(0,0,1); } else if (an.x > an.z) { gUV = vLP.zy * 0.5 + off.yx; gT = vec3(0,0,1); gB = vec3(0,1,0); } else { gUV = vLP.xy * 0.5 + off.xy; gT = vec3(1,0,0); gB = vec3(0,1,0); }
 gNR = texture2D(tNR, gUV);
#ifdef PROP
 diffuseColor.rgb *= vTint * (0.82 + 0.3 * texture2D(tMap, gUV * 1.5).b); float lum = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
#else
 vec4 tx = texture2D(tMap, gUV); vec3 al = tx.rgb;
 #ifdef ICE
  vec3 Vl = normalize(vec3(dot(vViewPosition, vAX), dot(vViewPosition, vAY), dot(vViewPosition, vAZ))); vec2 pv = vec2(dot(Vl, gT), dot(Vl, gB)) / max(0.25, abs(dot(Vl, vLN)));
  float dp = texture2D(tMap, gUV * 0.6 - pv * 0.10 + 0.31).a * 0.75 + texture2D(tMap, gUV * 0.37 - pv * 0.2 + 0.7).a * 0.5; al = mix(al * vec3(0.62,0.82,0.95), vec3(0.86,0.96,1.0), dp * 0.55);
 #endif
 diffuseColor.rgb *= al * vTint;
#endif
 vec3 wpn = vWP2; gSnow = 0.;
#ifndef SNOWY
 { float nz = texture2D(tSnow, wpn.xz * 0.23).g; float amt = vInfo.y; gSnow = smoothstep(0.62, 0.86, vWY + (nz - 0.9) * 1.1 - (1. - amt) * 1.4) * uSnow; diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tSnow, wpn.xz * 0.5).rgb, gSnow); }
#endif
 gCrack = 0.; if (vInfo.x > 0.01) { float c1 = 1. - smoothstep(0.0, 0.05 + vInfo.x * 0.05, cells(gUV * 2.2)); gCrack = c1 * smoothstep(0., 0.35, vInfo.x); diffuseColor.rgb *= 1. - gCrack * 0.75; }
`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${prop ? '0.72' : 'gNR.a'}; roughnessFactor = mix(roughnessFactor, 0.85, max(gSnow, gCrack));`).replace('#include <normal_fragment_maps>', `
 { vec2 t = (gNR.xy * 2. - 1.) * ${prop ? '0.25' : ice ? '0.35' : '0.9'}; vec3 nl = normalize(vLN + gT * t.x + gB * t.y); normal = normalize(vAX * nl.x + vAY * nl.y + vAZ * nl.z); }`).replace('#include <emissivemap_fragment>', `
#ifdef ICE
 { float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.); totalEmissiveRadiance += vec3(0.10,0.24,0.34) * (0.22 + fr * 0.9) * (1. - gSnow); }
#endif
#if defined(SNOWY)
 { vec3 g = floor(vWP2 * 46.); float h = hh3(g); float tw = pow(max(0., sin(h * 90. + dot(normalize(vViewPosition), vec3(37., 51., 23.)) * 5.)), 60.); totalEmissiveRadiance += vec3(0.9,0.95,1.) * step(0.985, h) * tw * 1.6; }
#endif
#ifdef PROP
 if (lum > 1.6) totalEmissiveRadiance += diffuseColor.rgb * 0.42;
#endif
 if (vInfo.w > 1.5) { vec2 g = vec2(atan(vLP.z, vLP.x) * 6., vLP.y * 2.2); vec2 c = floor(g); float h = hh(c); vec2 f = fract(g) - 0.5 - (vec2(h, hh(c + 3.)) - 0.5) * 0.4; float b = smoothstep(0.17, 0.02, length(f * vec2(1., 1.1))) * step(0.25, h); float bl = 0.55 + 0.45 * sin(uTime * (1. + h * 2.) + h * 40.); vec3 lc = h < 0.45 ? vec3(1.,0.2,0.12) : h < 0.65 ? vec3(1.,0.72,0.2) : h < 0.85 ? vec3(0.25,0.8,1.) : vec3(0.3,1.,0.4); totalEmissiveRadiance += lc * b * bl * 4.5; }
 else if (vInfo.w > 0.5 && an.y < 0.5) { vec2 g = vec2(an.x > an.z ? vLP.z : vLP.x, vLP.y) * vec2(0.62, 0.55) + 0.5; vec2 c = floor(g), f = fract(g); float h = hh(c + vInfo.z * 13. + sg.xz * 5.); float wn = step(0.24, f.x) * step(f.x, 0.76) * step(0.2, f.y) * step(f.y, 0.82); float br = step(0.47, f.x) * step(f.x, 0.53) + step(0.48, f.y) * step(f.y, 0.53); vec3 wl = mix(vec3(1.,0.62,0.26), vec3(1.,0.8,0.5), h); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04,0.05,0.07), wn); totalEmissiveRadiance += wl * wn * (1. - min(1., br)) * (h > 0.42 ? 1.7 : 0.03); }
 totalEmissiveRadiance += vec3(0.35,0.75,1.) * max(0., vInfo.x < -0.001 ? -vInfo.x : 0.) * (0.6 + 1.6 * pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.));`);
  };
  const pk = [prop, ice, kind === 'snow', boxy, bevel].join(); m.customProgramCacheKey = () => pk; mats.set(key, m); return m;
}
function depthMat(boxy, bevel) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = { ...(boxy ? { BOXY: 1 } : {}), BEVEL: bevel.toFixed(3) }; m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 iSize;\n#ifdef BOXY\nattribute vec3 aS;\n#endif\n' + s.vertexShader.replace('#include <begin_vertex>', SHAPE); }; m.customProgramCacheKey = () => 'd' + boxy + bevel; return m; }
const geoCache = new Map();
const geoOf = (k) => { if (!geoCache.has(k)) { let g = PROP[k] ? mergeGeometries(PROP[k]()) : GEO[k](); if (!g.attributes.aS && g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv) g.deleteAttribute('uv'); geoCache.set(k, g); } return geoCache.get(k); };
const M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), Z0 = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();

export class Pool {
  constructor(scene, geo, mat, cap, { bevel = 0.055, shadow = true, q } = {}) {
    const boxy = geo === 'box' || geo === 'jag', g = geoOf(geo).clone(); this.n = 0; this.cap = cap;
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); this.info = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    g.setAttribute('iSize', this.size); g.setAttribute('iInfo', this.info); g.setAttribute('iTint', this.tint);
    const mesh = this.mesh = new THREE.InstancedMesh(g, blockMaterial(PROP[geo] ? 'prop' : mat, boxy, bevel, q), cap); mesh.customDepthMaterial = depthMat(boxy, bevel); mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.count = 0; scene.add(mesh);
  }
  add(s, tint, info) { const i = this.n++; this.mesh.count = this.n; this.size.setXYZ(i, s.x, s.y, s.z); if (tint !== undefined && tint !== null) { C.set(tint); this.tint.setXYZ(i, C.r, C.g, C.b); } this.info.setXYZW(i, ...info); return i; }
  mat(i, m) { this.mesh.setMatrixAt(i, m); this.mesh.instanceMatrix.needsUpdate = true; }
  free() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); this.mesh.customDepthMaterial.dispose(); }
}
export class BlockView {
  constructor(scene, w, q) {
    this.w = w; this.pools = new Map(); this.scene = scene; this.glow = new Map(); this.q = q; const cnt = {}, key = (g, m) => g + '|' + (PROP[g] ? 'prop' : m); const inc = (k) => (cnt[k] = (cnt[k] || 0) + 1);
    for (const b of w.blocks) { inc(key(b.geo, b.mat)); if (b.cap) inc('cap|snow'); } for (const m of w.movers) for (const p of m.parts) inc(key(p.geo || 'box', p.mat || m.mat));
    for (const k in cnt) { const [g, m] = k.split('|'); this.pools.set(k, new Pool(scene, g === 'cap' ? 'box' : g, m, cnt[k], { bevel: g === 'cap' ? 0.11 : m === 'snow' ? 0.13 : m === 'ice' ? 0.08 : 0.05, q })); }
    this.big = w.map.big ? [72, 86, 100][q <= 256 ? 0 : 2] : 0; this.at = null; for (const b of w.blocks) { const P = this.pools.get(key(b.geo, b.mat)); b.vp = P; if (this.big) { b.vi = -1; b.cp = b.cap ? this.pools.get('cap|snow') : null; b.vs = null; continue; } const snowy = b.cap || ['pine', 'tier', 'snowman'].includes(b.geo) ? 1 : b.mat === 'rock' ? 0.9 : b.mat === 'roof' || b.mat === 'stone' ? 0.62 : b.mat === 'plank' || b.mat === 'brick' ? 0.35 : 0.1; const wob = b.geo === 'box' && b.role !== 'boost' ? 0.985 : 1; b.vi = P.add(b.s.clone().multiplyScalar(wob), b.tint ?? this.vary(b), [0, snowy, (b.id * 0.137) % 1, b.tag === 'windows' ? 1 : b.tag === 'lights' ? 2 : 0]); if (b.cap) { const c = this.pools.get('cap|snow'); b.ci = c.add(new THREE.Vector3(b.s.x + 0.14, 0.24, b.s.z + 0.14), null, [0, 1, (b.id * 0.31) % 1, 0]); b.cp = c; } this.put(b); }
    this.mv = []; for (const m of w.movers) for (const p of m.parts) { const P = this.pools.get(key(p.geo || 'box', p.mat || m.mat)); this.mv.push([m, p, P, P.add(new THREE.Vector3(...p.s), null, [0, 0.2, 0.5, 0]), new THREE.Vector3(...p.o), p.q ? new THREE.Quaternion(...p.q) : new THREE.Quaternion()]); }
    this.deb = new Map(); if (w.maxDebris) for (const k of new Set(w.blocks.filter((b) => b.hp < 1e8).map((b) => b.mat))) this.rubble(k); // built now, or the first broken wall would stall the picture while its look is prepared
    this.v = new THREE.Vector3(); this.qq = new THREE.Quaternion(); this.s = new THREE.Vector3();
  }
  /** Big maps: fill the pools with what lies around the camera. Runs again after moving a few metres. */
  gather(c) {
    this.at = { x: c.x, z: c.z }; const R = this.big; for (const P of this.pools.values()) P.n = 0;
    for (const b of this.w.blocks) { const dx = Math.max(0, Math.abs(b.p.x - c.x) - b.e.x), dz = Math.max(0, Math.abs(b.p.z - c.z) - b.e.z); if (dx * dx + dz * dz > R * R) { b.vi = -1; continue; }
      if (!b.vs) { const snowy = b.cap || ['pine', 'tier', 'snowman'].includes(b.geo) ? 1 : b.mat === 'rock' ? 0.9 : b.mat === 'roof' || b.mat === 'stone' ? 0.62 : b.mat === 'plank' || b.mat === 'brick' ? 0.35 : 0.1; b.vs = b.s.clone().multiplyScalar(b.geo === 'box' && b.role !== 'boost' ? 0.985 : 1); b.vt = b.tint ?? this.vary(b); b.vn = [snowy, (b.id * 0.137) % 1, b.tag === 'windows' ? 1 : b.tag === 'lights' ? 2 : 0]; if (b.cap) b.cs = new THREE.Vector3(b.s.x + 0.14, 0.24, b.s.z + 0.14); }
      b.vi = b.vp.add(b.vs, b.vt === null ? 0xffffff : b.vt, [b.alive ? 1 - b.hp / b.max : 0, ...b.vn]); if (b.cp) b.ci = b.cp.add(b.cs, 0xffffff, [0, 1, (b.id * 0.31) % 1, 0]); this.put(b); }
    for (const x of this.mv) x[3] = x[2].add(this.v.set(...x[1].s), null, [0, 0.2, 0.5, 0]); for (const P of this.pools.values()) { P.mesh.count = P.n; P.size.needsUpdate = P.info.needsUpdate = P.tint.needsUpdate = P.mesh.instanceMatrix.needsUpdate = true; }
  }
  rubble(k) { const P = new Pool(this.scene, 'jag', k, this.w.maxDebris, { bevel: 0.03, shadow: this.q > 256, q: this.q }); P.tinted = 1; P.warm = 3; P.mesh.setMatrixAt(0, Z0); this.deb.set(k, P); return P; }
  vary(b) { const k = 0.9 + ((b.id * 7919) % 100) / 100 * 0.18; return b.mat === 'snow' ? null : new THREE.Color(k, k, k); }
  put(b, on = b.alive) { if (b.vi < 0) return; if (on) { M.compose(b.p, b.q, ONE); b.vp.mat(b.vi, M); if (b.cp) { const o = new THREE.Vector3(0, b.s.y / 2 + 0.07, 0).applyQuaternion(b.q).add(b.p); M.compose(o, b.q, ONE); b.cp.mat(b.ci, M); } } else { b.vp.mat(b.vi, Z0); if (b.cp) b.cp.mat(b.ci, Z0); } }
  crack(b, k) { if (b.vi < 0) return; b.vp.info.setX(b.vi, 1 - k); b.vp.info.needsUpdate = true; }
  /** Black from the fire: k from 0 (as new) to 1. */
  char(b, k) { b.chr = k; if (b.vi < 0) return; const s = 1 - 0.84 * k; C.set(b.vt === null || b.vt === undefined ? 0xffffff : b.vt); b.vp.tint.setXYZ(b.vi, C.r * s, C.g * s, C.b * s); b.vp.tint.needsUpdate = true; }
  formed(b) { if (b.chr) this.char(b, 0); this.put(b); this.glow.set(b, 1); }
  update(dt, alpha, cam) {
    if (this.big && cam && (!this.at || Math.hypot(cam.x - this.at.x, cam.z - this.at.z) > 7)) this.gather(cam);
    for (const [b, k] of this.glow) { const n = k - dt * 1.6; if (b.vi < 0) { this.glow.delete(b); continue; } b.vp.info.setX(b.vi, n > 0 ? -n : 0); b.vp.info.needsUpdate = true; if (n <= 0) this.glow.delete(b); else this.glow.set(b, n); }
    for (const [m, , P, i, o, q] of this.mv) { this.qq.copy(m.rot).multiply(q); this.v.copy(o).applyQuaternion(m.rot).add(m.pos); M.compose(this.v, this.qq, ONE); P.mat(i, M); }
    for (const p of this.deb.values()) p.n = 0;
    for (const d of this.w.debris) { const k = d.b.mat; const P = this.deb.get(k) || this.rubble(k); const i = P.n++; const t = d.bd.translation(), q = d.bd.rotation(); M.compose(this.v.set(t.x, t.y, t.z), this.qq.set(q.x, q.y, q.z, q.w), ONE); P.mesh.setMatrixAt(i, M); P.size.setXYZ(i, d.sz[0], d.sz[1], d.sz[2]); P.info.setXYZW(i, d.home0 ? -0.8 : 0, 0.1, (i * 0.13) % 1, 0); C.set(d.b.geo === 'pine' || d.b.geo === 'tier' ? 0x2c6b48 : d.b.tint ?? 0xffffff); if (d.b.mat === 'green') C.setScalar(1); P.tint.setXYZ(i, C.r, C.g, C.b); }
    for (const p of this.deb.values()) { p.mesh.count = p.n || (p.warm-- > 0 ? 1 : 0); if (p.n) { p.mesh.instanceMatrix.needsUpdate = p.size.needsUpdate = p.info.needsUpdate = p.tint.needsUpdate = true; } }
  }
  free() { for (const p of [...this.pools.values(), ...this.deb.values()]) p.free(); }
}
