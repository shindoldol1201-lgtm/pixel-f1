
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
window.__ok = true;

const PIXEL = 4;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4f0);
scene.fog = new THREE.Fog(0x9fd4f0, 180, 420);
const camera = new THREE.PerspectiveCamera(50, 1, 1, 900);

// ---------- Toon materials ----------
const steps = new Uint8Array([60, 130, 200, 255]); // 4-band cel shading
const gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
gradientMap.needsUpdate = true;
const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap });

const M = {
  black: toon(0x2c2c36),
  carbon: toon(0x1c1c24),
  tire: toon(0x26242c),
  rim: toon(0xc2c4d2),
  yellow: toon(0xfac81e),
  white: toon(0xf2f4fa),
  visor: toon(0x2a78d0),
  ground: toon(0xe6dcc2),
};

// ---------- Outline (inverted hull with smoothed normals) ----------
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thickness: { value: 0.022 }, color: { value: new THREE.Color(0x140e16) } },
  vertexShader: `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute vec3 outlineNormal;
    uniform float thickness;
    void main() {
      // keep the line about one screen pixel wide: thicker the further away the surface is
      vec4 base = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        base = instanceMatrix * base;
      #endif
      float dist = -(modelViewMatrix * base).z;
      vec3 p = position + normalize(outlineNormal) * max(thickness, dist * 0.0045);
      #ifdef USE_INSTANCING
        p = (instanceMatrix * vec4(p, 1.0)).xyz;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `
    #include <logdepthbuf_pars_fragment>
    uniform vec3 color;
    void main() {
      #include <logdepthbuf_fragment>
      gl_FragColor = vec4(color, 1.0);
    }`,
  side: THREE.BackSide,
});

function addOutlineNormals(geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const map = new Map();
  const key = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const v = map.get(k) || new THREE.Vector3();
    v.x += nor.getX(i); v.y += nor.getY(i); v.z += nor.getZ(i);
    map.set(k, v);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = map.get(key(i)).clone().normalize();
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  geo.setAttribute('outlineNormal', new THREE.BufferAttribute(out, 3));
}


// ---------- Teams: the 2026 grid, in team-inspired colour schemes (no logos) + body shape variations ----------
// Shape options (all optional; see DEFAULT_SHAPE)
//  nose:    len / tipW / tipH / drop      pods: 'standard' | 'zero' | 'downwash' | 'bathtub'
//  airbox:  'box' | 'round' | 'tri' | 'tall'   fin: 0 (none) .. 0.55
//  rear:    flap angle, endplate height, pylon 'single' | 'twin', beam wing on/off
const DEFAULT_SHAPE = {
  nose: { len: 1.9, tipW: 0.2, tipH: 0.16, drop: -0.12 },
  pods: 'standard', cover: 0.62, airbox: 'box', fin: 0.4,
  fwElems: 2, fwPlate: 0.28,
  rear: { flap: 0.35, plate: 0.8, pylon: 'single', beam: true, y: 1.05 },
};
const TEAMS = [
  { name: '페라리', sub: '이탈리안 레드 + 옐로 포인트', primary: 0xe0141e, secondary: 0xe0141e, accent: 0xfac81e, helmet: 0xfac81e,
    desc: '밸런스형 · 기본 사이드포드', shape: {} },
  { name: '메르세데스', sub: '실버 + 블랙 + 틸', primary: 0xc4c8d0, secondary: 0x1c1c24, accent: 0x00d2be, helmet: 0xf2f4fa,
    desc: '롱 노즈 · 제로 포드 · 원형 흡입구 · 저항 적은 리어윙',
    shape: { nose: { len: 2.1, tipW: 0.14, tipH: 0.12, drop: -0.15 }, pods: 'zero', cover: 0.54, airbox: 'round', fin: 0.25,
             rear: { flap: 0.15, plate: 0.95, y: 1.0 } } },
  { name: '레드불', sub: '미드나잇 네이비 + 레드 + 옐로', primary: 0x1e2a5a, secondary: 0xd8102a, accent: 0xfac81e, helmet: 0x1e2a5a,
    desc: '숏 와이드 노즈 · 다운워시 포드 · 삼각 흡입구 · 트윈 파일론',
    shape: { nose: { len: 1.75, tipW: 0.32, tipH: 0.2, drop: -0.08 }, pods: 'downwash', airbox: 'tri',
             rear: { flap: 0.5, pylon: 'twin' } } },
  { name: '맥라렌', sub: '파파야 오렌지 + 블랙 + 스카이', primary: 0xff7a00, secondary: 0x1c1c24, accent: 0x47c7fc, helmet: 0xff7a00,
    desc: '롱 노즈 · 3단 프론트윙 · 키 큰 흡입구 · 대형 핀',
    shape: { nose: { len: 2.05, tipW: 0.18, tipH: 0.14, drop: -0.14 }, airbox: 'tall', fin: 0.55, fwElems: 3, fwPlate: 0.34 } },
  { name: '애스턴 마틴', sub: '브리티시 그린 + 라임', primary: 0x00594f, secondary: 0x00594f, accent: 0xcedc00, helmet: 0xcedc00,
    desc: '배스텁 포드 · 와이드 엔진커버 · 트윈 파일론',
    shape: { nose: { len: 1.8, tipW: 0.26, tipH: 0.18, drop: -0.1 }, pods: 'bathtub', cover: 0.72,
             rear: { pylon: 'twin', plate: 0.7 } } },
  { name: '알핀', sub: '블루 + 핑크', primary: 0x0a6fd8, secondary: 0xff87bc, accent: 0xff87bc, helmet: 0x0a6fd8,
    desc: '하이 노즈 · 슬림 포드 · 핀 없음 · 빔윙 없음',
    shape: { nose: { len: 1.95, tipW: 0.22, tipH: 0.22, drop: 0.0 }, pods: 'zero', airbox: 'tri', fin: 0,
             rear: { beam: false, flap: 0.4 } } },
  { name: '윌리엄스', sub: '딥 블루 + 시안 + 화이트', primary: 0x0a2a6e, secondary: 0x1868db, accent: 0x4cc9f0, helmet: 0xf2f4fa,
    desc: '롱 슬림 노즈 · 원형 흡입구 · 숏 엔드플레이트',
    shape: { nose: { len: 2.1, tipW: 0.16, tipH: 0.13, drop: -0.13 }, airbox: 'round',
             rear: { flap: 0.2, plate: 0.65, y: 0.98 } } },
  { name: '레이싱 불스', sub: '화이트 + 로열 블루 + 레드', primary: 0xf2f4fa, secondary: 0x1534cc, accent: 0xd8102a, helmet: 0x1534cc,
    desc: '다운워시 포드 · 3단 프론트윙 · 대형 핀 · 하이 다운포스',
    shape: { pods: 'downwash', fin: 0.55, fwElems: 3, rear: { flap: 0.55 } } },
  { name: '아우디', sub: '티타늄 그레이 + 블랙 + 레드', primary: 0x9ea2ab, secondary: 0x1c1c24, accent: 0xd8102a, helmet: 0xd8102a,
    desc: '숏 와이드 노즈 · 배스텁 포드 · 삼각 흡입구 · 트윈 파일론',
    shape: { nose: { len: 1.75, tipW: 0.3, tipH: 0.2, drop: -0.08 }, pods: 'bathtub', airbox: 'tri', fin: 0.25,
             rear: { pylon: 'twin' } } },
  { name: '하스', sub: '화이트 + 블랙 + 레드', primary: 0xf2f4fa, secondary: 0x1c1c24, accent: 0xd8102a, helmet: 0x1c1c24,
    desc: '슬림 포드 · 원형 흡입구 · 빔윙 없음',
    shape: { pods: 'zero', airbox: 'round', rear: { beam: false, flap: 0.5 }, fwPlate: 0.34 } },
  { name: '캐딜락', sub: '블랙 + 화이트 + 골드', primary: 0x23232c, secondary: 0xf2f4fa, accent: 0xd4a72c, helmet: 0xd4a72c,
    desc: '롱 노즈 · 다운워시 포드 · 대형 핀 · 톨 엔드플레이트',
    shape: { nose: { len: 2.05, tipW: 0.18, tipH: 0.14, drop: -0.14 }, pods: 'downwash', airbox: 'tri', fin: 0.55,
             rear: { plate: 0.95, pylon: 'twin' } } },
];
const shapeOf = (t) => ({
  ...DEFAULT_SHAPE, ...t.shape,
  nose: { ...DEFAULT_SHAPE.nose, ...(t.shape.nose || {}) },
  rear: { ...DEFAULT_SHAPE.rear, ...(t.shape.rear || {}) },
});

const outlines = [];
let car;            // group currently being built (used as default parent)
let wheels;

function part(geo, mat, x = 0, y = 0, z = 0, parent = car) {
  geo.computeVertexNormals?.();
  addOutlineNormals(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const ol = new THREE.Mesh(geo, outlineMat);
  mesh.add(ol);
  outlines.push(ol);
  parent.add(mesh);
  return mesh;
}

// Box tapered along X: start face (x=-L/2) has w0/h0, end face (x=+L/2) has w1/h1; dy1 shifts end vertically
function taper(L, w0, h0, w1, h1, dy1 = 0) {
  const g = new THREE.BoxGeometry(L, 1, 1, 4, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getX(i) + L / 2) / L;
    const w = w0 + (w1 - w0) * t, h = h0 + (h1 - h0) * t;
    p.setY(i, p.getY(i) * h + dy1 * t);
    p.setZ(i, p.getZ(i) * w);
  }
  g.computeVertexNormals();
  return g;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Shark fin whose bottom edge follows the engine-cover top (cover: x -2.15..-0.15, centre y 0.62,
// height 0.24 at the rear growing to 0.62 at the front), so it never floats. Tall at the rear, low at the front.
function finGeo(finH) {
  const x0 = -1.95, x1 = -0.7, L = x1 - x0;
  const g = new THREE.BoxGeometry(L, 1, 0.03, 6, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (x0 + x1) / 2;
    const coverTop = 0.62 + (0.24 + 0.38 * (x + 2.15) / 2.0) / 2;
    const u = (x - x0) / L;                       // 0 at rear, 1 at front
    const h = finH + (0.06 - finH) * u;
    p.setY(i, p.getY(i) < 0 ? coverTop - 0.05 : coverTop + h);
  }
  g.translate((x0 + x1) / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}


function strut(a, b, r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B) + r; // overlap a little so joints have no gap
  const m = part(new THREE.CylinderGeometry(r, r, len, 8), M.carbon, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
const arm = (a, b) => strut(a, b, 0.02);

function wheel(x, z, r, w) {
  const g = new THREE.Group();
  g.position.set(x, r, z);
  car.add(g);
  const spin = new THREE.Group(); g.add(spin);
  const side = Math.sign(z);
  part(new THREE.CylinderGeometry(r, r, w, 24), M.tire, 0, 0, 0, spin).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 18), M.rim, 0, 0, 0, spin).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(r * 0.2, r * 0.2, w + 0.06, 8), M.carbon, 0, 0, 0, spin).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) part(box(r * 1.1, 0.05, 0.03), M.carbon, 0, 0, side * (w / 2 + 0.01), spin).rotation.z = (i / 5) * Math.PI;
  part(new THREE.TorusGeometry(r * 0.8, 0.018, 6, 32), M.yellow, 0, 0, side * (w / 2 + 0.005), spin); // soft-compound marking
  wheels.push(spin);
}

function buildCar(team) {
  car = new THREE.Group();
  wheels = [];
  const P = toon(team.primary), S = toon(team.secondary), A = toon(team.accent), Hm = toon(team.helmet);
  const sh = shapeOf(team);
  const N = sh.nose, R = sh.rear;
  const noseEnd = 0.95 + N.len;      // monocoque front is at x = 0.95
  const FA = noseEnd - 1.0;          // front axle follows nose length (wheelbase varies)

  // floor / plank
  part(box(FA + 2.75, 0.06, 1.5), M.carbon, (FA + 0.35 - 2.4) / 2, 0.16, 0); // spans rear (-2.4) to just past front axle
  // monocoque, nose
  part(box(1.4, 0.5, 0.78), P, 0.25, 0.44, 0);
  part(taper(N.len, 0.62, 0.46, N.tipW, N.tipH, N.drop), P, 0.95 + N.len / 2, 0.42, 0);

  // sidepods: [rear width, rear height, front width, front height, y]
  const POD = {
    standard: [0.85, 0.28, 1.55, 0.42, 0.39],
    zero:     [0.75, 0.24, 1.08, 0.34, 0.38],
    downwash: [0.70, 0.18, 1.50, 0.46, 0.42],
    bathtub:  [1.20, 0.36, 1.60, 0.46, 0.41],
  }[sh.pods];
  const [pw0, ph0, pw1, ph1, py] = POD;
  part(taper(1.9, pw0, ph0, pw1, ph1), P, -0.55, py, 0);
  const inletW = sh.pods === 'zero' ? 0.16 : 0.34, inletH = sh.pods === 'downwash' ? 0.3 : 0.24;
  for (const s of [-1, 1]) part(box(0.08, inletH, inletW), M.carbon, 0.42, py + 0.03, s * (pw1 / 2 - inletW / 2 - 0.04));
  // accent band: a thin plate slightly wider than the pod, so it shows as a stripe on both sides
  part(taper(1.9, pw0 + 0.03, 0.05, pw1 + 0.03, 0.05), A, -0.55, py - Math.min(ph0, ph1) * 0.25, 0);

  // engine cover
  part(taper(2.0, 0.24, 0.24, sh.cover, 0.62, 0.0), P, -1.15, 0.62, 0);
  // airbox variants
  if (sh.airbox === 'round') {
    part(new THREE.CylinderGeometry(0.19, 0.19, 0.44, 16), S, -0.5, 0.97, 0).rotation.z = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12), M.carbon, -0.27, 0.97, 0).rotation.z = Math.PI / 2;
  } else if (sh.airbox === 'tri') {
    part(taper(0.5, 0.12, 0.22, 0.36, 0.42, 0.06), S, -0.55, 0.93, 0);
    part(box(0.04, 0.24, 0.18), M.carbon, -0.29, 1.0, 0);
  } else if (sh.airbox === 'tall') {
    part(box(0.42, 0.46, 0.32), S, -0.5, 1.0, 0);
    part(box(0.04, 0.3, 0.2), M.carbon, -0.28, 1.05, 0);
  } else {
    part(box(0.42, 0.34, 0.36), S, -0.5, 0.95, 0);
    part(box(0.04, 0.2, 0.22), M.carbon, -0.28, 0.98, 0);
  }
  if (sh.fin > 0) part(finGeo(sh.fin), S, 0, 0, 0);
  part(taper(0.5, 1.2, 0.12, 1.3, 0.3, 0.06), M.carbon, -2.45, 0.24, 0);

  // cockpit + driver
  part(box(0.75, 0.04, 0.5), M.carbon, 0.25, 0.7, 0);
  const helmet = part(new THREE.SphereGeometry(0.19, 16, 12), Hm, 0.12, 0.84, 0);
  part(new THREE.SphereGeometry(0.192, 16, 8, -0.7, 1.4, 1.15, 0.45), M.visor, 0, 0, 0, helmet);
  // halo
  const HX = 0.1, HY = 1.12, HR = 0.34, HT = 0.035;
  part(new THREE.TorusGeometry(HR, HT, 8, 24, Math.PI), M.carbon, HX, HY, 0).rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  const pillar = strut([HX + HR, HY, 0], [0.78, 0.68, 0], HT);
  for (const s of [-1, 1]) strut([HX, HY, s * HR], [HX - 0.04, 0.68, s * HR], HT);

  // front wing (positioned from the nose tip)
  const FW = noseEnd - 0.1;
  part(box(0.55, 0.05, 2.0), S, FW, 0.14, 0);
  part(box(0.4, 0.04, 1.8), P, FW - 0.1, 0.22, 0).rotation.z = 0.25;
  part(box(0.3, 0.04, 1.6), M.carbon, FW - 0.2, 0.29, 0).rotation.z = 0.4;
  if (sh.fwElems >= 3) part(box(0.24, 0.04, 1.4), A, FW - 0.28, 0.36, 0).rotation.z = 0.55;
  for (const s of [-1, 1]) part(box(0.7, sh.fwPlate, 0.04), M.carbon, FW - 0.05, 0.1 + sh.fwPlate / 2, s * 1.0);
  for (const s of [-1, 1]) part(box(0.2, 0.18, 0.03), M.carbon, FW - 0.2, 0.22, s * 0.08);

  // rear wing
  const top = R.y + 0.17, pc = top - R.plate / 2;
  part(box(0.48, 0.06, 1.3), S, -2.6, R.y, 0);
  part(box(0.3, 0.05, 1.3), M.carbon, -2.5, R.y + 0.13, 0).rotation.z = R.flap;
  for (const s of [-1, 1]) {
    part(box(0.85, R.plate, 0.04), M.carbon, -2.55, pc, s * 0.67);
    part(box(0.6, 0.08, 0.02), A, -2.55, pc - 0.1, s * 0.7);
  }
  const pylonH = R.y - 0.42;
  if (R.pylon === 'twin') for (const s of [-1, 1]) part(box(0.08, pylonH, 0.04), M.carbon, -2.55, 0.42 + pylonH / 2, s * 0.16);
  else part(box(0.08, pylonH, 0.05), M.carbon, -2.55, 0.42 + pylonH / 2, 0);
  if (R.beam) part(box(0.42, 0.05, 1.1), P, -2.55, 0.55, 0);

  // wheels + suspension
  wheel(FA, 0.88, 0.34, 0.36);
  wheel(FA, -0.88, 0.34, 0.36);
  wheel(-1.75, 0.82, 0.38, 0.46);
  wheel(-1.75, -0.82, 0.38, 0.46);
  for (const s of [-1, 1]) {
    arm([1.3, 0.5, s * 0.25], [FA, 0.42, s * 0.7]);
    arm([1.3, 0.3, s * 0.3], [FA, 0.26, s * 0.7]);
    arm([-1.2, 0.5, s * 0.5], [-1.75, 0.46, s * 0.6]);
    arm([-1.2, 0.3, s * 0.55], [-1.75, 0.3, s * 0.6]);
  }
  car.userData.wheels = wheels;
  car.userData.helmet = helmet;   // hidden in the cockpit camera
  car.userData.pillar = pillar;   // the halo's centre pillar would fill the cockpit view
  return car;
}



