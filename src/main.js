import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

/* =====================================================================
   FIRST FLOOR WALKTHROUGH  –  coordinates in metres
   X → right (east), Z → toward the FRONT of the house (south), Y up.
   Ground-floor plan (cm) is converted: 330=3.30 m, 300=3.00 m, 350=3.50 m
   ===================================================================== */
const WH = 3.3;          // ceiling height (taller = more spacious)
const T = 0.15;          // wall thickness
const EYE = 1.65;        // eye level

// Layout (wall centre-lines). Every room is 50 cm longer AND wider than on the ground-floor plan.
const XA = 3.8, XB = 7.8, XC = 11.6;                       // x: bedrooms | hall + Bedroom 3 | stair room + sitout
const ZR = 0.3, ZH = 2.75, ZP = 3.8, ZN = 3.95, ZM = 6.25, ZB = 7.3, ZF = 9.75;   // z: rear, hall rear, bed partition, stair north, hall/stair south, Bedroom 1 front, house front
const ST_TR = 0.22, ST_XT = XB + 0.075 + 0.8, ST_XR = ST_XT + 9 * ST_TR;          // stair tread depth, top-landing end, mid-landing start
const ROOMS = {
  S:  { key: 'S',  name: 'First Floor Sitout', sub: 'Covered balcony · above the ground-floor Drawing room', dims: '380 × 350 cm',
        rect: [XB, ZM, XC, ZF], pos: [9.7, 7.6], color: '#e9b872' },
  B1: { key: 'B1', name: 'Bedroom 1', sub: 'Front-left · above the ground-floor bed', dims: '380 × 350 cm',
        rect: [0, ZP, XA, ZB], pos: [2.5, 6.2], color: '#b9a3e3' },
  B2: { key: 'B2', name: 'Bedroom 2', sub: 'Back-left · above the ground-floor bed', dims: '380 × 350 cm',
        rect: [0, ZR, XA, ZP], pos: [2.6, 2.3], color: '#8fd4a8' },
  C:  { key: 'C',  name: 'Central Hall', sub: 'Meets the stair top · doors to Bedrooms 1, 2, 3 · wash / WC behind', dims: '400 × 350 cm',
        rect: [XA, ZH, XB, ZM], pos: [6.0, 5.55], color: '#8ec5e8' },
  B3: { key: 'B3', name: 'Bedroom 3', sub: 'Over the ground-floor sitout + part of the dining', dims: '400 × 350 cm',
        rect: [XA, ZM, XB, ZF], pos: [6.2, 7.9], color: '#e7a0c4' },
};
ROOMS.ST = { key: 'ST', short: 'Stair · Top', name: 'Staircase · Top Landing', sub: 'First-floor level · look down the stair well', dims: 'Stair room 380 × 230 cm',
  rect: [XB, ZN, XC, ZM], pos: [8.3, 5.65], fy: 0, color: '#f08a7a', look: [-0.55, -0.75] };
ROOMS.SM = { key: 'SM', short: 'Stair · Mid Landing', name: 'Staircase · Mid Landing', sub: 'Flat landing where the stair turns', dims: 'Stair room 380 × 230 cm',
  rect: [XB, ZN, XC, ZM], pos: [11.1, 5.1], fy: -1.65, color: '#f08a7a', look: [Math.PI / 2, -0.4] };
ROOMS.SG = { key: 'SG', short: 'Stair · Ground', name: 'Staircase · Ground Entry', sub: 'Ground-floor level · look up the stairs', dims: 'Stair room 380 × 230 cm',
  rect: [XB, ZN, XC, ZM], pos: [8.3, 4.55], fy: -3.3, color: '#f08a7a', look: [-Math.PI / 2, 0.25] };
ROOMS.WA = { key: 'WA', short: 'Wash Area', name: 'Wash Area', sub: 'Wudu-style wash for 2 · hand tap + foot tap, foot stone, drain', dims: '170 × 245 cm',
  rect: [XA, ZR, 5.5, ZH], pos: [4.65, 1.85], color: '#7fd0e8', look: [0, -0.42] };
ROOMS.WC = { key: 'WC', short: 'Toilet', name: 'Toilet', sub: 'Attached to the wash area · right side', dims: '230 × 245 cm',
  rect: [5.5, ZR, XB, ZH], pos: [6.65, 2.15], color: '#c9b6e8', look: [0, -0.45] };
const OUT = { fy: -3.3, outside: true, color: '#9bd37f' };
ROOMS.YF = { ...OUT, key: 'YF', short: 'Front Yard', name: 'Front Yard', sub: 'Outside · the whole house from the road side', dims: 'Ground floor + first floor', rect: [0, 0, 1, 1], pos: [5.8, 15.3], look: [0, 0.3] };
ROOMS.YL = { ...OUT, key: 'YL', short: 'Left Side', name: 'Left Side Yard', sub: 'Outside · Bedroom side of the house', dims: 'Ground floor + first floor', rect: [0, 0, 1, 1], pos: [-4.2, 14.5], look: [-0.8, 0.25] };
ROOMS.YR = { ...OUT, key: 'YR', short: 'Right Side', name: 'Right Side Yard', sub: 'Outside · sitout side of the house', dims: 'Ground floor + first floor', rect: [0, 0, 1, 1], pos: [15.8, 14.5], look: [0.8, 0.25] };
const SIDE = { ...OUT, rect: [0, 0, 1, 1], dims: 'Ground floor + first floor' };
ROOMS.YLM = { ...SIDE, key: 'YLM', short: 'Left · Middle', name: 'Left Side · Middle', sub: 'Outside · along the left wall of the house', pos: [-4.2, 4.9], look: [-1.57, 0.2] };
ROOMS.YRM = { ...SIDE, key: 'YRM', short: 'Right · Middle', name: 'Right Side · Middle', sub: 'Outside · along the stair-room side', pos: [15.8, 4.9], look: [1.57, 0.2] };
ROOMS.YBL = { ...SIDE, key: 'YBL', short: 'Back-Left', name: 'Back Yard · Left Corner', sub: 'Outside · rear-left of the house', pos: [-4.2, -7.5], look: [-2.46, 0.2] };
ROOMS.YB = { ...SIDE, key: 'YB', short: 'Back Yard', name: 'Back Yard', sub: 'Outside · the rear of the house', pos: [5.8, -8.0], look: [3.14, 0.28] };
ROOMS.YBR = { ...SIDE, key: 'YBR', short: 'Back-Right', name: 'Back Yard · Right Corner', sub: 'Outside · rear-right of the house', pos: [15.8, -7.5], look: [2.46, 0.2] };
ROOMS.GS = { key: 'GS', short: 'Ground Sitout', name: 'Ground Floor Sitout', sub: 'Porch under Bedroom 3 · door to the dining and the stair', dims: '400 × 245 cm', rect: [XA, ZB, XB, ZF], pos: [5.2, 8.5], color: '#e9b872', look: [-0.9, 0.0], fy: -2.85 };
// door path nodes (in = inside the room, out = in the hall)
const DOORS = {
  B1: { in: [3.2, 4.35], door: [XA, 4.35], out: [4.4, 4.35] },
  B2: { in: [3.2, 3.25], door: [XA, 3.25], out: [4.4, 3.25] },
  B3: { in: [6.9, 6.8], door: [6.9, ZM], out: [6.9, 5.7] },
};

/* ---------------- renderer / scene ---------------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
RectAreaLightUniformsLib.init();
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;   // shadows are drawn once and redrawn only when something moves
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 300);
camera.rotation.order = 'YXZ';

/* ---------------- procedural textures ---------------- */
function mkCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function noise(ctx, w, h, n, amp, light = true) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(rnd(0, 255));
    ctx.fillStyle = `rgba(${v},${v},${v},${rnd(0, amp)})`;
    ctx.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3));
  }
}
function tileCanvas(base, vein, grout) {
  return mkCanvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { // marble veins
      g.strokeStyle = vein + rnd(0.05, 0.18) + ')'; g.lineWidth = rnd(0.5, 2.2);
      g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rnd(-90, 90); y += rnd(-90, 90); g.lineTo(x, y); } g.stroke();
    }
    noise(g, w, h, 1800, 0.05);
    g.strokeStyle = grout; g.lineWidth = 5; g.strokeRect(0, 0, w, h);
  });
}
// grey-scale height / roughness maps (linear data, not sRGB)
function grayOf(c, contrast = 1.5, invert = false) {
  return mkCanvas(c.width, c.height, (g, w, h) => {
    g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { let l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11); l = (l - 128) * contrast + 128; l = Math.max(0, Math.min(255, invert ? 255 - l : l)); a[i] = a[i + 1] = a[i + 2] = l; }
    g.putImageData(d, 0, 0);
  });
}
const lin = (c, rx = 1, ry = 1) => tex(c, rx, ry, false);
function tileSet(base, vein, grout) {
  const c = tileCanvas(base, vein, grout), t = tex(c);
  t.userData.bump = lin(mkCanvas(512, 512, (g, w, h) => {            // polished face with a sunken grout line + faint grain
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, 0.18);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
  }));
  t.userData.rough = lin(mkCanvas(512, 512, (g, w, h) => {           // glossy tile (low roughness), matt grout, slight smudges
    g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(20, 90); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,120,120,0.35)'); gr.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    noise(g, w, h, 1500, 0.12); g.strokeStyle = '#e8e8e8'; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
  }));
  return t;
}
const T_FLOOR_BED = tileSet('#ece4d3', 'rgba(150,130,100,', 'rgba(120,110,95,0.7)');
const T_FLOOR_HALL = tileSet('#f4efe4', 'rgba(170,150,120,', 'rgba(130,120,105,0.7)');
const T_FLOOR_SIT = tileSet('#c9b9a0', 'rgba(110,90,70,', 'rgba(90,80,70,0.8)');
const T_WALL = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 0.07);
}), 1, 1);
const B_WALL = lin(mkCanvas(256, 256, (g, w, h) => {                 // hand-troweled plaster: soft blotches + fine grit
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(8, 40), v = rnd(90, 170) | 0; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  noise(g, w, h, 9000, 0.35);
}));
const T_WOOD = tex(mkCanvas(256, 512, (g, w, h) => {
  g.fillStyle = '#8a5528'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(${rnd(40, 90) | 0},${rnd(20, 45) | 0},8,${rnd(0.08, 0.35)})`; g.lineWidth = rnd(0.6, 3);
    const x = rnd(0, w); g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + rnd(-8, 8), h * 0.3, x + rnd(-8, 8), h * 0.6, x + rnd(-6, 6), h); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(210,150,80,${rnd(0.05, 0.15)})`; g.lineWidth = rnd(1, 3);
    const x = rnd(0, w); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd(-5, 5), h); g.stroke(); }
}));
const T_WOOD_BUMP = lin(grayOf(T_WOOD.image, 2.2));
const T_FABRIC = tex(mkCanvas(128, 128, (g, w, h) => {
  g.fillStyle = '#d9cbb0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 3) { g.fillStyle = `rgba(0,0,0,${rnd(0.02, 0.07)})`; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); }
}), 3, 3);
const B_FABRIC = lin(mkCanvas(128, 128, (g, w, h) => {
  g.fillStyle = '#909090'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 3) { g.fillStyle = '#d0d0d0'; g.fillRect(i, 0, 1, h); g.fillStyle = '#505050'; g.fillRect(0, i, w, 1); }
  noise(g, w, h, 1500, 0.2);
}), 3, 3);
const T_RUG = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#7a2f26'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d8b46a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60);
  g.fillStyle = '#d8b46a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w / 2, 60 + i * 28); g.lineTo(w / 2 + 40, 74 + i * 28); g.lineTo(w / 2, 88 + i * 28); g.lineTo(w / 2 - 40, 74 + i * 28); g.fill(); }
  noise(g, w, h, 2500, 0.08);
}));
const T_ROOF = tex(mkCanvas(128, 128, (g, w, h) => {
  g.fillStyle = '#a8553a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = `rgba(0,0,0,${rnd(0, 0.2)})`; g.fillRect(x, y, 15, 15); }
}), 8, 8);
const T_GRASS = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#5f8f3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${rnd(30, 90) | 0},${rnd(90, 160) | 0},30,${rnd(0.1, 0.5)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 5); }
}), 60, 60);

/* ---------------- materials ---------------- */
const M = {
  wall: new THREE.MeshStandardMaterial({ map: T_WALL, bumpMap: B_WALL, bumpScale: 1.2, color: 0x94b0b8, roughness: 0.92 }),
  wallOut: new THREE.MeshStandardMaterial({ map: T_WALL, bumpMap: B_WALL, bumpScale: 2, color: 0xece6d6, roughness: 0.95 }),
  ceil: new THREE.MeshStandardMaterial({ color: 0xfbf8f0, bumpMap: B_WALL, bumpScale: 0.6, roughness: 0.95 }),
  dado: new THREE.MeshStandardMaterial({ map: T_WALL, bumpMap: B_WALL, bumpScale: 2, color: 0x5d706a, roughness: 0.95 }),
  plinth: new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.9 }),
  chajja: new THREE.MeshStandardMaterial({ color: 0x4f504a, roughness: 1 }),
  skirt: new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.35 }),
  teak: new THREE.MeshPhysicalMaterial({ map: T_WOOD, bumpMap: T_WOOD_BUMP, bumpScale: 1.5, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
  teakDark: new THREE.MeshPhysicalMaterial({ map: T_WOOD, bumpMap: T_WOOD_BUMP, bumpScale: 1.5, color: 0xb88a5e, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xcfeaf6, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
  steel: new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.28 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }),
  fabric: new THREE.MeshStandardMaterial({ map: T_FABRIC, bumpMap: B_FABRIC, bumpScale: 1, color: 0xcdb68e, roughness: 0.95 }),
  fabricBlue: new THREE.MeshStandardMaterial({ map: T_FABRIC, bumpMap: B_FABRIC, bumpScale: 1, color: 0x5d7894, roughness: 0.95 }),
  sheet: new THREE.MeshStandardMaterial({ map: T_FABRIC, bumpMap: B_FABRIC, bumpScale: 1, color: 0xf6f1e6, roughness: 0.95 }),
  red: new THREE.MeshStandardMaterial({ map: T_FABRIC, bumpMap: B_FABRIC, bumpScale: 1, color: 0xa84a3a, roughness: 0.95 }),
  rug: new THREE.MeshStandardMaterial({ map: T_RUG, roughness: 1 }),
  roof: new THREE.MeshStandardMaterial({ map: T_ROOF, roughness: 0.85 }),
  sheetRoof: new THREE.MeshStandardMaterial({ color: 0x8c9096, roughness: 0.5, metalness: 0.5 }),
  ground: new THREE.MeshStandardMaterial({ map: T_GRASS, roughness: 1 }),
  gfloor: new THREE.MeshStandardMaterial({ color: 0xcdbfa4, roughness: 0.95 }),
  black: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.3, metalness: 0.3 }),
  led: new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
  pot: new THREE.MeshStandardMaterial({ color: 0xa5583a, roughness: 0.8 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f7d33, roughness: 0.8, side: THREE.DoubleSide }),
  cane: new THREE.MeshStandardMaterial({ color: 0xc9a56a, roughness: 0.9 }),
};
const WORLD_UV = new Set(); // materials whose texture repeats every 1.6 m in world space
WORLD_UV.add(M.wall); WORLD_UV.add(M.wallOut); WORLD_UV.add(M.ceil);
function floorMat(t, w, h) {
  const rep = (x) => { const c = x.clone(); c.needsUpdate = true; c.repeat.set(w / 0.8, h / 0.8); return c; };
  return new THREE.MeshPhysicalMaterial({ color: 0xe4ded0, map: rep(t), bumpMap: rep(t.userData.bump), bumpScale: 0.8, roughnessMap: rep(t.userData.rough), roughness: 1, metalness: 0.0, envMapIntensity: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.12 });
}

/* ---------------- geometry helpers ---------------- */
const root = new THREE.Group(); scene.add(root);
function box(cx, cy, cz, sx, sy, sz, mat, parent = root) {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  if (Array.isArray(mat) ? mat.some((m) => WORLD_UV.has(m)) : WORLD_UV.has(mat)) {
    const uv = geo.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 1.6, uv.getY(k) * dims[f][1] / 1.6); }
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(cx, cy, cz); parent.add(m); return m;
}
function cyl(x, y, z, r, h, mat, parent = root, rt = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, r, h, 16), mat);
  m.position.set(x, y, z); parent.add(m); return m;
}
function slab(x0, z0, x1, z1, y0, y1, mat, parent = root) {
  return box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, parent);
}

/* ---------------- window / door fixtures ---------------- */
function windowFixture(w, h, depth) {
  const g = new THREE.Group(); const f = 0.06;
  box(0, h / 2 - f / 2, 0, w, f, depth + 0.04, M.teak, g);
  box(0, -h / 2 + f / 2, 0, w, f, depth + 0.04, M.teak, g);
  box(-w / 2 + f / 2, 0, 0, f, h, depth + 0.04, M.teak, g);
  box(w / 2 - f / 2, 0, 0, f, h, depth + 0.04, M.teak, g);
  // two casement leaves hinged at the jambs (they swing to the side away from the grille): frame, muntin, transom bar, glass
  box(0, 0, 0, 0.05, h - 0.1, 0.05, M.teak, g);   // fixed centre post
  const lw = w / 2 - f, lh = h - 2 * f, panes = [];
  const sashes = [-1, 1].map((e) => {
    const p = new THREE.Group(); p.userData.dynamic = true; p.position.set(e * (w / 2 - f), 0, 0); g.add(p);   // hinge on the jamb
    const lf = new THREE.Group(); lf.position.set(-e * lw / 2, 0, 0); p.add(lf);
    box(0, lh / 2 - 0.018, 0, lw, 0.036, 0.04, M.teak, lf); box(0, -lh / 2 + 0.018, 0, lw, 0.036, 0.04, M.teak, lf);
    box(-lw / 2 + 0.018, 0, 0, 0.036, lh, 0.04, M.teak, lf); box(lw / 2 - 0.018, 0, 0, 0.036, lh, 0.04, M.teak, lf);
    box(0, 0, 0, 0.04, lh, 0.04, M.teak, lf); box(0, lh * 0.2, 0, lw, 0.04, 0.04, M.teak, lf);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.06, lh - 0.06), M.glass); lf.add(gp); panes.push(gp);
    return p;
  });
  const gl = panes[0];
  // steel grille bars (outer face)
  for (let i = 1; i < 8; i++) box(-w / 2 + (w * i) / 8, 0, depth / 2 + 0.02, 0.012, h - 0.1, 0.012, M.black, g);
  box(0, 0, depth / 2 + 0.02, w - 0.1, 0.012, 0.012, M.black, g);
  // sill
  box(0, -h / 2 - 0.02, 0.06, w + 0.14, 0.04, depth + 0.16, M.teakDark, g);
  g.userData.glass = gl; g.userData.glass2 = panes[1]; g.userData.sashes = sashes; return g;
}
function doorFixture(w, h, depth, side, open) {
  const g = new THREE.Group(); const f = 0.07;
  box(0, h / 2 - f / 2, 0, w + f * 2, f, depth + 0.04, M.teak, g);
  box(-w / 2 - f / 2, 0, 0, f, h, depth + 0.04, M.teak, g);
  box(w / 2 + f / 2, 0, 0, f, h, depth + 0.04, M.teak, g);
  const pivot = new THREE.Group(); pivot.position.set(-w / 2, 0, 0); g.add(pivot);
  const leaf = new THREE.Group(); leaf.position.set(w / 2, 0, 0); pivot.add(leaf);
  box(0, 0, 0, w - 0.02, h - 0.02, 0.045, M.teak, leaf);
  for (const [py, ph] of [[h * 0.27, h * 0.38], [-h * 0.2, h * 0.5]]) {
    box(0, py, 0.025, w * 0.62, ph * 0.8, 0.012, M.teakDark, leaf);
    box(0, py, -0.025, w * 0.62, ph * 0.8, 0.012, M.teakDark, leaf);
  }
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), M.brass); hd.position.set(w * 0.4, -0.05, 0.05); leaf.add(hd);
  pivot.userData.dynamic = true; pivot.rotation.y = -side * open; g.userData.pivot = pivot; g.userData.openA = -side * open; return g;
}

/* ---------------- walls ---------------- */
// openings: {c: offset along wall (m), w, sill, h, type:'W'|'D', side}
const glassPanes = []; const doorList = []; const windowList = [];   // interactive doors + openable windows   // doorList: interactive doors
function wall(x1, z1, x2, z2, openings = [], o = {}) {
  const H = o.h ?? WH; const Y0 = o.y0 ?? 0; const alongX = Math.abs(z2 - z1) < 1e-6;
  const L = alongX ? x2 - x1 : z2 - z1; const base = o.mat ?? M.wall;
  const oi = { px: 0, nx: 1, pz: 4, nz: 5 }[o.outer];   // outer face gets the exterior paint
  const endIdx = alongX ? [0, 1] : [4, 5];
  const mat = oi === undefined ? base : [0, 1, 2, 3, 4, 5].map((i) => (i === oi || endIdx.includes(i) ? M.wallOut : base));
  const seg = (s, e, ya, yb) => {
    if (e - s < 1e-3 || yb - ya < 1e-3) return;
    const mid = (s + e) / 2;
    box(alongX ? x1 + mid : x1, (ya + yb) / 2 + Y0, alongX ? z1 : z1 + mid, alongX ? e - s : T, yb - ya, alongX ? T : e - s, mat);
    if (ya === 0 && yb > 0.3 && !o.noSkirt) box(alongX ? x1 + mid : x1, Y0 + 0.055, alongX ? z1 : z1 + mid, alongX ? e - s : T + 0.024, 0.11, alongX ? T + 0.024 : e - s, M.skirt);   // skirting
  };
  let cur = 0;
  for (const op of [...openings].sort((a, b) => a.c - b.c)) {
    const s = op.c - op.w / 2, e = op.c + op.w / 2;
    seg(cur, s, 0, H); seg(s, e, 0, op.sill); seg(s, e, op.sill + op.h, H); cur = e;
    if (op.type === 'O') continue;   // plain open archway, no fixture
    const fx = op.type === 'D' ? doorFixture(op.w, op.h, T, op.side ?? 1, op.open ?? 1.45) : windowFixture(op.w, op.h, T);
    fx.position.set(alongX ? x1 + op.c : x1, op.sill + op.h / 2, alongX ? z1 : z1 + op.c);
    if (!alongX) fx.rotation.y = Math.PI / 2;
    if (op.type === 'D') { fx.position.y = op.sill + op.h / 2; fx.userData.isDoor = true; }
    fx.position.y += Y0;
    root.add(fx); if (fx.userData.glass) glassPanes.push(fx.userData.glass, fx.userData.glass2);
    if (op.type === 'W') windowList.push({ sashes: fx.userData.sashes, cur: 0, target: 0, x: fx.position.x, z: fx.position.z, fy: Y0, w: op.w });
    if (op.type === 'D') doorList.push({ pivot: fx.userData.pivot, openA: fx.userData.openA, cur: 0, target: 0, x: fx.position.x, z: fx.position.z, fy: Y0, w: op.w, alongX });
  }
  seg(cur, L, 0, H);
}
const OPEN = (c, w = 1.1) => ({ c, w, sill: 0, h: 2.2, type: 'O' });
const W3 = (c, w = 1.8) => ({ c, w, sill: 0.8, h: 1.55, type: 'W' });
const D1 = (c, side = 1, w = 0.95) => ({ c, w, sill: 0, h: 2.2, type: 'D', side });

/* ---------------- rail (steel + glass) ---------------- */
function rail(x1, z1, x2, z2, h = 1.0, y0 = 0) {
  const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1);
  const g = new THREE.Group(); g.position.set(x1, y0, z1); g.rotation.y = -ang; root.add(g);
  const n = Math.max(1, Math.round(len / 1.1)), step = len / n;
  for (let i = 0; i <= n; i++) cyl(i * step, h / 2, 0, 0.022, h, M.steel, g);
  const hr = cyl(len / 2, h, 0, 0.03, len, M.steel, g); hr.rotation.z = Math.PI / 2;
  const br = cyl(len / 2, 0.08, 0, 0.018, len, M.steel, g); br.rotation.z = Math.PI / 2;
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.16), M.glass); gl.position.set(len / 2, 0.08 + (h - 0.16) / 2, 0); g.add(gl);
}

/* =====================  BUILD THE HOUSE  ===================== */
// ---- floors (first-floor slab, vitrified tiles) ----
function floorPiece(x0, z0, x1, z1, t) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), floorMat(t, x1 - x0, z1 - z0));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.002, (z0 + z1) / 2); m.receiveShadow = true; root.add(m);
  slab(x0, z0, x1, z1, -0.22, 0, M.wallOut);
}
floorPiece(-0.08, 0.22, XA, ZB + 0.08, T_FLOOR_BED);        // Bedrooms 1 + 2
floorPiece(XA, ZH, XB, ZM, T_FLOOR_HALL);
floorPiece(XA, ZR, XB, ZH, T_FLOOR_SIT);                     // wash + WC floor                    // Central hall 400 × 350
floorPiece(XA, ZM, XB, ZF + 0.05, T_FLOOR_BED);              // Bedroom 3 400 × 350 (over ground sitout + part of dining)
floorPiece(XB, ZM, XC + 0.08, ZF + 0.05, T_FLOOR_SIT);       // first-floor sitout

// ---- ceilings + roof ----
const ceilPieces = [[-0.08, 0.22, XA, ZB + 0.08], [XA, ZR, XB, ZF + 0.05], [XB, ZN, XC + 0.08, ZF + 0.05]];
for (const [a, b, c, d] of ceilPieces) {
  slab(a, b, c, d, WH, WH + 0.15, M.ceil);
  slab(a - (a < 0 ? 0.5 : 0), b - (b < 0.3 ? 0.4 : 0), c + (c > 10 ? 0.5 : 0), d + 0.6, WH + 0.15, WH + 0.25, M.wallOut);   // chajja / overhang
  slab(a - 0.2, b - 0.2, c + 0.2, d + 0.7, WH + 0.25, WH + 0.34, M.roof);
}
// ---- walls (door positions follow the ground-floor plan: Bedroom 2 / Bedroom 1 doors flank the partition) ----
wall(0, ZR, 0, ZB, [W3(1.75), W3(5.25)], { mat: M.wall, outer: 'nx' });            // left outer wall: Bedroom 2 + Bedroom 1 windows
wall(0, ZR, XA, ZR, [W3(1.9)], { outer: 'nz' });                                       // Bedroom 2 rear window
wall(0, ZB, XA, ZB, [W3(1.9)], { outer: 'pz' });                                       // Bedroom 1 front window
wall(XA, ZR, XA, ZB, [D1(2.95), D1(4.05)]);                           // doors: Bedroom 2 (z 3.25) + Bedroom 1 (z 4.35)
wall(XA, ZB, XA, ZF, [], { outer: 'nx' });                                                  // Bedroom 3 west wall (above the porch)
wall(0, ZP, XA, ZP);                                                   // partition between Bedroom 1 and 2
wall(XA, ZH, XB, ZH, [OPEN(0.6, 1.1)]);   // wash area is OPEN to the hall (no door), beside Bedroom 2's door; (centre) to the wash / WC block                                  // hall rear wall (toilet/store boxes removed)
// ---- toilet block BEHIND the hall (the empty gap beside Bedroom 2): entrance door in the hall's rear wall → wash area on the LEFT, WC room on the RIGHT ----
wall(XA, ZR, XB, ZR, [W3(3.4, 0.8)], { outer: 'nz' });                 // north wall (WC window)
wall(XB, ZR, XB, ZH, [], { outer: 'px' });                                  // east wall
wall(5.5, ZR, 5.5, ZH, [D1(1.75, 1, 0.8)]);   // WC door on the right-hand side of the wash area, near the entrance end             // partition: WC room (right) with its own door
wall(XB, ZH, XB, ZN);                                                  // hall east wall; the stair opening (z 3.95–6.25) is fully OPEN
wall(XB, ZM, XB, ZF, [], { outer: 'px' });                                                  // Bedroom 3 east wall (no door to the sitout)
wall(XA, ZM, XB, ZM, [D1(3.1, -1)]);                                   // hall → Bedroom 3 door, near the stair
wall(XA, ZF, XB, ZF, [W3(3.2, 1.4)], { outer: 'pz' });                                  // Bedroom 3 front window
// ---- STAIR ROOM (x 7.8–11.6, z 3.95–6.25 = 380 × 230 cm): open toward the hall, one door (left) to the sitout ----
wall(XB, ZN, XC, ZN, [], { outer: 'nz' }); wall(XC, ZN, XC, ZM, [], { outer: 'px' });
wall(XB, ZM, XC, ZM, [D1(0.5, 1, 0.8)]);
{ // ground-level part of the stair room incl. a door west into the ground-floor dining
  const g0 = { y0: -3.3, h: 3.1 };
  wall(XB, ZN, XC, ZN, [], { ...g0, outer: 'nz' }); wall(XC, ZN, XC, ZM, [], { ...g0, outer: 'px' }); wall(XB, ZM, XC, ZM, [], g0);
  wall(XB, ZN, XB, ZM, [D1(0.61, -1, 0.8)], g0);
}
slab(XB, ZN, XC, ZM, -3.32, -3.3, M.gfloor);
// columns + steel & glass rails (sitout + stair well opening)
box(11.5, WH / 2, 9.67, 0.26, WH, 0.26, M.wallOut); box(11.5, WH / 2, 6.33, 0.2, WH, 0.2, M.wallOut);
rail(7.9, 9.7, 11.4, 9.7); rail(11.5, 9.55, 11.5, 6.5);
rail(XB + 0.04, ZN + 0.08, XB + 0.04, (ZN + ZM) / 2);                  // guards the open stair well on the hall side
// warm LED cove + downlights
for (const [x, z, sx, sz] of [[9.7, 6.3, 3.7, 0.06], [9.7, 9.7, 3.7, 0.06], [7.9, 8.0, 0.06, 3.2], [11.5, 8.0, 0.06, 3.2]])
  box(x, WH - 0.03, z, sx, 0.04, sz, M.led);
for (const [x, z] of [[8.7, 7.0], [10.7, 7.0], [8.7, 9.0], [10.7, 9.0]]) cyl(x, WH - 0.01, z, 0.09, 0.03, M.led);
box(5.8, WH - 0.03, ZH + 0.1, 3.6, 0.04, 0.06, M.led);                // hall cove strip

// ---- dog-leg staircase (as per plan): ground → right ↗ flat landing → left ↖ first floor, facing the hall ----
{
  const STm = new THREE.MeshStandardMaterial({ color: 0xcfc2a6, roughness: 0.55 });
  const NO = new THREE.MeshStandardMaterial({ color: 0xece3cd, roughness: 0.45 });
  const RISE = 1.65 / 9, TR = ST_TR, zm = (ZN + ZM) / 2, ZA = [ZN + 0.075, zm], ZBn = [zm, ZM - 0.075]; // lane A (back, lower flight), lane B (front, upper flight)
  const xT = ST_XT, xR = ST_XR, xE = XC - 0.075;
  slab(xR, ZA[0], xE, ZBn[1], -3.3, -1.65, STm); slab(xR, ZA[0], xE, ZBn[1], -1.68, -1.65, NO);   // mid landing (flat)
  for (let i = 1; i <= 9; i++) {
    const topA = -3.3 + i * RISE, xa0 = xT + (i - 1) * TR;
    slab(xa0, ZA[0], xa0 + TR, ZA[1], -3.3, topA, STm); slab(xa0, ZA[0], xa0 + TR, ZA[1], topA - 0.03, topA, NO);
    const topB = -1.65 + i * RISE, xb1 = xR - (i - 1) * TR;
    slab(xb1 - TR, ZBn[0], xb1, ZBn[1], -3.3, topB, STm); slab(xb1 - TR, ZBn[0], xb1, ZBn[1], topB - 0.03, topB, NO);
  }
  slab(XB, ZBn[0], xT, ZBn[1], -0.2, 0, STm); slab(XB, ZBn[0], xT, ZBn[1], -0.03, 0, NO);            // top landing, flush with the hall floor
  const run = xR - xT, len = Math.hypot(run, 1.65);
  const hr = cyl((xT + xR) / 2, 0.075, zm, 0.03, len, M.steel); hr.rotation.z = Math.atan2(run, 1.65);
  const hr2 = cyl((XB + 0.075 + xT) / 2, 0.9, zm, 0.03, xT - XB - 0.075, M.steel); hr2.rotation.z = Math.PI / 2;
  for (const i of [0, 3, 6, 9]) cyl(xR - i * TR, -1.65 + i * RISE + 0.45, zm, 0.022, 0.9, M.steel);
  cyl(XB + 0.1, 0.45, zm, 0.022, 0.9, M.steel);
  // lower-flight handrail on the open side, with a steel newel post + ball finial (as in the photo)
  const hrL = cyl((xT + xR) / 2, (-3.3 - 1.65) / 2 + 0.9, zm, 0.03, len, M.steel); hrL.rotation.z = -Math.atan2(run, 1.65);
  cyl(xT, -3.3 + 0.58, zm, 0.045, 1.16, M.steel);
  const nb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), M.steel); nb.position.set(xT, -3.3 + 1.2, zm); root.add(nb);
  for (const j of [3, 6]) {
    const floorY = -3.3 + j * RISE, railY = floorY + 0.9;
    cyl(xT + j * TR, (floorY + railY) / 2, zm, 0.022, railY - floorY, M.steel);
  }
  for (const [x, y, z, I] of [[9.7, 2.8, zm, 4], [10.7, -0.9, zm, 3], [9.4, -2.2, zm - 0.1, 3]]) { const l = new THREE.PointLight(0xfff0dc, I, 0, 1.5); l.position.set(x, y, z); root.add(l); }
}

// ---- exterior context ----
for (const [a, b, c, d] of [[0, 0, XA, ZB], [XA, 0, XB, 2.2], [XB, 0, XC + 0.075, ZN - 0.075], [XB, ZM + 0.075, XC + 0.075, ZF]]) slab(a, b, c, d, -3.3, -0.22, M.wallOut); // ground floor massing (dining + stair room left hollow)
slab(XA, 2.2, XB, ZB, -3.32, -3.3, M.gfloor);
{ const gl = new THREE.PointLight(0xfff0dc, 5, 0, 1.5); gl.position.set(5.8, -1.2, 4.8); root.add(gl); }
slab(XA, -0.5, XB, ZR, -0.16, -0.1, M.sheetRoof); slab(XB, -0.5, XC, ZN, -0.16, -0.1, M.sheetRoof);           // sheet roof behind the hall (toilet/store area)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.ground);
ground.rotation.x = -Math.PI / 2; ground.position.y = -3.3; root.add(ground);
// compound wall + gate pillars
const CW = { h: 1.5, y0: -3.3, mat: M.wallOut };
wall(-5.2, 16, 5.6, 16, [], CW); wall(8.4, 16, 16.8, 16, [], CW); wall(-5.2, -9, -5.2, 16, [], CW); wall(16.8, -9, 16.8, 16, [], CW); wall(-5.2, -9, 16.8, -9, [], CW);
for (const x of [5.6, 8.4]) { box(x, -3.3 + 0.95, 16, 0.4, 1.9, 0.4, M.wallOut); box(x, -3.3 + 1.95, 16, 0.5, 0.1, 0.5, M.teakDark); }
for (const [gx, w] of [[6.3, 1.3], [7.7, 1.3]]) box(gx, -3.3 + 0.8, 16, w, 1.4, 0.05, M.black);
// paved yard + driveway + path (ground level, seen when looking down from the balcony)
const T_PAVE = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#9d9a94'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w + 32; x += 32) { g.fillStyle = `rgba(${rnd(120, 175) | 0},${rnd(115, 165) | 0},${rnd(105, 150) | 0},1)`; g.fillRect(x + 1, y + 1, 30, 30); }
}), 10, 10);
const paveMat = new THREE.MeshStandardMaterial({ map: T_PAVE, roughness: 0.9 });
function flat(x0, z0, x1, z1, mat, y = -3.29) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); root.add(m); return m; }
const yardT = T_PAVE.clone(); yardT.needsUpdate = true; yardT.repeat.set(6, 4);
flat(-4.9, 7.3, 15.9, 15.9, new THREE.MeshStandardMaterial({ map: T_WALL, bumpMap: B_WALL, bumpScale: 3, color: 0x9a5c40, roughness: 1 }));   // red laterite soil, as in the photo
flat(-4.9, 7.3, 15.9, 10.4, new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.9 }), -3.285);   // plinth walkway
// ===== ground-floor front (after the photo): off-white upper wall, grey-green dado, black plinth, teak windows, steel-railed sitout =====
wall(XA, ZB, XB, ZB, [W3(1.1, 1.3), { c: 2.85, w: 1.1, sill: 0.45, h: 2.2, type: 'D', side: 1 }], { y0: -3.3, h: 3.08, outer: 'pz', noSkirt: true });   // sitout back wall: window (left) + door (right end, as in the photo)
function dado(axis, fixed, a, b, dir) {            // axis 'z': face at z=fixed spanning x a..b; axis 'x': face at x=fixed spanning z a..b
  const L = b - a, c = (a + b) / 2, o = fixed + dir * 0.02;
  for (const [y0, y1, m] of [[-3.3, -3.0, M.plinth], [-3.0, -1.75, M.dado]]) {
    if (axis === 'z') box(c, (y0 + y1) / 2, o, L, y1 - y0, 0.04, m); else box(o, (y0 + y1) / 2, c, 0.04, y1 - y0, L, m);
  }
}
function gwin(axis, fixed, c, dir, w = 1.5, h = 1.3, sill = 0.95) {
  const fx = windowFixture(w, h, T); const o = fixed + dir * 0.03;
  if (axis === 'z') { fx.position.set(c, -3.3 + sill + h / 2, o); fx.rotation.y = dir > 0 ? 0 : Math.PI; }
  else { fx.position.set(o, -3.3 + sill + h / 2, c); fx.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
  root.add(fx); glassPanes.push(fx.userData.glass, fx.userData.glass2);
  const lin = axis === 'z' ? [c, -3.3 + sill + h + 0.05, o, w + 0.3, 0.1, 0.18] : [o, -3.3 + sill + h + 0.05, c, 0.18, 0.1, w + 0.3];
  box(...lin, M.wallOut);                                           // lintel
}
function chajja(axis, fixed, a, b, dir) {        // sloping sun-shade over the windows
  const L = b - a, c = (a + b) / 2, d = 0.85;
  const m = axis === 'z' ? box(c, -0.62, fixed + dir * d / 2, L, 0.07, d, M.chajja) : box(fixed + dir * d / 2, -0.62, c, d, 0.07, L, M.chajja);
  if (axis === 'z') m.rotation.x = dir * 0.16; else m.rotation.z = -dir * 0.16;
}
dado('z', ZB, 0, XA, 1); dado('x', 0, 0, ZB, -1); dado('z', 0, 0, XB, -1);           // left block: front, west, rear
dado('x', XB, ZM, ZF, -1);
{ // sitout back wall: grey-green band stops at the window / door openings
  const zf = ZB + 0.075 + 0.02, bx = (x0, x1, y0, y1, m = M.dado) => box((x0 + x1) / 2, (y0 + y1) / 2, zf, x1 - x0, y1 - y0, 0.04, m);
  bx(XA, 4.25, -2.85, -1.75); bx(4.25, 5.55, -2.85, -2.5); bx(5.55, 6.1, -2.85, -1.75); bx(7.2, XB, -2.85, -1.75);
  // small arched niche between window and door
  box(5.83, -2.2, zf, 0.3, 0.42, 0.03, M.black); cyl(5.83, -1.99, zf, 0.15, 0.03, M.black).rotation.x = Math.PI / 2;
  // three small plaques above the door
  for (const x of [6.38, 6.65, 6.92]) box(x, -0.43, zf, 0.2, 0.17, 0.03, M.teakDark);
}                                  // sitout back wall + its side wall
dado('x', XC + 0.075, ZN, ZM, 1); dado('z', ZF, XB, XC, 1); dado('x', XC + 0.075, ZM, ZF, 1); dado('z', 0, XB, XC, -1); dado('x', XC + 0.075, 0, ZN, 1);   // right block
gwin('z', ZB, 1.9, 1); gwin('x', 0, 1.75, -1); gwin('x', 0, 5.25, -1); gwin('z', 0, 1.9, -1);
gwin('z', ZF, 9.7, 1, 1.6);
chajja('z', ZB, 0.2, XA - 0.2, 1); chajja('x', 0, 0.2, ZB - 0.2, -1); chajja('z', ZF, XB + 0.2, XC - 0.2, 1);
// ground sitout: raised platform (3 steps up), parapet + steel railing on the front, steel pole at the left end, steps at the right end
{
  const PL = -2.85;
  slab(XA, ZB + 0.075, XB, ZF, -3.3, PL, M.dado);                                                                   // raised floor
  flat(XA, ZB + 0.075, XB, ZF, new THREE.MeshStandardMaterial({ color: 0xd9d1be, roughness: 0.35 }), PL + 0.002);   // tiled top
  wall(XA + 0.15, ZF - 0.12, XB - 1.5, ZF - 0.12, [], { y0: PL, h: 0.9, mat: M.dado, noSkirt: true });
  rail(XA + 0.15, ZF - 0.12, XB - 1.5, ZF - 0.12, 0.55, PL + 0.9);
  cyl(XA + 0.15, (PL + -0.22) / 2, ZF - 0.12, 0.06, -0.22 - PL, M.steel);                                          // steel pole (left end)
  for (let i = 0; i < 3; i++) slab(XB - 1.5, ZF - 0.2, XB - 0.2, ZF + 0.25 + 0.3 * (3 - i), -3.3, -3.3 + 0.15 * (i + 1), M.gfloor);   // 3 steps
  const T_MOS = tex(mkCanvas(256, 256, (g, w, h) => {                                                              // crazy-paving mosaic
    g.fillStyle = '#4a4a46'; g.fillRect(0, 0, w, h); const n = 9, pts = [];
    for (let y = 0; y <= n; y++) { pts.push([]); for (let x = 0; x <= n; x++) pts[y].push([x * w / n + (x > 0 && x < n ? rnd(-9, 9) : 0), y * h / n + (y > 0 && y < n ? rnd(-9, 9) : 0)]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = [pts[y][x], pts[y][x + 1], pts[y + 1][x + 1], pts[y + 1][x]]; const v = rnd(205, 240) | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 14})`; g.beginPath(); q.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 1.5; g.stroke(); }
  }), 3, 3);
  flat(XB - 1.9, ZF + 0.3, XB + 0.9, ZF + 1.7, new THREE.MeshStandardMaterial({ map: T_MOS, roughness: 0.5 }), -3.28);   // mosaic apron at the foot of the steps
  const pl = new THREE.PointLight(0xfff0dc, 3, 0, 1.5); pl.position.set(5.8, -0.9, 8.6); root.add(pl);
}
// ground-floor columns under the sitout (so the upper floor reads as elevated)
// (the sitout has a steel pole at its left end, no concrete columns)
// parked car
{
  const g = new THREE.Group(); g.position.set(13.6, -3.3, 12.8); g.rotation.y = 0.15; root.add(g);
  const paint = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.6, roughness: 0.3 });
  box(0, 0.55, 0, 1.8, 0.6, 4.2, paint, g); box(0, 1.05, -0.2, 1.6, 0.5, 2.2, paint, g);
  box(0, 1.05, -0.2, 1.62, 0.38, 2.0, M.glass, g);
  for (const [a, b] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) { const w = cyl(a, 0.32, b, 0.32, 0.22, M.black, g); w.rotation.z = Math.PI / 2; }
}
// shrubs along the plinth and compound wall
for (let i = 0; i < 9; i++) { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.3 + (i % 3) * 0.07, 10, 8), M.leaf); sh.position.set(-4 + i * 2.3, -3.3 + 0.28, i % 2 ? 10.6 : 15.5); sh.scale.y = 0.8; root.add(sh); }
scene.fog = new THREE.Fog(0xdfe8e4, 70, 230);
// trees (coconut-palm style)
function palm(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, -3.3, z); g.scale.setScalar(s); g.userData.palm = true; root.add(g);
  const th = rnd(9, 13); const trunk = cyl(0, th / 2, 0, 0.22, th, new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 1 }), g, 0.14);
  trunk.rotation.z = rnd(-0.08, 0.08);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 4.2, 1, 4), M.leaf);
    fr.geometry.translate(0, 2.1, 0);
    const p = fr.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, -0.04 * y * y); }
    fr.geometry.computeVertexNormals();
    fr.position.set(0, th, 0); fr.rotation.set(0, a, 1.15, 'YXZ'); fr.rotateX(0); fr.rotation.order = 'YZX'; fr.rotation.set(0, a, 0);
    fr.rotateZ(-1.0); g.add(fr);
  }
}
const treePos = [[-9, 5], [-14, -4], [-8, 14], [19, 13], [18, -2], [16, 18], [-9, -12], [19, -10], [4, -14], [-20, 10], [24, 6], [0, 24], [22, 22], [-16, 24], [9, 20]];
treePos.forEach(([x, z], i) => palm(x, z, 0.8 + (i % 4) * 0.12));
// neighbour houses
for (const [x, z, w, d, c] of [[-24, -6, 9, 7, 0xd9c7a0], [30, -8, 8, 7, 0xcfd8c8], [26, 30, 10, 8, 0xe2cfc0]]) {
  box(x, -1.2, z, w, 4.2, d, new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
  box(x, 1.2, z, w + 1, 0.6, d + 1, M.roof);
}
// sky dome
const sky = new THREE.Mesh(new THREE.SphereGeometry(250, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {},
  vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;
    float hs(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(q);q=q*2.03+7.1;a*=.5;}return s;}
    void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.93,.95,.93),vec3(.36,.62,.92),pow(h,.55));
      if(p.y>0.){vec2 uv=p.xz/(p.y+.18)*1.6; float n=fbm(uv+vec2(3.,1.)); float cl=smoothstep(.5,.78,n)*smoothstep(0.,.25,p.y); vec3 cc=mix(vec3(1.),vec3(.78,.82,.9),smoothstep(.55,.9,n)); c=mix(c,cc,cl*.9);}
      if(p.y<0.)c=vec3(.62,.72,.55);gl_FragColor=vec4(c,1.);}`,
}));
scene.add(sky);

/* ---------------- furniture ---------------- */
function rbox(cx, cy, cz, sx, sy, sz, mat, parent = root, r = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(r, sx / 2.1, sy / 2.1, sz / 2.1)), mat);
  m.position.set(cx, cy, cz); parent.add(m); return m;
}
M.curtain = new THREE.MeshStandardMaterial({ map: T_FABRIC, bumpMap: B_FABRIC, bumpScale: 1, color: 0xe9d9b8, roughness: 0.95 });
// pleated curtains either side of a window. (x,z) = window centre on its wall; axis 'x' = wall runs along x, side = which way the room is (+1/-1)
function curtains(x, z, w, axis, side) {
  const g = new THREE.Group(); g.position.set(x, 0, z); if (axis === 'z') g.rotation.y = Math.PI / 2; root.add(g);
  box(0, 2.62, side * 0.11, w + 0.9, 0.025, 0.025, M.brass, g);                       // rod
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) {                              // pleats
    const px = e * (w / 2 + 0.2) + (i - 2.5) * 0.085 * -e * -1 * 0.9;
    box(px, 1.5, side * (0.12 + (i % 2) * 0.03), 0.09, 2.2, 0.025, M.curtain, g);
  }
  for (const e of [-1, 1]) box(e * (w / 2 + 0.2), 1.0, side * 0.14, 0.5, 0.03, 0.07, M.brass, g); // tie-back
}
function bed(x, z, rotY, leftTable = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; root.add(g); // head toward local -z
  rbox(0, 0.22, 0, 1.55, 0.28, 1.95, M.teak, g, 0.03);
  rbox(0, 0.45, 0.02, 1.47, 0.2, 1.88, M.fabric, g, 0.07);                              // mattress
  rbox(0, 0.58, 0.3, 1.5, 0.09, 1.34, M.sheet, g, 0.04);                                // sheet
  rbox(0, 0.64, 0.5, 1.52, 0.07, 1.0, M.fabricBlue, g, 0.035);                          // folded blanket / duvet
  rbox(0, 0.67, 0.02, 1.52, 0.05, 0.16, M.fabricBlue, g, 0.025);                        // fold roll
  box(0, 0.7, -0.96, 1.6, 1.0, 0.07, M.teak, g);
  for (const sx of [-0.38, 0.38]) { const p = rbox(sx, 0.68, -0.7, 0.58, 0.14, 0.36, M.sheet, g, 0.06); p.rotation.x = -0.15; }
  for (const sx of (leftTable ? [-0.95, 0.95] : [0.95])) { rbox(sx, 0.28, -0.85, 0.36, 0.5, 0.36, M.teak, g, 0.02); box(sx, 0.57, -0.85, 0.3, 0.03, 0.3, M.led, g).visible = false; }
}
function wardrobe(x, z, rotY, w = 1.2) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; root.add(g); // front toward local +z
  box(0, 1.05, 0, w, 2.1, 0.55, M.teak, g);
  box(-w / 4, 1.05, 0.28, w / 2 - 0.04, 2.0, 0.02, M.teakDark, g); box(w / 4, 1.05, 0.28, w / 2 - 0.04, 2.0, 0.02, M.teakDark, g);
  for (const s of [-0.04, 0.04]) box(s, 1.05, 0.3, 0.02, 0.35, 0.03, M.brass, g);
}
function fan(x, z) {
  const g = new THREE.Group(); g.position.set(x, WH, z); root.add(g);
  cyl(0, -0.15, 0, 0.012, 0.3, M.steel, g); cyl(0, -0.32, 0, 0.1, 0.1, M.steel, g);
  const bl = new THREE.Group(); bl.userData.dynamic = true; bl.position.y = -0.34; g.add(bl);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3; const b = new THREE.Group(); b.rotation.y = a; bl.add(b);
    box(0.55, 0, 0, 0.9, 0.012, 0.17, new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.6 }), b);
  }
  fans.push(bl);
}
const fans = [];
function sofa(x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.set(0.78, 0.95, 0.85); root.add(g); // faces local +z (smaller sofa)
  rbox(0, 0.22, 0, 2.0, 0.3, 0.85, M.teak, g, 0.03);
  for (const s of [-0.43, 0.43]) rbox(s, 0.5, 0.04, 0.83, 0.2, 0.72, M.fabricBlue, g, 0.08);   // two seat cushions
  rbox(0, 0.78, -0.33, 1.7, 0.46, 0.2, M.fabricBlue, g, 0.09);
  for (const s of [-0.93, 0.93]) rbox(s, 0.45, 0, 0.14, 0.45, 0.85, M.teak, g, 0.03);
  for (const s of [-0.5, 0.5]) { const c = rbox(s, 0.7, -0.12, 0.4, 0.34, 0.12, M.red, g, 0.05); c.rotation.x = -0.25; }
}
function chair(x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(0.8); root.add(g);
  rbox(0, 0.42, 0, 0.55, 0.06, 0.55, M.cane, g, 0.025); rbox(0, 0.72, -0.26, 0.55, 0.6, 0.05, M.cane, g, 0.025);
  for (const [a, b] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) box(a, 0.2, b, 0.04, 0.4, 0.04, M.teak, g);
  rbox(0, 0.47, 0.02, 0.46, 0.06, 0.46, M.red, g, 0.025);
}
function table(x, z, r, h, mat) {
  cyl(x, h, z, r, 0.04, mat); cyl(x, h / 2, z, 0.04, h, M.teak);
  cyl(x, 0.02, z, r * 0.45, 0.04, M.teak);
}
function plant(x, z, s = 1) {
  cyl(x, 0.22 * s, z, 0.2 * s, 0.44 * s, M.pot, root, 0.15 * s);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2; const l = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, 0.7 * s, 6), M.leaf);
    l.position.set(x + Math.cos(a) * 0.1 * s, 0.75 * s, z + Math.sin(a) * 0.1 * s);
    l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); root.add(l);
  }
}
curtains(0.1, 1.75, 1.8, 'z', 1); curtains(0.1, 5.25, 1.8, 'z', 1);          // Bedroom 2 + 1 (left wall windows)
curtains(1.9, 0.4, 1.8, 'x', 1); curtains(1.9, ZB - 0.1, 1.8, 'x', -1);       // rear window of Bedroom 2, front window of Bedroom 1
curtains(7.0, ZF - 0.1, 1.4, 'x', -1);                                         // Bedroom 3 front window
// Bedroom 1: head against the partition (z 3.8); wardrobe clear of the door (z 3.9–4.8)
bed(1.2, 4.85, 0);   wardrobe(3.45, 5.95, -Math.PI / 2, 1.2);
// Bedroom 2: head against the partition (head faces +z)
bed(1.2, 2.77, Math.PI); wardrobe(3.45, 1.1, -Math.PI / 2, 1.2);
// Bedroom 3 (x 3.8–7.8, z 6.25–9.75): head against the west wall, wardrobe on the front wall
bed(4.85, 7.8, Math.PI / 2); wardrobe(5.3, 9.4, Math.PI, 1.2);
{ const l = new THREE.PointLight(0xfff0dc, 6, 0, 1.6); l.position.set(5.8, 3.0, 8.0); root.add(l); }
// Central hall (400 × 350): compact sofa + plants. Wash area (left) and WC (right) sit BEHIND the hall.
{
  sofa(4.6, 5.8, Math.PI); plant(7.5, 3.1, 1.4); plant(6.5, 3.0, 1.1);
  const lamp = new THREE.PointLight(0xfff0dc, 7, 0, 1.6); lamp.position.set(5.8, 3.0, 5.6); root.add(lamp);
  const WHT = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.2 });
  const MIRROR = new THREE.MeshStandardMaterial({ color: 0xdde8ee, metalness: 0.9, roughness: 0.05 });
  const BLUE = new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.5 });
  // LEFT: wudu-style wash station for TWO people side by side: upper tap (hands) + lower tap (feet), a foot-rest stone each, sloped tray + floor drain
  const STONE = new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.95 });
  const TRAY = new THREE.MeshStandardMaterial({ color: 0x6d7a82, roughness: 0.35 });
  const GRATE = new THREE.MeshStandardMaterial({ color: 0x25282b, metalness: 0.7, roughness: 0.4 });
  const WATER = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, transparent: true, opacity: 0.55, roughness: 0.1 });
  box(4.65, 0.65, 0.31, 1.7, 1.3, 0.04, WHT);                                     // tiled splash panel on the rear wall
  box(4.65, 0.014, 0.66, 1.66, 0.014, 0.72, TRAY);                                // wet-area tray (falls toward the drain)
  box(4.65, 0.02, 1.08, 1.66, 0.02, 0.1, GRATE);                                  // drainage channel + grate across the front
  cyl(4.65, 0.02, 1.08, 0.06, 0.03, GRATE);
  for (const x of [4.25, 5.05]) {
    box(x, 0.18, 0.62, 0.42, 0.36, 0.34, STONE);                                   // stone to rest the foot on
    cyl(x, 1.02, 0.36, 0.014, 0.24, M.steel); const hs = cyl(x, 1.1, 0.46, 0.012, 0.2, M.steel); hs.rotation.x = Math.PI / 2;   // upper tap (hands)
    cyl(x + 0.09, 0.6, 0.36, 0.014, 0.2, M.steel); const fs = cyl(x + 0.09, 0.66, 0.46, 0.012, 0.2, M.steel); fs.rotation.x = Math.PI / 2; // lower tap (feet)
    box(x, 1.1, 0.5, 0.04, 0.02, 0.04, M.steel); cyl(x, 0.98, 0.56, 0.006, 0.2, WATER);                                     // water from the hand tap
    cyl(x + 0.09, 0.5, 0.56, 0.006, 0.28, WATER);                                                                           // water from the foot tap
  }
  box(4.65, 0.57, 0.335, 1.1, 0.04, 0.03, M.steel);                                // supply pipe
  // RIGHT: bigger WC room (x 5.5–7.8)
  cyl(6.65, 0.21, 0.85, 0.2, 0.42, WHT, root, 0.14); cyl(6.65, 0.44, 0.87, 0.22, 0.04, WHT); box(6.65, 0.55, 0.48, 0.42, 0.38, 0.16, WHT);
  cyl(7.45, 0.95, 0.5, 0.012, 0.2, M.steel); box(7.45, 0.6, 0.4, 0.3, 0.04, 0.3, WHT);
  for (const [x, I] of [[4.65, 3.5], [6.65, 3]]) { const l = new THREE.PointLight(0xfff4e6, I, 0, 1.6); l.position.set(x, 3.0, 1.5); root.add(l); }
}
// Sitout
{
  chair(8.9, 9.0, Math.PI * 0.9); chair(10.4, 9.0, -Math.PI * 0.9); table(9.65, 9.1, 0.3, 0.45, M.teakDark);
  plant(11.1, 6.7, 1.2); plant(10.0, 6.65, 1);
  const warm = new THREE.PointLight(0xffc98a, 9, 0, 1.4); warm.position.set(9.7, 3.0, 7.6); root.add(warm);
}
// ceiling fans + lights
fan(1.9, 5.55); fan(1.9, 2.05); fan(5.8, 5.6); fan(5.8, 8.0); fan(9.7, 8.0);
for (const [x, z, c, i] of [[1.9, 5.55, 0xfff0dc, 6], [1.9, 2.05, 0xfff0dc, 6]]) { const p = new THREE.PointLight(c, i, 0, 1.6); p.position.set(x, 3.0, z); root.add(p); }

/* ---------------- sunlight ---------------- */
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(-16, 19, 18); sun.target.position.set(6, 0, 5); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
const areaLights = [];
// soft daylight pouring through the big windows (area lights shaped like the windows)
for (const [x, y, z, w, h, tx, tz] of [[0.12, 1.6, 1.75, 1.8, 1.55, 3, 1.75], [0.12, 1.6, 5.25, 1.8, 1.55, 3, 5.25], [5.8, 1.6, 9.62, 3.2, 1.4, 5.8, 7.5], [1.9, 1.6, 0.42, 1.8, 1.55, 1.9, 2.5], [1.9, 1.6, 7.18, 1.8, 1.55, 1.9, 5.5]]) {
  const al = new THREE.RectAreaLight(0xe4eeff, 2.2, w, h); al.position.set(x, y, z); al.lookAt(tx, 1.0, tz); scene.add(al); areaLights.push(al);
}
scene.add(new THREE.HemisphereLight(0xbfdcff, 0xb59e7a, 0.55));

root.traverse((o) => {
  if (!o.isMesh) return;
  const gl = o.material === M.glass || o.material === M.led;
  o.castShadow = !gl; o.receiveShadow = o.material !== M.led;
});
// glass shouldn't block sun but renders after opaque
glassPanes.forEach((g) => (g.renderOrder = 2));

/* =====================  HOTSPOTS  ===================== */
const glowTex = new THREE.CanvasTexture(mkCanvas(128, 128, (g, w) => {
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(120,210,255,0.95)'); r.addColorStop(0.45, 'rgba(90,190,255,0.45)'); r.addColorStop(1, 'rgba(90,190,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
}));
const hotspots = {}; const hitMeshes = [];
for (const k of Object.keys(ROOMS)) {
  const r = ROOMS[k]; const g = new THREE.Group(); g.position.set(r.pos[0], (r.fy ?? 0) + 0.03, r.pos[1]); scene.add(g);
  const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; g.add(m); return m; };
  const glow = mk(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const ring = mk(new THREE.RingGeometry(0.3, 0.4, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  const core = mk(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.55, depthWrite: false }));
  const hit = mk(new THREE.CircleGeometry(0.62, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.userData.room = k; hitMeshes.push(hit);
  [glow, ring, core].forEach((m, i) => (m.renderOrder = 5 + i)); hit.renderOrder = 8;
  const label = document.createElement('div'); label.className = 'tag'; label.textContent = r.short ?? r.name; document.getElementById('tags').appendChild(label);
  label.addEventListener('click', () => goTo(k));
  hotspots[k] = { g, glow, ring, core, label, hover: 0 };
}

/* =====================  CAMERA CONTROL  ===================== */
const isPhoneView = () => innerWidth <= 700;
let yaw = Math.PI * 0.8, pitch = -0.05, fov = isPhoneView() ? 98 : 76;
let current = 'S';
let tween = null;
camera.position.set(ROOMS.S.pos[0], EYE, ROOMS.S.pos[1]);
const eye = camera.position.clone();   // the player's eye; in third-person the camera sits behind it

const P3 = (k) => [ROOMS[k].pos[0], ROOMS[k].pos[1], ROOMS[k].fy ?? 0];
const Q = (x, z, y = 0) => [x, z, y];
const EDGES = [
  ['B1', 'C', [P3('B1'), [...DOORS.B1.in, 0], [...DOORS.B1.door, 0], [...DOORS.B1.out, 0], Q(4.65, 5.2), P3('C')]],
  ['B2', 'C', [P3('B2'), [...DOORS.B2.in, 0], [...DOORS.B2.door, 0], [...DOORS.B2.out, 0], Q(4.5, 4.0), Q(4.65, 5.2), P3('C')]],
  ['B3', 'C', [P3('B3'), [...DOORS.B3.in, 0], [...DOORS.B3.door, 0], [...DOORS.B3.out, 0], P3('C')]],
  ['C', 'WA', [P3('C'), Q(4.35, 3.5), Q(4.35, ZH), Q(4.35, 2.1), P3('WA')]],
  ['WA', 'WC', [P3('WA'), Q(5.0, 2.0), Q(5.5, 2.0), Q(6.1, 2.0), P3('WC')]],
  ['YF', 'YL', [P3('YF'), Q(0.5, 14.8, -3.3), P3('YL')]],
  ['YL', 'YLM', [P3('YL'), P3('YLM')]],
  ['YLM', 'YBL', [P3('YLM'), P3('YBL')]],
  ['YBL', 'YB', [P3('YBL'), P3('YB')]],
  ['YB', 'YBR', [P3('YB'), P3('YBR')]],
  ['YBR', 'YRM', [P3('YBR'), P3('YRM')]],
  ['YRM', 'YR', [P3('YRM'), P3('YR')]],
  ['YF', 'YR', [P3('YF'), Q(11.0, 15.4, -3.3), P3('YR')]],
  ['YF', 'GS', [P3('YF'), Q(7.0, 12.0, -3.3), Q(7.0, 10.9, -3.3), Q(7.0, 9.3, -2.85), P3('GS')]],
  ['GS', 'SG', [P3('GS'), Q(6.65, 8.3, -2.85), Q(6.65, 7.5, -2.85), Q(6.65, 6.6, -3.3), Q(7.0, 4.56, -3.3), Q(7.8, 4.56, -3.3), Q(8.1, 4.55, -3.3), P3('SG')]],
  ['C', 'ST', [P3('C'), Q(7.3, 5.65), P3('ST')]],                          // stair top is open to the hall
  ['S', 'ST', [P3('S'), Q(8.4, 7.3), Q(8.3, ZM), P3('ST')]],               // sitout → stair door
  ['ST', 'SM', [P3('ST'), Q(ST_XT + ST_TR, 5.65), Q(ST_XR - 0.1, 5.65, -1.6), P3('SM')]],
  ['SM', 'SG', [P3('SM'), Q(ST_XR - 0.1, 4.55, -1.65), Q(ST_XT + 0.3, 4.55, -3.2), P3('SG')]],
];
function pathFor(from, to) {
  // breadth-first search over the room graph
  const prev = { [from]: null }; const q = [from];
  while (q.length) { const n = q.shift(); for (const [a, b] of EDGES) { const o = a === n ? b : b === n ? a : null; if (o && !(o in prev)) { prev[o] = n; q.push(o); } } }
  const chain = []; for (let n = to; n; n = prev[n]) chain.unshift(n);
  const pts = [];
  for (let i = 1; i < chain.length; i++) {
    const e = EDGES.find(([a, b]) => (a === chain[i - 1] && b === chain[i]) || (b === chain[i - 1] && a === chain[i]));
    const seg = e[0] === chain[i - 1] ? e[2] : [...e[2]].reverse();
    for (const p of seg) { const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]) > 0.01) pts.push(p); }
  }
  return pts.length ? pts : [P3(from)];
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function goTo(k) {
  if (k === current && !tween) return;
  if (ROOMS[k].outside) fov = Math.max(fov, 88);
  const from = tween ? tween.to : current;
  const pts = pathFor(from === k ? current : from, k);
  pts[0] = [eye.x, eye.z, eye.y - EYE];   // always glide on from where the player really stands
  if (pts.length < 2) pts.push(P3(k));   // same target again mid-walk: just glide on to it
  const lens = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(tot); }
  const L = ROOMS[k].look; const dy = L ? Math.atan2(Math.sin(L[0] - yaw), Math.cos(L[0] - yaw)) : 0;
  tween = { pts, lens, tot, t: 0, dur: Math.max(1.0, tot / 2.6), to: k, yaw0: yaw, pitch0: pitch, dyaw: dy, look: L };
  current = k; updateHud();
}
function stepTween(dt) {
  if (!tween) return;
  tween.t += dt / tween.dur; const u = ease(Math.min(tween.t, 1)); const d = u * tween.tot;
  let i = 0; while (i < tween.lens.length - 1 && d > tween.lens[i]) i++;
  const a = tween.pts[i], b = tween.pts[i + 1], s0 = i ? tween.lens[i - 1] : 0, s1 = tween.lens[i];
  const f = s1 > s0 ? Math.min(1, Math.max(0, (d - s0) / (s1 - s0))) : 1;
  camera.position.set(a[0] + (b[0] - a[0]) * f, EYE + a[2] + (b[2] - a[2]) * f, a[1] + (b[1] - a[1]) * f);
  if (tween.look && !drag) { yaw = tween.yaw0 + tween.dyaw * u; pitch = tween.pitch0 + (tween.look[1] - tween.pitch0) * u; }
  if (tween.t >= 1) tween = null;
}

/* ---- input: drag to look, click hotspot to move ---- */
let drag = null; const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(hitMeshes, false).find((h) => h.object.userData.room !== current || tween);
  return hit ? hit.object.userData.room : null;
}
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() }; });
canvas.addEventListener('pointermove', (e) => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    const k = (fov / 72) * 0.0042; yaw += dx * k; pitch = Math.max(-1.3, Math.min(1.3, pitch + dy * k));
  } else { hoverRoom = pick(e); canvas.style.cursor = hoverRoom ? 'pointer' : 'grab'; }
});
canvas.addEventListener('pointerup', (e) => {
  if (drag && drag.moved < 8) { const k = pick(e); if (k) goTo(k); }
  drag = null;
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); fov = Math.max(40, Math.min(95, fov + e.deltaY * 0.04)); }, { passive: false });
addEventListener('keydown', (e) => {
  const k = e.key; const step = 0.08;
  if (k === 'ArrowLeft') yaw += step; else if (k === 'ArrowRight') yaw -= step;
  else if (k === 'ArrowUp') pitch = Math.min(1.3, pitch + step); else if (k === 'ArrowDown') pitch = Math.max(-1.3, pitch - step);
  else if ('fF'.includes(k) && k.length === 1) goTo('YF'); else if (k === 'l' || k === 'L') goTo('YL'); else if (k === 'r' || k === 'R') goTo('YR'); else if (k === 'g' || k === 'G') goTo('GS'); else if (k === 'b' || k === 'B') goTo('YB');
  else if (/^[0-9]$/.test(k)) { const t = ORDER[k === '0' ? 9 : +k - 1]; if (t) goTo(t); }
});
let hoverRoom = null;

/* =====================  HUD + MINIMAP  ===================== */
const hudLevel = document.getElementById('rlevel'), hudName = document.getElementById('rname'), hudSub = document.getElementById('rsub'), hudDims = document.getElementById('rdims');
const ORDER = ['S', 'B1', 'B2', 'C', 'B3', 'ST', 'SM', 'SG', 'WA', 'WC', 'YF', 'YL', 'YR', 'GS', 'YLM', 'YRM', 'YBL', 'YB', 'YBR'];

function updateHud() {
  const r = ROOMS[current]; hudName.textContent = r.name; hudSub.textContent = r.sub; hudDims.textContent = r.dims;
  hudLevel.textContent = r.outside ? 'Outside' : (r.fy ?? 0) < -2 ? 'Ground Floor' : (r.fy ?? 0) < -1 ? 'Staircase' : 'First Floor';
}
updateHud();

const mm = document.getElementById('mm'); const mg = mm.getContext('2d');
const SC = 10, OX = 12, OZ = 12, X0 = -5.2, Z0 = -9; // px per metre, padding, map origin (covers the house + yard)
mm.width = Math.round((16.8 - X0) * SC + OX * 2); mm.height = Math.round((16 - Z0) * SC + OZ * 2);
const mx = (x) => OX + (x - X0) * SC, mz = (z) => OZ + (z - Z0) * SC;
const OUTDOT = ['YF', 'YL', 'YR', 'GS', 'YLM', 'YRM', 'YBL', 'YB', 'YBR'];
function drawMini() {
  mg.clearRect(0, 0, mm.width, mm.height);
  mg.fillStyle = 'rgba(14,16,20,0.72)'; mg.fillRect(0, 0, mm.width, mm.height);
  const R = (x0, z0, x1, z1, fill, stroke = true) => { mg.fillStyle = fill; mg.fillRect(mx(x0), mz(z0), (x1 - x0) * SC, (z1 - z0) * SC); if (stroke) { mg.strokeStyle = '#f5efe0'; mg.lineWidth = 2; mg.strokeRect(mx(x0), mz(z0), (x1 - x0) * SC, (z1 - z0) * SC); } };
  R(-5.2, -9, 16.8, 16, 'rgba(110,150,80,0.2)', false);             // the whole compound: one box
  mg.strokeStyle = 'rgba(245,239,224,0.45)'; mg.lineWidth = 1.5; mg.strokeRect(mx(-5.2), mz(-9), 22 * SC, 25 * SC);   // compound wall
  { mg.strokeStyle = 'rgba(155,211,127,0.55)'; mg.setLineDash([4, 4]); mg.beginPath(); ['YF', 'YL', 'YLM', 'YBL', 'YB', 'YBR', 'YRM', 'YR', 'YF'].forEach((k, n) => (n ? mg.lineTo : mg.moveTo).call(mg, mx(ROOMS[k].pos[0]), mz(ROOMS[k].pos[1]))); mg.stroke(); mg.setLineDash([]); }   // walk-round ring
  const onStair = ['ST', 'SM', 'SG'].includes(current);
  R(XB, ZN, XC, ZM, onStair ? 'rgba(240,138,122,0.8)' : 'rgba(240,138,122,0.28)');
  mg.strokeStyle = 'rgba(255,255,255,0.55)'; mg.lineWidth = 1;
  for (let i = 0; i <= 9; i++) { const x = mx(ST_XT + i * ST_TR); mg.beginPath(); mg.moveTo(x, mz(ZN + 0.075)); mg.lineTo(x, mz(ZM - 0.075)); mg.stroke(); }
  mg.beginPath(); mg.moveTo(mx(ST_XT), mz((ZN + ZM) / 2)); mg.lineTo(mx(ST_XR), mz((ZN + ZM) / 2)); mg.stroke();
  mg.fillStyle = '#fff'; mg.font = '600 8px system-ui'; mg.textAlign = 'center'; mg.fillText('↗ STAIRS ↖', mx((XB + XC) / 2), mz(ZN) + 9);
  for (const k of ORDER.slice(0, 5)) {
    const r = ROOMS[k], [x0, z0, x1, z1] = r.rect;
    R(x0, z0, x1, z1, k === current ? r.color + 'cc' : r.color + '44');
    mg.fillStyle = '#fff'; mg.font = '600 9px system-ui'; mg.textAlign = 'center';
    mg.fillText({ S: 'SITOUT', C: 'HALL', B1: 'BED 1', B2: 'BED 2', B3: 'BED 3' }[k], mx((x0 + x1) / 2), mz(z1) - 6);
  }
  R(XA, ZR, XB, ZH, 'rgba(255,255,255,0.22)');   // wash + WC block behind the hall
  mg.strokeStyle = '#f5efe0'; mg.lineWidth = 1.5; mg.beginPath(); mg.moveTo(mx(5.5), mz(ZR)); mg.lineTo(mx(5.5), mz(ZH)); mg.stroke();
  mg.fillStyle = '#fff'; mg.font = '600 6.5px system-ui'; mg.textAlign = 'center'; mg.fillText('WASH', mx(4.65), mz(1.2)); mg.fillText('WC', mx(6.65), mz(1.2));
  mg.fillStyle = '#e9b872'; mg.fillRect(mx(5.5) - 2, mz(2.05) - 10, 4, 20);
  for (const [x, z] of [[XA, 3.25], [XA, 4.35]]) mg.fillRect(mx(x) - 2, mz(z) - 10, 4, 20);
  for (const [x, z] of [[8.3, ZM], [6.9, ZM]]) mg.fillRect(mx(x) - 10, mz(z) - 2, 20, 4);
  // hotspots
  const low = eye.y < -0.9;
  for (const k of ORDER) { mg.fillStyle = OUTDOT.includes(k) ? '#9bd37f' : '#7fd0ff'; mg.beginPath(); mg.arc(mx(ROOMS[k].pos[0]), mz(ROOMS[k].pos[1]), 3.5, 0, 7); mg.fill(); }
  // viewer + cone  (forward = (-sin yaw, -cos yaw))
  const px = mx(eye.x), pz = mz(eye.z), a = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  const half = (fov * Math.PI) / 360 + 0.1;
  const gr = mg.createRadialGradient(px, pz, 2, px, pz, 52); gr.addColorStop(0, 'rgba(255,230,120,0.85)'); gr.addColorStop(1, 'rgba(255,230,120,0)');
  mg.fillStyle = gr; mg.beginPath(); mg.moveTo(px, pz); mg.arc(px, pz, 52, a - half, a + half); mg.closePath(); mg.fill();
  mg.fillStyle = '#ffd24a'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.arc(px, pz, 5, 0, 7); mg.fill(); mg.stroke();
  mg.fillStyle = '#fff'; mg.font = '10px system-ui'; mg.textAlign = 'left'; mg.fillText('N ↑ rear · front ↓', 8, 11);
}
mm.addEventListener('click', (e) => {
  const r = mm.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * mm.width, z = ((e.clientY - r.top) / r.height) * mm.height;
  for (const k of OUTDOT) { if (Math.hypot(x - mx(ROOMS[k].pos[0]), z - mz(ROOMS[k].pos[1])) < 12) { goTo(k); return; } }
  for (const k of [...ORDER.slice(0, 5), 'ST', 'WA', 'WC']) { const [x0, z0, x1, z1] = ROOMS[k].rect; if (x >= mx(x0) && x <= mx(x1) && z >= mz(z0) && z <= mz(z1)) { goTo(k); break; } }
});

/* =====================  LOOP  ===================== */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 1;
gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.15, 0.5, 0.97);   // gentle glow on windows + LEDs only
bloom.enabled = false;   // bloom caused a milky haze over the whole view, so it stays off
composer.addPass(bloom);
composer.addPass(new OutputPass());                                    // ACES tone-mapping + sRGB
const smaa = new SMAAPass(innerWidth, innerHeight); composer.addPass(smaa);
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h;
}
addEventListener('resize', resize); resize();
let slow = 0;
const qbtn = document.getElementById('qbtn'); let quality = 'High';
const TIERS = {
  High:   { pr: () => Math.min(devicePixelRatio, 1.5), gtao: true,  samples: 12, smaa: true,  shadow: 2048, area: 5, points: 12 },
  Medium: { pr: () => 1,                               gtao: true,  samples: 8,  smaa: false, shadow: 2048, area: 2, points: 9 },
  Low:    { pr: () => 0.85,                            gtao: false, samples: 8,  smaa: false, shadow: 1024, area: 0, points: 6 },
};
let shadowFrames = 12, basePR = 1, dynPR = 1, dynT = 0, dynAcc = 0, dynN = 0;
const pointLights = [];   // collected after the scene is built, sorted by importance (kept lights first)
function collectLights() { root.traverse((o) => { if (o.isPointLight) pointLights.push(o); }); }
function setQuality(q) {
  quality = q; const t = TIERS[q];
  gtao.enabled = t.gtao; gtao.updateGtaoMaterial({ samples: t.samples }); smaa.enabled = t.smaa;
  areaLights.forEach((l, i) => (l.visible = i < t.area));
  if (!pointLights.length) collectLights();
  pointLights.forEach((l, i) => (l.visible = i < t.points)); basePR = t.pr();
  if (sun.shadow.mapSize.x !== t.shadow) { sun.shadow.mapSize.set(t.shadow, t.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  dynPR = 1; renderer.setPixelRatio(t.pr()); resize(); slow = 0; shadowFrames = 12;
  qbtn.textContent = 'Quality: ' + q + ' (tap to switch)';
}
qbtn.addEventListener('click', () => setQuality(quality === 'High' ? 'Medium' : quality === 'Medium' ? 'Low' : 'High'));
function pickTier() {   // ?q=low|medium|high wins; otherwise a guess from the GPU / CPU, later corrected by the speed guard
  const p = new URLSearchParams(location.search).get('q') || document.documentElement.dataset.q; if (p) { const k = p[0].toUpperCase() + p.slice(1).toLowerCase(); if (TIERS[k]) return k; }
  let gpu = ''; try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); if (e) gpu = String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)); } catch (_) {}
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2) return 'Low';
  if (/intel|uhd|iris|mali|adreno|apple gpu|vega|radeon\(tm\) graphics/i.test(gpu) || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) return 'Medium';
  if ((navigator.hardwareConcurrency || 8) <= 8 || (navigator.deviceMemory || 8) <= 8) return 'Medium';   // typical laptops (6-8 cores / 8 GB): Medium is the smooth default
  return 'High';
}
// F3: performance overlay
const perf = document.createElement('div'); perf.style.cssText = 'position:fixed;left:16px;top:150px;font:11px/1.4 monospace;color:#cfe;background:rgba(0,0,0,.55);padding:6px 9px;border-radius:6px;display:none;white-space:pre;z-index:5';
document.body.appendChild(perf); let perfOn = false, pf = 0, pt = performance.now();
addEventListener('keydown', (e) => { if (e.key === 'F3') { e.preventDefault(); perfOn = !perfOn; perf.style.display = perfOn ? 'block' : 'none'; } });
function perfTick() {
  if (!perfOn) return; pf++; const now = performance.now(); if (now - pt < 500) return;
  const i = renderer.info; perf.textContent = `${Math.round(pf * 1000 / (now - pt))} fps · ${quality}\ncalls ${i.render.calls} · tris ${(i.render.triangles / 1000).toFixed(0)}k\ngeom ${i.memory.geometries} · tex ${i.memory.textures}`; pf = 0; pt = now;
}
const clock = new THREE.Clock(); const v = new THREE.Vector3();
const occluded = {}; const occRay = new THREE.Raycaster(); let fc = 0;
let occI = 0; const occKeys = Object.keys(hotspots), occT = new THREE.Vector3(), occD = new THREE.Vector3();
function updateOcclusion() {   // hide labels of hotspots that are behind walls / floors (2 per frame, round-robin)
  for (let n = 0; n < 2; n++) {
    const k = occKeys[occI++ % occKeys.length];
    if (Math.abs((ROOMS[k].fy ?? 0) - (eye.y - EYE)) > 1.8) { occluded[k] = true; continue; }
    occT.set(ROOMS[k].pos[0], (ROOMS[k].fy ?? 0) + 0.9, ROOMS[k].pos[1]); occD.copy(occT).sub(camera.position); const dist = occD.length(); occRay.set(camera.position, occD.normalize()); occRay.far = dist - 0.1;
    occluded[k] = occRay.intersectObject(root, true).some((h) => h.object.material !== M.glass && h.object.material !== M.led);
  }
}
const doorBtn = document.getElementById('doorbtn'); let nearDoor = null;
function toggleDoor() { if (nearDoor) { nearDoor.target = nearDoor.target ? 0 : 1; SND.door(nearDoor.sashes ? 'win' : 'door'); } }   // nearDoor is the nearest door OR window
doorBtn.addEventListener('click', toggleDoor);
addEventListener('keydown', (e) => { if (e.key === 'e' || e.key === 'E') toggleDoor(); });
function updateDoors(dt) {
  const fy = camera.position.y - EYE; let best = null, bd = 1e9; const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const score = (o, dist) => dist * (1.7 - 0.7 * ((o.x - camera.position.x) * fx + (o.z - camera.position.z) * fz) / Math.max(dist, 0.01));   // whatever you are looking at wins
  for (const d of doorList) {
    const dist = Math.hypot(d.x - camera.position.x, d.z - camera.position.z), sameFloor = Math.abs(d.fy - fy) < 0.9 || (d.fy === 0 && fy > -0.9);
    if (!sameFloor) continue;
    if (tween && dist < 1.9) d.target = 1;                     // doors open by themselves while you walk through
    const sc = dist < 2.3 ? score(d, dist) : 1e9; if (sc < bd) { bd = sc; best = d; }
  }
  let isWin = false;
  for (const wn of windowList) {   // windows: within ~1.7 m on the same level
    const dist = Math.hypot(wn.x - camera.position.x, wn.z - camera.position.z);
    if (Math.abs(wn.fy - fy) > 0.9) continue;
    const sc = dist < 1.7 ? score(wn, dist) : 1e9; if (sc < bd) { bd = sc; best = wn; isWin = true; }
  }
  nearDoor = best;
  for (const d of doorList) { d.cur += (d.target - d.cur) * Math.min(1, dt * 5); d.pivot.rotation.y = d.cur * d.openA; }
  for (const wn of windowList) { wn.cur += (wn.target - wn.cur) * Math.min(1, dt * 4); wn.sashes[0].rotation.y = wn.cur * 1.25; wn.sashes[1].rotation.y = -wn.cur * 1.25; }
  doorBtn.style.display = best && !tween ? 'block' : 'none';
  if (best) doorBtn.textContent = isWin ? (best.target ? '🪟 Close window  [E]' : '🪟 Open window  [E]') : (best.target ? '🚪 Close door  [E]' : '🚪 Open door  [E]');
}
/* ================= CHARACTER + FIRST / THIRD PERSON VIEW ================= */
const chr = new THREE.Group(); scene.add(chr);
{
  const skin = new THREE.MeshStandardMaterial({ color: 0xc89168, roughness: 0.7 }), shirt = new THREE.MeshStandardMaterial({ color: 0xb9553a, roughness: 0.85 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2f3b52, roughness: 0.9 }), shoe = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 }), hair = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.8 });
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const add = (m, parent) => { m.castShadow = true; parent.add(m); return m; };
  const body = new THREE.Group(); chr.add(body); chr.userData.body = body;
  add(at(new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.56, 0.22, 3, 0.07), shirt), 0, 1.16, 0), body);   // torso
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10), skin), 0, 1.48, 0), body);   // neck
  const head = add(at(new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), skin), 0, 1.62, 0), body); head.scale.set(0.92, 1.08, 1);
  const cap = add(new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair), body); cap.position.set(0, 1.635, -0.012);
  add(at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.04), skin), 0, 1.605, 0.115), body);   // nose: shows which way the character faces
  const limb = (x, y, r, h, mat, tip) => { const g = new THREE.Group(); g.position.set(x, y, 0); body.add(g);
    add(at(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 10), mat), 0, -h / 2, 0), g);
    if (tip) add(at(new THREE.Mesh(tip.geo, tip.mat), 0, tip.y, tip.z ?? 0), g); return g; };
  chr.userData.legL = limb(-0.1, 0.88, 0.075, 0.86, pants, { geo: new THREE.BoxGeometry(0.12, 0.07, 0.22), mat: shoe, y: -0.86, z: 0.04 });
  chr.userData.legR = limb(0.1, 0.88, 0.075, 0.86, pants, { geo: new THREE.BoxGeometry(0.12, 0.07, 0.22), mat: shoe, y: -0.86, z: 0.04 });
  chr.userData.armL = limb(-0.26, 1.4, 0.048, 0.6, skin, { geo: new THREE.SphereGeometry(0.05, 8, 8), mat: skin, y: -0.6 });
  chr.userData.armR = limb(0.26, 1.4, 0.048, 0.6, skin, { geo: new THREE.SphereGeometry(0.05, 8, 8), mat: skin, y: -0.6 });
  for (const a of [chr.userData.armL, chr.userData.armR]) add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.26, 10), shirt), 0, -0.13, 0), a);   // sleeves
}
let viewMode = 'fpp', tppT = 0, facing = 0, walkPh = 0; const prevEye = new THREE.Vector3(), camDir = new THREE.Vector3(), headP = new THREE.Vector3();
const vbtn = document.getElementById('vbtn');
function setView(m) { viewMode = m; vbtn.textContent = m === 'fpp' ? 'View: First person  [V]' : 'View: Third person  [V]'; }
vbtn.addEventListener('click', () => setView(viewMode === 'fpp' ? 'tpp' : 'fpp'));
addEventListener('keydown', (e) => { if (e.key === 'v' || e.key === 'V') setView(viewMode === 'fpp' ? 'tpp' : 'fpp'); });
setView('fpp');
const fsbtn = document.getElementById('fsbtn');
const fsEl = document.documentElement;
const inFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const syncFsBtn = () => (fsbtn.textContent = inFullscreen() ? 'Exit full screen' : 'Full screen');
fsbtn.addEventListener('click', async () => {
  try {
    if (inFullscreen()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const req = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen; if (req) await req.call(fsEl); }
  } catch (_) {}
  syncFsBtn();
});
document.addEventListener('fullscreenchange', syncFsBtn);
document.addEventListener('webkitfullscreenchange', syncFsBtn);
syncFsBtn();
function applyView(dt) {
  tppT += ((viewMode === 'tpp' ? 1 : 0) - tppT) * Math.min(1, dt * 7);
  const mvx = eye.x - prevEye.x, mvz = eye.z - prevEye.z, sp = Math.hypot(mvx, mvz) / Math.max(dt, 1e-3); prevEye.copy(eye);
  const show = tppT > 0.04; chr.visible = show;
  if (!show) return;
  const air = !tween && !player.grounded;
  if (sp > 0.25 && sp < 12) { const ta = Math.atan2(mvx, mvz); let d = Math.atan2(Math.sin(ta - facing), Math.cos(ta - facing)); facing += d * Math.min(1, dt * 10); walkPh += sp * dt * 3.4; }
  else { walkPh *= 0.9; }
  const k = Math.min(1, sp / 1.7), sw = Math.sin(walkPh) * 0.75 * k, u = chr.userData;
  u.legL.rotation.x = air ? -0.7 : sw; u.legR.rotation.x = air ? 0.35 : -sw; u.armL.rotation.x = air ? -2.3 : -sw * 0.9; u.armR.rotation.x = air ? -2.3 : sw * 0.9;
  u.body.position.y = Math.abs(Math.cos(walkPh)) * 0.03 * k; chr.position.set(eye.x, eye.y - EYE, eye.z); chr.rotation.y = facing;
  // third-person camera: orbit behind the head, pulled in when a wall / furniture is in the way
  camera.getWorldDirection(camDir); headP.set(eye.x, eye.y - EYE + 1.55, eye.z);
  const want = 2.6 * tppT; let t = 0.3;
  for (; t < want; t += 0.1) {
    const px = headP.x - camDir.x * t, py = headP.y - camDir.y * t + 0.12 * t / 2.6, pz = headP.z - camDir.z * t; let hit = py < -3.3 + 0.12;
    if (!hit) { stamp++; near(px, pz, 0.15, (b) => { if (!hit && px > b.x0 - 0.15 && px < b.x1 + 0.15 && pz > b.z0 - 0.15 && pz < b.z1 + 0.15 && py > b.y0 - 0.15 && py < b.y1 + 0.15 && b.y1 > eye.y - EYE + STEP) hit = true; }); }
    if (hit) break;
  }
  t = Math.max(0.3, t - 0.1); camera.position.set(headP.x - camDir.x * t, headP.y - camDir.y * t + 0.12 * t / 2.6, headP.z - camDir.z * t);
}
/* ================= GAME MODE: WASD walking with collision, gravity, jump ================= */
const STEP = 0.36, BODY_H = 1.8, RAD = 0.28, WALK = 1.7, RUN = 3.3, GRAV = 13, JUMP = 3.2;
const solids = [], grid = new Map();
function addSolid(x0, x1, y0, y1, z0, z1) {
  const i = solids.length; solids.push({ x0, x1, y0, y1, z0, z1, st: -1 });
  for (let ix = Math.floor(x0); ix <= Math.floor(x1); ix++) for (let iz = Math.floor(z0); iz <= Math.floor(z1); iz++) { const k = ix * 4096 + iz; (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
}
{ // collect colliders from the finished scene: boxes, rounded boxes, thick cylinders and whole furniture / fixture groups
  root.updateMatrixWorld(true); const bb = new THREE.Box3(), sz = new THREE.Vector3();
  for (const o of root.children) {
    if (o.isLight || o.userData.isDoor || o.userData.palm) continue;
    if (o.isMesh) { const t = o.geometry.type; if (!/^(Box|RoundedBox|Cylinder)Geometry$/.test(t)) continue; if (t === 'CylinderGeometry' && o.geometry.parameters.radiusBottom < 0.08) continue; }
    else if (!o.isGroup) continue;
    bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getSize(sz);
    if (sz.x < 0.045 || sz.z < 0.045 || sz.y < 0.04 || sz.x > 60 || sz.z > 60) continue;
    if (o.isGroup && (sz.x > 7 || sz.z > 7)) continue;   // big composite scenery (yard paving, hedges…) is not solid
    addSolid(bb.min.x, bb.max.x, bb.min.y, bb.max.y, bb.min.z, bb.max.z);
  }
  for (const [x, z] of treePos) addSolid(x - 0.25, x + 0.25, -3.3, 8, z - 0.25, z + 0.25);   // palm trunks
}
/* ================= SOUND (procedural Web Audio, no files) ================= */
const SND = (() => {
  let ac = null, master = null, muted = false, noiseBuf = null, birdT = 2;
  const init = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const noise = (dur, type, f, q, vol, t0 = 0) => {
    if (!ac) return; const t = ac.currentTime + t0, s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5, dur + 0.05);
  };
  const tone = (f0, f1, dur, vol, type = 'sine', t0 = 0) => {
    if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  };
  const outdoors = () => player.x < -0.1 || player.x > 11.7 || player.z < 0.2 || player.z > 9.9;
  return {
    init, get muted() { return muted; },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; return muted; },
    step() { if (!ac) return; if (outdoors()) noise(0.16, 'lowpass', 900, 0.5, 0.22); else { noise(0.07, 'bandpass', 1500 + Math.random() * 500, 1.2, 0.3); tone(170, 90, 0.08, 0.12); } },
    land() { if (!ac) return; noise(0.18, 'lowpass', 500, 0.5, 0.4); tone(110, 55, 0.14, 0.25); },
    jump() { if (!ac) return; noise(0.1, 'lowpass', 700, 0.5, 0.15); },
    door(kind) { if (!ac) return; if (kind === 'win') { noise(0.18, 'bandpass', 2400, 3, 0.12); tone(900, 700, 0.1, 0.05, 'triangle'); } else { tone(140, 85, 0.45, 0.07, 'sawtooth'); noise(0.35, 'bandpass', 500, 4, 0.1); noise(0.07, 'lowpass', 400, 0.5, 0.3, 0.38); } },
    tick(dt) {   // ambience: birds outdoors, now and then; faint room tone indoors is skipped to stay cheap
      if (!ac || muted || ac.state !== 'running') return; birdT -= dt; if (birdT > 0) return;
      const out = outdoors() || eye.y - EYE < -2 || ROOMS[current]?.outside; birdT = (out ? 1.5 : 7) + Math.random() * (out ? 4 : 9); const v = out ? 0.05 : 0.015, f = 2600 + Math.random() * 1400;
      for (let i = 0, n = 2 + (Math.random() * 3 | 0); i < n; i++) tone(f, f * (1.2 + Math.random() * 0.4), 0.09, v, 'sine', i * 0.13);
    },
  };
})();
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, () => SND.init(), { once: false, passive: true }));
const mbtn = document.createElement('button'); mbtn.id = 'mbtn'; mbtn.style.cssText = 'all:unset;position:fixed;left:16px;bottom:130px;cursor:pointer;font-size:11px;padding:6px 12px;border-radius:99px;background:rgba(40,36,30,.6);color:#fff;opacity:.8;z-index:4';
const setM = () => (mbtn.textContent = SND.muted ? 'Sound: off [M]' : 'Sound: on [M]'); setM(); document.body.appendChild(mbtn);
mbtn.addEventListener('click', () => { SND.init(); SND.toggle(); setM(); });
addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') { SND.init(); SND.toggle(); setM(); } });

/* ================= TOUCH: virtual joystick + jump / run buttons ================= */
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
  const css = 'position:fixed;z-index:6;touch-action:none;user-select:none;-webkit-user-select:none;';
  const base = document.createElement('div'); base.style.cssText = css + 'left:28px;bottom:36px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.35)';
  const nub = document.createElement('div'); nub.style.cssText = 'position:absolute;left:41px;top:41px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none'; base.appendChild(nub);
  const mk = (txt, right, bottom) => { const b = document.createElement('div'); b.textContent = txt; b.style.cssText = css + `right:${right}px;bottom:${bottom}px;width:64px;height:64px;border-radius:50%;background:rgba(40,36,30,.6);color:#fff;font:600 13px sans-serif;display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.35)`; document.body.appendChild(b); return b; };
  document.body.appendChild(base); const jb = mk('Jump', 28, 40); let jid = null;
  const move = (e) => { const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / 55, dy = (e.clientY - cy) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = Math.abs(dx) < 0.12 ? 0 : dx; joy.y = Math.abs(dy) < 0.12 ? 0 : -dy; joy.on = !!(joy.x || joy.y); nub.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; if (joy.on && tween) tween = null; };
  base.addEventListener('pointerdown', (e) => { jid = e.pointerId; try { base.setPointerCapture(jid); } catch (_) {} SND.init(); move(e); e.preventDefault(); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === jid) move(e); });
  const end = (e) => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; joy.on = false; nub.style.transform = ''; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  jb.addEventListener('pointerdown', (e) => { keys.space = true; if (tween) tween = null; e.preventDefault(); }); jb.addEventListener('pointerup', () => (keys.space = false)); jb.addEventListener('pointercancel', () => (keys.space = false));
  doorBtn.style.bottom = '150px'; document.getElementById('qbtn').style.bottom = '176px'; document.getElementById('vbtn').style.bottom = '210px'; mbtn.style.bottom = '244px'; document.getElementById('fsbtn').style.bottom = '278px';
}

/* ================= MERGE STATIC MESHES (fewer draw calls) ================= */
function mergeStatic() {
  root.updateMatrixWorld(true);
  const buckets = new Map(), old = [], bb = new THREE.Box3(), sz = new THREE.Vector3(), ct = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    for (let a = o; a && a !== root; a = a.parent) if (a.userData.dynamic) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material]; if (mats.some((m) => m.transparent)) return;
    const g = o.geometry, at = g.attributes; if (!at.position || !at.normal || !at.uv || Object.keys(at).length !== 3) return;
    const ng = (g.index ? g.toNonIndexed() : g.clone()); ng.applyMatrix4(o.matrixWorld); ng.computeBoundingBox(); bb.copy(ng.boundingBox); bb.getSize(sz);
    if (sz.x > 100 || sz.z > 100) { ng.dispose(); return; }   // the 400 m ground etc. stay as they are
    bb.getCenter(ct); const cast = o.castShadow && Math.max(sz.x, sz.y, sz.z) >= 0.3, recv = o.receiveShadow;
    const groups = Array.isArray(o.material) && ng.groups.length ? ng.groups : [{ start: 0, count: ng.attributes.position.count, materialIndex: 0 }];
    for (const gr of groups) {
      const m = mats[gr.materialIndex]; if (!m) continue;
      const key = `${m.uuid}|${cast}|${recv}|${Math.floor(ct.x / 10)}|${Math.floor(ct.z / 10)}`;
      let b = buckets.get(key); if (!b) buckets.set(key, (b = { m, cast, recv, P: [], N: [], U: [] }));
      b.P.push(ng.attributes.position.array.slice(gr.start * 3, (gr.start + gr.count) * 3)); b.N.push(ng.attributes.normal.array.slice(gr.start * 3, (gr.start + gr.count) * 3)); b.U.push(ng.attributes.uv.array.slice(gr.start * 2, (gr.start + gr.count) * 2));
    }
    ng.dispose(); old.push(o);
  });
  const cat = (arr) => { let n = 0; for (const a of arr) n += a.length; const out = new Float32Array(n); let p = 0; for (const a of arr) { out.set(a, p); p += a.length; } return out; };
  for (const b of buckets.values()) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(cat(b.P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(cat(b.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(cat(b.U), 2));
    geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, b.m); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.userData.merged = true; root.add(mesh);
  }
  for (const o of old) { o.removeFromParent(); o.geometry.dispose(); }
  return { before: old.length, after: buckets.size };
}
function mergeDynamic() {   // door leaves, window sashes, fan blades: merge each moving part into a few meshes, in its own local space
  const pivots = []; root.traverse((o) => { if (o.userData.dynamic) pivots.push(o); });
  const inv = new THREE.Matrix4(), mat4 = new THREE.Matrix4(), bb = new THREE.Box3(), sz = new THREE.Vector3(); let removed = 0;
  const cat = (arr) => { let n = 0; for (const a of arr) n += a.length; const out = new Float32Array(n); let p = 0; for (const a of arr) { out.set(a, p); p += a.length; } return out; };
  for (const P of pivots) {
    P.updateMatrixWorld(true); inv.copy(P.matrixWorld).invert(); const buckets = new Map(), old = [];
    P.traverse((o) => {
      if (!o.isMesh || o.userData.merged) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; if (mats.some((m) => m.transparent)) return;
      const g = o.geometry, at = g.attributes; if (!at.position || !at.normal || !at.uv || Object.keys(at).length !== 3) return;
      const ng = g.index ? g.toNonIndexed() : g.clone(); ng.applyMatrix4(mat4.multiplyMatrices(inv, o.matrixWorld)); ng.computeBoundingBox(); bb.copy(ng.boundingBox); bb.getSize(sz);
      const cast = o.castShadow && Math.max(sz.x, sz.y, sz.z) >= 0.3, recv = o.receiveShadow;
      const groups = Array.isArray(o.material) && ng.groups.length ? ng.groups : [{ start: 0, count: ng.attributes.position.count, materialIndex: 0 }];
      for (const gr of groups) { const m = mats[gr.materialIndex]; if (!m) continue; const key = `${m.uuid}|${cast}|${recv}`; let b = buckets.get(key); if (!b) buckets.set(key, (b = { m, cast, recv, P: [], N: [], U: [] }));
        b.P.push(ng.attributes.position.array.slice(gr.start * 3, (gr.start + gr.count) * 3)); b.N.push(ng.attributes.normal.array.slice(gr.start * 3, (gr.start + gr.count) * 3)); b.U.push(ng.attributes.uv.array.slice(gr.start * 2, (gr.start + gr.count) * 2)); }
      ng.dispose(); old.push(o);
    });
    for (const b of buckets.values()) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(cat(b.P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(cat(b.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(cat(b.U), 2));
      geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, b.m); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.userData.merged = true; P.add(mesh);
    }
    for (const o of old) { o.removeFromParent(); o.geometry.dispose(); removed++; }
  }
  return removed;
}
const mergeInfo = new URLSearchParams(location.search).has('nomerge') ? null : (() => { const r = mergeStatic(); r.moving = mergeDynamic(); return r; })();   // ?nomerge=1 for before/after comparisons
const player = { x: ROOMS.S.pos[0], y: 0, z: ROOMS.S.pos[1], vy: 0, grounded: true };
const keys = {}; const joy = { x: 0, y: 0, run: false, on: false }; let synced = false, stamp = 0;
addEventListener('keydown', (e) => {
  const k0 = e.key.toLowerCase();
  if (tween && (('wasd'.includes(k0) && k0.length === 1) || k0 === ' ')) { tween = null; synced = false; }   // taking the controls cancels a tour glide on the spot
  if (k0 === 'x') {   // unstuck: glide to the nearest hotspot on this level
    let best = null, bd = 1e9; const fy = eye.y - EYE;
    for (const k of Object.keys(ROOMS)) { const r = ROOMS[k]; if (Math.abs((r.fy ?? 0) - fy) > 1.8 || k === current) continue; const d = Math.hypot(r.pos[0] - eye.x, r.pos[1] - eye.z); if (d < bd) { bd = d; best = k; } }
    if (best) goTo(best);
  }
});
addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1) keys[k] = true; if (k === 'shift') keys.shift = true; if (k === ' ') { keys.space = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1) keys[k] = false; if (k === 'shift') keys.shift = false; if (k === ' ') keys.space = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function near(x, z, r, fn) {
  for (let ix = Math.floor(x - r); ix <= Math.floor(x + r); ix++) for (let iz = Math.floor(z - r); iz <= Math.floor(z + r); iz++) { const a = grid.get(ix * 4096 + iz); if (a) for (const i of a) { const b = solids[i]; if (b.st !== stamp) { b.st = stamp; fn(b); } } }
}
function supportAt(x, z, feet) {
  let best = -3.3; stamp++;
  const rr = (RAD - 0.04) * (RAD - 0.04);   // the whole body circle counts, so stair treads are climbed before the next riser blocks
  near(x, z, RAD, (b) => { if (b.y1 > best && b.y1 <= feet + STEP + 0.001) { const dx = x - Math.max(b.x0, Math.min(x, b.x1)), dz = z - Math.max(b.z0, Math.min(z, b.z1)); if (dx * dx + dz * dz < rr) best = b.y1; } });
  return best;
}
function pushOut(b, feet) {
  if (!(b.y1 > feet + STEP + 0.001 && b.y0 < feet + BODY_H)) return;
  const cx = Math.max(b.x0, Math.min(player.x, b.x1)), cz = Math.max(b.z0, Math.min(player.z, b.z1));
  const dx = player.x - cx, dz = player.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= RAD * RAD) return;
  if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (RAD - d) / d; player.x += dx * k; player.z += dz * k; return; }
  const pl = player.x - b.x0, pr = b.x1 - player.x, pd = player.z - b.z0, pu = b.z1 - player.z, m = Math.min(pl, pr, pd, pu);
  if (m === pl) player.x = b.x0 - RAD; else if (m === pr) player.x = b.x1 + RAD; else if (m === pd) player.z = b.z0 - RAD; else player.z = b.z1 + RAD;
}
function roomAt(x, z, feet) {
  const inR = (r, k = 0) => x >= r[0] - k && x <= r[2] + k && z >= r[1] - k && z <= r[3] + k;
  if (inR(ROOMS.ST.rect)) return feet > -0.9 ? 'ST' : feet > -2.4 ? 'SM' : 'SG';
  if (feet > -0.9) { for (const k of ['B1', 'B2', 'C', 'B3', 'WA', 'WC', 'S']) if (inR(ROOMS[k].rect)) return k; return current; }
  if (inR(ROOMS.GS.rect)) return 'GS';
  if (x > 0 && x < XC && z > 0 && z < ZF) return current;   // ground-floor dining
  let best = 'YF', bd = 1e9; for (const k of OUTDOT) { if (k === 'GS') continue; const d = Math.hypot(ROOMS[k].pos[0] - x, ROOMS[k].pos[1] - z); if (d < bd) { bd = d; best = k; } }
  return best;
}
let stepDist = 0, airT = 0;
function stepPlayer(dt) {
  const fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0) + joy.y, side = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
  const len = Math.hypot(fwd, side);
  if (len > 0.02) {
    const sp = (keys.shift || joy.run ? RUN : WALK) * dt * Math.min(1, len) / len;
    player.x += (-Math.sin(yaw) * fwd + Math.cos(yaw) * side) * sp; player.z += (-Math.cos(yaw) * fwd - Math.sin(yaw) * side) * sp;
  }
  const feet = player.y; stamp++; const px0 = player.x, pz0 = player.z, wasGround = player.grounded; airT = wasGround ? 0 : airT + dt;
  for (let pass = 0; pass < 3; pass++) {
    stamp++; near(player.x, player.z, RAD + 0.05, (b) => pushOut(b, feet));
    for (const d of doorList) if (d.cur < 0.55 && Math.abs(d.fy - feet) < 0.9 + (d.fy === 0 ? 0.9 : 0)) pushOut(d.alongX ? { x0: d.x - d.w / 2, x1: d.x + d.w / 2, z0: d.z - 0.1, z1: d.z + 0.1, y0: d.fy, y1: d.fy + 2.2 } : { x0: d.x - 0.1, x1: d.x + 0.1, z0: d.z - d.w / 2, z1: d.z + d.w / 2, y0: d.fy, y1: d.fy + 2.2 }, feet);
  }
  player.x = Math.max(-60, Math.min(70, player.x)); player.z = Math.max(-60, Math.min(70, player.z));
  stepDist += Math.hypot(player.x - px0, player.z - pz0); if (wasGround && player.grounded && stepDist > (keys.shift || joy.run ? 1.15 : 0.8)) { stepDist = 0; SND.step(); }
  const sup = supportAt(player.x, player.z, player.y);
  if (keys.space && player.grounded) { player.vy = JUMP; player.grounded = false; SND.jump(); }
  if (player.vy <= 0 && player.y <= sup + 0.03) { player.y = Math.min(sup, player.y + 6 * dt); if (player.y >= sup - 1e-4) { player.y = sup; player.vy = 0; } player.grounded = player.y >= sup - 0.04; if (!wasGround && player.grounded && airT > 0.35) SND.land(); }
  else {
    player.grounded = false; player.vy -= GRAV * dt;
    if (player.vy > 0) { stamp++; near(player.x, player.z, 0.05, (b) => { if (player.x >= b.x0 && player.x <= b.x1 && player.z >= b.z0 && player.z <= b.z1 && b.y0 >= player.y + BODY_H - 0.1 && b.y0 <= player.y + BODY_H + player.vy * dt + 0.1) player.vy = 0; }); }
    player.y += player.vy * dt; if (player.y < sup) { player.y = sup; player.vy = 0; player.grounded = true; }
  }
  camera.position.set(player.x, player.y + EYE, player.z);
  const r = roomAt(player.x, player.z, player.y); if (r !== current) { current = r; updateHud(); }
}
function frame() {
  camera.position.copy(eye);
  fc++; updateOcclusion();
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  stepTween(dt);
  if (tween) synced = false;
  else { if (!synced) { player.x = camera.position.x; player.z = camera.position.z; player.y = camera.position.y - EYE; player.vy = 0; synced = true; } if (keys.w || keys.a || keys.s || keys.d || keys.space || joy.on || !player.grounded || player.y !== camera.position.y - EYE) stepPlayer(dt); }
  updateDoors(dt); SND.tick(dt);
  eye.copy(camera.position);
  camera.rotation.set(pitch, yaw, 0); camera.fov = fov; camera.updateProjectionMatrix();
  applyView(dt);
  fans.forEach((f) => (f.rotation.y += dt * 4.5));
  for (const k of Object.keys(hotspots)) {
    const h = hotspots[k]; const show = k !== current || tween;
    h.g.visible = !!show; h.hover += ((hoverRoom === k ? 1 : 0) - h.hover) * 0.2;
    const p = 1 + Math.sin(t * 3 + k.length) * 0.08 + h.hover * 0.18; h.g.scale.set(p, p, p);
    h.glow.material.opacity = 0.7 + h.hover * 0.3;
    v.set(ROOMS[k].pos[0], (ROOMS[k].fy ?? 0) + 0.9, ROOMS[k].pos[1]).project(camera);
    const camFy = eye.y - EYE, sameLevel = Math.abs((ROOMS[k].fy ?? 0) - camFy) <= 1.8;
    const vis = show && sameLevel && !occluded[k] && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !tween;
    h.label.style.display = vis ? 'block' : 'none';
    if (vis) h.label.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  }
  if ((fc & 1) === 0) drawMini();
  if (shadowFrames-- > 0 || tppT > 0.04 || doorList.some((d) => Math.abs(d.target - d.cur) > 0.003) || windowList.some((d) => Math.abs(d.target - d.cur) > 0.003)) renderer.shadowMap.needsUpdate = true;
  renderer.info.reset(); composer.render(); perfTick();
  // quality guard: if the machine is slow, drop ambient occlusion first, then bloom
  dynAcc += dt; dynN++; dynT += dt;
  if (dynT > 2) {   // dynamic resolution: every 2 s nudge the render scale toward ~30 fps or better
    const avg = dynAcc / dynN; dynAcc = 0; dynN = 0; dynT = 0;
    let np = dynPR; if (avg > 0.034 && dynPR > 0.6) np = Math.max(0.6, dynPR * 0.88); else if (avg < 0.019 && dynPR < 1) np = Math.min(1, dynPR * 1.08);
    if (Math.abs(np - dynPR) > 0.01) { dynPR = np; renderer.setPixelRatio(basePR * dynPR); resize(); }
  }
  slow += (dt > 0.07 && dynPR <= 0.62 ? 1 : -1); slow = Math.max(0, Math.min(90, slow));
  if (slow >= 90 && quality !== 'Low') setQuality(quality === 'High' ? 'Medium' : 'Low');   // slow machine: step down one quality tier automatically
  requestAnimationFrame(frame);
}
setQuality(pickTier());
setTimeout(() => {   // textures live on the GPU now: release the 2D canvases' pixel memory
  scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) for (const k of ['map', 'bumpMap', 'roughnessMap', 'normalMap']) { const t = m[k]; if (t && t.isCanvasTexture && t.image && !t.userData.freed && t.image.width > 1) { t.userData.freed = true; t.image.width = t.image.height = 1; t.image.getContext('2d') && 0; } } });
}, 4000);
frame();

// test / debug handle
window.__walk = { mergeInfo, TIERS, setQuality, windowList, pathFor, player, solids, keys, root, roomAt, rayAt: (nx, ny) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), camera); const h = rc.intersectObjects(scene.children, true).find((o) => o.object.visible); return h && { p: h.point.toArray().map((v) => +v.toFixed(2)), color: h.object.material?.color?.getHexString?.(), d: +h.distance.toFixed(2), type: h.object.geometry?.type }; }, setFov: (v) => { fov = v; }, renderer, gtao, bloom, composer, doorList, goTo, rooms: ROOMS, get current() { return current; }, get moving() { return !!tween; }, look: (y, p) => { yaw = y; pitch = p; }, camera, hotspots, hitMeshes, pick };
